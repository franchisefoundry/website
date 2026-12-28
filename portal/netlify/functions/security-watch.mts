import { createHash } from 'node:crypto'

// Netlify scheduled function: every five minutes, picks up any security alarm that wasn't sent straight away.
// The secret matches alarmSecret() in lib/security/gate.ts, so there is nothing to set up.
export default async () => {
  const secret = createHash('sha256').update(`ff-security-alarms:${process.env.SUPABASE_SERVICE_ROLE_KEY}`).digest('hex')
  const res = await fetch(`${process.env.URL}/api/security/alarms`, { method: 'POST', headers: { authorization: `Bearer ${secret}` } })
  console.log('[security-watch]', res.status, await res.text())
}

export const config = { schedule: '*/5 * * * *' }
