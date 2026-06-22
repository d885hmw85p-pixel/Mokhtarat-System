import { useEffect, useState } from 'react'
import { useSettings } from '../hooks/useSettings'
import { useAuth } from '../context/AuthContext'

function ListEditor({
  title,
  hint,
  values,
  disabled,
  onSave,
}: {
  title: string
  hint: string
  values: string[]
  disabled: boolean
  onSave: (v: string[]) => void
}) {
  const [text, setText] = useState(values.join('\n'))
  useEffect(() => setText(values.join('\n')), [values])
  return (
    <div className="card space-y-2 p-4">
      <div className="font-semibold text-slate-800">{title}</div>
      <p className="text-xs text-slate-500">{hint}</p>
      <textarea
        className="input min-h-[120px] font-mono text-sm"
        value={text}
        disabled={disabled}
        onChange={(e) => setText(e.target.value)}
      />
      <button
        className="btn-primary"
        disabled={disabled}
        onClick={() => onSave(text.split('\n').map((s) => s.trim()).filter(Boolean))}
      >
        Save
      </button>
    </div>
  )
}

export default function SettingsPage() {
  const { settings, save } = useSettings()
  const { isAdmin } = useAuth()

  const doSave = (patch: Record<string, unknown>) => save(patch as never).catch((e) => alert(e.message))

  return (
    <div className="space-y-4">
      {!isAdmin && (
        <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
          You are signed in as staff. Settings are read-only. An admin can change them.
        </div>
      )}
      <div className="grid gap-4 md:grid-cols-3">
        <ListEditor
          title="Source options"
          hint="One per line. Used in the Inventory source dropdown."
          values={settings.source_options}
          disabled={!isAdmin}
          onSave={(v) => doSave({ source_options: v })}
        />
        <ListEditor
          title="Platform options"
          hint="One per line. Used in the Sales platform dropdown."
          values={settings.platform_options}
          disabled={!isAdmin}
          onSave={(v) => doSave({ platform_options: v })}
        />
        <ListEditor
          title="Category options"
          hint="One per line. Used in the Inventory category dropdown."
          values={settings.category_options}
          disabled={!isAdmin}
          onSave={(v) => doSave({ category_options: v })}
        />
      </div>

      <div className="card space-y-2 p-4 text-sm text-slate-600">
        <div className="font-semibold text-slate-800">Roles</div>
        <p>
          New users are <strong>staff</strong> by default. To promote someone to admin, run this in
          the Supabase SQL editor:
        </p>
        <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
{`update profiles set role = 'admin'
where id = (select id from auth.users where email = 'person@example.com');`}
        </pre>
      </div>
    </div>
  )
}
