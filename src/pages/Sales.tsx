import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTable } from '../hooks/useTable'
import { useSettings } from '../hooks/useSettings'
import type { Sale, InventoryItem } from '../lib/types'
import { money, pct, today } from '../lib/format'
import { Field, TextInput, NumberInput, Select, listOptions } from '../components/ui'

export default function Sales() {
  const { rows, insert, remove, error } = useTable<Sale>('sales', { orderBy: 'date_sold' })
  const { rows: items } = useTable<InventoryItem>('inventory')
  const { settings } = useSettings()
  const [form, setForm] = useState<Partial<Sale>>({ date_sold: today() })
  const [busy, setBusy] = useState(false)

  // Items not yet sold are the candidates for a new sale.
  const codes = useMemo(
    () => items.filter((i) => i.status !== 'sold').map((i) => i.item_code).sort(),
    [items],
  )
  const selectedCost = useMemo(
    () => items.find((i) => i.item_code === form.item_code)?.total_cost ?? 0,
    [items, form.item_code],
  )

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.item_code) return alert('Pick an item code')
    setBusy(true)
    try {
      await insert({
        item_code: form.item_code,
        date_sold: form.date_sold || today(),
        sold_price: Number(form.sold_price ?? 0),
        platform: form.platform || null,
        buyer_id: form.buyer_id || null,
        shipping_loss: Number(form.shipping_loss ?? 0),
        notes: form.notes || null,
      })
      setForm({ date_sold: today() })
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Field label="Item code *">
            <Select placeholder="Select…" options={listOptions(codes)} value={form.item_code ?? ''} onChange={(e) => setForm({ ...form, item_code: e.target.value })} />
          </Field>
          <Field label="Date sold">
            <TextInput type="date" value={form.date_sold ?? ''} onChange={(e) => setForm({ ...form, date_sold: e.target.value })} />
          </Field>
          <Field label="Sold price">
            <NumberInput value={form.sold_price ?? ''} onChange={(e) => setForm({ ...form, sold_price: Number(e.target.value) })} />
          </Field>
          <Field label="Platform">
            {settings.platform_options.length ? (
              <Select placeholder="—" options={listOptions(settings.platform_options)} value={form.platform ?? ''} onChange={(e) => setForm({ ...form, platform: e.target.value })} />
            ) : (
              <TextInput value={form.platform ?? ''} onChange={(e) => setForm({ ...form, platform: e.target.value })} />
            )}
          </Field>
          <Field label="Buyer ID">
            <TextInput value={form.buyer_id ?? ''} onChange={(e) => setForm({ ...form, buyer_id: e.target.value })} />
          </Field>
          <Field label="Shipping loss">
            <NumberInput value={form.shipping_loss ?? ''} onChange={(e) => setForm({ ...form, shipping_loss: Number(e.target.value) })} />
          </Field>
          <Field label="Total cost (auto)">
            <TextInput value={money(selectedCost)} disabled />
          </Field>
          <Field label="Notes">
            <TextInput value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="md:col-span-4">
            <button className="btn-primary" disabled={busy}>Record sale</button>
          </div>
        </form>
      </div>

      {error && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Item code</th>
              <th className="th">Date</th>
              <th className="th text-right">Sold price</th>
              <th className="th">Platform</th>
              <th className="th">Buyer</th>
              <th className="th text-right">Total cost</th>
              <th className="th text-right">Ship loss</th>
              <th className="th text-right">Profit</th>
              <th className="th text-right">Margin</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-900">{r.item_code}</td>
                <td className="td">{r.date_sold}</td>
                <td className="td text-right tabular-nums">{money(r.sold_price)}</td>
                <td className="td">{r.platform}</td>
                <td className="td">{r.buyer_id}</td>
                <td className="td text-right tabular-nums">{money(r.total_cost)}</td>
                <td className="td text-right tabular-nums">{money(r.shipping_loss)}</td>
                <td className={`td text-right tabular-nums font-medium ${r.profit >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>{money(r.profit)}</td>
                <td className="td text-right tabular-nums">{pct(r.margin_pct)}</td>
                <td className="td text-right">
                  <button className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => { if (confirm('Delete sale?')) remove(r.id) }}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td className="td py-8 text-center text-slate-400" colSpan={10}>No sales yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
