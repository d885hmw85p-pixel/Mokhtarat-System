import {
  type InventoryItem,
  type GeneralExpense,
  type Sale,
  type CashOp,
  type Settings,
  type ItemStatus,
  STOCK_STATUSES,
} from './types'
import { num } from './format'

export interface DateRange {
  from: string | null // inclusive YYYY-MM-DD, null = no lower bound
  to: string | null // inclusive YYYY-MM-DD, null = no upper bound
}

export const ALL_TIME: DateRange = { from: null, to: null }

export function inRange(date: string | null | undefined, r: DateRange): boolean {
  if (!date) return r.from === null && r.to === null ? true : false
  if (r.from && date < r.from) return false
  if (r.to && date > r.to) return false
  return true
}

export function monthRange(year: number, month0: number): DateRange {
  const from = new Date(Date.UTC(year, month0, 1)).toISOString().slice(0, 10)
  const to = new Date(Date.UTC(year, month0 + 1, 0)).toISOString().slice(0, 10)
  return { from, to }
}

export interface DashboardData {
  inventory: InventoryItem[]
  expenses: GeneralExpense[]
  sales: Sale[]
  cashOps: CashOp[]
  settings: Settings
}

export interface DashboardMetrics {
  totalItems: number
  listedItems: number
  reservedItems: number
  preparationItems: number
  transitItems: number
  totalStockCost: number
  totalItemsSold: number
  totalSalesRevenue: number
  totalSalesProfit: number
  averageMargin: number
  totalGeneralExpenses: number
  totalDiscardedValue: number
  soldItemsTotalCost: number
  walletWithdrawalTotal: number
  depositToBankTotal: number
  cashoutTotal: number
  shippingWalletAvailable: number
  expectedShippingWallet: number
  shippingWalletInPrep: number
  totalCashCapital: number
  nearLiquidAssets: number
  bucketSourcing: number
  bucketPackaging: number
  bucketAds: number
  bucketsTotal: number
}

function countStatus(items: InventoryItem[], status: ItemStatus): number {
  return items.filter((i) => i.status === status).length
}

export function computeDashboard(data: DashboardData, range: DateRange): DashboardMetrics {
  const { settings } = data

  // Inventory is filtered by purchase_date so monthly views reflect that period's stock.
  const inv = data.inventory.filter((i) => inRange(i.purchase_date, range))
  const expenses = data.expenses.filter((e) => inRange(e.date, range))
  const sales = data.sales.filter((s) => inRange(s.date_sold, range))
  const cashOps = data.cashOps.filter((c) => inRange(c.date, range))

  const listedItems = countStatus(inv, 'listed')
  const reservedItems = countStatus(inv, 'reserved')
  const preparationItems = countStatus(inv, 'preparation')
  const transitItems = countStatus(inv, 'transit')
  const totalItems = listedItems + reservedItems + preparationItems + transitItems

  const totalStockCost = inv
    .filter((i) => STOCK_STATUSES.includes(i.status))
    .reduce((s, i) => s + num(i.total_cost), 0)

  const totalDiscardedValue = inv
    .filter((i) => i.status === 'discarded')
    .reduce((s, i) => s + num(i.total_cost), 0)

  const totalItemsSold = sales.length
  const totalSalesRevenue = sales.reduce((s, x) => s + num(x.sold_price), 0)
  const totalSalesProfit = sales.reduce((s, x) => s + num(x.profit), 0)
  const soldItemsTotalCost = sales.reduce((s, x) => s + num(x.total_cost), 0)
  const averageMargin = sales.length
    ? sales.reduce((s, x) => s + num(x.margin_pct), 0) / sales.length
    : 0

  const totalGeneralExpenses = expenses.reduce((s, e) => s + num(e.amount), 0)

  const sumType = (t: CashOp['type']) =>
    cashOps.filter((c) => c.type === t).reduce((s, c) => s + num(c.amount), 0)
  const walletWithdrawalTotal = sumType('wallet_withdrawal')
  const depositToBankTotal = sumType('deposit_to_bank')
  const cashoutTotal = sumType('cashout')

  const shippingWalletAvailable = num(settings.shipping_wallet_available)
  const expectedShippingWallet = totalSalesRevenue - walletWithdrawalTotal
  const shippingWalletInPrep = expectedShippingWallet - shippingWalletAvailable

  const totalCashCapital =
    num(settings.starting_capital) -
    totalStockCost -
    totalGeneralExpenses -
    soldItemsTotalCost -
    totalDiscardedValue +
    walletWithdrawalTotal +
    depositToBankTotal -
    cashoutTotal

  const nearLiquidAssets = totalCashCapital + shippingWalletAvailable

  const bucketSourcing = num(settings.bucket_sourcing)
  const bucketPackaging = num(settings.bucket_packaging)
  const bucketAds = num(settings.bucket_ads)

  return {
    totalItems,
    listedItems,
    reservedItems,
    preparationItems,
    transitItems,
    totalStockCost,
    totalItemsSold,
    totalSalesRevenue,
    totalSalesProfit,
    averageMargin,
    totalGeneralExpenses,
    totalDiscardedValue,
    soldItemsTotalCost,
    walletWithdrawalTotal,
    depositToBankTotal,
    cashoutTotal,
    shippingWalletAvailable,
    expectedShippingWallet,
    shippingWalletInPrep,
    totalCashCapital,
    nearLiquidAssets,
    bucketSourcing,
    bucketPackaging,
    bucketAds,
    bucketsTotal: bucketSourcing + bucketPackaging + bucketAds,
  }
}
