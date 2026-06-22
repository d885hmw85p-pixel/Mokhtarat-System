import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Settings } from '../lib/types'

const DEFAULTS: Settings = {
  id: 1,
  starting_capital: 3943,
  shipping_wallet_available: 0,
  bucket_sourcing: 0,
  bucket_packaging: 0,
  bucket_ads: 0,
  source_options: [],
  platform_options: [],
  category_options: [],
}

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULTS)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const { data } = await supabase.from('settings').select('*').eq('id', 1).single()
    if (data) setSettings({ ...DEFAULTS, ...data })
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const save = async (patch: Partial<Settings>) => {
    const { error } = await supabase.from('settings').update(patch).eq('id', 1)
    if (error) throw error
    await load()
  }

  return { settings, loading, load, save }
}
