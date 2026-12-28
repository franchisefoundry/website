import type { createAdminClient } from '@/lib/supabase/admin'

/**
 * Loads one agreement, only if its brand is on this login. Callers must say which
 * agreement they mean: an owner can have several brands, so it's never guessed.
 */
export async function getOwnAgreement(
  admin: ReturnType<typeof createAdminClient>, userId: string, agreementId: unknown,
) {
  if (typeof agreementId !== 'string' || !agreementId) return null
  const { data } = await admin
    .from('franchisor_agreements')
    .select('*, agreements(title, content, version), franchisor_profiles!inner(user_id, brand_name)')
    .eq('id', agreementId)
    .eq('franchisor_profiles.user_id', userId)
    .maybeSingle()
  return data
}
