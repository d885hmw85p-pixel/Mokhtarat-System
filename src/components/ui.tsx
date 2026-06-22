import type { ReactNode } from 'react'

export function Field({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  )
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`input ${props.className ?? ''}`} />
}

export function NumberInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="number" step="0.01" {...props} className={`input ${props.className ?? ''}`} />
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`input ${props.className ?? ''}`} />
}

export function Select({
  options,
  placeholder,
  ...props
}: {
  options: { value: string; label: string }[]
  placeholder?: string
} & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select {...props} className={`input ${props.className ?? ''}`}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    listed: 'bg-emerald-100 text-emerald-700',
    reserved: 'bg-amber-100 text-amber-700',
    preparation: 'bg-sky-100 text-sky-700',
    transit: 'bg-violet-100 text-violet-700',
    sold: 'bg-slate-200 text-slate-700',
    discarded: 'bg-rose-100 text-rose-700',
  }
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium capitalize ${
        colors[status] ?? 'bg-slate-100 text-slate-600'
      }`}
    >
      {status}
    </span>
  )
}

export function enumOptions<T extends string>(
  values: readonly T[],
  labels?: Record<T, string>,
) {
  return values.map((v) => ({ value: v, label: labels ? labels[v] : v }))
}

export function listOptions(values: string[]) {
  return values.map((v) => ({ value: v, label: v }))
}
