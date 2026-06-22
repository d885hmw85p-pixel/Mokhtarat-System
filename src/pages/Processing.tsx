import { useMemo, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTable } from '../hooks/useTable'
import type { ProcessingCost, InventoryItem } from '../lib/types'
import { money } from '../lib/format'
import { Field, TextInput, NumberInput, Select, listOptions } from '../components/ui'

export default function Processing() {
  const { rows, insert, remove, error } = useTable<ProcessingCost>('processing_costs', { orderBy: 'created_at' })
  const { rows: items } = useTable<InventoryItem>('inventory')
  const [form, setForm] = useState<Partial<ProcessingCost>>({})
  const [busy, setBusy] = useState(false)

  const codes = useMemo(() => items.map((i) => i.item_code).sort(), [items])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.item_code) return alert('Pick an item code')
    setBusy(true)
    try {
      await insert({
        item_code: form.item_code,
        process_type: form.process_type || null,
        cost: Number(form.cost ?? 0),
        notes: form.notes || null,
      })
      setForm({})
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <p className="mb-3 text-sm text-slate-500">
          Each processing cost is automatically added to the item's variable cost in Inventory.
        </p>
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Field label="Item code *">
            <Select placeholder="Select…" options={listOptions(codes)} value={form.item_code ?? ''} onChange={(e) => setForm({ ...form, item_code: e.target.value })} />
          </Field>
          <Field label="Process type">
            <TextInput value={form.process_type ?? ''} onChange={(e) => setForm({ ...form, process_type: e.target.value })} placeholder="cleaning, repair…" />
          </Field>
          <Field label="Cost">
            <NumberInput value={form.cost ?? ''} onChange={(e) => setForm({ ...form, cost: Number(e.target.value) })} />
          </Field>
          <Field label="Notes">
            <TextInput value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex items-end">
            <button className="btn-primary w-full" disabled={busy}>Add cost</button>
          </div>
        </form>
      </div>

      {error && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Item code</th>
              <th className="th">Process type</th>
              <th className="th text-right">Cost</th>
              <th className="th">Notes</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-900">{r.item_code}</td>
                <td className="td">{r.process_type}</td>
                <td className="td text-right tabular-nums">{money(r.cost)}</td>
                <td className="td">{r.notes}</td>
                <td className="td text-right">
                  <button className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => { if (confirm('Delete this cost?')) remove(r.id) }}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td className="td py-8 text-center text-slate-400" colSpan={5}>No processing costs yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
