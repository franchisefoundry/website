import type { createAdminClient } from '@/lib/supabase/admin'
import { slugify } from '@/lib/utils'

type Admin = ReturnType<typeof createAdminClient>

/**
 * Deletes a user's empty draft brands (no name, questionnaire or matches),
 * keeping `keepId`. The handle_new_user DB trigger auto-creates one of these
 * for every new franchisor login; when that login is attached to a brand an
 * admin already set up, the blank twin must go or the brand shows up twice.
 */
export async function removeBlankDraftBrands(admin: Admin, userId: string, keepId: string) {
  const { data: drafts } = await admin.from('franchisor_profiles')
    .select('id')
    .eq('user_id', userId).eq('status', 'draft').is('brand_name', null).neq('id', keepId)
  for (const d of drafts ?? []) {
    const [{ count: quiz }, { count: matches }] = await Promise.all([
      admin.from('franchisor_questionnaires').select('*', { count: 'exact', head: true }).eq('franchisor_id', d.id),
      admin.from('matches').select('*', { count: 'exact', head: true }).eq('franchisor_id', d.id),
    ])
    if (!quiz && !matches) await admin.from('franchisor_profiles').delete().eq('id', d.id)
  }
}

/**
 * Call after a brand is archived, unlinked or deleted. The owner keeps signing in
 * while they still have another live brand; otherwise their sign-in is blocked.
 * A restore or a new invite lifts the block.
 */
export async function settleLogin(admin: Admin, userId: string) {
  const { data, error } = await admin.from('franchisor_profiles').select('status, brand_name')
    .eq('user_id', userId).is('archived_at', null)
  if (error) throw new Error(error.message)
  // The unnamed draft every new login gets doesn't count as a brand
  if (data.some(b => b.brand_name || b.status !== 'draft')) return
  const { error: banError } = await admin.auth.admin.updateUserById(userId, { ban_duration: '876000h' })
  if (banError) throw new Error(banError.message)
}

/**
 * Whether the account is locked (see /admin/security). Check before lifting a
 * sign-in block: only an unlock on that page should let a locked person back in.
 */
export async function isLocked(admin: Admin, userId: string) {
  const { data, error } = await admin.from('account_locks').select('user_id').eq('user_id', userId).maybeSingle()
  if (error?.code === 'PGRST205' || error?.code === '42P01') return false // locks aren't switched on yet
  if (error) throw new Error(error.message)
  return !!data
}

export const LOCKED_MESSAGE = 'This account is locked. Unlock it on the Security page first.'

/** Finds a live (non-archived) brand whose name matches, ignoring case/punctuation. */
export async function findBrandByName(admin: Admin, name: string) {
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, '')
  if (!key) return null
  const { data } = await admin.from('franchisor_profiles').select('id, brand_name').is('archived_at', null).not('brand_name', 'is', null)
  return (data ?? []).find(b => (b.brand_name ?? '').toLowerCase().replace(/[^a-z0-9]/g, '') === key) ?? null
}

/** slugify(name), suffixed -2, -3… until it doesn't collide (slug is unique). */
export async function uniqueBrandSlug(admin: Admin, name: string) {
  const base = slugify(name) || 'brand'
  const { data } = await admin.from('franchisor_profiles').select('slug').like('slug', `${base}%`)
  const taken = new Set((data ?? []).map(r => r.slug))
  let slug = base
  for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`
  return slug
}
