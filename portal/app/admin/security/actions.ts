'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { idsByEmail } from '@/lib/email-lookup'
import { sendAlarms } from '@/lib/security/alarms'

export type Result = { ok: true; message: string } | { ok: false; message: string }

async function requireAdmin(): Promise<string> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorised')
  const { data: caller } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (caller?.role !== 'admin') throw new Error('Forbidden')
  return user.id
}

async function done(message: string): Promise<Result> {
  // The change has already happened, so an email problem mustn't make it look as if it hasn't.
  await sendAlarms().catch(err => console.error('[security] alarms not sent:', err))
  revalidatePath('/admin/security')
  return { ok: true, message }
}

const failed = (what: string, error: { message: string }): Result => {
  console.error(`[security] ${what}:`, error.message)
  return { ok: false, message: 'That didn’t work. Nothing has changed.' }
}

export async function lockAccount(email: string): Promise<Result> {
  const me = await requireAdmin()
  const admin = createAdminClient()
  const [id] = await idsByEmail(admin, 'profiles', email)
  const { data: person } = id ? await admin.from('profiles').select('id, email').eq('id', id).single() : { data: null }
  if (!person) return { ok: false, message: 'No account uses that email.' }
  if (person.id === me) return { ok: false, message: 'You can’t lock your own account. Change your password instead, or ask the other admin to lock you out.' }
  const { data, error } = await admin.rpc('lock_account', { p_user: person.id, p_reason: 'Locked by an admin', p_by: me })
  if (error) return failed('lock', error)
  return data ? done(`${person.email} is locked and signed out.`) : { ok: false, message: 'That account is already locked.' }
}

export async function unlockAccount(userId: string): Promise<Result> {
  const me = await requireAdmin()
  const { error } = await createAdminClient().rpc('unlock_account', { p_user: userId, p_by: me })
  return error ? failed('unlock', error) : done('Unlocked. They can sign in again.')
}

export async function setPortalClosed(closed: boolean): Promise<Result> {
  const me = await requireAdmin()
  const { error } = await createAdminClient().rpc('set_portal_closed', { p_closed: closed, p_by: me })
  return error ? failed('close or open', error) : done(closed ? 'The portal is closed.' : 'The portal is open again.')
}
