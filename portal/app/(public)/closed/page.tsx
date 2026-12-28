import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Portal closed for now', robots: { index: false } }

export default function ClosedPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-6 bg-ground">
      <div className="max-w-sm text-center">
        <h1 className="text-2xl font-bold tracking-tight text-balance text-ink mb-3">We&apos;ve closed the portal for now</h1>
        <p className="text-ink-2">We&apos;re checking something. If you need us, email{' '}
          <a className="text-ff-green font-medium underline" href="mailto:connect@franchisefoundry.co.uk">connect@franchisefoundry.co.uk</a>.
        </p>
      </div>
    </div>
  )
}
