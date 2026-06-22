import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && anonKey)

// A harmless fallback keeps the app from crashing before .env is filled in;
// the UI shows a setup screen when not configured.
export const supabase = createClient(
  url ?? 'https://placeholder.supabase.co',
  anonKey ?? 'placeholder-anon-key',
)

export const STARTING_CAPITAL_FALLBACK = Number(
  import.meta.env.VITE_STARTING_CAPITAL ?? 3943,
)
