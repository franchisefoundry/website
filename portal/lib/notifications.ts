import { createAdminClient } from '@/lib/supabase/admin'
import { shouldEmail, shouldPush } from '@/lib/notification-events'
import { sendNotificationEmail } from '@/lib/email/notification-email'
import { sendPush } from '@/lib/push'

interface NotifyArgs {
  /** Recipient user id */
  userId: string
  /** Event key — must match a key in the notification registry */
  event: string
  title: string
  body?: string
  link?: string
  /** Count it as delivered only if the email went too. For alarms. */
  needsEmail?: boolean
}

/**
 * Deliver a notification to a single user.
 * - Always inserts an in-app notification (the bell is always-on).
 * - Sends an email only if the user's saved preference (or the event default)
 *   allows it. Email failures never block the in-app delivery.
 * Returns whether the in-app notification was saved (or, with needsEmail, emailed).
 */
export async function notify({ userId, event, title, body, link, needsEmail }: NotifyArgs): Promise<boolean> {
  const admin = createAdminClient()

  // 1. In-app (always)
  const { error } = await admin.from('notifications').insert({
    user_id: userId,
    type: event,
    title,
    body: body ?? null,
    link: link ?? null,
  })
  if (error) console.error('[notify] in-app insert failed for', event, '-', error.message)
  const saved = !error

  // 2. Email + push (each gated by its own preference)
  const { data: profile } = await admin
    .from('profiles')
    .select('email, full_name, notification_prefs, push_prefs')
    .eq('id', userId)
    .single()

  if (!profile) return saved && !needsEmail

  // Push — never blocks email; no-ops if the user has no devices or push is
  // unconfigured. Separate toggle from email (profiles.push_prefs).
  if (shouldPush(profile.push_prefs as Record<string, boolean> | null, event)) {
    try {
      await sendPush(userId, { title, body, link, tag: event })
    } catch (err) {
      console.error('[notify] push failed for', event, '-', err)
    }
  }

  if (!profile.email) return saved && !needsEmail

  if (shouldEmail(profile.notification_prefs as Record<string, boolean> | null, event)) {
    try {
      const sent = await sendNotificationEmail({
        to: profile.email,
        name: profile.full_name,
        title,
        body,
        link,
        ...(needsEmail && { footer: 'Security alarms go to every admin and can’t be turned off.' }),
      })
      if (needsEmail) return sent
    } catch (err) {
      if (needsEmail) return false
      console.error('[notify] email failed for', event, '-', err)
    }
  }

  return saved
}

/**
 * Deliver a notification to every admin (in-app always; email per each admin's
 * own preference, sent to their personal address). Returns how many got it.
 */
export async function notifyAdmins({
  type,
  title,
  body,
  link,
  needsEmail,
}: {
  type: string
  title: string
  body?: string
  link?: string
  needsEmail?: boolean
}): Promise<number> {
  const admin = createAdminClient()

  const { data: admins } = await admin
    .from('profiles')
    .select('id')
    .eq('role', 'admin')

  if (!admins?.length) return 0

  const got = await Promise.all(
    admins.map(a => notify({ userId: a.id, event: type, title, body, link, needsEmail })),
  )
  return got.filter(Boolean).length
}
