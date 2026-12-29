import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { NavSidebar } from '@/components/nav-sidebar'
import PreviewBanner from '@/components/preview-banner'
import InactivityTimeout from '@/components/inactivity-timeout'
import { notifyAdmins } from '@/lib/notifications'
import { pickActiveBrand } from '@/lib/resolve-brand'
import { canSeeFoundry, foundryMode } from '@/lib/foundry/access'
import { countOpenIntros } from '@/lib/foundry/my-intros'

export default async function FranchisorLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profile?.role !== 'franchisor' && profile?.role !== 'admin') {
    redirect(`/${profile?.role ?? 'login'}`)
  }

  const isPreview = profile?.role === 'admin'

  // First-login notification — fires once when a real franchisor first accesses their portal
  if (!isPreview && profile && !profile.first_login_notified) {
    const adminClient = createAdminClient()
    // Mark notified first to avoid duplicate notifications on rapid reloads
    await adminClient
      .from('profiles')
      .update({ first_login_notified: true })
      .eq('id', user.id)

    await notifyAdmins({
      type:  'franchisor_first_login',
      title: 'Franchisor logged in',
      body:  `${profile.full_name || profile.email || 'A franchisor'} has logged into the portal for the first time.`,
      link:  '/admin/franchisors',
    })
  }

  // Multi-brand: fetch all brand profiles so the sidebar can show a switcher
  let brands: { id: string; brand_name: string | null; status: string }[] = []
  let activeBrandId: string | undefined

  if (profile?.role === 'franchisor') {
    const { data: allBrands } = await createAdminClient()
      .from('franchisor_profiles')
      .select('id, brand_name, status')
      .eq('user_id', user.id)
      .is('archived_at', null)
      .order('created_at', { ascending: true })
    brands = allBrands ?? []

    activeBrandId = (await pickActiveBrand(brands))?.id
  }

  // Use x-pathname (set by middleware) only to decide full-screen vs sidebar.
  // The quiz gate redirect has been moved to middleware to prevent the self-redirect
  // loop that happened when this header wasn't forwarded correctly.
  const headersList = await headers()
  const pathname = headersList.get('x-pathname') ?? ''
  const isOnboarding = pathname.startsWith('/franchisor/onboarding')
  const isPending    = pathname.startsWith('/franchisor/pending')

  if (isOnboarding || isPending) {
    return (
      <div className="min-h-screen bg-surface-2">
        {children}
      </div>
    )
  }

  // Open intros badge on "My intros" (only when The Foundry is visible)
  const foundry = await canSeeFoundry()
  const badges: Record<string, number> = {}
  if (foundry) {
    const n = await countOpenIntros(createAdminClient(), user.id, { includeDemo: foundryMode() === 'preview' })
    if (n) badges['/franchisor/foundry/intros'] = n
  }

  const sidebarProfile = isPreview
    ? { ...profile, role: 'franchisor' as const }
    : profile

  return (
    <div className="flex min-h-screen">
      <InactivityTimeout />
      <NavSidebar profile={sidebarProfile} brands={brands} activeBrandId={activeBrandId} adminPreview={isPreview} foundry={foundry} badges={badges} />
      <main className="flex-1 overflow-auto pt-14 md:pt-0">
        {isPreview && <PreviewBanner role="franchisor" />}
        {/* Keyed so half-filled forms reset when the owner switches brand, instead of carrying over */}
        <div key={activeBrandId} className="w-full max-w-[1760px] mx-auto p-4 md:p-6 xl:p-8">{children}</div>
      </main>
    </div>
  )
}
