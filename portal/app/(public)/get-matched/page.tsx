'use client'
import { useState } from 'react'
import dynamic from 'next/dynamic'

const DesktopQuiz = dynamic(() => import('./DesktopQuiz'), { ssr: false })
const PhoneQuiz = dynamic(() => import('./PhoneQuiz'), { ssr: false })

// Phones get one question per screen; anything wider gets the questions beside the assistant panel.
// Decided once, so turning the phone sideways doesn't lose anyone's answers.
function Matcher() {
  const [phone] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  return phone ? <PhoneQuiz /> : <DesktopQuiz />
}
const ClientMatcher = dynamic(() => Promise.resolve(Matcher), { ssr: false })

export default function GetMatchedPage() {
  return <ClientMatcher />
}
