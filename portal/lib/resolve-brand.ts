import { createClient } from '@/lib/supabase/server'
import { OWN_BRAND_COLUMNS } from '@/lib/supabase/own-columns'
import { createAdminClient } from '@/lib/supabase/admin'
import { cookies } from 'next/headers'
import type { FranchisorProfile } from '@/lib/supabase/types'

/**
 * Which of an owner's brands they're working on: the one picked in the sidebar,
 * or their earliest if nothing is picked or the pick isn't one of theirs.
 * Pass brands oldest first.
 */
export async function pickActiveBrand<T extends { id: string }>(brands: T[]): Promise<T | null> {
  const picked = (await cookies()).get('ff_active_brand_id')?.value
  return brands.find(b => b.id === picked) ?? brands[0] ?? null
}

/**
 * Resolves the "active brand" for the current viewer:
 *   • admin previewing → ff_preview_as (a specific brand id)
 *   • franchisor       → pickActiveBrand() from the brands on their login
 * Archived brands are left out. Every franchisor page should use this, so one
 * owner with several brands always sees the brand they picked.
 */
export async function resolveBrand(): Promise<{
  brandProfile: FranchisorProfile | null
  userId: string | null
  role: string | null
}> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { brandProfile: null, userId: null, role: null }

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const role = profile?.role ?? null

  let brandProfile: FranchisorProfile | null = null
  if (role === 'admin') {
    const previewAs = (await cookies()).get('ff_preview_as')?.value
    if (previewAs) {
      const { data } = await createAdminClient().from('franchisor_profiles').select('*').eq('id', previewAs).single()
      brandProfile = data as FranchisorProfile | null
    }
  } else if (role === 'franchisor') {
    // Own columns only: pages pass this to the browser
    const { data } = await createAdminClient().from('franchisor_profiles').select(OWN_BRAND_COLUMNS)
      .eq('user_id', user.id).is('archived_at', null).order('created_at', { ascending: true })
    brandProfile = await pickActiveBrand((data ?? []) as unknown as FranchisorProfile[])
  }

  return { brandProfile, userId: user.id, role }
}
