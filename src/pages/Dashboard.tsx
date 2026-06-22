import { useMemo, useState } from 'react'
import { useTable } from '../hooks/useTable'
import { useSettings } from '../hooks/useSettings'
import { useAuth } from '../context/AuthContext'
import type { InventoryItem, GeneralExpense, Sale, CashOp } from '../lib/types'
import { computeDashboard, monthRange, ALL_TIME, type DateRange } from '../lib/calc'
import { money, pct } from '../lib/format'
import { NumberInput } from '../components/ui'

type Period = 'month' | 'last_month' | 'year' | 'all' | 'custom'

function rangeFor(period: Period, custom: DateRange): DateRange {
  const now = new Date()
  switch (period) {
    case 'month':
      return monthRange(now.getUTCFullYear(), now.getUTCMonth())
    case 'last_month':
      return monthRange(now.getUTCFullYear(), now.getUTCMonth() - 1)
    case 'year':
      return {
        from: `${now.getUTCFullYear()}-01-01`,
        to: `${now.getUTCFullYear()}-12-31`,
      }
    case 'custom':
      return custom
    default:
      return ALL_TIME
  }
}

function Metric({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: 'pos' | 'neg' | 'muted'
}) {
  const color =
    tone === 'pos' ? 'text-emerald-600' : tone === 'neg' ? 'text-rose-600' : 'text-slate-900'
  return (
    <div className="card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{label}</div>
      <div className={`mt-1 text-xl font-bold tabular-nums ${color}`}>{value}</div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">{children}</div>
    </div>
  )
}

export default function Dashboard() {
  const { isAdmin } = useAuth()
  const { rows: inventory } = useTable<InventoryItem>('inventory')
  const { rows: expenses } = useTable<GeneralExpense>('general_expenses')
  const { rows: sales } = useTable<Sale>('sales')
  const { rows: cashOps } = useTable<CashOp>('cash_ops')
  const { settings, save } = useSettings()

  const [period, setPeriod] = useState<Period>('all')
  const [custom, setCustom] = useState<DateRange>({ from: null, to: null })

  const range = useMemo(() => rangeFor(period, custom), [period, custom])
  const m = useMemo(
    () => computeDashboard({ inventory, expenses, sales, cashOps, settings }, range),
    [inventory, expenses, sales, cashOps, settings, range],
  )

  const saveNum = (key: keyof typeof settings, v: number) => {
    if (!isAdmin) return
    save({ [key]: v } as never).catch((e) => alert(e.message))
  }

  const PERIODS: { k: Period; label: string }[] = [
    { k: 'month', label: 'This month' },
    { k: 'last_month', label: 'Last month' },
    { k: 'year', label: 'This year' },
    { k: 'all', label: 'All time' },
    { k: 'custom', label: 'Custom' },
  ]

  return (
    <div className="space-y-6">
      {/* Top controls + manual inputs (no scrolling needed) */}
      <div className="card space-y-4 p-4">
        <div className="flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.k}
              onClick={() => setPeriod(p.k)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium ${
                period === p.k ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {p.label}
            </button>
          ))}
          {period === 'custom' && (
            <div className="flex items-center gap-2">
              <input type="date" className="input max-w-[160px]" value={custom.from ?? ''} onChange={(e) => setCustom({ ...custom, from: e.target.value || null })} />
              <span className="text-slate-400">→</span>
              <input type="date" className="input max-w-[160px]" value={custom.to ?? ''} onChange={(e) => setCustom({ ...custom, to: e.target.value || null })} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <label className="block">
            <span className="label">Starting capital</span>
            <NumberInput defaultValue={settings.starting_capital} disabled={!isAdmin} onBlur={(e) => saveNum('starting_capital', Number(e.target.value))} />
          </label>
          <label className="block">
            <span className="label">Shipping wallet available</span>
            <NumberInput defaultValue={settings.shipping_wallet_available} disabled={!isAdmin} onBlur={(e) => saveNum('shipping_wallet_available', Number(e.target.value))} />
          </label>
          <label className="block">
            <span className="label">Bucket: sourcing</span>
            <NumberInput defaultValue={settings.bucket_sourcing} disabled={!isAdmin} onBlur={(e) => saveNum('bucket_sourcing', Number(e.target.value))} />
          </label>
          <label className="block">
            <span className="label">Bucket: packaging</span>
            <NumberInput defaultValue={settings.bucket_packaging} disabled={!isAdmin} onBlur={(e) => saveNum('bucket_packaging', Number(e.target.value))} />
          </label>
          <label className="block">
            <span className="label">Bucket: ads</span>
            <NumberInput defaultValue={settings.bucket_ads} disabled={!isAdmin} onBlur={(e) => saveNum('bucket_ads', Number(e.target.value))} />
          </label>
        </div>
        {!isAdmin && <p className="text-xs text-slate-400">Manual inputs are editable by admins only.</p>}
      </div>

      <Section title="Stock">
        <Metric label="Total items" value={String(m.totalItems)} />
        <Metric label="Listed" value={String(m.listedItems)} />
        <Metric label="Reserved" value={String(m.reservedItems)} />
        <Metric label="In preparation" value={String(m.preparationItems)} />
        <Metric label="In transit" value={String(m.transitItems)} />
        <Metric label="Total stock cost" value={money(m.totalStockCost)} />
        <Metric label="Discarded value" value={money(m.totalDiscardedValue)} tone="neg" />
      </Section>

      <Section title="Sales">
        <Metric label="Items sold" value={String(m.totalItemsSold)} />
        <Metric label="Sales revenue" value={money(m.totalSalesRevenue)} />
        <Metric label="Sales profit" value={money(m.totalSalesProfit)} tone={m.totalSalesProfit >= 0 ? 'pos' : 'neg'} />
        <Metric label="Average margin" value={pct(m.averageMargin)} />
        <Metric label="Sold items cost" value={money(m.soldItemsTotalCost)} tone="muted" />
        <Metric label="General expenses" value={money(m.totalGeneralExpenses)} tone="neg" />
      </Section>

      <Section title="Cash & wallet">
        <Metric label="Total cash capital" value={money(m.totalCashCapital)} tone={m.totalCashCapital >= 0 ? 'pos' : 'neg'} />
        <Metric label="Near liquid assets" value={money(m.nearLiquidAssets)} />
        <Metric label="Shipping wallet available" value={money(m.shippingWalletAvailable)} />
        <Metric label="Expected shipping wallet" value={money(m.expectedShippingWallet)} />
        <Metric label="Wallet in preparation" value={money(m.shippingWalletInPrep)} tone="muted" />
        <Metric label="Wallet withdrawals" value={money(m.walletWithdrawalTotal)} tone="muted" />
        <Metric label="Deposits to bank" value={money(m.depositToBankTotal)} tone="muted" />
        <Metric label="Cashouts" value={money(m.cashoutTotal)} tone="muted" />
      </Section>

      <Section title="Cash buckets">
        <Metric label="Sourcing" value={money(m.bucketSourcing)} />
        <Metric label="Packaging" value={money(m.bucketPackaging)} />
        <Metric label="Ads" value={money(m.bucketAds)} />
        <Metric label="Buckets total" value={money(m.bucketsTotal)} tone="muted" />
      </Section>
    </div>
  )
}
