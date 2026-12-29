import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { notify } from '@/lib/notifications'

/**
 * POST /api/admin/matches/[id]/reveal  { revealed: boolean }
 * Sets reveal-gating (matches.franchisor_revealed) AND, when revealing, notifies
 * the brand that a new candidate is visible to them. No name: candidates stay
 * confidential to the brand until the introduction. `notified` says whether they were told.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  const { data: caller } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (caller?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { revealed } = await req.json().catch(() => ({}))
  const admin = createAdminClient()

  const { data: match } = await admin
    .from('matches')
    .select('franchisor_profiles(id, user_id, brand_name)')
    .eq('id', id).single()

  if (!match) return NextResponse.json({ error: 'Match not found' }, { status: 404 })

  const { error } = await admin.from('matches').update({ franchisor_revealed: !!revealed }).eq('id', id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  let notified = false

  if (revealed) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fr = (match as any).franchisor_profiles
    if (fr?.user_id) {
      try {
        notified = await notify({
          userId: fr.user_id,
          event: 'candidate_matched',
          title: 'New candidate matched',
          body: `A new candidate has been matched to ${fr.brand_name ?? 'your brand'}.`,
          link: `/franchisor/matches?brand=${fr.id}`,
        })
      } catch (e) { console.error('[reveal] notify failed', e) }
    }
  }

  return NextResponse.json({ success: true, notified })
}
