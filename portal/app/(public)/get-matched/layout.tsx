import type { Metadata } from 'next'

// What Google and shared links show for the matcher. The page itself is a client component, so it can't set this.
const title = 'Find your franchise match · Franchise Foundry'
const description = 'Answer a few questions and we’ll score you against every brand we work with. Free, and it takes about 2 minutes.'
const url = 'https://portal.franchisefoundry.co.uk/get-matched'

const image = { url: 'https://franchisefoundry.co.uk/images/share.png', width: 1200, height: 630, alt: 'Franchise Foundry. Find the franchise that fits you.' }

export const metadata: Metadata = {
  title,
  description,
  // Links from the website carry answers (?budget=...). They're all the same page to Google.
  alternates: { canonical: url },
  openGraph: { title, description, url, siteName: 'Franchise Foundry', locale: 'en_GB', type: 'website', images: [image] },
  twitter: { card: 'summary_large_image' },
}

export default function GetMatchedLayout({ children }: { children: React.ReactNode }) {
  return children
}
