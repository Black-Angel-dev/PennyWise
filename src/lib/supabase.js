import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const isSupabaseConfigured = Boolean(url && anonKey)

if (!isSupabaseConfigured) {
  // eslint-disable-next-line no-console
  console.warn(
    '[PennyWise] Missing VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY — running in unconfigured mode. ' +
    'Copy .env.example to .env, fill in your project keys, and restart `npm run dev`.'
  )
}

// IMPORTANT: createClient() throws synchronously if the URL is missing/invalid, which
// white-screens the entire app before React even mounts. Falling back to a harmless
// placeholder means the UI still renders (with a setup banner) when .env isn't set yet.
export const supabase = createClient(
  url || 'https://placeholder.supabase.co',
  anonKey || 'placeholder-anon-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
)
