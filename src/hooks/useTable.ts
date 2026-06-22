import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

interface Options {
  orderBy?: string
  ascending?: boolean
}

export function useTable<T extends { id: string }>(table: string, opts: Options = {}) {
  const [rows, setRows] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    let q = supabase.from(table).select('*')
    if (opts.orderBy) q = q.order(opts.orderBy, { ascending: opts.ascending ?? false })
    const { data, error } = await q
    if (error) setError(error.message)
    else {
      setRows((data ?? []) as T[])
      setError(null)
    }
    setLoading(false)
  }, [table, opts.orderBy, opts.ascending])

  useEffect(() => {
    load()
  }, [load])

  const insert = async (payload: Partial<T>) => {
    const { error } = await supabase.from(table).insert(payload as never)
    if (error) throw error
    await load()
  }

  const update = async (id: string, payload: Partial<T>) => {
    const { error } = await supabase.from(table).update(payload as never).eq('id', id)
    if (error) throw error
    await load()
  }

  const remove = async (id: string) => {
    const { error } = await supabase.from(table).delete().eq('id', id)
    if (error) throw error
    await load()
  }

  return { rows, loading, error, load, insert, update, remove }
}
