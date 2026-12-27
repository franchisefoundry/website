import DesktopResults from './DesktopResults'
import PhoneResults from './PhoneResults'
import { readAnswers, topMatches } from './score'

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function ResultsPage({ searchParams }: Props) {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(await searchParams)) {
    const first = Array.isArray(v) ? v[0] : v
    if (first) params.set(k, first)
  }

  const quizData = readAnswers(params)
  const matches = await topMatches(quizData)

  return (
    <>
      <PhoneResults quizData={quizData} matches={matches} />
      <DesktopResults quizData={quizData} matches={matches} />
    </>
  )
}
