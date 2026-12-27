'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { UK_CITIES, FORMAT_TYPES } from '@/lib/supabase/types'
import { LIQUID_MAX, LIQUID_STEP, formatLiquid, linkSummary, resultsUrl, toggleValue, type FormData } from './quiz'
import { isPicked, loadAnswers, saveAnswers, titleFor, toAsk, withOption, type Answers, type Option } from './questions'
import { BackButton, Kicker, PhoneShell, primaryClass, titleClass } from './PhoneShell'

/** The question in the address (#3), but never past the first one still to answer. */
function stepFromAddress({ done, linked }: Answers): number {
  const questions = toAsk(linked)
  const wanted = Number(window.location.hash.slice(1)) - 1
  const firstOpen = questions.findIndex(q => !done[q.id])
  const limit = firstOpen === -1 ? questions.length - 1 : firstOpen
  return wanted > 0 ? Math.min(wanted, limit) : 0
}

export default function PhoneQuiz() {
  const router = useRouter()
  const [answers, setAnswers] = useState<Answers>(loadAnswers)
  const { data, done, linked } = answers
  const [step, setStep] = useState(() => stepFromAddress(answers))
  const [loading, setLoading] = useState(false)
  const moving = useRef(false)
  const title = useRef<HTMLHeadingElement>(null)
  const latest = useRef(answers)
  latest.current = answers

  const questions = toAsk(linked)
  const last = questions.length - 1
  const q = questions[step]
  const multi = q.multi
  const heading = titleFor(q, answers)
  const isSet = (o: Option) => isPicked(answers, q.id, o)
  // The slider starts somewhere, so wait until it's been touched rather than answering for people.
  const cashMax = Math.min(LIQUID_MAX, data.budget_max ?? LIQUID_MAX)
  const canMove = q.id === 'cash' ? !!done.cashTouched : q.options ? !!done[q.id] : q.ready ? q.ready(data) : true

  useEffect(() => {
    saveAnswers(answers)
  }, [answers])

  // Now they're read, take the website's answers out of the address so a refresh doesn't reset things.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname + window.location.hash)
  }, [])

  // The phone's own back button steps back a question instead of leaving.
  useEffect(() => {
    const onBack = () => { moving.current = false; setStep(stepFromAddress(latest.current)) }
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [])

  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return }
    window.scrollTo(0, 0)
    title.current?.focus({ preventScroll: true })
  }, [step])

  const update = (set: Partial<FormData>) => setAnswers(a => ({ ...a, data: { ...a.data, ...set } }))

  const cashTouched = () => setAnswers(a => ({ ...a, done: { ...a.done, cashTouched: true } }))

  function goOn() {
    setAnswers(a => ({ ...a, done: { ...a.done, [q.id]: true } }))
    if (step === last) {
      setLoading(true)
      router.push(resultsUrl(data))
      return
    }
    window.history.pushState(null, '', `#${step + 2}`)
    setStep(step + 1)
  }

  // Ask everything again from the top, with the website's answers ticked.
  function changeLinked() {
    setAnswers(a => ({ ...a, linked: [] }))
    window.scrollTo(0, 0)
  }

  function pick(o: Option) {
    if (moving.current) return
    moving.current = true
    setAnswers(a => withOption(a, q.id, o))
    // A beat to see the tick before the next question.
    setTimeout(() => {
      if (!moving.current) return
      moving.current = false
      goOn()
    }, 220)
  }

  const pill = (label: string, on: boolean, onClick: () => void) => (
    <button key={label} type="button" aria-pressed={on} onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-sm font-semibold ${on ? 'border-brand-green bg-brand-green text-white' : 'border-[#D5DCD5] bg-white'}`}>
      {label}
    </button>
  )
  const fieldClass = 'w-full rounded-xl border border-[#D5DCD5] px-3.5 py-3 text-base outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green'

  const nothingAdded = (q.id === 'venue' && !data.format_types.length) || (multi && !data[multi.field].length) || (q.id === 'notes' && !data.goals.trim())
  const nextLabel = loading ? 'Getting your matches…' : step === last ? 'See my matches' : q.optional && nothingAdded ? 'Skip' : 'Next'

  return (
    <PhoneShell kind="quiz" label={`${step + 1} of ${questions.length}`} progress={((step + 1) / questions.length) * 100}
      bar={<>
        {step > 0 && <BackButton onClick={() => window.history.back()} />}
        <button type="button" onClick={() => { if (!moving.current) goOn() }} disabled={!canMove || loading} className={primaryClass}>{nextLabel}</button>
      </>}>
      {step === 0 && answers.from && (
        <p className="mb-6 rounded-[14px] bg-[#FBF4EA] px-4 py-3 text-[13px] text-[#4A3A22]"><b>You started from {answers.from}.</b> That’s one option, not a filter. We’ll score you against every brand we work with.</p>
      )}
      {step === 0 && linked.length > 0 && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-[14px] bg-[#FBF4EA] py-1.5 pl-4 pr-1.5 text-[13px] text-[#4A3A22]">
          <span><span aria-hidden="true">✓</span> {linkSummary(data, linked)}</span>
          <button type="button" onClick={changeLinked} className="min-h-11 flex-none px-3 font-semibold underline">Change</button>
        </div>
      )}
      {heading === q.title && <Kicker>{q.topic}</Kicker>}
      <h1 ref={title} tabIndex={-1} className={`${titleClass} max-[340px]:text-2xl`}>{heading}</h1>
      <p className="mb-5 mt-2 text-[15px] text-[#4A524A]">{q.hint}</p>

      {q.options && (
        <div className="grid gap-2.5" role="group" aria-label={heading}>
          {q.options.map(o => {
            const on = isSet(o)
            return (
              <button key={o.label} type="button" aria-pressed={on} onClick={() => pick(o)}
                className={`flex min-h-[62px] items-center justify-between gap-3 rounded-[14px] px-4 py-2.5 text-left ring-inset ${on ? 'bg-[#EEF1EE] ring-2 ring-brand-green' : 'bg-white ring-1 ring-[#D5DCD5]'}`}>
                <span>
                  <span className="block font-semibold">{o.label}</span>
                  {o.sub && <span className="block text-[13px] text-[#5B635B]">{o.sub}</span>}
                </span>
                <span aria-hidden="true" className={`flex h-6 w-6 flex-none items-center justify-center rounded-full border text-[13px] font-bold text-white ${on ? 'border-brand-green bg-brand-green' : 'border-[#C9D0CA]'}`}>{on ? '✓' : ''}</span>
              </button>
            )
          })}
        </div>
      )}

      {q.id === 'cash' && (
        <div className="pt-4 max-[340px]:pt-0">
          <p className="mb-6 text-5xl max-[340px]:mb-3 max-[340px]:text-4xl font-bold tracking-tight text-brand-green" aria-hidden="true">{formatLiquid(data.liquid_capital)}{data.liquid_capital >= LIQUID_MAX ? '+' : ''}</p>
          <input type="range" min={0} max={cashMax} step={LIQUID_STEP} value={data.liquid_capital} aria-label={heading}
            aria-valuetext={formatLiquid(data.liquid_capital)}
            onPointerUp={cashTouched} onKeyUp={e => { if (e.key !== 'Tab') cashTouched() }}
            onChange={e => { update({ liquid_capital: Number(e.target.value) }); cashTouched() }} className="phone-range w-full" />
          <div className="mt-2 flex justify-between text-[13px] text-[#5B635B]"><span>£0</span><span>{formatLiquid(cashMax)}{cashMax >= LIQUID_MAX ? '+' : ''}</span></div>
        </div>
      )}

      {q.id === 'venue' && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={heading}>
          {FORMAT_TYPES.map(f => pill(f.label, data.format_types.includes(f.value), () => update({ format_types: toggleValue(data.format_types, f.value) })))}
        </div>
      )}

      {multi && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={heading}>
          {multi.values.map(v => pill(v, data[multi.field].includes(v), () => update({ [multi.field]: toggleValue(data[multi.field], v, multi.any) })))}
        </div>
      )}

      {q.id === 'area' && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label={heading}>
            {UK_CITIES.map(c => {
              const on = data.preferred_locations.includes(c.value)
              return pill(c.label, on, () => update({ preferred_locations: on ? data.preferred_locations.filter(v => v !== c.value) : [...data.preferred_locations, c.value] }))
            })}
          </div>
          <label className="mt-5 block text-sm font-semibold">Somewhere else?
            <input type="text" value={data.other_location} onChange={e => update({ other_location: e.target.value })} placeholder="e.g. Kent" className={`${fieldClass} mt-2 font-normal`} />
          </label>
        </>
      )}

      {q.id === 'notes' && (
        <textarea value={data.goals} onChange={e => update({ goals: e.target.value })} rows={5} maxLength={2000} aria-label={heading}
          placeholder="e.g. I’ve run a pub kitchen for eight years" className={`${fieldClass} resize-none`} />
      )}

      {step === 0 && (
        <p className="mt-6 text-xs text-[#5B635B]">No ad or analytics cookies. <a href="/privacy" className="underline">Privacy policy</a></p>
      )}
    </PhoneShell>
  )
}
