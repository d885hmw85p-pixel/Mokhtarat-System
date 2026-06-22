import { useMemo, useState } from 'react'
import { Plus, ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react'
import { useTable } from '../hooks/useTable'
import { useSettings } from '../hooks/useSettings'
import {
  type InventoryItem,
  ITEM_STATUSES,
  CONDITIONS,
  LOCATIONS,
  PREP_STEPS,
  PREP_STEP_LABELS,
  STATUS_SORT,
} from '../lib/types'
import { money } from '../lib/format'
import { Field, TextInput, NumberInput, TextArea, Select, StatusBadge, enumOptions, listOptions } from '../components/ui'

type Draft = Partial<InventoryItem>

const EMPTY: Draft = { status: 'preparation' }

function clean(d: Draft): Draft {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(d)) {
    if (k === 'id' || k === 'variable_cost' || k === 'total_cost') continue
    out[k] = v === '' ? null : v
  }
  return out as Draft
}

function ItemForm({
  value,
  onChange,
  sources,
  categories,
}: {
  value: Draft
  onChange: (d: Draft) => void
  sources: string[]
  categories: string[]
}) {
  const set = (k: keyof InventoryItem, v: unknown) => onChange({ ...value, [k]: v })
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      <Field label="Item code *">
        <TextInput value={value.item_code ?? ''} onChange={(e) => set('item_code', e.target.value)} required />
      </Field>
      <Field label="Brand">
        <TextInput value={value.brand ?? ''} onChange={(e) => set('brand', e.target.value)} />
      </Field>
      <Field label="Category">
        {categories.length ? (
          <Select placeholder="—" options={listOptions(categories)} value={value.category ?? ''} onChange={(e) => set('category', e.target.value)} />
        ) : (
          <TextInput value={value.category ?? ''} onChange={(e) => set('category', e.target.value)} />
        )}
      </Field>
      <Field label="Status">
        <Select options={enumOptions(ITEM_STATUSES)} value={value.status ?? 'preparation'} onChange={(e) => set('status', e.target.value)} />
      </Field>
      <Field label="Purchase price">
        <NumberInput value={value.purchase_price ?? ''} onChange={(e) => set('purchase_price', e.target.value === '' ? '' : Number(e.target.value))} />
      </Field>
      <Field label="Listing price">
        <NumberInput value={value.listing_price ?? ''} onChange={(e) => set('listing_price', e.target.value === '' ? '' : Number(e.target.value))} />
      </Field>
      <Field label="Size">
        <TextInput value={value.size ?? ''} onChange={(e) => set('size', e.target.value)} />
      </Field>
      <Field label="Color">
        <TextInput value={value.color ?? ''} onChange={(e) => set('color', e.target.value)} />
      </Field>
      <Field label="Condition">
        <Select placeholder="—" options={enumOptions(CONDITIONS)} value={value.condition ?? ''} onChange={(e) => set('condition', e.target.value)} />
      </Field>
      <Field label="Source">
        {sources.length ? (
          <Select placeholder="—" options={listOptions(sources)} value={value.source ?? ''} onChange={(e) => set('source', e.target.value)} />
        ) : (
          <TextInput value={value.source ?? ''} onChange={(e) => set('source', e.target.value)} />
        )}
      </Field>
      <Field label="Location">
        <Select placeholder="—" options={enumOptions(LOCATIONS)} value={value.location ?? ''} onChange={(e) => set('location', e.target.value)} />
      </Field>
      <Field label="Prep step">
        <Select placeholder="—" options={enumOptions(PREP_STEPS, PREP_STEP_LABELS)} value={value.prep_step ?? ''} onChange={(e) => set('prep_step', e.target.value)} />
      </Field>
      <Field label="Purchase date">
        <TextInput type="date" value={value.purchase_date ?? ''} onChange={(e) => set('purchase_date', e.target.value)} />
      </Field>
      <div className="col-span-2 md:col-span-4">
        <Field label="Notes">
          <TextArea rows={2} value={value.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </div>
    </div>
  )
}

export default function Inventory() {
  const { rows, insert, update, remove, error } = useTable<InventoryItem>('inventory')
  const { settings } = useSettings()
  const [showAdd, setShowAdd] = useState(false)
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [editing, setEditing] = useState<InventoryItem | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [busy, setBusy] = useState(false)

  const sorted = useMemo(() => {
    return [...rows]
      .filter((r) =>
        statusFilter ? r.status === statusFilter : true,
      )
      .filter((r) => {
        if (!search) return true
        const q = search.toLowerCase()
        return [r.item_code, r.brand, r.category, r.color, r.size]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      })
      .sort((a, b) => {
        const d = STATUS_SORT[a.status] - STATUS_SORT[b.status]
        return d !== 0 ? d : a.item_code.localeCompare(b.item_code)
      })
  }, [rows, search, statusFilter])

  const submitAdd = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      await insert(clean(draft))
      setDraft(EMPTY)
      setShowAdd(false)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setBusy(false)
    }
  }

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editing) return
    setBusy(true)
    try {
      await update(editing.id, clean(editing))
      setEditing(null)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Update failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Top insert bar */}
      <div className="card">
        <button
          className="flex w-full items-center justify-between px-4 py-3 text-left font-semibold text-slate-800"
          onClick={() => setShowAdd((s) => !s)}
        >
          <span className="flex items-center gap-2">
            <Plus size={18} /> Add item
          </span>
          {showAdd ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {showAdd && (
          <form onSubmit={submitAdd} className="space-y-3 border-t border-slate-100 p-4">
            <ItemForm value={draft} onChange={setDraft} sources={settings.source_options} categories={settings.category_options} />
            <div className="flex gap-2">
              <button className="btn-primary" disabled={busy}>Save item</button>
              <button type="button" className="btn-ghost" onClick={() => { setDraft(EMPTY); setShowAdd(false) }}>Cancel</button>
            </div>
          </form>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <TextInput placeholder="Search code, brand, category…" value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs" />
        <Select placeholder="All statuses" options={enumOptions(ITEM_STATUSES)} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="max-w-[180px]" />
        <span className="ml-auto text-sm text-slate-500">{sorted.length} items</span>
      </div>

      {error && <div className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

      {/* Priority view table */}
      <div className="card overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-100">
          <thead className="bg-slate-50">
            <tr>
              <th className="th">Code</th>
              <th className="th">Brand</th>
              <th className="th">Category</th>
              <th className="th">Status</th>
              <th className="th text-right">Total cost</th>
              <th className="th">Size</th>
              <th className="th">Color</th>
              <th className="th"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {sorted.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50">
                <td className="td font-medium text-slate-900">{r.item_code}</td>
                <td className="td">{r.brand}</td>
                <td className="td">{r.category}</td>
                <td className="td"><StatusBadge status={r.status} /></td>
                <td className="td text-right tabular-nums">{money(r.total_cost)}</td>
                <td className="td">{r.size}</td>
                <td className="td">{r.color}</td>
                <td className="td">
                  <div className="flex justify-end gap-1">
                    <button className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-brand-600" onClick={() => setEditing(r)}>
                      <Pencil size={16} />
                    </button>
                    <button
                      className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      onClick={() => { if (confirm(`Delete ${r.item_code}?`)) remove(r.id) }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!sorted.length && (
              <tr><td className="td py-8 text-center text-slate-400" colSpan={8}>No items yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Edit drawer */}
      {editing && (
        <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-black/40 p-4">
          <form onSubmit={submitEdit} className="card my-8 w-full max-w-3xl space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-800">Edit {editing.item_code}</h2>
              <div className="text-sm text-slate-500">
                Variable cost {money(editing.variable_cost)} · Total {money(editing.total_cost)}
              </div>
            </div>
            <ItemForm value={editing} onChange={(d) => setEditing({ ...editing, ...d } as InventoryItem)} sources={settings.source_options} categories={settings.category_options} />
            <div className="flex gap-2">
              <button className="btn-primary" disabled={busy}>Save changes</button>
              <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
