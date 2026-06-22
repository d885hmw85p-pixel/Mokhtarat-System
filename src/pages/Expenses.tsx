import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTable } from '../hooks/useTable'
import type { GeneralExpense } from '../lib/types'
import { money, today } from '../lib/format'
import { Field, TextInput, NumberInput } from '../components/ui'

export default function Expenses() {
  const { rows, insert, remove, error } = useTable<GeneralExpense>('general_expenses', { orderBy: 'date' })
  const [form, setForm] = useState<Partial<GeneralExpense>>({ date: today() })
  const [busy, setBusy] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await insert({
        expense_code: form.expense_code || null,
        date: form.date || today(),
        category: form.category || null,
        description: form.description || null,
        amount: Number(form.amount ?? 0),
      })
      setForm({ date: today() })
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="card p-4">
        <form onSubmit={submit} className="grid grid-cols-2 gap-3 md:grid-cols-6">
          <Field label="Expense code">
            <TextInput value={form.expense_code ?? ''} onChange={(e) => setForm({ ...form, expense_code: e.target.value })} />
          </Field>
          <Field label="Date">
            <TextInput type="date" value={form.date ?? ''} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </Field>
          <Field label="Category">
            <TextInput value={form.category ?? ''} onChange={(e) => setForm({ ...form, category: e.target.value })} />
          </Field>
          <div className="col-span-2">
            <Field label="Description">
              <TextInput value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <Field label="Amount">
            <NumberInput value={form.amount ?? ''} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
          </Field>
          <div className="md:col-span-6">
            <button className="btn-primary" disabled={busy}>Add expense</button>
          </div>
        </form>
      </div>

      {error && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Code</th>
              <th className="th">Date</th>
              <th className="th">Category</th>
              <th className="th">Description</th>
              <th className="th text-right">Amount</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="td">{r.expense_code}</td>
                <td className="td">{r.date}</td>
                <td className="td">{r.category}</td>
                <td className="td">{r.description}</td>
                <td className="td text-right tabular-nums">{money(r.amount)}</td>
                <td className="td text-right">
                  <button className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600" onClick={() => { if (confirm('Delete expense?')) remove(r.id) }}>
                    <Trash2 size={16} />
                  </button>
                </td>
              </tr>
            ))}
            {!rows.length && <tr><td className="td py-8 text-center text-slate-400" colSpan={6}>No expenses yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  )
}
