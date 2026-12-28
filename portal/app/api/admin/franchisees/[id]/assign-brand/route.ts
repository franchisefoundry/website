import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendFranchisorMatchNotification } from '@/lib/email'
import { notify } from '@/lib/notifications'
import { shouldEmail } from '@/lib/notification-events'
import { isIntroduced } from '@/lib/introduced'

/** Closes a match to a brand that no longer holds a slot, unless they've been introduced. */
async function hideFromBrand(admin: ReturnType<typeof createAdminClient>, franchiseeId: string, franchisorId: string) {
  const { data: match } = await admin.from('matches').select('id, status, pipeline_stage')
    .eq('franchisee_id', franchiseeId).eq('franchisor_id', franchisorId).maybeSingle()
  if (!match || isIntroduced(match)) return
  const { error } = await admin.from('matches').update({ franchisor_revealed: false }).eq('id', match.id)
  if (error) console.error('[assign-brand] could not hide old match:', error.message)
}

const SLOTS: Record<number, string> = {
  1: 'assigned_franchisor_id',
  2: 'backup_franchisor_1_id',
  3: 'backup_franchisor_2_id',
}

/** The brands in a candidate's three slots, by slot column. */
async function currentSlots(admin: ReturnType<typeof createAdminClient>, franchiseeId: string) {
  const { data } = await admin.from('franchisee_profiles')
    .select('assigned_franchisor_id, backup_franchisor_1_id, backup_franchisor_2_id').eq('id', franchiseeId).single()
  return (data ?? {}) as Record<string, string | null>
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: franchiseeId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { data: caller } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (caller?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  // rank: 1 = primary, 2 = backup 1, 3 = backup 2
  const { franchisor_id, rank = 1 } = await request.json()
  if (!franchisor_id) return NextResponse.json({ error: 'franchisor_id required' }, { status: 400 })

  const admin = createAdminClient()

  const slot = SLOTS[rank]
  if (!slot) return NextResponse.json({ error: 'Invalid rank' }, { status: 400 })
  const before = await currentSlots(admin, franchiseeId)

  const profileUpdate: Record<string, unknown> = { [slot]: franchisor_id }
  if (rank === 1) profileUpdate.pipeline_stage = 'brand_shortlisted'

  const { error: profileError } = await admin
    .from('franchisee_profiles')
    .update(profileUpdate)
    .eq('id', franchiseeId)

  if (profileError) return NextResponse.json({ error: profileError.message }, { status: 500 })

  // Ensure a match record exists for this pairing (created by scoring, or here)
  const { error: matchError } = await admin
    .from('matches')
    .upsert(
      {
        franchisee_id: franchiseeId,
        franchisor_id,
        score: 0,
        status: 'suggested',
        pipeline_stage: rank === 1 ? 'match_assigned' : null,
        admin_notes: rank === 1 ? 'Primary assignment' : `Backup ${rank - 1} assignment`,
      },
      { onConflict: 'franchisee_id,franchisor_id', ignoreDuplicates: true }
    )

  if (matchError) return NextResponse.json({ error: matchError.message }, { status: 500 })

  // Only a primary brand sees the candidate straight away, because they're told below.
  // A backup stays hidden until an admin presses "Reveal to brand", which tells them too.
  // An explicit update, so it also covers a match that scoring had already created.
  if (rank === 1) {
    const { error: revealError } = await admin
      .from('matches')
      .update({ franchisor_revealed: true, pipeline_stage: 'match_assigned' })
      .eq('franchisee_id', franchiseeId)
      .eq('franchisor_id', franchisor_id)
    if (revealError) return NextResponse.json({ error: revealError.message }, { status: 500 })
  }

  // The brand this one replaced shouldn't keep seeing the candidate.
  const replaced = before[slot]
  if (replaced && !Object.values({ ...before, [slot]: franchisor_id }).includes(replaced)) {
    await hideFromBrand(admin, franchiseeId, replaced)
  }

  let brandNotified = false

  // For primary assignments only: notify both sides
  if (rank === 1) {
    try {
      const { data: franchisor } = await admin
        .from('franchisor_profiles')
        .select('user_id, brand_name')
        .eq('id', franchisor_id)
        .single()

      // ── Franchisee: "your match has been revealed" (in-app + email per pref) ──
      const { data: franchiseeProfile } = await admin
        .from('franchisee_profiles')
        .select('user_id, investment_min, investment_max, timeline_months, operator_model')
        .eq('id', franchiseeId)
        .single()

      if (franchiseeProfile?.user_id) {
        await notify({
          userId: franchiseeProfile.user_id,
          event: 'match_revealed',
          title: 'Your match has been revealed',
          body: 'A franchise brand has been matched to you. View it in your portal.',
          link: '/franchisee/matches',
        })
      }

      // ── Franchisor: in-app always; rich match email gated by their preference ──
      if (franchisor?.user_id) {
        const [{ data: userData }, { data: franchisorProfile }] = await Promise.all([
          admin.auth.admin.getUserById(franchisor.user_id),
          admin.from('profiles').select('full_name, notification_prefs').eq('id', franchisor.user_id).single(),
        ])

        // In-app notification (direct insert so we don't double-email alongside the rich template)
        const { error: bellError } = await admin.from('notifications').insert({
          user_id: franchisor.user_id,
          type: 'candidate_matched',
          title: 'New candidate matched to your brand',
          body: 'A new candidate has been assigned to you. Review them in your portal.',
          link: '/franchisor/matches',
        })
        brandNotified = !bellError

        const email = userData?.user?.email
        const prefs = franchisorProfile?.notification_prefs as Record<string, boolean> | null
        if (email && franchiseeProfile && shouldEmail(prefs, 'candidate_matched')) {
          const OPERATOR_LABELS: Record<string, string> = {
            'owner-operator': 'Owner-operator',
            'hire-manager': 'Hire a manager',
            'either': 'Open to either',
          }
          await sendFranchisorMatchNotification({
            franchisorEmail: email,
            franchisorName: franchisorProfile?.full_name ?? franchisor.brand_name ?? 'there',
            brandName: franchisor.brand_name ?? 'your brand',
            matches: [{
              score: null,
              budget: franchiseeProfile.investment_min && franchiseeProfile.investment_max
                ? `£${Math.round(franchiseeProfile.investment_min / 1000)}k – £${Math.round(franchiseeProfile.investment_max / 1000)}k`
                : 'Not specified',
              timeline: franchiseeProfile.timeline_months ? `${franchiseeProfile.timeline_months} months` : 'Flexible',
              operatorModel: franchiseeProfile.operator_model
                ? (OPERATOR_LABELS[franchiseeProfile.operator_model] ?? franchiseeProfile.operator_model)
                : '—',
            }],
          })
        }
      }
    } catch (emailErr) {
      // Non-fatal — assignment succeeded, just log the notification failure
      console.error('Match notification failed:', emailErr)
    }
  }

  return NextResponse.json({ success: true, brandNotified })
}

// Remove a specific brand assignment (primary or backup)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: franchiseeId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { data: caller } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (caller?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { rank = 1 } = await request.json()
  const admin = createAdminClient()

  const field = SLOTS[rank]
  if (!field) return NextResponse.json({ error: 'Invalid rank' }, { status: 400 })
  const before = await currentSlots(admin, franchiseeId)

  const { error } = await admin
    .from('franchisee_profiles')
    .update({ [field]: null })
    .eq('id', franchiseeId)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const removed = before[field]
  if (removed && !Object.values({ ...before, [field]: null }).includes(removed)) {
    await hideFromBrand(admin, franchiseeId, removed)
  }
  return NextResponse.json({ success: true })
}
