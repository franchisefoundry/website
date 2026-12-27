// Shared by the desktop matcher (DesktopQuiz) and the phone matcher (PhoneQuiz), so both
// ask for the same answers and hand them to the results page in the same way.
import { UK_CITIES } from '@/lib/supabase/types'

export const TIMELINES = [
  { value: '3',  label: 'Now',          sub: 'Ready to go' },
  { value: '3',  label: '1–3 months',   sub: 'Very soon' },
  { value: '6',  label: '3–6 months',   sub: 'Exploring' },
  { value: '12', label: '6–12 months',  sub: 'Planning ahead' },
  { value: '24', label: '12+ months',   sub: 'Future goal' },
]

/** The same bands, in the same order, as the budget box on the website's home page. */
export const BUDGET_BANDS = [
  { label: 'Under £50k',     min: 0,       max: 50_000 },
  { label: '£50k to £100k',  min: 50_000,  max: 100_000 },
  { label: '£100k to £150k', min: 100_000, max: 150_000 },
  { label: '£150k to £250k', min: 150_000, max: 250_000 },
  { label: '£250k+',         min: 250_000, max: 1_500_000 },
]

export const LIQUID_MAX = 500_000
export const LIQUID_STEP = 5_000

export function formatLiquid(v: number): string {
  if (v >= 1_000_000) return `£${(v / 1_000_000).toFixed(1).replace('.0', '')}m`
  if (v === 0) return '£0'
  return `£${v / 1_000}k`
}

// Saved in the lead's notes for the call. Brands hold no data on either yet, so neither is scored.
export const FOOD_ANY = 'Open to anything'
export const FOODS = ['Coffee', 'Drinks & bubble tea', 'Bakery', 'Sandwiches & delis', 'Quick service', 'Pizza', 'Asian', 'Healthy & bowls', 'Desserts', FOOD_ANY]
export const RULE_OUTS = ['Trading past 10pm', 'Regular weekend shifts', 'Teams of 15 or more']

export type FormData = {
  budget_min: number
  budget_max: number
  liquid_capital: number
  timelineLabel: string
  timeline_months: string
  operator_model: string
  format_types: string[]
  full_time_available: boolean
  multi_site_interest: boolean
  experience: string
  preferred_locations: string[]
  other_location: string
  food: string[]
  rule_out: string[]
  goals: string
}

export const initial: FormData = {
  budget_min: 100_000,
  budget_max: 250_000,
  liquid_capital: 25_000,
  timelineLabel: '',
  timeline_months: '',
  operator_model: '',
  format_types: [],
  full_time_available: true,
  multi_site_interest: false,
  experience: '',
  preferred_locations: [],
  other_location: '',
  food: [],
  rule_out: [],
  goals: '',
}

/** Adds or removes a choice. The "any" one ("No preference") can't be combined with the others. */
export function toggleValue(current: string[], val: string, any = 'flexible'): string[] {
  if (val === any) return current.includes(any) ? [] : [any]
  const without = current.filter(v => v !== any)
  return without.includes(val) ? without.filter(v => v !== val) : [...without, val]
}

/** The answers as an address query. With `done`, anything skipped is left out rather than guessed. */
export function answersQuery(data: FormData, done?: Record<string, boolean>): string {
  const params = new URLSearchParams()
  const has = (id: string) => !done || !!done[id]
  if (has('budget')) {
    params.set('bmin', String(data.budget_min))
    params.set('bmax', String(data.budget_max))
  }
  if (has('cash')) params.set('liq', String(data.liquid_capital))
  if (has('run')) params.set('op', data.operator_model)
  if (has('background')) params.set('exp', data.experience)
  if (has('hours')) params.set('ft', String(data.full_time_available))
  if (has('sites')) params.set('ms', String(data.multi_site_interest))
  if (has('start')) params.set('tl', data.timeline_months)
  if (data.format_types.length) params.set('fmt', data.format_types.join(','))
  if (data.preferred_locations.length) params.set('loc', data.preferred_locations.join(','))
  if (data.other_location.trim()) params.set('oloc', data.other_location.trim())
  if (data.food.length) params.set('food', data.food.join(','))
  if (data.rule_out.length) params.set('out', data.rule_out.join(','))
  if (data.goals.trim()) params.set('goals', data.goals.trim())
  return params.toString()
}

export const resultsUrl = (data: FormData, done?: Record<string, boolean>) => `/get-matched/results?${answersQuery(data, done)}`

export type LinkId = 'budget' | 'start' | 'area'
export type LinkAnswers = { data: Partial<FormData>; ids: LinkId[] }

// The website's "start" box: Now, In 6 months, 12 months+
const LINK_STARTS = ['Now', '3–6 months', '12+ months']
const LINK_START_TEXT = ['Starting now', 'Starting in about 6 months', 'Starting in 12 months or more']

/**
 * Answers already given before arriving, e.g. /get-matched?budget=2&area=Leeds&start=1
 *   budget  0 to 4, a row of BUDGET_BANDS
 *   start   0 to 2, a row of LINK_STARTS
 *   area    a place name
 * Anything else is ignored, and that question is asked as normal.
 */
export function answersFromLink(search: string): LinkAnswers {
  const params = new URLSearchParams(search)
  const data: Partial<FormData> = {}
  const ids: LinkId[] = []
  const pick = <T,>(name: string, list: T[]): T | undefined => {
    const v = params.get(name)
    return v && /^\d$/.test(v) ? list[Number(v)] : undefined
  }

  const band = pick('budget', BUDGET_BANDS)
  if (band) { data.budget_min = band.min; data.budget_max = band.max; ids.push('budget') }

  const timeline = TIMELINES.find(t => t.label === pick('start', LINK_STARTS))
  if (timeline) { data.timelineLabel = timeline.label; data.timeline_months = timeline.value; ids.push('start') }

  const area = (params.get('area') ?? '').trim()
  if (/^\p{L}[\p{L} ,.'’&-]{1,59}$/u.test(area)) {
    const city = UK_CITIES.find(c => c.label.toLowerCase() === area.toLowerCase())
    if (city) data.preferred_locations = [city.value]
    else data.other_location = area
    ids.push('area')
  }
  return { data, ids }
}

// The website's sector guides, by the last part of their address. Someone who arrives from one is told
// it's only where they started. It isn't scored.
const GUIDES: Record<string, string> = {
  coffee: 'Coffee', drinks: 'Drinks', bakery: 'Bakery', sandwiches: 'Sandwiches', 'quick-service': 'Quick service',
  pizza: 'Pizza', 'asian-food': 'Asian food', desserts: 'Desserts', 'healthy-food': 'Healthy food',
  mobile: 'Mobile and food trucks', kiosks: 'Kiosks and concessions', 'delivery-only': 'Delivery-only kitchens', 'manager-run': 'Manager-run and multi-site',
}

/** The guide in the address, e.g. ?from=coffee gives "Coffee". Anything we don't know is ignored. */
export function guideFromLink(search: string): string | undefined {
  const slug = new URLSearchParams(search).get('from') ?? ''
  return Object.hasOwn(GUIDES, slug) ? GUIDES[slug] : undefined
}

/** "£100k to £150k · Leeds · 3–6 months", for showing what came across. */
export function linkSummary(data: FormData, ids: LinkId[]): string {
  const places = data.preferred_locations.map(v => UK_CITIES.find(c => c.value === v)?.label ?? v)
  const text: Record<LinkId, string | undefined> = {
    budget: BUDGET_BANDS.find(b => b.min === data.budget_min && b.max === data.budget_max)?.label,
    area: [...places, data.other_location].filter(Boolean).join(', '),
    start: LINK_START_TEXT[LINK_STARTS.indexOf(data.timelineLabel)],
  }
  return (['budget', 'area', 'start'] as const).filter(id => ids.includes(id)).map(id => text[id]).filter(Boolean).join(' · ')
}
