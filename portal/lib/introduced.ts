const MET = new Set(['meeting_booked', 'agreement_sent', 'agreement_signed'])

/**
 * True once Harry or Ben have moved a match to "Meeting Booked" or later, or marked the
 * intro as made. Until then a brand and a candidate don't see each other's names or chat:
 * we name brands on the call.
 */
export function isIntroduced(match: { status?: string | null; pipeline_stage?: string | null } | null | undefined): boolean {
  return !!match && (match.status === 'intro_made' || MET.has(match.pipeline_stage ?? ''))
}
