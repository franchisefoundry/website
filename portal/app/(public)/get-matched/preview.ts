'use server'

import { readAnswers, topMatches } from './results/score'

/** Scores the answers so far for the live strip: the same top three the results page shows, and no more. */
export async function previewMatches(query: string): Promise<{ category: string; score: number }[]> {
  const matches = await topMatches(readAnswers(new URLSearchParams(String(query).slice(0, 4000))))
  return matches.map(({ category, score }) => ({ category, score }))
}
