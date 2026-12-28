import { after } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendAlarms } from './alarms'

/**
 * Keep a record of who opened whose details. Runs after the page is sent, so it
 * never slows anyone down. Leave `ids` out for a list of people.
 */
export async function recordView(type: 'candidate' | 'lead' | 'candidate list' | 'lead list', ids: (string | null)[] = [null]) {
  if (!ids.length) return
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  after(async () => {
    const { data: alarm, error } = await createAdminClient()
      .rpc('record_views', { p_actor: user.id, p_type: type, p_subjects: ids })
    if (error) console.error('[security] view not recorded:', error.message)
    if (alarm) await sendAlarms()
  })
}

/** Someone signed in asked for a record that isn't theirs. Locks the account if they keep trying. */
export async function recordDenied(userId: string, what: string) {
  const { data, error } = await createAdminClient().rpc('security_gate', {
    p_user: userId, p_session: null, p_country: null, p_device: null, p_denied: what,
  })
  if (error) console.error('[security] refusal not recorded:', error.message)
  if (data?.alarm) after(sendAlarms)
}
