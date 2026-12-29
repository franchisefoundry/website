import { createAdminClient } from '@/lib/supabase/admin'
import { notifyAdmins } from '@/lib/notifications'

interface AlarmRow {
  id: number; created_at: string; alarm: string; actor_id: string | null; subject_type: string | null
  subject_id: string | null; country: string | null; device: string | null
}

/** UK time. Say so near where it's shown. */
export const when = (iso: string) => new Date(iso).toLocaleString('en-GB', {
  timeZone: 'Europe/London', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
})

/** Names and emails for a set of account ids. */
export async function accounts(ids: (string | null)[]): Promise<Map<string, { name: string; email: string | null }>> {
  const wanted = [...new Set(ids.filter((id): id is string => !!id))]
  if (!wanted.length) return new Map()
  const { data } = await createAdminClient().from('profiles').select('id, full_name, email').in('id', wanted)
  return new Map((data ?? []).map(p => [p.id, { name: p.full_name || p.email || 'Unknown', email: p.email }]))
}

/** Emails every admin about alarms nobody has been told about yet. Safe to call as often as you like. */
export async function sendAlarms(): Promise<number> {
  const admin = createAdminClient()
  // Claimed in one step, so two calls at once can't both send the same alarm.
  const { data, error } = await admin.from('security_events')
    .update({ alarm_sent_at: new Date().toISOString() })
    .not('alarm', 'is', null).is('alarm_sent_at', null)
    .select('id, created_at, alarm, actor_id, subject_type, subject_id, country, device')
  if (error) { console.error('[security] alarms not sent:', error.message); return 0 }

  const rows = (data ?? []) as AlarmRow[]
  const people = await accounts(rows.flatMap(r => [r.actor_id, r.subject_type === 'account' ? r.subject_id : null]))
  let sent = 0
  for (const r of rows) {
    const about = r.subject_type === 'account' && r.subject_id ? people.get(r.subject_id) : null
    const by = r.actor_id ? people.get(r.actor_id) : null
    const facts = [
      about && `Account: ${label(about)}.`,
      by && `${about ? 'Done by' : 'Account'}: ${label(by)}.`,
      r.device && `Using ${r.device}${r.country ? `, in ${countryName(r.country)}` : ''}.`,
      `${when(r.created_at)}, UK time.`,
      'If you or the other admin expected this, there is nothing to do. If not, open the Security page to lock the account or close the portal.',
    ]
    const got = await notifyAdmins({
      type: 'security_alert', title: r.alarm, body: facts.filter(Boolean).join(' '), link: '/admin/security', needsEmail: true,
    })
    // Nobody got the email: leave it waiting, so the five minute job tries again. Gives up after an hour.
    if (!got && Date.now() - Date.parse(r.created_at) < 3_600_000) {
      console.error('[security] alarm email failed, will try again')
      await admin.from('security_events').update({ alarm_sent_at: null }).eq('id', r.id)
      continue
    }
    sent++
  }
  return sent
}

const label = (p: { name: string; email: string | null }) => p.email && p.email !== p.name ? `${p.name} (${p.email})` : p.name

export function countryName(code: string): string {
  try { return new Intl.DisplayNames(['en-GB'], { type: 'region' }).of(code) ?? code } catch { return code }
}
