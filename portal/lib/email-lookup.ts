import type { createAdminClient } from '@/lib/supabase/admin'

type Admin = ReturnType<typeof createAdminClient>
type Table = 'profiles' | 'leads' | 'invites' | 'introducer_leads' | 'foundry_contacts'

/** A plain email address. Refuses anything that a database search would read as a pattern. */
export const isPlainEmail = (email: unknown): email is string =>
  typeof email === 'string' && /^[A-Za-z0-9.!#$&'+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/.test(email)

/**
 * Ids of the rows with exactly this email, ignoring capitals.
 *
 * The database search only narrows things down. The comparison here decides, so
 * an address can never match anyone else's.
 */
export async function idsByEmail(admin: Admin, table: Table, email: string): Promise<string[]> {
  const wanted = email.trim().toLowerCase()
  if (!isPlainEmail(wanted)) return []
  const { data, error } = await admin.from(table).select('id, email').ilike('email', wanted.replace(/[\\%_]/g, '\\$&'))
  if (error) throw new Error(`${table} by email: ${error.message}`)
  return (data ?? []).filter(row => row.email?.trim().toLowerCase() === wanted).map(row => row.id)
}
