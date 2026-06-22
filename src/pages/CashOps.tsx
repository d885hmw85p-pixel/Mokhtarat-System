import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTable } from '../hooks/useTable'
import { type CashOp, CASH_OP_TYPES, CASH_OP_LABELS } from '../lib/types'
import { money, today } from '../lib/format'
import { Field, TextInput, NumberInput, Select, enumOptions } from '../components/ui'

export default function CashOps() {
  const { rows, insert, remove, error } = useTable<CashOp>('cash_ops', { orderBy: 'date' })
  const [form, setForm] = useState<Partial<CashOp>>({ date: today(), type: 'wallet_withdrawal' })
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await insert({
        date: form.date || today(),
        type: form.type ?? 'wallet_withdrawal',
        amount: Number(form.amount ?? 0),
        note: form.note || null,
        related_order_id: form.related_order_id || null,
      })
      setForm({ date: today(), type: 'wallet_withdrawal' })
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Field label="Date">
            <TextInput type="date" value={form.date ?? ''} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="Type">
            <Select options={enumOptions(CASH_OP_TYPES, CASH_OP_LABELS)} value={form.type ?? ''} onChange={(e) => setForm({ ...form, type: e.target.value as CashOp['type'] })} />
          </Field>
          <Field label="Amount">
            <NumberInput value={form.amount ?? ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
          </Field>
          <Field label="Related order ID">
            <TextInput value={form.related_order_id ?? ''} onChange={(e) => setForm({ ...form, related_order_id: e.target.value })} />
          </Field>
          <Field label="Note">
            <TextInput value={form.note ?? ''} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </Field>
          <div className="md:col-span-5">
            <button className="btn-primary" disabled={busy}>Add movement</button>
          </div>
        </form>
      </div>

      {error && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Date</th>
              <th className="th">Type</th>
              <th className="th text-right">Amount</th>
              <th className="th">Order ID</th>
              <th className="th">Note</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="td">{r.date}</td>
                <td className="td">{CASH_OP_LABELS[r.type]}</td>
                <td className="td text-right tabular-nums">{money(r.amount)}</td>
                <td className="td">{r.related_order_id}</td>
                <td className="td">{r.note}</td>
                <td className="td text-right">
                  <button className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => { if (confirm('Delete movement?')) remove(r.id) }}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td className="td py-8 text-center text-slate-400" colSpan={6}>No cash movements yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
