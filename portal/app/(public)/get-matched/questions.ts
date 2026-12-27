// The questions and the saved answers, shared by the desktop matcher and the phone matcher.
import { BUDGET_BANDS, FOODS, FOOD_ANY, LIQUID_MAX, RULE_OUTS, TIMELINES, answersFromLink, guideFromLink, initial, type FormData, type LinkId } from './quiz'

export type Option = { label: string; sub?: string; set: Partial<FormData> }
export type Question = {
  id: string
  topic: string
  title: string
  hint: string
  options?: Option[]          // tap one and it moves on
  multi?: { field: 'food' | 'rule_out'; values: string[]; any?: string } // pick any number
  ready?: (d: FormData) => boolean
  optional?: boolean
}

export const QUESTIONS: Question[] = [
  {
    id: 'budget', topic: 'Free franchise match · 2 minutes', title: 'What could you invest in total?', hint: 'A rough range is fine.',
    options: BUDGET_BANDS.map(b => ({ label: b.label, set: { budget_min: b.min, budget_max: b.max } })),
  },
  { id: 'cash', topic: 'Your budget', title: 'How much cash do you have to invest now?', hint: 'Slide to set it. Leave out any loan.' },
  {
    id: 'start', topic: 'Your timing', title: 'When do you want to start?', hint: 'Pick the closest one.',
    options: TIMELINES.map(t => ({ label: t.label, sub: t.sub, set: { timelineLabel: t.label, timeline_months: t.value } })),
  },
  {
    id: 'run', topic: 'How you’d run it', title: 'How do you want to run it?', hint: 'Pick the closest one.',
    options: [
      { label: 'Hands-on', sub: 'I’ll run it myself, day to day', set: { operator_model: 'owner-operator' } },
      { label: 'Hire a manager', sub: 'A manager runs it day to day', set: { operator_model: 'hire-manager' } },
      { label: 'Open to either', sub: 'I’ll see what fits best', set: { operator_model: 'either' } },
    ],
  },
  { id: 'venue', topic: 'How you’d run it', title: 'What kind of venue?', hint: 'Pick any that interest you.', optional: true },
  {
    id: 'hours', topic: 'How you’d run it', title: 'Would this be full time for you?', hint: 'Some brands need a full-time owner.',
    options: [
      { label: 'Yes, full time', set: { full_time_available: true } },
      { label: 'No, part time', set: { full_time_available: false } },
    ],
  },
  {
    id: 'sites', topic: 'How you’d run it', title: 'Do you want more than one site?', hint: 'Now or later on.',
    options: [
      { label: 'Yes, I want to grow', set: { multi_site_interest: true } },
      { label: 'Single site for now', set: { multi_site_interest: false } },
    ],
  },
  {
    id: 'background', topic: 'About you', title: 'What’s your background?', hint: 'Pick the closest one.',
    options: [
      { label: 'First venture', sub: 'New to business ownership', set: { experience: 'none' } },
      { label: 'Management experience', sub: 'I’ve led teams before', set: { experience: 'management' } },
      { label: 'F&B / hospitality', sub: 'I know the industry', set: { experience: 'food-beverage' } },
    ],
  },
  {
    id: 'area', topic: 'About you', title: 'Where would you open?', hint: 'Pick as many as you like.',
    ready: d => d.preferred_locations.length > 0 || d.other_location.trim() !== '',
  },
  {
    id: 'food', topic: 'For your call', title: 'What would you love to run?', hint: 'Pick as many as you like. We’ll use this on your call. It doesn’t change your scores.', optional: true,
    multi: { field: 'food', values: FOODS, any: FOOD_ANY },
  },
  {
    id: 'rules', topic: 'For your call', title: 'Anything you’d rule out?', hint: 'Pick any that apply. We’ll go through them on your call. They don’t change your scores.', optional: true,
    multi: { field: 'rule_out', values: RULE_OUTS },
  },
  { id: 'notes', topic: 'Last one', title: 'Anything else we should know?', hint: 'Optional. Skip it if not.', optional: true },
]

/** The question as asked. The cash one names the budget they picked, as it can come several questions later. */
export function titleFor(q: Question, { data, done }: Pick<Answers, 'data' | 'done'>): string {
  const band = BUDGET_BANDS.find(b => b.min === data.budget_min && b.max === data.budget_max)
  if (q.id !== 'cash' || !done.budget || !band) return q.title
  const budget = band.label.replace('Under', 'under').replace('+', ' or more')
  return `Your budget is ${budget}. How much of it do you have in cash now?`
}

const SAVED = 'ff_match_answers'

// linked: questions already answered on the website, so not asked again
// from: the sector guide they came from, only for the line that says it isn't a filter
export type Answers = { data: FormData; done: Record<string, boolean>; linked: LinkId[]; from?: string }
export const toAsk = (linked: LinkId[]) => QUESTIONS.filter(q => !(linked as string[]).includes(q.id))

// Kept for this tab only, so going back from the results or refreshing doesn't start again.
export function loadAnswers(): Answers {
  const link = answersFromLink(window.location.search)
  const from = guideFromLink(window.location.search)
  if (link.ids.length) {
    return { data: { ...initial, ...link.data }, done: Object.fromEntries(link.ids.map(id => [id, true])), linked: link.ids, from }
  }
  try {
    const saved = JSON.parse(sessionStorage.getItem(SAVED) || 'null')
    if (saved?.data && saved?.done) return { data: { ...initial, ...saved.data }, done: saved.done, linked: saved.linked ?? [], from: from ?? saved.from }
  } catch { /* start fresh */ }
  return { data: initial, done: {}, linked: [], from }
}

export function saveAnswers(answers: Answers) {
  try { sessionStorage.setItem(SAVED, JSON.stringify(answers)) } catch { /* private mode */ }
}

export function withOption({ data, done, linked, from }: Answers, id: string, o: Option): Answers {
  const next = { ...data, ...o.set }
  // Cash can't be more than the total they've just picked.
  next.liquid_capital = Math.min(next.liquid_capital, next.budget_max ?? LIQUID_MAX)
  return { data: next, done: { ...done, [id]: true }, linked, from }
}

export const isPicked = ({ data, done }: Answers, id: string, o: Option) =>
  !!done[id] && Object.entries(o.set).every(([k, v]) => data[k as keyof FormData] === v)
