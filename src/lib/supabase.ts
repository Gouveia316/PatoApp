import { createClient } from '@supabase/supabase-js'

// The URL and publishable key are public by design (data is protected by RLS in schema.sql).
// Env vars override them, e.g. for a different Supabase project.
const DEFAULT_URL = 'https://bmwtybjwkmhkvnrccnie.supabase.co'
const DEFAULT_KEY = 'sb_publishable_Ul7ZMVh8GjNn5azvFG_3Xg_gdgyNCKA'

// Only trust env values that look right (a mistyped Vercel variable once broke login).
const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim().replace(/\/rest\/v1\/?$/, '').replace(/\/$/, '')
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim()
const url = envUrl && /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(envUrl) ? envUrl : DEFAULT_URL
const anon = envKey && /^(sb_publishable_|eyJ)/.test(envKey) ? envKey : DEFAULT_KEY

export const isConfigured = Boolean(url && anon)

export const supabase = createClient(url || 'http://localhost', anon || 'missing', {
  auth: { persistSession: true, autoRefreshToken: true },
})

/** Turn a Supabase/Postgres error into a friendly sentence. */
export function errorText(e: unknown): string {
  if (!e) return 'Something went wrong'
  if (typeof e === 'string') return e
  const m = (e as { message?: string }).message
  return m || 'Something went wrong'
}
