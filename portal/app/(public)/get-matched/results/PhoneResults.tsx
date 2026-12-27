'use client'

import { useEffect, useRef, useState } from 'react'
import { BackButton, Kicker, PhoneShell, primaryClass, titleClass } from '../PhoneShell'
import { HEARD_OPTIONS, useLeadForm, type QuizData, type LeadField } from './useLeadForm'

interface PhoneMatch { category: string; score: number; reasons: string[]; investment: string | null }

// The scorer's reasons, said to the person rather than to us.
const REASONS: [string, string][] = [
  ['Budget', 'In your budget'],
  ['Territory', 'Covers an area you picked'],
  ['Operator', 'Fits how you’d run it'],
  ['Experience', 'Your background fits'],
  ['Open to all', 'Open to all backgrounds'],
  ['Format', 'Your kind of venue'],
  ['Timeline', 'Works with your timing'],
  ['Both open', 'Room for more than one site'],
]
const plainReasons = (reasons: string[]) =>
  REASONS.filter(([start]) => reasons.some(r => r.startsWith(start))).map(([, text]) => text).slice(0, 4)

export default function PhoneResults({ quizData, matches }: { quizData: QuizData; matches: PhoneMatch[] }) {
  const [showForm, setShowForm] = useState(false)
  const [card, setCard] = useState(0)
  const lead = useLeadForm(quizData)
  const title = useRef<HTMLHeadingElement>(null)
  const problem = useRef<HTMLParagraphElement>(null)
  const n = matches.length

  useEffect(() => {
    const sync = () => setShowForm(window.location.hash === '#details')
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])

  useEffect(() => {
    if (!showForm && !lead.done) return
    window.scrollTo(0, 0)
    title.current?.focus({ preventScroll: true })
  }, [showForm, lead.done])

  useEffect(() => {
    if (lead.error) problem.current?.scrollIntoView({ block: 'center' })
  }, [lead.error])

  function openForm() {
    window.history.pushState(null, '', '#details')
    setShowForm(true)
  }

  if (lead.done) {
    return (
      <PhoneShell kind="results" label="All done" className="md:hidden">
        <Kicker>Request received</Kicker>
        <h1 ref={title} tabIndex={-1} className={titleClass}>We’ve got your details.</h1>
        <p className="mt-3 text-base text-[#4A524A]">We’ll look over your matches and be in touch within 1 working day to set up your free call.</p>
        <a href="https://franchisefoundry.co.uk" className={`${primaryClass} mt-8`}>Back to the website</a>
      </PhoneShell>
    )
  }

  if (showForm) {
    const field = 'mt-0.5 block w-full bg-transparent font-sans text-base normal-case tracking-normal text-[#161A16] outline-none placeholder:text-[#7C857C]'
    const box = 'mb-2.5 block rounded-xl border border-[#D5DCD5] px-3.5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5B635B] focus-within:border-brand-green focus-within:ring-1 focus-within:ring-brand-green'
    const errorFor = (name: LeadField | null) => lead.error && lead.errorField === name && (
      <p ref={problem} role="alert" className="mb-2.5 mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">{lead.error}</p>
    )
    return (
      <form className="md:hidden" noValidate onSubmit={e => { e.preventDefault(); if (!lead.loading) lead.handleSubmit() }}>
        <PhoneShell kind="results" label="Last step"
          bar={<>
            <BackButton onClick={() => window.history.back()} />
            <button type="submit" disabled={lead.loading} className={primaryClass}>{lead.loading ? 'Sending…' : 'Request my call'}</button>
          </>}>
          <Kicker>Free · no obligation</Kicker>
          <h1 ref={title} tabIndex={-1} className={titleClass}>Where should we call you?</h1>
          <p className="mb-5 mt-2 text-[15px] text-[#4A524A]">Harry or Ben will be in touch within 1 working day.</p>

          <label className={box}>Your name
            <input className={field} type="text" autoComplete="name" value={lead.form.full_name} onChange={e => lead.set('full_name', e.target.value)} placeholder="Jane Smith" />
          </label>
          {errorFor('full_name')}
          <label className={box}>Email
            <input className={field} type="email" autoComplete="email" value={lead.form.email} onChange={e => lead.set('email', e.target.value)} placeholder="jane@example.com" />
          </label>
          {errorFor('email')}
          <label className={box}>Mobile
            <input className={field} type="tel" autoComplete="tel" value={lead.form.phone} onChange={e => lead.set('phone', e.target.value)} placeholder="07700 900123" />
          </label>
          {errorFor('phone')}
          <label className={box}>How did you hear about us? (optional)
            <select className={`${field} h-7`} value={lead.heardAbout} onChange={e => lead.setHeardAbout(e.target.value)}>
              <option value="">Please select</option>
              {HEARD_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
          </label>
          {lead.heardAbout === 'Other' && (
            <label className={box}>Where was that?
              <input className={field} type="text" value={lead.heardAboutOther} onChange={e => lead.setHeardAboutOther(e.target.value)} />
            </label>
          )}

          <label className="mt-4 flex items-start gap-3 text-[13px] leading-relaxed text-[#4A524A]">
            <input type="checkbox" checked={lead.terms} onChange={e => { lead.setTerms(e.target.checked); lead.setError(null) }} className="mt-0.5 h-6 w-6 flex-none accent-brand-green" />
            <span>
              I agree to the <a href="https://franchisefoundry.co.uk/terms.html" target="_blank" rel="noreferrer" className="underline">Franchise Foundry Terms of Engagement</a> and <a href="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</a>. I understand that any franchise introductions made by Franchise Foundry are made in a brokerage capacity, and I agree not to approach any introduced brand directly without Franchise Foundry&apos;s involvement.
            </span>
          </label>

          {errorFor('terms')}
          {errorFor(null)}

          {/* Required under UK GDPR Article 13. Keep in step with the desktop form. */}
          <p className="mt-5 border-t border-[#E3E8E3] pt-4 text-xs leading-relaxed text-[#5B635B]">
            <strong>How we use your data:</strong> Franchise Foundry (the data controller) will use the information you provide to match you with franchise opportunities and to contact you about your enquiry. We will not sell your personal data to third parties. You have the right to access, correct, or delete your data at any time by emailing <a href="mailto:hello@franchisefoundry.co.uk" className="underline">hello@franchisefoundry.co.uk</a>. For full details see our <a href="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</a>.
          </p>
        </PhoneShell>
      </form>
    )
  }

  return (
    <PhoneShell kind="results" label="Your matches" className="md:hidden"
      bar={<>
        <BackButton onClick={() => window.history.back()} />
        <button type="button" onClick={openForm} className={primaryClass}>{n ? 'Book my free call' : 'Leave my details'}</button>
      </>}>
      <h1 className={titleClass}>{n > 1 ? `Your top ${n} matches.` : n === 1 ? 'Your top match.' : 'No match just yet.'}</h1>
      {n === 0 && <p className="mt-3 text-base text-[#4A524A]">None of our brands fit those answers right now. Leave your details and we’ll be in touch as new ones join, or go back and change an answer.</p>}

      {n > 0 && (
        <>
          <ul className="scrollbar-hidden -mx-4 mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4" aria-label="Your matches" tabIndex={0}
            onScroll={e => {
              const el = e.currentTarget, end = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
              setCard(end ? n - 1 : Math.round(el.scrollLeft / (el.scrollWidth / n)))
            }}>
            {matches.map((m, i) => (
              <li key={i} className={`flex-none snap-start rounded-[18px] border p-[18px] ${n > 1 ? 'w-[85%]' : 'w-full'} ${i === 0 ? 'border-[#C8924A]' : 'border-[#D5DCD5]'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#5B635B]">{i === 0 ? 'Top match' : `Match ${i + 1}`}</span>
                  <span className="font-mono text-[40px] font-semibold leading-none text-brand-green">{m.score}<span className="text-lg">%</span></span>
                </div>
                <h2 className="mt-3 text-2xl font-bold tracking-tight">{m.category}</h2>
                <div className="mt-3 h-1 rounded bg-[#E3E8E3]"><div className={`h-1 rounded ${i === 0 ? 'bg-[#C8924A]' : 'bg-brand-green'}`} style={{ width: `${Math.min(m.score, 100)}%` }} /></div>
                {m.investment && <p className="mt-4 text-[15px] text-[#4A524A]">Investment <b className="font-semibold text-[#161A16]">{m.investment}</b></p>}
                <ul className="mt-3 text-[15px]">
                  {plainReasons(m.reasons).map(r => <li key={r} className="border-t border-[#E3E8E3] py-2.5"><span aria-hidden="true" className="font-bold text-brand-green">✓</span> {r}</li>)}
                </ul>
              </li>
            ))}
          </ul>
          {n > 1 && (
            <div className="mt-4 flex justify-center gap-1.5" aria-hidden="true">
              {matches.map((_, i) => <i key={i} className={`h-[7px] rounded-full ${i === card ? 'w-5 bg-brand-green' : 'w-[7px] bg-[#C9D0CA]'}`} />)}
            </div>
          )}
          <p className="mt-4 text-center text-[13px] text-[#5B635B]">We share the brand names on your free call.</p>
        </>
      )}
    </PhoneShell>
  )
}
