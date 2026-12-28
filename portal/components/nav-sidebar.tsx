'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { cn, initials } from '@/lib/utils'
import type { Profile } from '@/lib/supabase/types'
import { NotificationBell } from '@/components/notification-bell'
import { CommandPalette } from '@/components/command-palette'
import { AccountSwitcher } from '@/components/admin/AccountSwitcher'
import { ViewSwitcher } from '@/components/admin/ViewSwitcher'
import {
  DashboardIcon, LeadsIcon, FranchiseeIcon, FranchisorIcon,
  MatchIcon, AgreementIcon, MarketplaceIcon, AgentIcon,
  QuestionnaireIcon, SignOutIcon, SearchIcon, ChartIcon, WalletIcon,
  MessageIcon, ArchiveIcon, SettingsIcon, CalendarIcon, BoltIcon, SendIcon, LockIcon,
} from '@/components/icons'

// ── Nav type system ──────────────────────────────────────────────────────────
type NavLeaf    = { label: string; href: string; icon?: React.ReactNode }
type NavGroup   = { label: string; icon?: React.ReactNode; children: NavLeaf[] }
type NavDivider = { sectionLabel: string }
type NavItem    = NavLeaf | NavGroup | NavDivider

function isGroup(item: NavItem): item is NavGroup {
  return 'children' in item
}
function isDivider(item: NavItem): item is NavDivider {
  return 'sectionLabel' in item
}

// ── Nav definitions ──────────────────────────────────────────────────────────
// Grouped like the confirmed CRM design — Network / Workspace / Business.
const adminNav: NavItem[] = [
  { label: 'Home', href: '/admin', icon: <DashboardIcon className="w-4 h-4" /> },
  { sectionLabel: 'People & deals' },
  { label: 'Leads',       href: '/admin/leads',        icon: <LeadsIcon className="w-4 h-4" /> },
  { label: 'Franchisees', href: '/admin/franchisees',  icon: <FranchiseeIcon className="w-4 h-4" /> },
  { label: 'Brands',      href: '/admin/franchisors',  icon: <FranchisorIcon className="w-4 h-4" /> },
  { label: 'Agents',      href: '/admin/introducers',  icon: <AgentIcon className="w-4 h-4" /> },
  { label: 'Matches',     href: '/admin/matches',      icon: <MatchIcon className="w-4 h-4" /> },
  { sectionLabel: 'Operations' },
  { label: 'Messages',    href: '/admin/messages',   icon: <MessageIcon className="w-4 h-4" /> },
  { label: 'Agreements',  href: '/admin/agreements', icon: <AgreementIcon className="w-4 h-4" /> },
  { label: 'Marketplace', href: '/admin/partners',   icon: <MarketplaceIcon className="w-4 h-4" /> },
  { sectionLabel: 'Growth' },
  { label: 'Insights', icon: <ChartIcon className="w-4 h-4" />, children: [
    { label: 'Overview', href: '/admin/analytics', icon: <ChartIcon className="w-4 h-4" /> },
    { label: 'Finance',  href: '/admin/finance',   icon: <WalletIcon className="w-4 h-4" /> },
    { label: 'Reports',  href: '/admin/reports',   icon: <QuestionnaireIcon className="w-4 h-4" /> },
  ] },
  { label: 'System', icon: <SettingsIcon className="w-4 h-4" />, children: [
    { label: 'Automations', href: '/admin/automations', icon: <BoltIcon className="w-4 h-4" /> },
    { label: 'Archived',    href: '/admin/archived',    icon: <ArchiveIcon className="w-4 h-4" /> },
    { label: 'Security',    href: '/admin/security',    icon: <LockIcon className="w-4 h-4" /> },
    { label: 'Settings',    href: '/admin/settings',    icon: <SettingsIcon className="w-4 h-4" /> },
  ] },
]

const franchiseeNav: NavItem[] = [
  { label: 'Dashboard',   href: '/franchisee',             icon: <DashboardIcon className="w-4 h-4" /> },
  { label: 'My Journey',  href: '/franchisee/matches',     icon: <MatchIcon className="w-4 h-4" /> },
  { label: 'Meetings',    href: '/franchisee/meetings',    icon: <CalendarIcon className="w-4 h-4" /> },
  { label: 'Financing',   href: '/franchisee/financing',   icon: <WalletIcon className="w-4 h-4" /> },
  { label: 'Marketplace', href: '/franchisee/marketplace', icon: <MarketplaceIcon className="w-4 h-4" /> },
  { label: 'Messages',    href: '/franchisee/messages',    icon: <MessageIcon className="w-4 h-4" /> },
  { label: 'My Profile',  href: '/franchisee/profile',     icon: <FranchiseeIcon className="w-4 h-4" /> },
]

const franchisorNav: NavItem[] = [
  { label: 'Home',        href: '/franchisor',             icon: <DashboardIcon className="w-4 h-4" /> },
  { sectionLabel: 'My brand' },
  { label: 'Brand',       href: '/franchisor/brand',       icon: <FranchisorIcon className="w-4 h-4" /> },
  { sectionLabel: 'Recruitment' },
  { label: 'Candidates',  href: '/franchisor/matches',     icon: <LeadsIcon className="w-4 h-4" /> },
  { label: 'Pipeline',    href: '/franchisor/pipeline',    icon: <MatchIcon className="w-4 h-4" /> },
  { label: 'Meetings',    href: '/franchisor/meetings',    icon: <CalendarIcon className="w-4 h-4" /> },
  { label: 'Agreement',   href: '/franchisor/agreement',   icon: <AgreementIcon className="w-4 h-4" /> },
  { sectionLabel: 'Grow' },
  { label: 'Performance', href: '/franchisor/performance', icon: <ChartIcon className="w-4 h-4" /> },
  { label: 'Marketplace', href: '/franchisor/marketplace', icon: <MarketplaceIcon className="w-4 h-4" /> },
  { sectionLabel: 'Workspace' },
  { label: 'Messages',    href: '/franchisor/messages',    icon: <MessageIcon className="w-4 h-4" /> },
  { label: 'Account',     href: '/franchisor/profile',     icon: <FranchiseeIcon className="w-4 h-4" /> },
]

const introducerNav: NavItem[] = [
  { label: 'Dashboard',  href: '/introducer',         icon: <DashboardIcon className="w-4 h-4" /> },
  { label: 'My Leads',   href: '/introducer/leads',   icon: <LeadsIcon className="w-4 h-4" /> },
  { label: 'Commission', href: '/introducer/commission', icon: <MatchIcon className="w-4 h-4" /> },
  { label: 'Tools',      href: '/introducer/tools',   icon: <MarketplaceIcon className="w-4 h-4" /> },
  { label: 'Messages',   href: '/introducer/messages', icon: <MessageIcon className="w-4 h-4" /> },
  { label: 'My Account', href: '/introducer/profile', icon: <FranchiseeIcon className="w-4 h-4" /> },
]

function navForRole(role: string): NavItem[] {
  if (role === 'admin')      return adminNav
  if (role === 'franchisee') return franchiseeNav
  if (role === 'franchisor') return franchisorNav
  if (role === 'introducer') return introducerNav
  return []
}

/**
 * Swap the member "Marketplace" item for The Foundry. Admins get one group:
 * the marketplace itself first (same as members, every partner), then the tools to run it.
 */
function withFoundry(items: NavItem[], role: string): NavItem[] {
  const intros: NavLeaf = { label: 'My intros', href: `/${role}/foundry/intros`, icon: <SendIcon className="w-4 h-4" /> }
  if (role === 'admin') {
    const group: NavGroup = { label: 'The Foundry', icon: <MarketplaceIcon className="w-4 h-4" />, children: [
      { label: 'Marketplace', href: '/admin/foundry', icon: <SearchIcon className="w-4 h-4" /> },
      { label: 'All partners', href: '/admin/foundry/browse', icon: <MarketplaceIcon className="w-4 h-4" /> },
      { label: 'My intros', href: '/admin/foundry/intros', icon: <SendIcon className="w-4 h-4" /> },
      { label: 'Intro requests', href: '/admin/intro-requests', icon: <BoltIcon className="w-4 h-4" /> },
      { label: 'Manage partners', href: '/admin/foundry/partners', icon: <SettingsIcon className="w-4 h-4" /> },
      { label: 'Applications', href: '/admin/foundry/applications', icon: <AgreementIcon className="w-4 h-4" /> },
      { label: 'Search insights', href: '/admin/foundry/insights', icon: <ChartIcon className="w-4 h-4" /> },
      { label: 'Resales', href: '/admin/resales', icon: <WalletIcon className="w-4 h-4" /> },
    ] }
    return items.map(item => (!isDivider(item) && !isGroup(item) && item.href === '/admin/partners' ? group : item))
  }
  return items.flatMap((item): NavItem[] => {
    if (isDivider(item)) return [item]
    if (isGroup(item)) return [item]
    return item.href === `/${role}/marketplace`
      ? [{ ...item, label: 'The Foundry', href: `/${role}/foundry` }, intros]
      : [item]
  })
}

function profileHrefForRole(role: string): string {
  if (role === 'admin')      return '/admin/profile'
  if (role === 'franchisor') return '/franchisor/profile'
  if (role === 'introducer') return '/introducer/profile'
  return '/franchisee/profile'
}

function roleLabel(role: string): string {
  if (role === 'admin')      return 'Administrator'
  if (role === 'franchisor') return 'Franchisor'
  if (role === 'introducer') return 'Agent'
  return 'Franchisee'
}

// ── NavGroupItem ─────────────────────────────────────────────────────────────
function NavGroupItem({
  group,
  pathname,
  onClose,
  badges,
}: {
  group: NavGroup
  pathname: string
  onClose: () => void
  badges?: Record<string, number>
}) {
  // Pick only the single most-specific (longest-prefix) matching child, so a
  // nested route like /admin/franchisors/invites doesn't also light up the
  // parent "/admin/franchisors" child.
  const activeChildHref = group.children
    .filter(c => pathname === c.href || pathname.startsWith(c.href + '/'))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href

  const anyChildActive = activeChildHref !== undefined
  const groupBadge = group.children.reduce((n, c) => n + (badges?.[c.href] ?? 0), 0)
  const [open, setOpen] = useState(anyChildActive)

  useEffect(() => {
    if (anyChildActive) setOpen(true)
  }, [anyChildActive])

  return (
    <div>
      <button
        onClick={() => setOpen(o => !o)}
        className={cn(
          'w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
          anyChildActive
            ? 'text-white bg-surface/10'
            : 'text-white/60 hover:text-white hover:bg-surface/10'
        )}
      >
        <div className="flex items-center gap-2.5">
          {group.icon && <span className="flex-shrink-0 opacity-70">{group.icon}</span>}
          {group.label}
          {!open && groupBadge > 0 && (
            <span className="text-[10px] font-bold bg-ff-gold text-[#2b382b] rounded-full min-w-[18px] h-[18px] grid place-items-center px-1.5 tabular-nums">{groupBadge}</span>
          )}
        </div>
        <svg
          className={cn('w-3.5 h-3.5 opacity-50 transition-transform flex-shrink-0', open ? 'rotate-180' : '')}
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="ml-3 mt-0.5 space-y-0.5 border-l border-white/10 pl-3">
          {group.children.map(child => {
            const active = child.href === activeChildHref
            return (
              <Link
                key={child.href}
                href={child.href}
                onClick={onClose}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-all',
                  active
                    ? 'bg-surface text-ff-green shadow-sm'
                    : 'text-white/60 hover:text-white hover:bg-surface/10'
                )}
              >
                {child.icon && <span className="flex-shrink-0 opacity-60">{child.icon}</span>}
                {child.label}
                {badges?.[child.href] ? (
                  <span className="ml-auto text-[10px] font-bold bg-ff-gold text-[#2b382b] rounded-full min-w-[18px] h-[18px] grid place-items-center px-1.5 tabular-nums">
                    {badges[child.href]}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── NavSidebar ────────────────────────────────────────────────────────────────
interface NavSidebarProps {
  profile: Profile
  brands?: { id: string; brand_name: string | null; status: string }[]
  activeBrandId?: string
  /** Attention counts keyed by nav href — rendered as a gold badge. */
  badges?: Record<string, number>
  /** True inside a client portal that an admin is previewing — shows the ViewSwitcher. */
  adminPreview?: boolean
  /** The Foundry is visible to this user: "Marketplace" becomes "The Foundry". */
  foundry?: boolean
}

export function NavSidebar({ profile, brands, activeBrandId, badges, adminPreview, foundry }: NavSidebarProps) {
  const pathname = usePathname()
  const router = useRouter()
  const nav = foundry ? withFoundry(navForRole(profile.role), profile.role) : navForRole(profile.role)
  const [mobileOpen, setMobileOpen] = useState(false)

  async function handleSignOut() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  // Longest matching top-level item wins, so /x/foundry/intros lights "My intros", not "The Foundry".
  const activeTopHref = nav
    .filter((i): i is NavLeaf => !isDivider(i) && !isGroup(i))
    .filter(i => pathname === i.href || (i.href !== `/${profile.role}` && pathname.startsWith(i.href + '/')))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href
  const profileHref = profileHrefForRole(profile.role)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const avatarUrl = (profile as any).avatar_url as string | null | undefined

  return (
    <>
      {/* ── ⌘K command palette (keyboard + button trigger) ── */}
      <CommandPalette role={profile.role} />

      {/* ── Mobile top bar ─────────────────────────────── */}
      <div className="fixed top-0 left-0 right-0 h-14 flex items-center justify-between px-4 md:hidden z-30 border-b border-white/10"
        style={{ background: 'linear-gradient(160deg, #3a4a3a 0%, #2d3d2d 100%)' }}>
        <Image src="/logo-white.png" alt="Franchise Foundry" width={120} height={32} className="object-contain" priority />
        <button
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
          className="text-white p-2 rounded-lg hover:bg-surface/10 transition-colors"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="3" y1="5"  x2="17" y2="5" />
            <line x1="3" y1="10" x2="17" y2="10" />
            <line x1="3" y1="15" x2="17" y2="15" />
          </svg>
        </button>
      </div>

      {/* ── Mobile backdrop ────────────────────────────── */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* ── Sidebar ────────────────────────────────────── */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 w-64 flex flex-col z-50 transition-transform duration-300',
          'md:static md:w-60 md:min-h-screen md:translate-x-0 md:z-auto md:transition-none',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
        style={{ background: 'linear-gradient(160deg, #3a4a3a 0%, #2d3d2d 100%)' }}
      >
        {/* ── Logo + bell row ─────────────────────────── */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between flex-shrink-0">
          <Link href={`/${profile.role}`} onClick={() => setMobileOpen(false)}>
            <Image src="/logo-white.png" alt="Franchise Foundry" width={140} height={38} className="object-contain" priority />
          </Link>
          <div className="flex items-center gap-0.5">
            <NotificationBell compact />
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
              className="md:hidden text-white/50 hover:text-white w-8 h-8 flex items-center justify-center rounded-lg hover:bg-surface/10 transition-colors text-xl leading-none"
            >
              ×
            </button>
          </div>
        </div>

        {/* ── Search / ⌘K trigger ─────────────────────── */}
        <div className="px-3 pt-3 flex-shrink-0">
          <button
            onClick={() => { setMobileOpen(false); window.dispatchEvent(new Event('ff:cmdk')) }}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-white/50 hover:text-white bg-surface/[0.06] hover:bg-surface/10 border border-white/10 transition-colors"
          >
            <SearchIcon className="w-4 h-4 flex-shrink-0" />
            <span className="flex-1 text-left">Search…</span>
            <kbd className="text-[10px] font-medium text-white/45 bg-surface/10 border border-white/10 rounded px-1.5 py-0.5 leading-none">⌘K</kbd>
          </button>
        </div>

        {/* ── Brand switcher ─────────────────────────── */}
        {brands && brands.length > 1 && (
          <div className="px-3 py-2 border-b border-white/10">
            <p className="px-3 text-white/30 text-[10px] font-bold uppercase tracking-widest mb-1">Brand</p>
            {brands.map(brand => (
              <button
                key={brand.id}
                onClick={() => {
                  document.cookie = `ff_active_brand_id=${brand.id}; path=/; max-age=2592000; SameSite=Lax`
                  router.refresh()
                  setMobileOpen(false)
                }}
                className={cn(
                  'w-full text-left flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-colors',
                  brand.id === activeBrandId
                    ? 'text-white bg-surface/15 font-medium'
                    : 'text-white/60 hover:text-white hover:bg-surface/10'
                )}
              >
                <span className={cn('w-1.5 h-1.5 rounded-full flex-shrink-0', brand.id === activeBrandId ? 'bg-ff-green-soft' : 'bg-transparent')} />
                <span className="truncate">{brand.brand_name ?? 'Unnamed brand'}</span>
              </button>
            ))}
            <button
              onClick={() => { router.push('/franchisor/onboarding?add_brand=1'); setMobileOpen(false) }}
              className="w-full text-left flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs text-white/40 hover:text-white/70 hover:bg-surface/5 transition-colors mt-0.5"
            >
              <span className="text-base leading-none">+</span> Add another brand
            </button>
          </div>
        )}

        {/* ── Nav ─────────────────────────────────────── */}
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {nav.map((item, i) => {
            if (isDivider(item)) {
              return (
                <p key={i} className="px-3 pt-4 pb-1 text-[10px] font-bold uppercase tracking-widest text-white/25">
                  {item.sectionLabel}
                </p>
              )
            }

            if (isGroup(item)) {
              return (
                <NavGroupItem
                  key={i}
                  group={item}
                  pathname={pathname}
                  onClose={() => setMobileOpen(false)}
                  badges={badges}
                />
              )
            }

            const active = item.href === activeTopHref
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  'flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                  active
                    ? 'bg-surface text-ff-green shadow-sm'
                    : 'text-white/70 hover:text-white hover:bg-surface/10'
                )}
              >
                {item.icon && (
                  <span className={cn('flex-shrink-0', active ? 'opacity-100' : 'opacity-70')}>
                    {item.icon}
                  </span>
                )}
                {item.label}
                {badges?.[item.href] ? (
                  <span className="ml-auto text-[10px] font-bold bg-ff-gold text-[#2b382b] rounded-full min-w-[18px] h-[18px] grid place-items-center px-1.5 tabular-nums">
                    {badges[item.href]}
                  </span>
                ) : null}
              </Link>
            )
          })}
        </nav>

        {/* ── View switcher + account switcher (admin) ──── */}
        {(profile.role === 'admin' || adminPreview) && (
          <div className="px-3 pb-2 border-t border-white/10 pt-3 flex-shrink-0 space-y-2.5">
            <ViewSwitcher />
            {profile.role === 'admin' && <AccountSwitcher currentName={profile.full_name ?? 'Admin'} />}
          </div>
        )}

        {/* ── User footer ─────────────────────────────── */}
        <div className="px-3 pb-4 border-t border-white/10 pt-4 flex-shrink-0">
          <Link
            href={profileHref}
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3 px-3 py-2 mb-1 rounded-lg hover:bg-surface/10 transition-colors group"
          >
            <div className="w-8 h-8 rounded-full bg-surface/20 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0 overflow-hidden">
              {avatarUrl
                ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                : initials(profile.full_name)
              }
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium truncate">{profile.full_name || 'Account'}</p>
              <p className="text-white/40 text-[10px] capitalize">{roleLabel(profile.role)}</p>
            </div>
          </Link>
          <button
            onClick={handleSignOut}
            className="w-full text-left flex items-center gap-2 px-3 py-2 text-xs text-white/50 hover:text-white/90 rounded-lg hover:bg-surface/10 transition-colors"
          >
            <SignOutIcon className="w-3.5 h-3.5 opacity-60" />
            Sign out
          </button>
        </div>
      </aside>
    </>
  )
}
