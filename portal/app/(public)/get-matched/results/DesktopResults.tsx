'use client'

import { useState } from 'react'
import Link from 'next/link'
import { UK_CITIES } from '@/lib/supabase/types'
import { BUDGET_BANDS, formatLiquid } from '../quiz'
import { CookieLine, DesktopHeader, Soon, buttonClass, monoLabel, outlineClass } from '../DesktopShell'
import LeadFields from './LeadFields'
import { plainReasons } from './reasons'
import { useLeadForm, type QuizData } from './useLeadForm'
import type { PublicMatch } from './score'

const CALL_QUESTIONS = [
  'Which one gets me to a second site fastest?',
  'What would my week look like in year one?',
  'How much would I need from my own savings?',
  'What are the ongoing costs?',
]

const RUN: Record<string, string> = { 'owner-operator': 'Hands-on', 'hire-manager': 'Hire a manager', either: 'Hands-on or a manager' }

function placeNames(q: QuizData): string[] {
  return [...q.preferred_locations.map(v => UK_CITIES.find(c => c.value === v)?.label ?? v), q.other_location].filter(Boolean)
}

function budgetText(q: QuizData): string | null {
  if (q.bmax === null) return null
  return BUDGET_BANDS.find(b => b.min === q.bmin && b.max === q.bmax)?.label ?? `${formatLiquid(q.bmin ?? 0)} to ${formatLiquid(q.bmax)}`
}

function chips(q: QuizData): string[] {
  const places = placeNames(q)
  return [
    budgetText(q),
    places.length > 2 ? `${places.length} areas` : places.join(', '),
    q.operator_model && RUN[q.operator_model],
    q.multi_site_interest === null ? null : q.multi_site_interest ? 'More than one site' : 'Single site',
  ].filter((t): t is string => !!t)
}

const listOf = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`)

/** What the matches have in common, built only from how they really scored. */
function summary(q: QuizData, matches: PublicMatch[]): string {
  const all = (start: string) => matches.every(m => m.reasons.some(r => r.startsWith(start)))
  const shared = [
    all('Budget') && 'start within your budget',
    all('Operator') && 'suit how you want to run it',
    all('Territory') && 'cover an area you picked',
    all('Timeline') && 'work with your timing',
    all('Open to all') && 'list no experience requirement',
    all('Both open') && 'have room for more than one site',
  ].filter((t): t is string => !!t).slice(0, 3)
  const sectors = [...new Set(matches.map(m => m.category))]
  const who = matches.length === 1 ? 'It' : matches.length === 2 ? 'Both' : 'All three'
  const verbs = matches.length === 1 ? shared.map(t => t.replace(/^(start|suit|cover|work|list)\b/, '$1s').replace(/^have/, 'has')) : shared
  return `Your best ${matches.length === 1 ? 'fit is' : 'fits are'} in ${listOf(sectors)}.${verbs.length ? ` ${who} ${listOf(verbs)}.` : ''}`
}

export default function DesktopResults({ quizData, matches }: { quizData: QuizData; matches: PublicMatch[] }) {
  const [selected, setSelected] = useState(0)
  const [asks, setAsks] = useState<string[]>([])
  const lead = useLeadForm(quizData, asks)
  const n = matches.length
  const m = matches[selected]
  const weak = m?.parts.filter(p => p.percent < 50).map(p => p.label.toLowerCase()) ?? []
  const gaps = !quizData.format_types.length || quizData.multi_site_interest === null || (m?.parts.length ?? 0) < 5
  const strong = n > 0 && matches.every(x => x.score >= 70)
  const cashGap = quizData.liquid_capital !== null && quizData.bmax !== null && quizData.liquid_capital < quizData.bmax

  function move(e: React.KeyboardEvent<HTMLDivElement>) {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const next = (selected + d + n) % n
    setSelected(next)
    ;(e.currentTarget.children[next] as HTMLElement).focus()
  }

  return (
    <div data-own-frame className="min-h-dvh bg-white text-[#161A16] max-md:hidden">
      <DesktopHeader crumb="your matches">
        <div className="flex gap-2">
          <Link href="/get-matched" className={outlineClass}>Edit my answers</Link>
          <Link href="/login" className={outlineClass}>Log in</Link>
        </div>
      </DesktopHeader>

      <section className="border-b border-[#E3E8E3] bg-[linear-gradient(#F1F3F1_1px,transparent_1px),linear-gradient(90deg,#F1F3F1_1px,transparent_1px)] bg-[size:40px_40px]">
        <div className="mx-auto flex max-w-[1376px] flex-wrap items-start gap-x-12 gap-y-6 px-8 py-9">
          <div className="flex-[1_1_360px]">
            <p className="flex items-center gap-2 font-mono text-xs text-brand-green"><span aria-hidden="true" className="h-[7px] w-[7px] rounded-full bg-[#C8924A]" />SCORED ON YOUR ANSWERS</p>
            <h1 className="mt-2.5 text-[clamp(38px,4.4vw,52px)] font-bold leading-none tracking-[-0.045em]">
              {n === 0 ? 'No match just yet.' : n === 1 ? (strong ? '1 strong match.' : 'Your top match.') : strong ? `${n} strong matches.` : `Your top ${n} matches.`}
            </h1>
            <div className="mt-4 flex flex-wrap gap-1.5">
              {chips(quizData).map(t => <span key={t} className="rounded-md border border-[#D5DCD5] bg-white px-2.5 py-1 font-mono text-[11px]">{t}</span>)}
            </div>
          </div>
          <div className="flex-[2_1_560px] rounded-2xl border border-[#D5DCD5] bg-white px-[22px] py-5 shadow-[0_10px_30px_rgba(22,26,22,.06)]">
            <p className="font-mono text-[11px] tracking-[.1em] text-brand-green">{n ? 'YOUR SHORTLIST, IN PLAIN ENGLISH' : 'WHAT HAPPENS NOW'}</p>
            <p className="mt-2 text-[17px] leading-[1.55]">
              {n === 0
                ? 'None of our brands fit those answers right now. Leave your details and we’ll be in touch as new ones join, or go back and change an answer.'
                : <>{summary(quizData, matches)}{cashGap && <> <b>One thing to think about before your call:</b> how you’d fund the part that isn’t cash.</>}</>}
            </p>
            {n > 0 && <p className="mt-3 text-xs text-[#5B635B]">Written from your answers and scores. Harry or Ben will go through it with you.</p>}
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1376px] flex-wrap items-start gap-6 px-8 pb-12 pt-7">
        {m && (
          <div className="flex min-w-0 flex-[999_1_600px] flex-col gap-[18px]">
            <div role="radiogroup" aria-label="Your matches" onKeyDown={move} className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-3">
              {matches.map((x, i) => (
                <button key={i} type="button" role="radio" aria-checked={i === selected} tabIndex={i === selected ? 0 : -1} onClick={() => setSelected(i)}
                  className={`flex flex-col items-start gap-2 rounded-2xl border p-4 text-left ${i === selected ? 'border-brand-green bg-white shadow-[0_0_0_3px_rgba(58,74,58,.12)]' : 'border-[#E3E8E3] bg-[#F6F8F6] hover:border-[#C9D0CA]'}`}>
                  <span className="flex w-full items-center justify-between">
                    <span className="flex items-center gap-2 font-mono text-[11px] text-[#5B635B]">
                      <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-green"><Lock colour="#fff" /></span>MATCH {i + 1}
                    </span>
                    <span className={`font-mono text-2xl font-semibold ${i === 0 ? 'text-[#8A5F26]' : 'text-brand-green'}`}>{x.score}</span>
                  </span>
                  <span className="text-lg font-bold tracking-tight">{x.category}</span>
                  {x.teaser && <span className="line-clamp-3 text-sm text-[#4A524A]">{x.teaser}</span>}
                  <span className="mt-auto flex flex-wrap gap-1 pt-1">
                    {[x.investment, x.area].filter(Boolean).map(t => <span key={t} className="rounded-md bg-[#EEF1EE] px-2 py-[3px] font-mono text-[10px]">{t}</span>)}
                  </span>
                </button>
              ))}
            </div>

            <section aria-live="polite" className="overflow-hidden rounded-2xl border border-[#E3E8E3]">
              <div className="flex items-center justify-between gap-3 border-b border-[#EEF1EE] px-5 py-4">
                <div>
                  <p className="font-mono text-[11px] text-[#5B635B]">MATCH {selected + 1} · NAME ON YOUR CALL</p>
                  <h2 className="mt-0.5 text-[22px] font-bold tracking-tight">{m.category}</h2>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[34px] font-semibold leading-none text-brand-green">{m.score}</p>
                  <p className={`${monoLabel} text-[#5B635B]`}>Fit score</p>
                </div>
              </div>
              <div className="grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))]">
                <div className="border-r border-[#EEF1EE] px-5 py-[18px]">
                  <h3 className={`${monoLabel} mb-2 text-[#5B635B]`}>How it scored</h3>
                  {m.parts.map(p => (
                    <div key={p.label} className="grid grid-cols-[120px_1fr_32px] items-center gap-3 py-1.5 text-sm">
                      <span>{p.label}</span>
                      <span className="h-1.5 rounded-full bg-[#EEF1EE]"><span className={`block h-1.5 rounded-full ${p.percent >= 85 ? 'bg-brand-green' : p.percent >= 60 ? 'bg-[#8FA38F]' : 'bg-[#C8924A]'}`} style={{ width: `${p.percent}%` }} /></span>
                      <span className="text-right font-mono text-xs">{p.percent}</span>
                    </div>
                  ))}
                  {gaps && <p className="mt-2 text-xs text-[#5B635B]">Questions you skipped hold the score back a little.</p>}
                </div>
                <div className="flex flex-col gap-3.5 px-5 py-[18px]">
                  {plainReasons(m.reasons).length > 0 && (
                    <div>
                      <h3 className={`${monoLabel} mb-1 text-brand-green`}>Why it fits</h3>
                      <ul>{plainReasons(m.reasons).map(r => <li key={r} className="border-t border-[#F1F3F1] py-[7px] text-[13px] first:border-0"><span aria-hidden="true" className="font-bold text-brand-green">✓</span> {r}</li>)}</ul>
                    </div>
                  )}
                  {weak.length > 0 && (
                    <div>
                      <h3 className={`${monoLabel} mb-1.5 text-[#8A5F26]`}>Worth talking through</h3>
                      <p className="rounded-lg bg-[#FBF4EA] px-3 py-2.5 text-[13px] text-[#4A3A22]">This one scored lower on {listOf(weak)}. Harry or Ben can tell you how much that matters.</p>
                    </div>
                  )}
                  <div className="mt-auto flex items-start gap-2.5 rounded-lg bg-[#F6F8F6] px-3 py-2.5 text-[13px]">
                    <span className="flex h-[26px] w-[26px] flex-none items-center justify-center rounded-lg bg-[#EEF1EE]"><Lock colour="#3A4A3A" /></span>
                    <span><b className="block">Saved for your call</b><span className="text-[#4A524A]">The brand’s name, the real numbers, and what we’d push on before you sign.</span></span>
                  </div>
                </div>
              </div>
            </section>

            {!lead.done && (
              <section className="flex flex-col gap-3.5 rounded-2xl border border-[#E3E8E3] bg-[#F6F8F6] p-5">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Ask about your matches</h2>
                  <p className="mt-1 text-sm text-[#4A524A]">Pick any you’d like answered. They go to Harry and Ben with your call request.</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {CALL_QUESTIONS.map(t => {
                    const on = asks.includes(t)
                    return (
                      <button key={t} type="button" aria-pressed={on} onClick={() => setAsks(a => (on ? a.filter(x => x !== t) : [...a, t]))}
                        className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? 'border-brand-green bg-brand-green text-white' : 'border-[#D5DCD5] bg-white'}`}>
                        {on && <span aria-hidden="true">✓ </span>}{t}
                      </button>
                    )
                  })}
                </div>
                <div aria-hidden="true" className="flex min-h-[52px] items-center gap-2 rounded-xl border border-[#C9D0CA] bg-white py-1.5 pl-3.5 pr-1.5 text-sm text-[#5B635B]"><span className="min-w-0 flex-1 truncate">Ask our assistant about your shortlist</span><Soon light /></div>
              </section>
            )}
          </div>
        )}

        <aside id="details" className={`flex flex-[1_1_340px] scroll-mt-4 flex-col gap-3 ${n ? 'max-w-[420px] max-[1040px]:max-w-none' : 'mx-auto max-w-[520px]'}`}>
          <div className="overflow-hidden rounded-2xl border border-[#E3E8E3]">
            <div className="flex items-center gap-3 border-b border-[#EEF1EE] p-[18px]">
              <span aria-hidden="true" className="flex -space-x-2">{['H', 'B'].map(x => <span key={x} className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#4C5E4C] font-mono text-sm text-[#DCE6DC]">{x}</span>)}</span>
              <div>
                <p className={`${monoLabel} text-[#5B635B]`}>{lead.done ? 'Request received' : 'Next step · free'}</p>
                <h2 className="text-lg font-bold tracking-tight">{lead.done ? 'We’ve got your details.' : n ? 'Your match call' : 'Leave your details'}</h2>
              </div>
            </div>
            <div className="p-[18px]">
              {lead.done ? (
                <div role="status">
                  <p className="text-[15px] text-[#4A524A]">{n ? 'We’ll look over your matches and be in touch within 1 working day to set up your free call.' : 'We’ll be in touch when a brand joins that fits your answers.'}</p>
                  <a href="https://franchisefoundry.co.uk" className={`${buttonClass} mt-4 min-h-[52px] w-full bg-brand-green text-base text-white`}>Back to the website</a>
                </div>
              ) : (
                <form noValidate onSubmit={e => { e.preventDefault(); if (!lead.loading) lead.handleSubmit() }}>
                  <p className="mb-4 text-sm text-[#4A524A]">{n ? <>Harry or Ben will be in touch within 1 working day. They’ll have your answers{asks.length ? ` and your ${asks.length === 1 ? 'question' : `${asks.length} questions`}` : ''}, so you won’t repeat yourself.</> : 'We’ll keep your answers and get in touch when a brand joins that fits.'}</p>
                  <LeadFields lead={lead} submit={
                    <button type="submit" disabled={lead.loading} className={`${buttonClass} mt-4 min-h-[54px] w-full bg-brand-green text-base text-white disabled:bg-[#C9D0CA]`}>{lead.loading ? 'Sending…' : n ? 'Request my call' : 'Send my details'}</button>
                  } />
                </form>
              )}
            </div>
          </div>
        </aside>
      </div>
      <CookieLine />
    </div>
  )
}

function Lock({ colour }: { colour: string }) {
  return <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={colour} strokeWidth="2.3" strokeLinecap="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
}
