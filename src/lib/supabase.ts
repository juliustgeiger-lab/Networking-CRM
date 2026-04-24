import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL || ''
const key = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

const valid =
  url.startsWith('https://') &&
  (key.startsWith('sb_publishable_') || (key.startsWith('eyJ') && key.length > 100))

export const supabase = valid ? createClient(url, key) : null
export const isSupabaseConfigured = valid
