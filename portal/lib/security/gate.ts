/**
 * The security gate, called from middleware. Runs on the edge, so plain fetch only.
 *
 * Every call fails soft: if the database can't answer, people carry on and the
 * fault is logged. A broken alarm must never lock everyone out.
 */
export interface Gate { closed: boolean; locked: boolean; alarm: boolean }

const OPEN: Gate = { closed: false, locked: false, alarm: false }
const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = () => process.env.SUPABASE_SERVICE_ROLE_KEY!
const headers = () => ({ apikey: key(), authorization: `Bearer ${key()}`, 'content-type': 'application/json' })

export async function securityGate(args: {
  userId: string; sessionId: string | null; country: string | null; device: string; denied?: string
}): Promise<Gate> {
  try {
    const res = await fetch(`${url()}/rest/v1/rpc/security_gate`, {
      method: 'POST',
      headers: headers(),
      signal: AbortSignal.timeout(3000),
      body: JSON.stringify({
        p_user: args.userId, p_session: args.sessionId, p_country: args.country,
        p_device: args.device, p_denied: args.denied ?? null,
      }),
    })
    if (res.ok) return await res.json() as Gate
    console.error('[security] gate refused', res.status)
  } catch (err) {
    console.error('[security] gate failed', err instanceof Error ? err.message : err)
  }
  return OPEN
}

let seen = { closed: false, at: 0 }

/** Is the portal closed? For pages nobody signs in to. Remembered for 20 seconds. */
export async function portalClosed(): Promise<boolean> {
  if (Date.now() - seen.at < 20_000) return seen.closed
  try {
    const res = await fetch(`${url()}/rest/v1/portal_state?id=eq.1&select=closed`, {
      headers: headers(), signal: AbortSignal.timeout(1500),
    })
    seen = { closed: res.ok ? (await res.json())[0]?.closed === true : false, at: Date.now() }
  } catch {
    seen = { closed: seen.closed, at: Date.now() }
  }
  return seen.closed
}

/** "Chrome on Android". Rough on purpose, so a browser update isn't a new device. */
export function deviceName(ua: string): string {
  const os = /iPhone|iPad/.test(ua) ? 'iPhone or iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows'
    : /Mac OS X/.test(ua) ? 'Mac' : /Linux|CrOS/.test(ua) ? 'Linux' : 'an unknown device'
  const browser = /Edg/.test(ua) ? 'Edge' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome'
    : /Safari/.test(ua) ? 'Safari' : 'Unknown browser'
  return `${browser} on ${os}`
}

/** The login session's id, read from a token Supabase has already checked. */
export function sessionIdOf(token: string | undefined): string | null {
  try {
    return JSON.parse(atob(token!.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).session_id ?? null
  } catch {
    return null
  }
}

/** Lets the portal's own parts call the alarm route. Made from the server key, so there's nothing extra to set up. */
export async function alarmSecret(): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`ff-security-alarms:${key()}`))
  return Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, '0')).join('')
}
