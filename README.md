# Mokhtarat System

A cross-platform (iOS / Android / Windows) Progressive Web App to run a thrift store:
inventory, processing costs, expenses, sales, cash operations, and a financial dashboard.
Built with React + Vite + TypeScript + Tailwind, backed by Supabase (Postgres + Auth).
Currency: **MAD**.

## Modules

- **Inventory** — full item records with status, condition, source, location, prep step and
  auto-computed total cost. A priority single view shows code · brand · category · status ·
  total cost · size · color, sorted listed → reserved → preparation → transit → sold → discarded.
- **Processing** — per-item variable costs; each one auto-adds to that item's variable cost.
- **Expenses** — general business expenses.
- **Sales** — total cost auto-pulled from inventory; profit and margin auto-calculated.
- **Cash ops** — wallet/bank/cashout movements.
- **Dashboard** — all KPIs with a time-frame filter (this month / last month / year / all-time /
  custom) and manual inputs (wallet available, cash buckets) at the top.

## One-time setup

### 1. Create a Supabase project
1. Go to [supabase.com](https://supabase.com) → New project (free tier is fine).
2. When it's ready, open **SQL Editor → New query**, paste the contents of
   [`supabase/schema.sql`](supabase/schema.sql), and click **Run**. This creates all tables,
   the auto-calculation triggers, and security policies.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.

### 2. Configure the app
```bash
cp .env.example .env
# edit .env and paste your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
```

### 3. Run it
```bash
npm install
npm run dev
```
Open the printed URL. Create your account (Sign up). Then make yourself **admin** — in the
Supabase SQL editor run:
```sql
update profiles set role = 'admin'
where id = (select id from auth.users where email = 'YOUR-EMAIL');
```
(Optional) In Supabase **Authentication → Providers → Email**, turn off "Confirm email" for the
fastest sign-in during setup.

### 4. Fill your dropdown lists
In the app go to **Settings** and add your **Source**, **Platform**, and **Category** options
(one per line).

## Install as an app
- **iOS (Safari):** Share → Add to Home Screen.
- **Android (Chrome):** menu → Install app / Add to Home Screen.
- **Windows (Chrome/Edge):** install icon in the address bar.

## Deploy (so it's available everywhere)
Deploy the repo to **Vercel** or **Netlify**:
1. Import the repo.
2. Build command `npm run build`, output directory `dist`.
3. Add env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.

## Multi-user
Everyone shares one company dataset. New accounts are **staff** (can manage inventory, sales,
processing, expenses). **Admins** can additionally edit financial settings and dashboard manual
inputs. Promote with the SQL snippet above.

## Key formulas
- `total cost = purchase price + variable cost`
- `profit = sold price − total cost − shipping loss`
- `margin % = profit ÷ sold price × 100`
- `expected shipping wallet = sales revenue − wallet withdrawals`
- `total cash capital = starting capital − stock cost − general expenses − sold items cost −`
  `discarded value + wallet withdrawals + deposits to bank − cashouts`
- `near liquid assets = total cash capital + shipping wallet available`
