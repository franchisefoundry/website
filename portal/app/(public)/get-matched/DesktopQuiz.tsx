'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FORMAT_TYPES, UK_CITIES } from '@/lib/supabase/types'
import { BUDGET_BANDS, LIQUID_MAX, LIQUID_STEP, answersQuery, formatLiquid, resultsUrl, toggleValue, type FormData } from './quiz'
import { QUESTIONS, isPicked, loadAnswers, saveAnswers, titleFor, withOption, type Option } from './questions'
import { CookieLine, DesktopHeader, Soon, buttonClass, monoLabel, outlineClass } from './DesktopShell'
import { previewMatches } from './preview'

// Six for the brief, then the rest. Same questions as the phone, in the website design's order.
const BRIEF = ['budget', 'area', 'run', 'sites', 'background', 'start']
const EXTRAS = ['cash', 'hours', 'venue', 'food', 'rules', 'notes']
const ORDER = [...BRIEF, ...EXTRAS].map(id => QUESTIONS.find(q => q.id === id)!)
const KEYS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

const firstOpen = (done: Record<string, boolean>, from = 0) => {
  const next = ORDER.findIndex((q, i) => i >= from && !done[q.id])
  return next === -1 ? ORDER.length : next
}

/** The answer in a few words, for the row under the questions. */
function shortAnswer(id: string, d: FormData): string {
  switch (id) {
    case 'budget': return BUDGET_BANDS.find(b => b.min === d.budget_min && b.max === d.budget_max)?.label ?? ''
    case 'area': return [...d.preferred_locations.map(v => UK_CITIES.find(c => c.value === v)?.label ?? v), d.other_location.trim()].filter(Boolean).join(', ')
    case 'start': return d.timelineLabel === 'Now' ? 'Start now' : `Start in ${d.timelineLabel}`
    default: return QUESTIONS.find(q => q.id === id)?.options?.find(o => Object.entries(o.set).every(([k, v]) => d[k as keyof FormData] === v))?.label ?? ''
  }
}

type Top = { category: string; score: number }[]

export default function DesktopQuiz() {
  const router = useRouter()
  const [answers, setAnswers] = useState(loadAnswers)
  const { data, done } = answers
  const [step, setStep] = useState(() => {
    // Coming back with only optional ones skipped goes to the end, not back to a question they passed on.
    const next = ORDER.findIndex(x => !x.optional && !answers.done[x.id])
    return next === -1 ? ORDER.length : next
  })
  const [top, setTop] = useState<Top | null>(null)
  const [latest, setLatest] = useState('Your matches update as you answer.')
  const [loading, setLoading] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  const q = ORDER[step]
  const answered = ORDER.filter(x => done[x.id]).length
  const started = answered > 0
  const briefDone = BRIEF.every(id => done[id])
  const canGo = BRIEF.filter(id => done[id]).length >= 2
  // Only what's scored, so the live strip stays still for the questions that are just for the call.
  const query = answersQuery({ ...data, food: [], rule_out: [], goals: '' }, done)
  const multi = q?.multi
  const heading = q ? titleFor(q, answers) : ''
  const cashMax = Math.min(LIQUID_MAX, data.budget_max)

  useEffect(() => { saveAnswers(answers) }, [answers])

  // Once read, take the website's answers out of the address so a refresh doesn't reset things.
  useEffect(() => {
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
  }, [])

  // Re-score as answers change. A short wait so typing or dragging sends one request, not dozens.
  const shown = useRef<Top | null>(null)
  useEffect(() => {
    if (!started) { setTop(null); shown.current = null; return }
    let old = false
    const timer = setTimeout(async () => {
      const now = await previewMatches(query).catch(() => null)
      if (old || !now) return
      const was = shown.current?.[0], best = now[0]
      setLatest(
        !best ? 'Nothing fits those answers right now. Try changing one.'
          : !was || was.category !== best.category ? `${best.category} is your best fit so far.`
          : best.score !== was.score ? `${best.category} went from ${was.score} to ${best.score}.`
          : 'No change at the top.')
      shown.current = now
      setTop(now)
    }, 250)
    return () => { old = true; clearTimeout(timer) }
  }, [query, started])

  useEffect(() => {
    if (moved.current) title.current?.focus({ preventScroll: true })
  }, [step])

  function goTo(n: number) {
    moved.current = true
    setStep(n)
  }

  const update = (set: Partial<FormData>, id: string, isDone = true) =>
    setAnswers(a => ({ ...a, data: { ...a.data, ...set }, done: { ...a.done, [id]: isDone } }))

  function pick(o: Option) {
    const next = withOption(answers, q.id, o)
    setAnswers(next)
    goTo(firstOpen(next.done, step))
  }

  function finish(hash = '') {
    setLoading(true)
    router.push(resultsUrl(data, done) + hash)
  }

  const count = step < BRIEF.length ? `${step + 1} of ${BRIEF.length}` : `${step - BRIEF.length + 1} of ${EXTRAS.length}`
  const optClass = (on: boolean) =>
    `flex min-h-[58px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${on ? 'border-brand-green bg-brand-green text-white' : 'border-[#D5DCD5] bg-white hover:border-brand-green'}`
  const option = (key: string, i: number, label: string, on: boolean, onClick: () => void, sub?: string) => (
    <button key={key} type="button" aria-pressed={on} onClick={onClick} className={optClass(on)}>
      <span aria-hidden="true" className={`flex h-6 w-6 flex-none items-center justify-center rounded-md border font-mono text-[11px] font-semibold ${on ? 'border-[#C8924A] bg-[#C8924A] text-[#161A16]' : 'border-[#D5DCD5] text-[#4A524A]'}`}>{KEYS[i]}</span>
      <span>
        <span className="block text-[15px] font-semibold">{label}</span>
        {sub && <span className={`block text-xs ${on ? 'text-[#D5DDD6]' : 'text-[#5B635B]'}`}>{sub}</span>}
      </span>
    </button>
  )

  return (
    <div data-own-frame className="min-h-dvh bg-white text-[#161A16]">
      <DesktopHeader progress={(answered / ORDER.length) * 100}>
        <span className="font-mono text-xs uppercase text-[#5B635B]">{!q ? 'Ready · your shortlist' : `${step < BRIEF.length ? 'Your brief' : 'Last bits'} · ${count}`}</span>
        <span className="font-mono text-[11px] text-[#5B635B]">Free · about 2 minutes</span>
      </DesktopHeader>

      {/* Live match strip */}
      <section aria-label="Live match" className="border-b border-[#E3E8E3] bg-[#F6F8F6]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center gap-x-10 gap-y-4 px-8 py-[18px]">
          <div className="min-w-[260px] flex-1">
            <p className="flex items-center gap-2 font-mono text-[11px] tracking-[.08em] text-brand-green">
              <span aria-hidden="true" className={`h-[7px] w-[7px] rounded-full ${top?.length ? 'bg-[#C8924A]' : 'bg-[#8E988F]'}`} />LIVE MATCH
            </p>
            <p className="mt-1 flex items-baseline gap-2.5">
              {top?.[0] && <span className="font-mono text-[40px] font-semibold leading-none text-brand-green">{top[0].score}</span>}
              <span className="text-[#4A524A]">{top?.[0] ? 'out of 100 for your best fit so far' : top ? 'No match just yet' : answered ? 'Scoring your answers…' : 'Answer anything to see your best fits.'}</span>
            </p>
            <p className="mt-1.5 text-sm text-[#4A524A]" aria-live="polite"><span className="font-mono text-[10px] text-[#8A5F26]">LATEST · </span>{latest}</p>
          </div>
          <div aria-hidden="true" className="flex h-24 min-w-[300px] flex-[1.4] items-end justify-center gap-4">
            {[0, 1, 2].map(i => {
              const m = top?.[i]
              return (
                <div key={i} className="flex h-full max-w-[130px] flex-1 flex-col items-center justify-end gap-1">
                  <span className={`font-mono text-[11px] font-semibold ${m && i === 0 ? 'text-[#8A5F26]' : 'text-[#5B635B]'}`}>{m ? m.score : '–'}</span>
                  <span className={`w-full max-w-14 rounded-b-sm rounded-t-md transition-[height] duration-300 motion-reduce:transition-none ${!m ? 'bg-[#DCE2DC]' : i === 0 ? 'bg-[#C8924A]' : 'bg-brand-green'}`} style={{ height: m ? Math.max(6, m.score * 0.6) : 24 }} />
                  <span className="w-full truncate text-center font-mono text-[10px] text-[#5B635B]">{m ? m.category : ['1st', '2nd', '3rd'][i]}</span>
                </div>
              )
            })}
          </div>
          <div className="text-center">
            <button type="button" disabled={!canGo || loading} onClick={() => finish()} className={`${buttonClass} min-h-[50px] px-[22px] text-base ${canGo ? 'bg-brand-green text-white' : 'bg-[#E3E8E3] text-[#5B635B]'}`}>
              {loading ? 'Getting your matches…' : <>See my matches <span aria-hidden="true">↗</span></>}
            </button>
            <p className="mt-1 text-[11px] text-[#5B635B]">{canGo ? (!q ? 'All done' : multi || q.id === 'notes' ? 'Or add a bit more for your call' : 'Or keep going for a sharper list') : 'Answer 2 to unlock'}</p>
          </div>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1320px] flex-wrap items-stretch gap-5 px-8 pb-12 pt-8">
        <section aria-label="Questions" className="flex min-w-0 flex-[3_1_480px] flex-col gap-[18px] rounded-[20px] border border-[#D5DCD5] bg-white p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 font-mono text-[11px] tracking-[.08em] text-brand-green"><span className="rounded-md bg-brand-green px-2 py-[3px] text-white">RECOMMENDED</span>ANSWER A FEW QUESTIONS</span>
            <span aria-hidden="true" className="flex gap-1">
              {ORDER.map((x, i) => <i key={x.id} className={`h-1.5 rounded-full ${i === step ? 'w-[22px] bg-brand-green' : done[x.id] ? 'w-2 bg-[#8FA38F]' : 'w-2 bg-[#E3E8E3]'}`} />)}
            </span>
          </div>

          {step === 0 && answers.from && (
            <p className="rounded-xl bg-[#FBF4EA] px-4 py-3 text-sm text-[#4A3A22]"><b>You started from {answers.from}.</b> That’s one option, not a filter. We’ll score you against every brand we work with.</p>
          )}

          {q ? (
            <>
              <div>
                <p className="font-mono text-xs uppercase text-[#8A5F26]">{step < BRIEF.length ? count : `Last bits · ${count}`}</p>
                <h1 ref={title} tabIndex={-1} className="mt-1.5 text-[clamp(26px,3vw,34px)] font-bold leading-[1.1] tracking-[-0.035em] outline-none">{heading}</h1>
                <p className="mt-1.5 text-[#4A524A]">{q.hint}</p>
              </div>

              {q.options && (
                <div role="group" aria-label={heading} className={`grid gap-2 ${q.id === 'budget' || q.id === 'start' ? 'grid-cols-[repeat(auto-fit,minmax(160px,1fr))]' : ''}`}>
                  {q.options.map((o, i) => option(o.label, i, o.label, isPicked(answers, q.id, o), () => pick(o), o.sub))}
                </div>
              )}

              {q.id === 'area' && (
                <>
                  <div role="group" aria-label={heading} className="grid grid-cols-[repeat(auto-fit,minmax(158px,1fr))] gap-2">
                    {UK_CITIES.map((c, i) => {
                      const on = data.preferred_locations.includes(c.value)
                      return option(c.value, i, c.label, on, () => {
                        const next = on ? data.preferred_locations.filter(v => v !== c.value) : [...data.preferred_locations, c.value]
                        update({ preferred_locations: next }, 'area', next.length > 0 || !!data.other_location.trim())
                      })
                    })}
                  </div>
                  <label className="text-sm font-semibold">Somewhere else?
                    <input type="text" value={data.other_location} maxLength={60} placeholder="e.g. Kent"
                      onChange={e => update({ other_location: e.target.value }, 'area', data.preferred_locations.length > 0 || !!e.target.value.trim())}
                      className="mt-1.5 block w-full rounded-xl border border-[#D5DCD5] px-3.5 py-3 text-base font-normal outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green" />
                  </label>
                </>
              )}

              {q.id === 'cash' && (
                <div>
                  <p aria-hidden="true" className="mb-3 text-5xl font-bold tracking-tight text-brand-green">{formatLiquid(data.liquid_capital)}{data.liquid_capital >= LIQUID_MAX ? '+' : ''}</p>
                  <input type="range" min={0} max={cashMax} step={LIQUID_STEP} value={data.liquid_capital} aria-label={heading} aria-valuetext={formatLiquid(data.liquid_capital)}
                    onPointerUp={() => update({ }, 'cash')} onChange={e => update({ liquid_capital: Number(e.target.value) }, 'cash')} className="phone-range w-full" />
                  <div className="mt-1 flex justify-between text-[13px] text-[#5B635B]"><span>£0</span><span>{formatLiquid(cashMax)}{cashMax >= LIQUID_MAX ? '+' : ''}</span></div>
                </div>
              )}

              {q.id === 'venue' && (
                <div role="group" aria-label={heading} className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2">
                  {FORMAT_TYPES.map((f, i) => option(f.value, i, f.label, data.format_types.includes(f.value), () => {
                    const next = toggleValue(data.format_types, f.value)
                    update({ format_types: next }, 'venue', next.length > 0)
                  }))}
                </div>
              )}

              {multi && (
                <div role="group" aria-label={heading} className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-2">
                  {multi.values.map((v, i) => option(v, i, v, data[multi.field].includes(v), () => {
                    const next = toggleValue(data[multi.field], v, multi.any)
                    update({ [multi.field]: next }, q.id, next.length > 0)
                  }))}
                </div>
              )}

              {q.id === 'notes' && (
                <textarea value={data.goals} rows={4} maxLength={1200} aria-label={heading} placeholder="e.g. I’ve run a pub kitchen for eight years"
                  onChange={e => update({ goals: e.target.value }, 'notes', !!e.target.value.trim())}
                  className="w-full resize-none rounded-xl border border-[#D5DCD5] px-3.5 py-3 text-base outline-none focus:border-brand-green focus:ring-1 focus:ring-brand-green" />
              )}

              <div className="flex items-center justify-between gap-2.5">
                <div className="flex gap-1.5">
                  {step > 0 && <button type="button" onClick={() => goTo(step - 1)} className={outlineClass}>Back</button>}
                  {!done[q.id] && <button type="button" onClick={() => goTo(firstOpen(done, step + 1))} className={`${buttonClass} font-semibold text-[#5B635B]`}>Skip</button>}
                </div>
                {q.id === 'cash' && !done.cash && <button type="button" onClick={() => { update({}, 'cash'); goTo(firstOpen({ ...done, cash: true }, step + 1)) }} className={outlineClass}>Use {formatLiquid(data.liquid_capital)} <span aria-hidden="true">→</span></button>}
                {done[q.id] && <button type="button" onClick={() => goTo(firstOpen(done, step + 1))} className={`${buttonClass} bg-brand-green text-white`}>Continue <span aria-hidden="true">→</span></button>}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3.5 py-2">
              <p className="font-mono text-xs text-[#8A5F26]">ALL DONE</p>
              <h1 ref={title} tabIndex={-1} className="text-[clamp(26px,3vw,34px)] font-bold leading-[1.1] tracking-[-0.035em] outline-none">{canGo ? 'Your shortlist is ready.' : 'We need a bit more to go on.'}</h1>
              <p className="text-[#4A524A]">{canGo ? 'See what fits, then Harry or Ben will talk you through the names on a free call.' : 'Answer at least two from the list below and we’ll show your matches.'}</p>
              <div className="flex gap-2.5">
                {canGo && <button type="button" disabled={loading} onClick={() => finish()} className={`${buttonClass} min-h-[54px] px-[22px] text-base bg-brand-green text-white`}>See my matches <span aria-hidden="true">↗</span></button>}
                <button type="button" onClick={() => goTo(ORDER.length - 1)} className={`${outlineClass} min-h-[54px] px-[22px] text-base`}>Back</button>
              </div>
            </div>
          )}

          <div className="mt-auto border-t border-[#EEF1EE] pt-4">
            <p className={`${monoLabel} mb-2 text-[#5B635B]`}>Your answers · tap to change</p>
            <div className="flex flex-wrap gap-1.5">
              {BRIEF.map((id, i) => {
                const has = done[id]
                return (
                  <button key={id} type="button" onClick={() => goTo(i)} className={`inline-flex min-h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold ${has ? 'border-[#D5DCD5] bg-[#EEF1EE]' : 'border-dashed border-[#C9D0CA] text-[#4A524A]'}`}>
                    <span aria-hidden="true">{has ? '✓' : '○'}</span>{has ? shortAnswer(id, data) : ORDER[i].title.replace('?', '')}
                  </button>
                )
              })}
            </div>
          </div>
        </section>

        <div aria-hidden="true" className="flex flex-none flex-col items-center justify-center gap-2 px-0.5 max-[960px]:w-full max-[960px]:flex-row">
          <span className="w-px flex-1 bg-[#D5DCD5] max-[960px]:h-px max-[960px]:w-auto" />
          <b className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D5DCD5] font-mono text-[11px] font-semibold text-[#5B635B]">OR</b>
          <span className="w-px flex-1 bg-[#D5DCD5] max-[960px]:h-px max-[960px]:w-auto" />
        </div>

        <aside aria-label="AI assistant, coming soon" className="flex min-w-0 flex-[2_1_380px] flex-col overflow-hidden rounded-[20px] bg-[#161A16] text-[#E4E9E4]">
          <div className="border-b border-[#2A332B] px-[22px] py-5">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 font-mono text-[11px] tracking-[.08em] text-[#E8C9A0]">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#C8924A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z" /></svg>
                AI MATCHING ASSISTANT
              </span>
              <Soon />
            </div>
            <h2 className="mt-2 text-xl font-semibold leading-tight tracking-tight text-white">Explain exactly what you want, and it fills in the answers for you.</h2>
            <p className="mt-1.5 text-[13px] text-[#A9B5AA]">It builds your brief in a few messages. Brand names, numbers and advice come from Harry or Ben on your call.</p>
          </div>
          <div className="flex flex-1 flex-col gap-3.5 px-[22px] py-[18px]">
            <div aria-hidden="true" className="flex min-h-[52px] items-center gap-2 rounded-xl border border-[#2F3A30] bg-[#1E241F] py-1.5 pl-3.5 pr-1.5 text-sm text-[#8E988F]"><span className="min-w-0 flex-1 truncate">e.g. £120k, near Manchester, ran a pub kitchen…</span><Soon /></div>
            <p className="text-sm text-[#C9D3CA]">The assistant isn’t switched on yet. For now, answer the questions here. They take about two minutes, and anything else you can tell Harry or Ben on your call.</p>
          </div>
          {briefDone && (
            <div className="border-t border-[#2A332B] px-4 pb-[18px] pt-3.5">
              <div className="flex flex-col gap-2.5 rounded-[14px] bg-[#C8924A] p-4 text-[#161A16]">
                <p className={monoLabel}>Brief complete · next step</p>
                <p className="text-lg font-bold leading-tight">Your brief is ready. Let’s talk it through.</p>
                <p className="text-sm">A free call with Harry or Ben: your matches by name, the real numbers, and answers to your questions.</p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={loading} onClick={() => finish('#details')} className={`${buttonClass} bg-[#161A16] text-white`}>Request a call</button>
                  <button type="button" disabled={loading} onClick={() => finish()} className={`${buttonClass} border border-[#161A16]/35 font-semibold`}>See my shortlist first</button>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
      <CookieLine />
    </div>
  )
}
