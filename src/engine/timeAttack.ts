import type { Question, QuestionType } from '../content/schema'
import { drawQuestions } from './draw'
import type { Rng } from './random'

/** Seconds of answering time. The clock stops while the explanation panel is open. */
export const TIME_ATTACK_SECONDS = 60
/** Seconds taken off the clock for a wrong answer, so guessing does not pay. */
export const TIME_ATTACK_PENALTY = 5
/** More questions than anyone can answer in a minute. */
export const TIME_ATTACK_POOL = 80

/** Quick, one-tap question types only: no typing, building, listening or long reading. */
export const TIME_ATTACK_TYPES: ReadonlySet<QuestionType> = new Set([
  'kana_to_romaji', 'romaji_to_kana', 'vocab_jp_id', 'vocab_id_jp', 'particle', 'kanji_reading', 'grammar',
])

export function drawTimeAttack(stagePools: Question[][], rng?: Rng): Question[] {
  const pool = stagePools.flat().filter((q) => TIME_ATTACK_TYPES.has(q.type))
  return drawQuestions(pool, TIME_ATTACK_POOL, { rng })
}

/** Milliseconds left after `elapsed` ms of answering time and `wrong` mistakes. */
export function timeLeft(elapsedMs: number, wrong: number): number {
  return Math.max(0, TIME_ATTACK_SECONDS * 1000 - elapsedMs - wrong * TIME_ATTACK_PENALTY * 1000)
}
