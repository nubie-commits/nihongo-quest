import type { Question, QuestionType } from '../content/schema'
import { drawQuestions } from './draw'
import { seededRng } from './random'

export const DAILY_COUNT = 10
export const DAILY_BONUS_XP = 30

/** Stable number from a date string, so everyone gets the same challenge all day. */
export function daySeed(day: string): number {
  let h = 2166136261
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return h >>> 0
}

/**
 * Today's 10 questions from unlocked stages. Later (harder) stages get more weight: half the
 * questions come from the three most recent stages, the rest from everything unlocked.
 */
export function drawDaily(stagePools: Question[][], day: string, excludeTypes?: ReadonlySet<QuestionType>): Question[] {
  const rng = seededRng(daySeed(day))
  const recent = stagePools.slice(-3).flat()
  const all = stagePools.flat()
  const fromRecent = drawQuestions(recent, Math.ceil(DAILY_COUNT / 2), { rng, excludeTypes })
  const taken = new Set(fromRecent.map((q) => q.id))
  const rest = drawQuestions(all.filter((q) => !taken.has(q.id)), DAILY_COUNT - fromRecent.length, { rng, excludeTypes })
  // Interleave so recent material is not bunched at the start.
  const out: Question[] = []
  for (let i = 0; i < Math.max(fromRecent.length, rest.length); i++) {
    if (rest[i]) out.push(rest[i])
    if (fromRecent[i]) out.push(fromRecent[i])
  }
  return out
}
