import { PageHeader } from '@/components/page-header'
import { Section } from '@/components/crm/Section'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'
import { accounts, countryName, when } from '@/lib/security/alarms'
import { LockButton, LockForm, PortalSwitch, UnlockButton } from './controls'

export const dynamic = 'force-dynamic'

const WHAT: Record<string, string> = {
  sign_in: 'signed in', view: 'opened a', denied: 'was turned away from', impersonated: 'used "View as user" on',
  lock: 'locked', unlock: 'unlocked', admin_added: 'became an admin', portal_closed: 'closed the portal', portal_opened: 'opened the portal',
}

interface EventRow {
  id: number; created_at: string; kind: string; actor_id: string | null; subject_type: string | null
  subject_id: string | null; country: string | null; device: string | null; detail: string | null; alarm: string | null
}

export default async function SecurityPage() {
  const { data: { user } } = await (await createClient()).auth.getUser()
  const admin = createAdminClient()
  const columns = 'id, created_at, kind, actor_id, subject_type, subject_id, country, device, detail, alarm'
  const [state, locks, alarmRows, recent] = await Promise.all([
    admin.from('portal_state').select('closed').eq('id', 1).maybeSingle(),
    admin.from('account_locks').select('user_id, locked_at, reason').order('locked_at', { ascending: false }),
    admin.from('security_events').select(columns).not('alarm', 'is', null).order('id', { ascending: false }).limit(5),
    admin.from('security_events').select(columns).order('id', { ascending: false }).limit(50),
  ])

  // The database part isn't there yet, or can't be reached. Say so rather than show an all clear.
  if (state.error || locks.error || alarmRows.error || recent.error) {
    return (
      <div className="max-w-2xl">
        <PageHeader title="Security" />
        <Section title="Can't load the security record">
          <p className="text-sm text-ink-2">It may not be switched on yet. Until this page loads, don&apos;t assume everything is fine.</p>
        </Section>
      </div>
    )
  }

  const alarms = (alarmRows.data ?? []) as EventRow[]
  const events = (recent.data ?? []) as EventRow[]
  const [logins, people] = await Promise.all([
    accounts([...alarms, ...events].flatMap(e => [e.actor_id, e.subject_type === 'account' ? e.subject_id : null]).concat((locks.data ?? []).map(l => l.user_id))),
    subjectNames(events),
  ])
  const nameOf = (id: string | null) => (id ? logins.get(id)?.name ?? 'A deleted account' : 'The portal')
  const closed = state.data?.closed === true
  const locked = new Set((locks.data ?? []).map(l => l.user_id))

  const describe = (e: EventRow) => {
    const what = WHAT[e.kind] ?? e.kind
    if (e.kind === 'sign_in') return `${what}${e.device ? ` with ${e.device}` : ''}${e.country ? `, ${countryName(e.country)}` : ''}`
    if (e.kind === 'view') return `${what} ${e.subject_type}${e.subject_id ? `: ${people.get(e.subject_id) ?? 'since deleted'}` : ''}`
    if (e.kind === 'denied') return `${what} ${e.detail}`
    if (e.subject_type === 'account' && e.kind !== 'admin_added') return `${what} ${logins.get(e.subject_id ?? '')?.name ?? 'a deleted account'}`
    return what
  }

  return (
    <div className="max-w-2xl space-y-5">
      <PageHeader title="Security" description="Alarms are emailed to every admin as they happen. Times are UK." />

      {closed && <Section title="Emergency"><PortalSwitch closed /></Section>}

      <Section title="Latest alarms">
        {alarms.length === 0 ? <p className="text-sm text-ink-2">No alarms so far.</p> : (
          <ul className="divide-y divide-line-2 -my-3">
            {alarms.map(a => {
              const about = a.subject_type === 'account' ? a.subject_id : a.actor_id
              const email = about ? logins.get(about)?.email : null
              const canLock = ['sign_in', 'view', 'admin_added'].includes(a.kind) && email && !locked.has(about!)
              return <li key={a.id} className="py-3">
                <p className="text-sm font-medium text-ink">{a.alarm}</p>
                <p className="text-xs text-ink-3 mt-0.5">
                  {nameOf(about)}
                  {a.device && `, ${a.device}`}{a.country && `, ${countryName(a.country)}`}. {when(a.created_at)}
                </p>
                {canLock && about !== user?.id && <LockButton email={email} />}
                {canLock && about === user?.id && a.kind === 'sign_in' && (
                  <p className="text-sm text-ink-2 mt-1.5">Not you? Change your password now. That signs out everyone else using your login.</p>
                )}
              </li>
            })}
          </ul>
        )}
      </Section>

      <Section title="Lock an account">
        <p className="text-sm text-ink-2 mb-3">Signs them out everywhere and stops them getting back in. Nothing is deleted.</p>
        <LockForm />
        {(locks.data ?? []).length > 0 && (
          <ul className="divide-y divide-line-2 mt-4 border-t border-line-2">
            {(locks.data ?? []).map(l => (
              <li key={l.user_id} className="py-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ink truncate">{nameOf(l.user_id)}</p>
                  <p className="text-xs text-ink-3 mt-0.5">{l.reason}. {when(l.locked_at)}</p>
                </div>
                <UnlockButton userId={l.user_id} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      {!closed && <Section title="Emergency"><PortalSwitch closed={false} /></Section>}

      <details className="bg-surface border border-line rounded-2xl px-5 py-4">
        <summary className="text-sm font-medium text-ink cursor-pointer">Who did what (last 50)</summary>
        <ul className="divide-y divide-line-2 mt-3">
          {events.map(e => (
            <li key={e.id} className="py-2.5">
              <p className="text-sm text-ink break-words"><span className="font-medium">{nameOf(e.kind === 'admin_added' ? e.subject_id : e.actor_id)}</span> {describe(e)}</p>
              <p className="text-xs text-ink-3">{when(e.created_at)}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  )
}

/** Names of the candidates and leads in the record. */
async function subjectNames(events: EventRow[]): Promise<Map<string, string>> {
  const ids = (type: string) => [...new Set(events.filter(e => e.kind === 'view' && e.subject_type === type && e.subject_id).map(e => e.subject_id!))]
  const admin = createAdminClient()
  const [candidates, leads] = await Promise.all([
    ids('candidate').length ? admin.from('franchisee_profiles').select('id, profiles!franchisee_profiles_user_id_fkey(full_name)').in('id', ids('candidate')) : { data: [] },
    ids('lead').length ? admin.from('leads').select('id, full_name').in('id', ids('lead')) : { data: [] },
  ])
  return new Map([
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...(candidates.data ?? []).map(c => [c.id, (c.profiles as any)?.full_name || 'No name'] as [string, string]),
    ...(leads.data ?? []).map(l => [l.id, l.full_name || 'No name'] as [string, string]),
  ])
}
