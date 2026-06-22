-- ============================================================================
-- Mokhtarat System — Supabase schema
-- Run this in: Supabase Dashboard -> SQL Editor -> New query -> paste -> Run
-- Safe to re-run (idempotent where practical).
-- ============================================================================

-- ---------- Enums -----------------------------------------------------------
do $$ begin
  create type item_status as enum ('listed','reserved','preparation','transit','sold','discarded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type item_condition as enum ('S','A','B','C','D');
exception when duplicate_object then null; end $$;

do $$ begin
  create type item_location as enum ('A','B');
exception when duplicate_object then null; end $$;

do $$ begin
  create type prep_step as enum ('raw','cleaned','shot','to_be_treated');
exception when duplicate_object then null; end $$;

do $$ begin
  create type cash_op_type as enum ('wallet_withdrawal','deposit_to_bank','cashout');
exception when duplicate_object then null; end $$;

-- ---------- Profiles (roles) -----------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'staff' check (role in ('admin','staff')),
  created_at timestamptz not null default now()
);

-- Auto-create a profile row when a user signs up.
create or replace function handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

create or replace function is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Inventory -------------------------------------------------------
create table if not exists inventory (
  id uuid primary key default gen_random_uuid(),
  item_code text not null unique,
  category text,
  brand text,
  status item_status not null default 'preparation',
  purchase_price numeric(12,2) not null default 0,
  variable_cost numeric(12,2) not null default 0,             -- auto-summed from processing_costs
  total_cost numeric(12,2) generated always as (purchase_price + variable_cost) stored,
  size text,
  color text,
  condition item_condition,
  source text,
  listing_price numeric(12,2),
  purchase_date date,
  location item_location,
  prep_step prep_step,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_inventory_status on inventory(status);

-- ---------- Processing costs (variable cost per item) ----------------------
create table if not exists processing_costs (
  id uuid primary key default gen_random_uuid(),
  item_code text not null references inventory(item_code) on update cascade on delete cascade,
  process_type text,
  cost numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists idx_processing_item on processing_costs(item_code);

-- Roll up processing_costs -> inventory.variable_cost
create or replace function recalc_variable_cost(p_item_code text)
returns void language plpgsql security definer set search_path = public as $$
begin
  update inventory
     set variable_cost = coalesce((select sum(cost) from processing_costs where item_code = p_item_code), 0),
         updated_at = now()
   where item_code = p_item_code;
end $$;

create or replace function processing_costs_after()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (tg_op = 'DELETE') then
    perform recalc_variable_cost(old.item_code);
    return old;
  else
    perform recalc_variable_cost(new.item_code);
    if (tg_op = 'UPDATE' and new.item_code is distinct from old.item_code) then
      perform recalc_variable_cost(old.item_code);
    end if;
    return new;
  end if;
end $$;

drop trigger if exists trg_processing_costs on processing_costs;
create trigger trg_processing_costs
  after insert or update or delete on processing_costs
  for each row execute function processing_costs_after();

-- ---------- General expenses ------------------------------------------------
create table if not exists general_expenses (
  id uuid primary key default gen_random_uuid(),
  expense_code text,
  date date not null default current_date,
  category text,
  description text,
  amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_expenses_date on general_expenses(date);

-- ---------- Sales -----------------------------------------------------------
create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  item_code text not null references inventory(item_code) on update cascade,
  date_sold date not null default current_date,
  sold_price numeric(12,2) not null default 0,
  platform text,
  buyer_id text,
  notes text,
  shipping_loss numeric(12,2) not null default 0,
  total_cost numeric(12,2) not null default 0,               -- pulled from inventory
  profit numeric(12,2) generated always as (sold_price - total_cost - shipping_loss) stored,
  margin_pct numeric(7,2) generated always as (
    case when sold_price <> 0 then (sold_price - total_cost - shipping_loss) / sold_price * 100 else 0 end
  ) stored,
  created_at timestamptz not null default now()
);
create index if not exists idx_sales_item on sales(item_code);
create index if not exists idx_sales_date on sales(date_sold);

-- On insert/update of a sale: pull total_cost from inventory, mark item sold.
create or replace function sales_before()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.total_cost := coalesce((select total_cost from inventory where item_code = new.item_code), 0);
  return new;
end $$;

drop trigger if exists trg_sales_before on sales;
create trigger trg_sales_before
  before insert or update on sales
  for each row execute function sales_before();

create or replace function sales_after()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update inventory set status = 'sold', updated_at = now() where item_code = new.item_code;
  return new;
end $$;

drop trigger if exists trg_sales_after on sales;
create trigger trg_sales_after
  after insert on sales
  for each row execute function sales_after();

-- When an item's cost changes, refresh total_cost on its sale(s).
create or replace function inventory_after()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if (new.total_cost is distinct from old.total_cost) then
    update sales set total_cost = new.total_cost where item_code = new.item_code;
  end if;
  return new;
end $$;

drop trigger if exists trg_inventory_after on inventory;
create trigger trg_inventory_after
  after update on inventory
  for each row execute function inventory_after();

-- ---------- Cash ops --------------------------------------------------------
create table if not exists cash_ops (
  id uuid primary key default gen_random_uuid(),
  date date not null default current_date,
  type cash_op_type not null,
  amount numeric(12,2) not null default 0,
  note text,
  related_order_id text,
  created_at timestamptz not null default now()
);
create index if not exists idx_cashops_date on cash_ops(date);

-- ---------- Settings (singleton) -------------------------------------------
create table if not exists settings (
  id int primary key default 1 check (id = 1),
  starting_capital numeric(12,2) not null default 3943,
  shipping_wallet_available numeric(12,2) not null default 0,
  bucket_sourcing numeric(12,2) not null default 0,
  bucket_packaging numeric(12,2) not null default 0,
  bucket_ads numeric(12,2) not null default 0,
  source_options text[] not null default '{}',
  platform_options text[] not null default '{}',
  category_options text[] not null default '{}',
  updated_at timestamptz not null default now()
);
insert into settings (id) values (1) on conflict (id) do nothing;

-- ============================================================================
-- Row Level Security — all authenticated users share one company dataset.
-- Settings can only be modified by admins.
-- ============================================================================
alter table profiles          enable row level security;
alter table inventory         enable row level security;
alter table processing_costs  enable row level security;
alter table general_expenses  enable row level security;
alter table sales             enable row level security;
alter table cash_ops          enable row level security;
alter table settings          enable row level security;

-- profiles: a user can read all profiles, update only their own (role changes via SQL/admin).
drop policy if exists profiles_read on profiles;
create policy profiles_read on profiles for select to authenticated using (true);
drop policy if exists profiles_self on profiles;
create policy profiles_self on profiles for update to authenticated using (id = auth.uid());

-- Shared data tables: any authenticated user has full access.
do $$
declare t text;
begin
  foreach t in array array['inventory','processing_costs','general_expenses','sales','cash_ops']
  loop
    execute format('drop policy if exists %1$s_all on %1$s', t);
    execute format('create policy %1$s_all on %1$s for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- settings: everyone reads, only admins write.
drop policy if exists settings_read on settings;
create policy settings_read on settings for select to authenticated using (true);
drop policy if exists settings_write on settings;
create policy settings_write on settings for update to authenticated using (is_admin()) with check (is_admin());

-- ============================================================================
-- After creating your first user, make yourself admin:
--   update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
-- ============================================================================
