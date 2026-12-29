import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resolveBrand } from '@/lib/resolve-brand'
import { PageHeader } from '@/components/page-header'
import AgreementView from './AgreementView'

export default async function FranchisorAgreementPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, full_name')
    .eq('id', user.id)
    .single()

  const admin = createAdminClient()

  const { brandProfile: brand } = await resolveBrand()

  // Get this brand's agreement
  const { data: fa } = brand
    ? await admin
        .from('franchisor_agreements')
        .select('id, status, sent_at, signed_at, signer_name, signed_pdf_path, agreement_id')
        .eq('franchisor_profile_id', brand.id)
        .maybeSingle()
    : { data: null }

  // The wording goes to the browser only once this brand has been sent it
  const { data: agreement } = fa && fa.status !== 'not_sent'
    ? await admin
        .from('agreements')
        .select('title, content, version')
        .eq('id', fa.agreement_id)
        .maybeSingle()
    : { data: null }

  // Get comments for this franchisor's agreement
  const { data: comments } = fa
    ? await admin
        .from('agreement_comments')
        .select('id, body, section_ref, resolved, created_at, author_id, admin_reply, admin_reply_at')
        .eq('franchisor_agreement_id', fa.id)
        .order('created_at', { ascending: false })
    : { data: [] }

  return (
    <div>
      <PageHeader
        title={brand?.brand_name ? `${brand.brand_name} agreement` : 'Your agreement'}
        description="Review, comment on and e-sign your Franchise Foundry franchise agreement."
      />
      <AgreementView
        key={fa?.id ?? brand?.id}
        brandName={brand?.brand_name ?? null}
        canAct={profile?.role === 'franchisor'}
        franchisorAgreement={fa ?? null}
        agreementContent={agreement?.content ?? ''}
        agreementTitle={agreement?.title ?? 'Franchise Agreement'}
        agreementVersion={agreement?.version ?? 1}
        comments={comments ?? []}
        userFullName={profile?.full_name ?? null}
      />
    </div>
  )
}
