'use client'

import { useState } from 'react'
import { isValidPhone } from '@/lib/phone'

// The lead form's state, checks and send, shared by the desktop and phone layouts.

export interface QuizData {
  bmin: number | null
  bmax: number | null
  liquid_capital: number | null
  operator_model: string | null
  experience: string | null
  full_time_available: boolean | null // null when skipped
  multi_site_interest: boolean | null
  timeline_months: number | null
  format_types: string[]
  preferred_locations: string[]
  other_location: string
  food: string[]     // for the call, not scored
  rule_out: string[] // for the call, not scored
  goals: string
}

/** How soon we say we'll reply, on every results and thank-you screen. */
export const REPLY_TIME = 'within 48 hours'

export const HEARD_OPTIONS = [
  'Google search',
  'Social media (Facebook / Instagram)',
  'LinkedIn',
  'Referred by a friend or colleague',
  'Franchise exhibition or event',
  'Franchise directory or website',
  'An agent / introducer',
  'Other',
]

export type LeadField = 'full_name' | 'email' | 'phone' | 'terms'

/** The lead saves a yes or no for some questions, so say in its notes which ones the person skipped. */
function skipped(q: QuizData): string {
  const missing = [
    q.bmax === null && 'budget',
    q.liquid_capital === null && 'cash available',
    !q.operator_model && 'how they’d run it',
    q.full_time_available === null && 'full time',
    q.multi_site_interest === null && 'more than one site',
    !q.experience && 'background',
    q.timeline_months === null && 'start date',
    !q.preferred_locations.length && !q.other_location && 'area',
  ].filter(Boolean)
  return missing.length ? `Skipped: ${missing.join(', ')}` : ''
}

export function useLeadForm(quizData: QuizData, callQuestions: string[] = []) {
  const [form, setForm] = useState({ full_name: '', email: '', phone: '' })
  const [heardAbout, setHeardAbout] = useState('')
  const [heardAboutOther, setHeardAboutOther] = useState('')
  const [terms, setTerms] = useState(false)
  const [error, setErrorText] = useState<string | null>(null)
  const [errorField, setErrorField] = useState<LeadField | null>(null) // which box the error is about, if any
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  function setError(text: string | null) {
    setErrorText(text)
    setErrorField(null)
  }

  function fail(field: LeadField, text: string) {
    setErrorText(text)
    setErrorField(field)
  }

  function set(key: keyof typeof form, value: string) {
    setForm(prev => ({ ...prev, [key]: value }))
    setError(null)
  }

  async function handleSubmit() {
    if (!form.full_name.trim()) { fail('full_name', 'Please enter your full name.'); return }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) { fail('email', 'Please enter a valid email address.'); return }
    if (!form.phone.trim()) { fail('phone', 'Please enter your phone number.'); return }
    if (!isValidPhone(form.phone)) { fail('phone', 'Please enter a valid phone number (e.g. 07700 900123).'); return }
    if (!terms) { fail('terms', 'Please agree to the Terms of Engagement to continue.'); return }

    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
          investment_min: quizData.bmin,
          investment_max: quizData.bmax,
          liquid_capital: quizData.liquid_capital,
          operator_model: quizData.operator_model,
          experience: quizData.experience,
          full_time_available: quizData.full_time_available,
          multi_site_interest: quizData.multi_site_interest,
          timeline_months: quizData.timeline_months,
          format_types: quizData.format_types,
          preferred_locations: quizData.preferred_locations,
          sectors: ['food-beverage'],
          goals: [
            quizData.other_location && `Preferred area: ${quizData.other_location}`,
            quizData.food.length && `Would love to run: ${quizData.food.join(', ')}`,
            quizData.rule_out.length && `Would rule out: ${quizData.rule_out.join(', ')}`,
            callQuestions.length && `Questions for the call:\n${callQuestions.map(t => `- ${t}`).join('\n')}`,
            skipped(quizData),
            quizData.goals,
          ].filter(Boolean).join('\n\n'),
          heard_about_us: heardAbout === 'Other' ? (heardAboutOther.trim() || 'Other') : (heardAbout || null),
          status: 'meeting_requested',
        }),
      })

      const text = await res.text()
      let json: { error?: string; id?: string } = {}
      try { json = JSON.parse(text) } catch { /* not json */ }

      if (!res.ok) { setError(json.error ?? `Something went wrong (${res.status}).`); setLoading(false); return }
      setDone(true)
    } catch {
      setError('We couldn’t send that. Check your connection and try again. Your details are still here.')
      setLoading(false)
    }
  }

  return { form, set, heardAbout, setHeardAbout, heardAboutOther, setHeardAboutOther, terms, setTerms, error, errorField, setError, loading, done, handleSubmit }
}
