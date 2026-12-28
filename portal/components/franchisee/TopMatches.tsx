import type { PublicMatch } from '@/app/(public)/get-matched/results/score'
import { plainReasons } from '@/app/(public)/get-matched/results/reasons'
import { scoreColour } from '@/lib/matching'

/** The matches a candidate saw on the website, shown until we assign them a brand. No names. */
export function TopMatches({ matches }: { matches: PublicMatch[] }) {
  return (
    <div className="max-w-3xl space-y-4">
      <div className="bg-ff-green-soft border border-ff-green/20 rounded-2xl px-5 py-4">
        <p className="text-sm font-semibold text-ff-green">Next step: Harry or Ben will call you</p>
        <p className="text-xs text-ink-2 mt-1 leading-relaxed">We’ll name the brands, talk through what fits and agree which one to take forward.</p>
      </div>
      {matches.map((m, i) => (
        <div key={i} className="bg-surface border border-line rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-ink min-w-0">{m.category}</p>
            <span className={`shrink-0 text-xs font-semibold px-2.5 py-1 rounded-full ${scoreColour(m.score)}`}>{m.score}% match</span>
          </div>
          {m.teaser && <p className="text-sm text-ink-2 mt-2 leading-relaxed">{m.teaser}</p>}
          <div className="flex flex-wrap gap-x-6 gap-y-2 mt-3 text-xs">
            {m.investment && <div><p className="text-ink-3 mb-0.5">Investment</p><p className="font-semibold text-ink">{m.investment}</p></div>}
            {m.area && <div><p className="text-ink-3 mb-0.5">Where</p><p className="font-semibold text-ink">{m.area}</p></div>}
          </div>
          {plainReasons(m.reasons).length > 0 && (
            <ul className="flex flex-wrap gap-1.5 mt-3">
              {plainReasons(m.reasons).map(r => <li key={r} className="text-[11px] font-medium text-ff-green bg-ff-green/10 rounded-full px-2 py-0.5">✓ {r}</li>)}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}
