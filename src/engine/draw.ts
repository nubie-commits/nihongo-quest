import type { BossFile, Question, QuestionType, StageFile } from '../content/schema'
import { shuffle, type Rng } from './random'

export interface DrawOptions {
  /** Question ids seen in the previous attempt: used only if the pool runs short. */
  recent?: ReadonlySet<string>
  /** Question types to leave out (e.g. listening when no Japanese voice is installed). */
  excludeTypes?: ReadonlySet<QuestionType>
  /** Questions per type to include (e.g. six particle blanks); other types fill the rest. */
  mix?: Partial<Record<QuestionType, number>>
  rng?: Rng
}

/**
 * Gives a question fresh option order without mutating the content object. The English twins
 * (optionsEn) move with their options, since they are matched by index.
 */
export function withShuffledOptions(q: Question, rng: Rng = Math.random): Question {
  if (!q.options) return q
  const order = shuffle(q.options.map((_, i) => i), rng)
  return {
    ...q,
    options: order.map((i) => q.options![i]),
    ...(q.optionsEn ? { optionsEn: order.map((i) => q.optionsEn![i]) } : {}),
  }
}

/**
 * Draws `count` questions: unseen ones first, never the same prompt twice in one attempt,
 * and no two identical prompts back to back.
 */
export function drawQuestions(pool: readonly Question[], count: number, opts: DrawOptions = {}): Question[] {
  const rng = opts.rng ?? Math.random
  const usable = pool.filter((q) => !opts.excludeTypes?.has(q.type))
  const fresh = shuffle(usable.filter((q) => !opts.recent?.has(q.id)), rng)
  const seen = shuffle(usable.filter((q) => opts.recent?.has(q.id)), rng)
  const picked: Question[] = []
  const prompts = new Set<string>()
  const take = (from: readonly Question[], n: number) => {
    for (const q of from) {
      if (n <= 0 || picked.length >= count) break
      const key = `${q.type}:${q.prompt}`
      if (prompts.has(key)) continue
      prompts.add(key)
      picked.push(q)
      n--
    }
  }
  const all = [...fresh, ...seen]
  const mix = Object.entries(opts.mix ?? {})
  for (const [type, n] of mix) take(all.filter((q) => q.type === type), n)
  if (mix.length) take(all.filter((q) => !opts.mix?.[q.type]), count)
  // Without a mix, or when the other types run short, draw from everything.
  take(all, count)
  // Same kana shown twice in a row feels repetitive: nudge such neighbours apart.
  for (let i = 1; i < picked.length; i++) {
    if (picked[i].prompt === picked[i - 1].prompt) {
      const j = picked.findIndex((q, k) => k > i && q.prompt !== picked[i - 1].prompt)
      if (j > 0) [picked[i], picked[j]] = [picked[j], picked[i]]
    }
  }
  return picked.map((q) => withShuffledOptions(q, rng))
}

/** Questions in one sub-chapter quiz: 10, or 12 when it has plenty to choose from. */
export const partQuizSize = (poolSize: number) => Math.min(poolSize, poolSize >= 20 ? 12 : 10)

export interface BossQuestion extends Question {
  section: BossFile['sections'][number]['key']
}

/** Builds a boss test: each section draws from the matching question types of its stages. */
export function drawBoss(boss: BossFile, stages: readonly StageFile[], opts: DrawOptions = {}): BossQuestion[] {
  const out: BossQuestion[] = []
  for (const section of boss.sections) {
    const from = section.fromStages.length ? stages.filter((s) => section.fromStages.includes(s.id)) : stages
    const types = new Set(section.types)
    const pool = from.flatMap((s) => s.questions).filter((q) => types.has(q.type))
    for (const q of drawQuestions(pool, section.count, opts)) out.push({ ...q, section: section.key })
  }
  return out
}
