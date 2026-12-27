import { createAdminClient } from '@/lib/supabase/admin'
import { DEFAULT_WEIGHTS, scoreMatchDetailed, type MatchWeights } from '@/lib/matching'
import type { FranchiseeProfile, FranchisorProfile } from '@/lib/supabase/types'
import { FOODS, RULE_OUTS } from '../quiz'
import type { QuizData } from './useLeadForm'

/** One match as the visitor sees it. This reaches the browser, so never add the brand's name. */
export interface PublicMatch {
  category: string
  score: number
  reasons: string[]
  investment: string | null
  teaser: string | null
  area: string | null
  parts: { label: string; percent: number }[]
}

/** Reads the answers out of the address. Anything skipped comes back as null. */
export function readAnswers(params: URLSearchParams): QuizData {
  const num = (k: string) => {
    const v = params.get(k)
    return v && Number.isFinite(Number(v)) ? Number(v) : null
  }
  const yesNo = (k: string) => (params.get(k) === 'true' ? true : params.get(k) === 'false' ? false : null)
  const list = (k: string) => (params.get(k) ?? '').split(',').filter(Boolean)
  return {
    bmin: num('bmin'),
    bmax: num('bmax'),
    liquid_capital: num('liq'),
    operator_model: params.get('op') || null,
    experience: params.get('exp') || null,
    full_time_available: yesNo('ft'),
    multi_site_interest: yesNo('ms'),
    timeline_months: num('tl'),
    format_types: list('fmt'),
    preferred_locations: list('loc'),
    other_location: params.get('oloc') ?? '',
    food: list('food').filter(v => FOODS.includes(v)),
    rule_out: list('out').filter(v => RULE_OUTS.includes(v)),
    goals: params.get('goals') ?? '',
  }
}

function investmentText(f: FranchisorProfile): string | null {
  return f.investment_display
    ?? (f.investment_min && f.investment_max
      ? `£${(f.investment_min / 1000).toFixed(0)}k – £${(f.investment_max / 1000).toFixed(0)}k`
      : null)
}

/** The rows of "How it scored". Each shows the share of that part's points the match earned,
    and is left out if that question was skipped. */
const PARTS: [string, (keyof MatchWeights)[], (a: QuizData) => boolean][] = [
  ['Budget', ['budget'], a => a.bmax !== null],
  ['Area', ['location'], a => a.preferred_locations.length > 0],
  ['How you’d run it', ['operator', 'full_time'], a => !!a.operator_model],
  ['Background', ['experience'], a => !!a.experience],
  ['Timing', ['timeline'], a => a.timeline_months !== null],
  ['Venue', ['format'], a => a.format_types.length > 0],
  ['Room to grow', ['multi_site'], a => a.multi_site_interest === true],
]

/** The best three matches for these answers, scored on the live brands. */
export async function topMatches(a: QuizData): Promise<PublicMatch[]> {
  const { data: franchisors } = await createAdminClient()
    .from('franchisor_profiles')
    .select('*')
    .eq('status', 'active')

  const now = new Date().toISOString()
  const pseudo: FranchiseeProfile = {
    id: 'temp',
    user_id: 'temp',
    investment_min: a.bmin,
    investment_max: a.bmax,
    liquid_capital: a.liquid_capital,
    preferred_locations: a.preferred_locations,
    operator_model: a.operator_model as FranchiseeProfile['operator_model'],
    experience: a.experience as FranchiseeProfile['experience'],
    // Same stand-ins for a skipped answer as /api/leads uses when it saves the matches.
    full_time_available: a.full_time_available ?? true,
    multi_site_interest: a.multi_site_interest ?? false,
    timeline_months: a.timeline_months,
    sectors: ['food-beverage'],
    format_types: a.format_types,
    goals: a.goals,
    status: 'active',
    tier_2_unlocked: false,
    invited_at: null, activated_at: null, signed_at: null, assigned_admin: null,
    meeting_notes: null, internal_rating: null,
    created_at: now,
    updated_at: now,
  }

  return ((franchisors ?? []) as FranchisorProfile[])
    .map(f => ({ f, ...scoreMatchDetailed(pseudo, f) }))
    .filter(m => m.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 3)
    .map(({ f, score, reasons, parts }) => ({
      category: f.category || 'Hospitality',
      score,
      reasons,
      investment: investmentText(f),
      teaser: f.teaser?.replace(/\s*—\s*/g, ', ') ?? null,
      area: f.locations_display,
      parts: PARTS.filter(([, , answered]) => answered(a)).map(([label, keys]) => {
        const sum = (w: MatchWeights) => keys.reduce((n, k) => n + w[k], 0)
        return { label, percent: Math.round((sum(parts) / sum(DEFAULT_WEIGHTS)) * 100) }
      }),
    }))
}
