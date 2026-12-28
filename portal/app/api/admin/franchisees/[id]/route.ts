import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { eraseCandidate } from '@/lib/erase-candidate'

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { data: caller } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (caller?.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const admin = createAdminClient()

  const { data: profile } = await admin
    .from('franchisee_profiles')
    .select('user_id')
    .eq('id', id)
    .single()
  if (!profile) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  try {
    await eraseCandidate(admin, { userId: profile.user_id, profileId: id })
  } catch (err) {
    console.error('[erase]', err instanceof Error ? err.message : err)
    return NextResponse.json({ error: 'Some of their details couldn’t be deleted. Try again.' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
