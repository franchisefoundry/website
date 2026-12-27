import type { Metadata } from 'next'

// Results belong to one person's answers, so they stay out of Google.
export const metadata: Metadata = {
  title: 'Your matches · Franchise Foundry',
  robots: { index: false, follow: false },
  alternates: { canonical: null },
}

export default function ResultsLayout({ children }: { children: React.ReactNode }) {
  return children
}
