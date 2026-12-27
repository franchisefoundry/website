'use client'
import { useState } from 'react'
import Image from 'next/image'
import dynamic from 'next/dynamic'

// Shown straight away, so a slow phone connection isn't a blank page while the questions load.
const Loading = () => (
  <div data-own-frame className="min-h-dvh bg-white text-[#161A16]">
    <header className="flex h-[60px] items-center border-b border-[#E3E8E3] px-4 md:h-[73px] md:px-8">
      <Image src="/logo-full.png" alt="Franchise Foundry" width={138} height={36} priority />
    </header>
    <p role="status" className="px-4 pt-6 text-[15px] text-[#4A524A] md:px-8">Loading your questions…</p>
  </div>
)

const DesktopQuiz = dynamic(() => import('./DesktopQuiz'), { ssr: false, loading: Loading })
const PhoneQuiz = dynamic(() => import('./PhoneQuiz'), { ssr: false, loading: Loading })

// Phones get one question per screen; anything wider gets the questions beside the assistant panel.
// Decided once, so turning the phone sideways doesn't lose anyone's answers.
function Matcher() {
  const [phone] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  return phone ? <PhoneQuiz /> : <DesktopQuiz />
}
const ClientMatcher = dynamic(() => Promise.resolve(Matcher), { ssr: false, loading: Loading })

export default function GetMatchedPage() {
  return <ClientMatcher />
}
