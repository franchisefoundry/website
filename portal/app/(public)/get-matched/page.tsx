'use client'
import { useState } from 'react'
import dynamic from 'next/dynamic'

const QuizForm = dynamic(() => import('./QuizForm'), { ssr: false })
const PhoneQuiz = dynamic(() => import('./PhoneQuiz'), { ssr: false })

// Phones get one question per screen; anything wider gets the three-step form.
// Decided once, so turning the phone sideways doesn't lose anyone's answers.
function Matcher() {
  const [phone] = useState(() => window.matchMedia('(max-width: 767px)').matches)
  return phone ? <PhoneQuiz /> : <QuizForm />
}
const ClientMatcher = dynamic(() => Promise.resolve(Matcher), { ssr: false })

export default function GetMatchedPage() {
  return <ClientMatcher />
}
