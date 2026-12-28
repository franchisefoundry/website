export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-GB', {
    style: 'currency',
    currency: 'GBP',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatInvestmentRange(min: number | null, max: number | null): string {
  if (!min && !max) return 'Not specified'
  if (!max) return `From ${formatCurrency(min!)}`
  if (!min) return `Up to ${formatCurrency(max)}`
  return `${formatCurrency(min)} – ${formatCurrency(max)}`
}

/** "£50k – £100k", or "Under £50k" when the range starts at nothing. Null when no budget was given. */
export function budgetInK(min: number | null | undefined, max: number | null | undefined): string | null {
  if (!max) return null
  const k = (n: number) => `£${Math.round(n / 1000)}k`
  return min ? `${k(min)} – ${k(max)}` : `Under ${k(max)}`
}

export function timeAgo(dateStr: string | null | undefined): string {
  if (!dateStr) return 'Never'
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins  = Math.floor(diff / 60_000)
  if (mins < 2)   return 'Just now'
  if (mins < 60)  return `${mins}m ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24)   return `${hrs}h ago`
  const days = Math.floor(hrs / 24)
  if (days === 1) return 'Yesterday'
  if (days < 30)  return `${days} days ago`
  const months = Math.floor(days / 30)
  if (months < 12) return `${months}mo ago`
  return `${Math.floor(months / 12)}y ago`
}

export function formatDate(dateStr: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(dateStr))
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim()
}

export function initials(name: string | null): string {
  if (!name) return '?'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0].toUpperCase())
    .join('')
}

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ')
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** True when a route `[id]` segment is a real record id (not e.g. `new`). */
export function isRecordId(id: string): boolean {
  return UUID_RE.test(id)
}
