import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { recordDenied } from '@/lib/security/record'
import { issueInvite, inviteUrl } from '@/lib/supabase/issue-invite'

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })

  const { data: caller } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (caller?.role !== 'introducer' && caller?.role !== 'admin') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const admin = createAdminClient()

  // Fetch lead — must belong to this introducer
  const { data: lead, error: leadError } = await supabase
    .from('introducer_leads')
    .select('id, email, first_name, last_name, status, introducer_id')
    .eq('id', id)
    .eq('introducer_id', user.id)
    .single()

  if (leadError || !lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
  if (lead.status !== 'submitted') return NextResponse.json({ error: 'Already invited' }, { status: 400 })

  // Create the auth user so the on-demand magic link can be generated at /invite
  const fullName = [lead.first_name, lead.last_name].filter(Boolean).join(' ') || null
  const { error: createError } = await admin.auth.admin.createUser({
    email: lead.email.trim().toLowerCase(),
    email_confirm: true,
    user_metadata: { full_name: fullName ?? '', role: 'franchisee' },
  })
  if (createError) {
    // An invite link signs its holder in, so agents only get one for a brand new account.
    if (createError.message.toLowerCase().includes('already')) {
      await recordDenied(user.id, `invite for existing account, lead ${id}`)
      return NextResponse.json(
        { error: 'We already know this person. Message the Franchise Foundry team and we’ll sort their invite.' },
        { status: 409 },
      )
    }
    return NextResponse.json({ error: createError.message }, { status: 500 })
  }

  // Issue a 72h invite token (the working /auth/invite flow)
  const { token, error: inviteError } = await issueInvite(admin, {
    email: lead.email.trim().toLowerCase(), role: 'franchisee', fullName, invitedBy: user.id,
  })
  if (inviteError || !token) {
    return NextResponse.json({ error: inviteError ?? 'Failed to generate invite link' }, { status: 500 })
  }

  // Mark as invited
  await admin
    .from('introducer_leads')
    .update({ status: 'invited', invited_at: new Date().toISOString() })
    .eq('id', id)

  // Create in-app notification for the introducer
  await admin.from('notifications').insert({
    user_id: user.id,
    type: 'lead_invited',
    title: 'Invite sent',
    body: `You sent an invite to ${lead.first_name} ${lead.last_name}.`,
    link: '/introducer/leads',
  })

  return NextResponse.json({
    success: true,
    invite_link: inviteUrl(token),
  })
}
