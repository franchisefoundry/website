import type { ReactNode } from 'react'

/** The phone matcher's frame, in the website v2 look: header, one screen of content, bottom bar. */
export function PhoneShell({ kind, label, progress, bar, children, className = '' }: {
  kind: 'quiz' | 'results'
  label: string
  progress?: number
  bar?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <div data-phone-app={kind} className={`flex min-h-dvh flex-col bg-white text-[#161A16] ${className}`}>
      <header className="sticky top-0 z-10 flex h-[60px] flex-none items-center gap-3 border-b border-[#E3E8E3] bg-white px-4">
        <a href="https://franchisefoundry.co.uk" className="flex min-h-11 items-center gap-2 text-[15px] font-extrabold tracking-tight">
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="3" y="5" width="8" height="15" rx="1" fill="#8FA38F" />
            <rect x="12.5" y="3" width="8.5" height="18" rx="1" fill="#3A4A3A" />
          </svg>
          Franchise Foundry
        </a>
        <span className="ml-auto font-mono text-[11px] font-medium uppercase tracking-wider text-[#5B635B]">{label}</span>
        {progress !== undefined && (
          <div className="absolute -bottom-px left-0 h-[3px] bg-brand-green transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
        )}
      </header>
      <div className="flex-1 px-4 pb-8 pt-6">{children}</div>
      {bar && (
        <div className="sticky bottom-0 z-10 flex flex-none gap-2.5 border-t border-[#E3E8E3] bg-white px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))]">
          {bar}
        </div>
      )}
    </div>
  )
}

export function Kicker({ children }: { children: ReactNode }) {
  return <p className="mb-2.5 font-mono text-[11px] font-medium uppercase tracking-widest text-brand-green"><span className="text-[#C8924A]" aria-hidden="true">◆</span> {children}</p>
}

export const titleClass = 'text-[34px] font-bold leading-[1.05] tracking-[-0.045em] outline-none'
export const primaryClass = 'flex h-[52px] flex-1 items-center justify-center rounded-xl bg-brand-green px-4 text-base font-bold text-white disabled:bg-[#C9D0CA] disabled:text-[#4A524A]'

export function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label="Back" className="flex h-[52px] w-[52px] flex-none items-center justify-center rounded-xl border border-[#D5DCD5] text-xl">
      <span aria-hidden="true">←</span>
    </button>
  )
}
