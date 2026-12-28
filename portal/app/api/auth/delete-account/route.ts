import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { eraseCandidate } from '@/lib/erase-candidate'

/**
 * DELETE /api/auth/delete-account
 *
 * GDPR Article 17 — Right to Erasure.
 * Permanently deletes the authenticated user's own account and all associated data.
 * Admins cannot be deleted via this endpoint (to protect portal access).
 */
export async function DELETE() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const admin = createAdminClient()

  const { data: profile } = await admin
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  // Protect admin accounts from self-deletion via this public endpoint
  if (profile?.role === 'admin') {
    return NextResponse.json(
      { error: 'Admin accounts can’t be deleted here.' },
      { status: 403 }
    )
  }

  const role = profile?.role

  if (role === 'franchisee') {
    const { data: candidate } = await admin.from('franchisee_profiles').select('id').eq('user_id', user.id).maybeSingle()
    try {
      await eraseCandidate(admin, { userId: user.id, profileId: candidate?.id ?? null })
    } catch (err) {
      console.error('[erase]', err instanceof Error ? err.message : err)
      return NextResponse.json({ error: 'We couldn’t delete everything. Try again, or email connect@franchisefoundry.co.uk.' }, { status: 500 })
    }
    return NextResponse.json({ success: true })
  }

  if (role === 'franchisor') {
    // Signed agreements are kept for 7 years (see the privacy policy), and
    // deleting the login would delete them. So a person has to handle these.
    const { count, error: countError } = await admin.from('franchisor_agreements')
      .select('id, franchisor_profiles!inner(user_id)', { count: 'exact', head: true })
      .eq('franchisor_profiles.user_id', user.id).not('signed_at', 'is', null)
    if (countError) {
      return NextResponse.json({ error: 'We couldn’t delete your account just now. Try again, or email connect@franchisefoundry.co.uk.' }, { status: 500 })
    }
    if (count) {
      return NextResponse.json({
        error: 'You have a signed agreement with us, which we have to keep. Email connect@franchisefoundry.co.uk and we’ll close your account and delete the rest.',
      }, { status: 409 })
    }
    // Cascades matches, questionnaire and unsigned agreements
    await admin.from('franchisor_profiles').delete().eq('user_id', user.id)
  }
  // Introducers have no profile table of their own: their leads and commissions
  // reference auth.users with ON DELETE CASCADE, so deleting the auth user below
  // clears them.

  // Delete base profile and notifications
  await admin.from('notifications').delete().eq('user_id', user.id)
  await admin.from('profiles').delete().eq('id', user.id)

  // Delete the auth user (must be last)
  const { error } = await admin.auth.admin.deleteUser(user.id)
  if (error) {
    return NextResponse.json({ error: 'We couldn’t delete your account. Try again, or email connect@franchisefoundry.co.uk.' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
