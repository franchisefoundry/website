import Link from 'next/link'
import { recordView } from '@/lib/security/record'
import { createAdminClient } from '@/lib/supabase/admin'
import { PageHeader } from '@/components/page-header'
import IntroducerLeadsClient from './IntroducerLeadsClient'

// Always read the current leads, never a copy made when the site was built
export const dynamic = 'force-dynamic'

export default async function AdminIntroducerLeadsPage() {
  await recordView('lead list')
  const admin = createAdminClient()

  const { data: rows, error } = await admin
    .from('introducer_leads')
    .select('*')
    .order('created_at', { ascending: false })
  // Say so: an empty list would look like there are no leads.
  if (error) {
    console.error('[agent leads] load failed', error.message)
    return (
      <div>
        <PageHeader title="Agent Leads" />
        <p className="bg-surface border border-line rounded-2xl p-6 text-sm text-ink-2">Couldn&apos;t load the leads. Refresh the page to try again.</p>
      </div>
    )
  }

  // Loaded separately because introducer_id points at the login, not the profile,
  // so the database can't join the two for us.
  const { data: agents } = rows.length
    ? await admin.from('profiles').select('id, full_name, email').in('id', [...new Set(rows.map(l => l.introducer_id))])
    : { data: [] }
  const agentById = new Map((agents ?? []).map(a => [a.id, a]))
  const leads = rows.map(l => ({ ...l, profiles: agentById.get(l.introducer_id) ?? null }))

  return (
    <div>
      <Link href="/admin/introducers" className="inline-flex items-center gap-1.5 text-sm text-ink-2 hover:text-ink mb-4">‹ Back to agents</Link>
      <PageHeader
        title="Agent Leads"
        description="Everyone your agents have sent in, and where they are."
      />
      <IntroducerLeadsClient leads={leads} />
    </div>
  )
}
