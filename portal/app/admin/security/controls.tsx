'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { lockAccount, setPortalClosed, unlockAccount, type Result } from './actions'

function useAction() {
  const [busy, start] = useTransition()
  const [result, setResult] = useState<Result | null>(null)
  const run = (action: () => Promise<Result>, after?: () => void) => start(async () => {
    setResult(null)
    try {
      const r = await action()
      setResult(r)
      if (r.ok) after?.()
    } catch {
      setResult({ ok: false, message: 'We couldn’t confirm that. Refresh the page to check.' })
    }
  })
  return { busy, run, message: result && <p role="status" className={`text-sm mt-3 ${result.ok ? 'text-ff-green' : 'text-red-600'}`}>{result.message}</p> }
}

export function LockForm() {
  const [email, setEmail] = useState('')
  const { busy, run, message } = useAction()
  return (
    <form onSubmit={e => { e.preventDefault(); run(() => lockAccount(email), () => setEmail('')) }}>
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          type="email" required value={email} onChange={e => setEmail(e.target.value)}
          aria-label="Email of the account to lock" placeholder="Their email" autoComplete="off"
          className="flex-1 py-2.5 text-base sm:text-sm"
        />
        <Button type="submit" variant="secondary" size="lg" disabled={busy}>{busy ? 'Locking…' : 'Lock account'}</Button>
      </div>
      {message}
    </form>
  )
}

/** Asks once more before it does anything. */
function AskFirst({ label, question, yes, variant, action }: {
  label: string; question: string; yes: string; variant: 'danger' | 'primary'; action: () => Promise<Result>
}) {
  const [asking, setAsking] = useState(false)
  const { busy, run, message } = useAction()
  if (!asking) return <div className="mt-2"><Button variant="secondary" size="lg" onClick={() => setAsking(true)}>{label}</Button>{message}</div>
  return (
    <div className="mt-3">
      <p className="text-sm text-ink mb-2 break-words">{question}</p>
      <div className="flex gap-2">
        <Button variant={variant} size="lg" disabled={busy} onClick={() => run(action, () => setAsking(false))}>{busy ? 'One moment…' : yes}</Button>
        <Button variant="secondary" size="lg" disabled={busy} onClick={() => setAsking(false)}>Cancel</Button>
      </div>
      {message}
    </div>
  )
}

export function LockButton({ email }: { email: string }) {
  return <AskFirst label="Lock account" question={`Lock ${email} and sign them out everywhere?`} yes="Yes, lock it" variant="danger" action={() => lockAccount(email)} />
}

export function UnlockButton({ userId }: { userId: string }) {
  return <AskFirst label="Unlock" question="Let them sign in again?" yes="Yes, unlock" variant="primary" action={() => unlockAccount(userId)} />
}

export function PortalSwitch({ closed }: { closed: boolean }) {
  const [asking, setAsking] = useState(false)
  const { busy, run, message } = useAction()
  const go = () => run(() => setPortalClosed(!closed), () => setAsking(false))

  if (closed) {
    return (
      <>
        <p className="text-sm text-ink mb-3"><strong>The portal is closed.</strong> Only admins can use it.</p>
        <Button size="lg" disabled={busy} onClick={go}>{busy ? 'Opening…' : 'Open the portal again'}</Button>
        {message}
      </>
    )
  }
  return (
    <>
      <p className="text-sm text-ink-2 mb-3">
        Closing the portal shuts out everyone except admins, and stops the matcher taking enquiries. The website stays up and nothing is deleted.
      </p>
      {asking ? (
        <div className="flex flex-col sm:flex-row gap-2">
          <Button variant="danger" size="lg" disabled={busy} onClick={go}>{busy ? 'Closing…' : 'Yes, close it now'}</Button>
          <Button variant="secondary" size="lg" disabled={busy} onClick={() => setAsking(false)}>Keep it open</Button>
        </div>
      ) : (
        <Button variant="danger" size="lg" onClick={() => setAsking(true)}>Close the portal</Button>
      )}
      {message}
    </>
  )
}
