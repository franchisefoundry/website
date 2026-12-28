import type { createAdminClient } from '@/lib/supabase/admin'
import { idsByEmail } from '@/lib/email-lookup'

type Admin = ReturnType<typeof createAdminClient>

/**
 * Permanently deletes a candidate and everything the portal holds about them.
 *
 * The database clears most of it by itself once the login goes. This handles
 * what it can't: files, message threads, their original enquiry, their invites
 * and the copy an agent typed in. Stops at the first fault, with the login still
 * there, so it's safe to run again.
 */
export async function eraseCandidate(admin: Admin, { userId, profileId }: { userId: string | null; profileId: string | null }) {
  const must = async (what: string, step: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await step
    if (error) throw new Error(`${what}: ${error.message}`)
  }

  const { data: person } = userId
    ? await admin.from('profiles').select('email').eq('id', userId).maybeSingle()
    : { data: null }
  const email = person?.email

  if (profileId) {
    const files = admin.storage.from('franchisee-documents')
    const { data: stored, error } = await files.list(profileId, { limit: 1000 })
    if (error) throw new Error(`documents: ${error.message}`)
    if (stored?.length) await must('documents', files.remove(stored.map(f => `${profileId}/${f.name}`)))
    await must('messages', admin.from('messages').delete().eq('thread_type', 'franchisee').eq('thread_id', profileId))
  }

  if (userId) {
    const avatars = admin.storage.from('avatars')
    const { data: pictures } = await avatars.list('', { search: userId })
    if (pictures?.length) await must('picture', avatars.remove(pictures.map(f => f.name)))
    await must('direct messages', admin.from('direct_messages').delete().eq('sender_id', userId))
    await must('searches', admin.from('search_events').delete().eq('profile_id', userId))
    await must('marketplace contact', admin.from('foundry_contacts').delete().eq('profile_id', userId))
  }

  // The agent keeps a blank row, because their commission record hangs off it.
  const blank = {
    franchisee_user_id: null, first_name: 'Deleted', last_name: '', email: '', phone: null, location: null,
    investment_min: null, investment_max: null, liquid_capital: null, operator_model: null, experience: null,
    full_time_available: null, timeline_months: null, sectors: null, goals: null, relationship: null, introducer_notes: null,
  }
  if (userId) await must('agent record', admin.from('introducer_leads').update(blank).eq('franchisee_user_id', userId))
  if (email) {
    const [agentRows, enquiries, invites, contacts] = await Promise.all([
      idsByEmail(admin, 'introducer_leads', email), idsByEmail(admin, 'leads', email),
      idsByEmail(admin, 'invites', email), idsByEmail(admin, 'foundry_contacts', email),
    ])
    if (agentRows.length) await must('agent record', admin.from('introducer_leads').update(blank).in('id', agentRows))
    for (const id of enquiries) await must('notifications', admin.from('notifications').delete().like('link', `%${id}%`))
    if (enquiries.length) await must('enquiry', admin.from('leads').delete().in('id', enquiries))
    if (invites.length) await must('invites', admin.from('invites').delete().in('id', invites))
    if (contacts.length) await must('marketplace contact', admin.from('foundry_contacts').delete().in('id', contacts))
  }

  // Notifications that link to them. Matched on the record, never on a name: names can be shared, or chosen to match others.
  if (profileId) await must('notifications', admin.from('notifications').delete().like('link', `%${profileId}%`))

  if (profileId) await must('candidate profile', admin.from('franchisee_profiles').delete().eq('id', profileId))
  // Last: the login. Its notifications and base profile go with it.
  if (userId) await must('login', admin.auth.admin.deleteUser(userId))
}
