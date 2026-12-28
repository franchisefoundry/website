import { resolveBrand } from '@/lib/resolve-brand'
import { PageHeader } from '@/components/page-header'
import BrandProfileForm from './brand-profile-form'
import Link from 'next/link'

export default async function BrandProfilePage() {
  const { brandProfile, userId } = await resolveBrand()

  return (
    <div>
      <PageHeader
        title="Brand profile"
        description="This information is used to match your brand with the right franchisee candidates."
        action={
          <Link
            href="/franchisor/questionnaire"
            className="text-sm text-ink-3 border border-line hover:border-line px-4 py-2 rounded-lg transition-colors"
          >
            Edit questionnaire →
          </Link>
        }
      />
      <BrandProfileForm brandProfile={brandProfile} userId={userId!} />
    </div>
  )
}
