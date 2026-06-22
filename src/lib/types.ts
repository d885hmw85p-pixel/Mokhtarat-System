export const ITEM_STATUSES = [
  'listed',
  'reserved',
  'preparation',
  'transit',
  'sold',
  'discarded',
] as const
export type ItemStatus = (typeof ITEM_STATUSES)[number]

// Display sort order requested: listed -> reserved -> preparation -> transit -> sold -> discarded
export const STATUS_SORT: Record<ItemStatus, number> = {
  listed: 0,
  reserved: 1,
  preparation: 2,
  transit: 3,
  sold: 4,
  discarded: 5,
}

// Statuses that count as live stock (not sold, not discarded).
export const STOCK_STATUSES: ItemStatus[] = ['listed', 'reserved', 'preparation', 'transit']

export const CONDITIONS = ['S', 'A', 'B', 'C', 'D'] as const
export type Condition = (typeof CONDITIONS)[number]

export const LOCATIONS = ['A', 'B'] as const
export type Location = (typeof LOCATIONS)[number]

export const PREP_STEPS = ['raw', 'cleaned', 'shot', 'to_be_treated'] as const
export type PrepStep = (typeof PREP_STEPS)[number]
export const PREP_STEP_LABELS: Record<PrepStep, string> = {
  raw: 'Raw',
  cleaned: 'Cleaned',
  shot: 'Shot',
  to_be_treated: 'To be treated',
}

export const CASH_OP_TYPES = ['wallet_withdrawal', 'deposit_to_bank', 'cashout'] as const
export type CashOpType = (typeof CASH_OP_TYPES)[number]
export const CASH_OP_LABELS: Record<CashOpType, string> = {
  wallet_withdrawal: 'Wallet withdrawal',
  deposit_to_bank: 'Deposit to bank',
  cashout: 'Cashout',
}

export interface InventoryItem {
  id: string
  item_code: string
  category: string | null
  brand: string | null
  status: ItemStatus
  purchase_price: number
  variable_cost: number
  total_cost: number
  size: string | null
  color: string | null
  condition: Condition | null
  source: string | null
  listing_price: number | null
  purchase_date: string | null
  location: Location | null
  prep_step: PrepStep | null
  notes: string | null
}

export interface ProcessingCost {
  id: string
  item_code: string
  process_type: string | null
  cost: number
  notes: string | null
  created_at: string
}

export interface GeneralExpense {
  id: string
  expense_code: string | null
  date: string
  category: string | null
  description: string | null
  amount: number
}

export interface Sale {
  id: string
  item_code: string
  date_sold: string
  sold_price: number
  platform: string | null
  buyer_id: string | null
  notes: string | null
  shipping_loss: number
  total_cost: number
  profit: number
  margin_pct: number
}

export interface CashOp {
  id: string
  date: string
  type: CashOpType
  amount: number
  note: string | null
  related_order_id: string | null
}

export interface Settings {
  id: number
  starting_capital: number
  shipping_wallet_available: number
  bucket_sourcing: number
  bucket_packaging: number
  bucket_ads: number
  source_options: string[]
  platform_options: string[]
  category_options: string[]
}
