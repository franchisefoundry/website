import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Capture an agent referral code on the matching platform and persist it as a
  // cookie so /api/leads can attribute the lead when the visitor later unlocks.
  if (pathname.startsWith('/get-matched')) {
    const ref = request.nextUrl.searchParams.get('ref')
    const res = NextResponse.next()
    if (ref && /^[a-z0-9-]{3,30}$/i.test(ref)) {
      res.cookies.set('ff_ref', ref.toLowerCase(), {
        maxAge: 60 * 60 * 24 * 30, // 30 days
        path: '/',
        sameSite: 'lax',
      })
    }
    return res
  }

  // Public routes — always allow through without auth checks.
  // These are reached by unauthenticated users by design (invite acceptance,
  // password reset, account setup). Note: /api/auth/delete-account is NOT here —
  // it deletes the signed-in user and must stay behind auth.
  const publicPaths = [
    '/login',
    '/setup-account',
    '/invite',                    // invite landing page (consumes 72h token)
    '/auth/callback',
    '/auth/confirm',
    '/auth/reset-password',
    '/get-matched',
    '/privacy',                   // privacy policy: linked from the website and the matching consent box
    '/api/leads',
    '/api/foundry',              // Foundry search API — gated by FOUNDRY_MODE inside each route
    '/api/cron/',                // scheduled jobs — authorised by CRON_SECRET inside each route
    '/api/auth/invite',           // generates the on-demand magic link from a token
    '/api/auth/forgot-password',  // sends the Resend-backed reset email
    '/sw.js',                     // service worker must load before login (PWA + push)
    '/robots.txt',                // search engines read this before anything else
    '/manifest.webmanifest',      // web app manifest — read by the browser pre-auth
  ]
  if (publicPaths.some(p => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  // Inject x-pathname into request headers so Server Component layouts can
  // read it via headers(). Must use NextResponse.next({ request: { headers } })
  // because headers() reads REQUEST headers, not response headers.
  const requestHeaders = new Headers(request.headers)
  requestHeaders.set('x-pathname', pathname)

  let supabaseResponse = NextResponse.next({
    request: { headers: requestHeaders },
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options?: object }[]) {
          // Supabase replaces supabaseResponse when rotating session cookies.
          // Rebuild with the same requestHeaders so x-pathname is preserved.
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request: { headers: requestHeaders },
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            supabaseResponse.cookies.set(name, value, options as any)
          )
        },
      },
    }
  )

  // Validate session
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error || !user) {
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    if (pathname !== '/') {
      loginUrl.search = ''
      loginUrl.searchParams.set('next', pathname + request.nextUrl.search)
    }
    return NextResponse.redirect(loginUrl)
  }

  // Look up role + setup status
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, setup_complete')
    .eq('id', user.id)
    .single()

  // No profile yet — send to setup
  if (!profile) {
    return NextResponse.redirect(new URL('/setup-account', request.url))
  }

  // setup_complete gate
  if (!profile.setup_complete && !pathname.startsWith('/api/')) {
    return NextResponse.redirect(new URL('/setup-account', request.url))
  }

  const role = profile.role

  // Root — send to their portal
  if (pathname === '/') {
    return NextResponse.redirect(new URL(`/${role}`, request.url))
  }

  // Portal boundary enforcement (admins can preview any portal)
  if (pathname.startsWith('/admin') && role !== 'admin') {
    return NextResponse.redirect(new URL(`/${role}`, request.url))
  }
  if (pathname.startsWith('/franchisee') && role !== 'franchisee' && role !== 'admin') {
    return NextResponse.redirect(new URL(`/${role}`, request.url))
  }
  if (pathname.startsWith('/franchisor') && role !== 'franchisor' && role !== 'admin') {
    return NextResponse.redirect(new URL(`/${role}`, request.url))
  }
  if (pathname.startsWith('/introducer') && role !== 'introducer' && role !== 'admin') {
    return NextResponse.redirect(new URL(`/${role}`, request.url))
  }

  // ── Franchisor access gates ───────────────────────────────────────────────
  // Gate 1: no brand quiz completed → /franchisor/onboarding
  // Gate 2: all brands still pending (none active) → /franchisor/pending
  // Admins bypass both gates. Multi-brand: ANY active brand grants full access.
  if (
    role === 'franchisor' &&
    pathname.startsWith('/franchisor') &&
    !pathname.startsWith('/franchisor/onboarding') &&
    !pathname.startsWith('/franchisor/pending') &&
    // Franchisors can always view/edit their own questionnaire so they can
    // self-manage answers while awaiting (or after) review.
    !pathname.startsWith('/franchisor/questionnaire')
  ) {
    const { data: profiles } = await supabase
      .from('franchisor_profiles')
      .select('quiz_completed_at, status')
      .eq('user_id', user.id)

    const hasAnyCompleted = profiles?.some(p => p.quiz_completed_at)
    const hasAnyActive    = profiles?.some(p => p.status === 'active')

    if (!profiles?.length || !hasAnyCompleted) {
      return NextResponse.redirect(new URL('/franchisor/onboarding', request.url))
    }
    if (!hasAnyActive) {
      return NextResponse.redirect(new URL('/franchisor/pending', request.url))
    }
  }

  // Links in notices carry ?brand=<id>. Switch an owner with several brands to that
  // one, then drop it from the address. pickActiveBrand() ignores ids that aren't theirs.
  const brand = request.nextUrl.searchParams.get('brand')
  if (role === 'franchisor' && pathname.startsWith('/franchisor') && brand && /^[0-9a-f-]{36}$/i.test(brand)) {
    const url = request.nextUrl.clone()
    url.searchParams.delete('brand')
    const res = NextResponse.redirect(url)
    supabaseResponse.cookies.getAll().forEach(c => res.cookies.set(c))
    res.cookies.set('ff_active_brand_id', brand, { path: '/', maxAge: 2592000, sameSite: 'lax' })
    return res
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)'],
}
