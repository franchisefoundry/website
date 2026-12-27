import type { ReactNode } from 'react'
import Image from 'next/image'

/** Page header for the desktop matcher and results, in the website v2 look. */
export function DesktopHeader({ crumb, children, progress }: { crumb?: string; children: ReactNode; progress?: number }) {
  return (
    <header className="relative border-b border-[#E3E8E3] bg-white">
      <div className="flex items-center justify-between gap-6 px-8 py-3.5">
        <a href="https://franchisefoundry.co.uk" className="flex min-h-11 items-center gap-2.5 text-[15px] font-bold tracking-tight">
          <Image src="/logo-full.png" alt="Franchise Foundry" width={154} height={40} priority />
          {crumb && <span className="ml-1 font-mono text-xs font-normal text-[#5B635B]">/ {crumb}</span>}
        </a>
        {children}
      </div>
      {progress !== undefined && (
        <div className="absolute -bottom-px left-0 h-0.5 bg-brand-green transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${progress}%` }} />
      )}
    </header>
  )
}

/** Stands in for the site's cookie box, which would cover the buttons on these pages. */
export const CookieLine = () => (
  <p className="px-8 pb-8 text-center text-xs text-[#5B635B]">No ad or analytics cookies. <a href="/privacy" className="underline">Privacy policy</a></p>
)

export const monoLabel = 'font-mono text-[10px] font-medium uppercase tracking-[.08em]'
export const buttonClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-4 text-sm font-bold'
export const outlineClass = `${buttonClass} border border-[#D5DCD5] bg-white font-semibold`
export const Soon = ({ light = false }: { light?: boolean }) => (
  <span className={`inline-flex min-h-7 flex-none items-center whitespace-nowrap rounded-full px-2.5 font-mono text-[10px] font-semibold tracking-[.08em] ${light ? 'bg-[#FBF4EA] text-[#6B4A1E]' : 'bg-[#C8924A] text-[#161A16]'}`}>COMING SOON</span>
)
