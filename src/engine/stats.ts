import type { QuestionType } from '../content/schema'

export interface Tally {
  correct: number
  total: number
}

export interface AnswerLike {
  type: QuestionType
  tags: string[]
  correct: boolean
}

export const accuracy = (t: Tally) => (t.total ? Math.round((t.correct / t.total) * 100) : 0)

function add(map: Map<string, Tally>, key: string, correct: boolean) {
  const t = map.get(key) ?? { correct: 0, total: 0 }
  t.total++
  if (correct) t.correct++
  map.set(key, t)
}

/** Tallies by question type and by tag prefix (e.g. "particle" → は, が, …; "char" → each kana). */
export function tallyAnswers(answers: Iterable<AnswerLike>) {
  const overall: Tally = { correct: 0, total: 0 }
  const byType = new Map<string, Tally>()
  const particles = new Map<string, Tally>()
  const chars = new Map<string, Tally>()
  for (const a of answers) {
    overall.total++
    if (a.correct) overall.correct++
    add(byType, a.type, a.correct)
    for (const tag of a.tags) {
      if (tag.startsWith('particle:')) add(particles, tag.slice(9), a.correct)
      else if (tag.startsWith('char:')) add(chars, tag.slice(5), a.correct)
    }
  }
  return { overall, byType, particles, chars }
}

/** Weakest first; items with too few answers to judge are left out. */
export function weakest(map: Map<string, Tally>, minAnswers = 3): [string, Tally][] {
  return [...map.entries()].filter(([, t]) => t.total >= minAnswers).sort((a, b) => accuracy(a[1]) - accuracy(b[1]) || b[1].total - a[1].total)
}

export type Mastery = 'new' | 'weak' | 'learning' | 'strong'

/** Kana grid colour band. "strong" needs several answers so one lucky tap does not count. */
export function masteryOf(t: Tally | undefined): Mastery {
  if (!t || t.total === 0) return 'new'
  const p = accuracy(t)
  if (p >= 90 && t.total >= 3) return 'strong'
  if (p >= 60) return 'learning'
  return 'weak'
}
