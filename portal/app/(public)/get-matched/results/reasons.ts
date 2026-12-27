// The scorer's reasons, said to the person rather than to us.
const REASONS: [string, string][] = [
  ['Budget', 'Starts within your budget'],
  ['Territory', 'Covers an area you picked'],
  ['Operator', 'Fits how you’d run it'],
  ['Experience', 'Your background fits'],
  ['Open to all', 'No experience requirement listed'],
  ['Format', 'Your kind of venue'],
  ['Timeline', 'Works with your timing'],
  ['Both open', 'Room for more than one site'],
]

export const plainReasons = (reasons: string[]) =>
  REASONS.filter(([start]) => reasons.some(r => r.startsWith(start))).map(([, text]) => text)
