'use client'

import { useEffect, useRef, useState } from 'react'
import { BackButton, Kicker, PhoneShell, primaryClass, titleClass } from '../PhoneShell'
import LeadFields from './LeadFields'
import { REPLY_TIME, useLeadForm, type QuizData } from './useLeadForm'
import { plainReasons } from './reasons'
import type { PublicMatch } from './score'

export default function PhoneResults({ quizData, matches }: { quizData: QuizData; matches: PublicMatch[] }) {
  const [showForm, setShowForm] = useState(false)
  const [card, setCard] = useState(0)
  const lead = useLeadForm(quizData)
  const title = useRef<HTMLHeadingElement>(null)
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

  function openForm() {
    window.history.pushState(null, '', '#details')
    setShowForm(true)
  }

  if (lead.done) {
    return (
      <PhoneShell kind="results" label="All done" className="md:hidden">
        <Kicker>Request received</Kicker>
        <h1 ref={title} tabIndex={-1} className={titleClass}>We’ve got your details.</h1>
        <p className="mt-3 text-base text-[#4A524A]">{n ? `We’ll look over your matches and be in touch ${REPLY_TIME} to set up your free call.` : 'We’ll be in touch when a brand joins that fits your answers.'}</p>
        <a href="https://franchisefoundry.co.uk" className={`${primaryClass} mt-8`}>Back to the website</a>
      </PhoneShell>
    )
  }

  if (showForm) {
    return (
      <form className="md:hidden" noValidate onSubmit={e => { e.preventDefault(); if (!lead.loading) lead.handleSubmit() }}>
        <PhoneShell kind="results" label="Last step"
          bar={<>
            <BackButton onClick={() => window.history.back()} />
            <button type="submit" disabled={lead.loading} className={primaryClass}>{lead.loading ? 'Sending…' : n ? 'Request my call' : 'Send my details'}</button>
          </>}>
          <Kicker>Free · no obligation</Kicker>
          <h1 ref={title} tabIndex={-1} className={titleClass}>{n ? 'Where should we call you?' : 'Leave your details.'}</h1>
          <p className="mb-5 mt-2 text-[15px] text-[#4A524A]">{n ? `Harry or Ben will be in touch ${REPLY_TIME}.` : 'We’ll get in touch when a brand joins that fits.'}</p>

          <LeadFields lead={lead} />
        </PhoneShell>
      </form>
    )
  }

  return (
    <PhoneShell kind="results" label="Your matches" className="md:hidden"
      bar={<>
        <BackButton onClick={() => window.history.back()} />
        <button type="button" onClick={openForm} className={primaryClass}>{n ? 'Request my free call' : 'Leave my details'}</button>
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
                  {plainReasons(m.reasons).slice(0, 4).map(r => <li key={r} className="border-t border-[#E3E8E3] py-2.5"><span aria-hidden="true" className="font-bold text-brand-green">✓</span> {r}</li>)}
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
