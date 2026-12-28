import { NextResponse, type NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { alarmSecret } from '@/lib/security/gate'
import { sendAlarms } from '@/lib/security/alarms'

/** Sends waiting alarms. Called by middleware when one goes off, and every five minutes as a backstop. */
export async function POST(request: NextRequest) {
  if (request.headers.get('authorization') !== `Bearer ${await alarmSecret()}`) {
    return NextResponse.json({ error: 'Unauthorised' }, { status: 401 })
  }
  const { error } = await createAdminClient().rpc('security_sweep')
  if (error) console.error('[security] sweep failed:', error.message)
  return NextResponse.json({ sent: await sendAlarms(), swept: !error })
}
