'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { HEARD_OPTIONS, type LeadField, type useLeadForm } from './useLeadForm'

/** Name, email, mobile, consent and the data notice, shared by the desktop and phone results pages. */
export default function LeadFields({ lead, submit }: { lead: ReturnType<typeof useLeadForm>; submit?: ReactNode }) {
  const problem = useRef<HTMLParagraphElement>(null)
  useEffect(() => {
    if (lead.error) problem.current?.scrollIntoView({ block: 'center' })
  }, [lead.error])

  const field = 'mt-0.5 block w-full bg-transparent font-sans text-base normal-case tracking-normal text-[#161A16] outline-none placeholder:text-[#7C857C]'
  const box = 'mb-2.5 block rounded-xl border border-[#D5DCD5] px-3.5 py-2.5 font-mono text-[10px] font-medium uppercase tracking-wider text-[#5B635B] focus-within:border-brand-green focus-within:ring-1 focus-within:ring-brand-green'
  const errorFor = (name: LeadField | null) => lead.error && lead.errorField === name && (
    <p ref={problem} role="alert" className="mb-2.5 mt-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">{lead.error}</p>
  )

  return (
    <>
      <label className={box}>Your name
        <input className={field} type="text" autoComplete="name" value={lead.form.full_name} onChange={e => lead.set('full_name', e.target.value)} placeholder="Jane Smith" />
      </label>
      {errorFor('full_name')}
      <label className={box}>Email
        <input className={field} type="email" autoComplete="email" value={lead.form.email} onChange={e => lead.set('email', e.target.value)} placeholder="jane@example.com" />
      </label>
      {errorFor('email')}
      <label className={box}>Mobile
        <input className={field} type="tel" autoComplete="tel" value={lead.form.phone} onChange={e => lead.set('phone', e.target.value)} placeholder="07700 900123" />
      </label>
      {errorFor('phone')}
      <label className={box}>How did you hear about us? (optional)
        <select className={`${field} h-7`} value={lead.heardAbout} onChange={e => lead.setHeardAbout(e.target.value)}>
          <option value="">Please select</option>
          {HEARD_OPTIONS.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </label>
      {lead.heardAbout === 'Other' && (
        <label className={box}>Where was that?
          <input className={field} type="text" value={lead.heardAboutOther} onChange={e => lead.setHeardAboutOther(e.target.value)} />
        </label>
      )}

      <label className="mt-4 flex items-start gap-3 text-[13px] leading-relaxed text-[#4A524A]">
        <input type="checkbox" checked={lead.terms} onChange={e => { lead.setTerms(e.target.checked); lead.setError(null) }} className="mt-0.5 h-6 w-6 flex-none accent-brand-green" />
        <span>
          I agree to the <a href="https://franchisefoundry.co.uk/terms.html" target="_blank" rel="noreferrer" className="underline">Franchise Foundry Terms of Engagement</a> and <a href="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</a>. I understand that any franchise introductions made by Franchise Foundry are made in a brokerage capacity, and I agree not to approach any introduced brand directly without Franchise Foundry&apos;s involvement.
        </span>
      </label>

      {errorFor('terms')}
      {errorFor(null)}
      {submit}

      {/* Required under UK GDPR Article 13.  */}
      <p className="mt-5 border-t border-[#E3E8E3] pt-4 text-xs leading-relaxed text-[#5B635B]">
        <strong>How we use your data:</strong> Franchise Foundry (the data controller) will use the information you provide to match you with franchise opportunities and to contact you about your enquiry. We will not sell your personal data to third parties. You have the right to access, correct, or delete your data at any time by emailing <a href="mailto:hello@franchisefoundry.co.uk" className="underline">hello@franchisefoundry.co.uk</a>. For full details see our <a href="/privacy" target="_blank" rel="noreferrer" className="underline">Privacy Policy</a>.
      </p>
    </>
  )
}
