// Grammar reference (N5–N4): points with meaning, formation, notes, examples, and fill-the-blank
// questions. Written for this app; files live in src/content/grammar/ and load on demand.
import { z } from 'zod'
import { Bilingual, type LevelId, type Question } from '../content/schema'
import { daySeed } from '../engine/daily'
import { seededRng, shuffle, type Rng } from '../engine/random'

const GrammarQuestion = z.object({
  /** Sentence with one ＿ blank; kanji carry furigana. */
  p: z.string().min(1),
  /** Options, the correct one included. */
  o: z.array(z.string().min(1)).min(3),
  /** Correct option. */
  a: z.string().min(1),
  /** Translation of the full sentence (removes ambiguity). */
  t: Bilingual,
  /** Why the answer is right. */
  w: Bilingual,
  /** Why a particular wrong option is wrong. */
  x: z.record(z.string(), Bilingual).optional(),
})

export const GrammarPoint = z.object({
  id: z.string().regex(/^n[45]-[a-z0-9-]+$/),
  /** The pattern as learners know it: は, ～たい, ～てもいい … */
  name: z.string().min(1),
  type: z.enum(['particle', 'grammar']).default('grammar'),
  /** Short gloss for lists. */
  title: Bilingual,
  meaning: Bilingual,
  form: z.array(Bilingual).min(1),
  notes: z.array(Bilingual).default([]),
  ex: z.array(z.object({ jp: z.string().min(1), id: z.string().min(1), en: z.string().min(1) })).min(2),
  /** Related grammar point ids. */
  see: z.array(z.string()).default([]),
  /** Lesson stages that teach this point. */
  stages: z.array(z.string()).default([]),
  q: z.array(GrammarQuestion).min(4),
})
export type GrammarPoint = z.infer<typeof GrammarPoint> & { level: 'n5' | 'n4' }

export const GRAMMAR_STAGE = 'grammar'
export const POINT_QUIZ_SIZE = 4
export const CHALLENGE_SIZE = 15
export const CHALLENGE_PASS = 80
export const GRAMMAR_DAILY_SIZE = 10

const files = import.meta.glob<unknown>('../content/grammar/*.json', { import: 'default' })

export function parseGrammar(raw: unknown[]): GrammarPoint[] {
  return raw.flatMap((f) => z.array(GrammarPoint).parse(f)).map((g) => ({ ...g, level: g.id.startsWith('n4') ? 'n4' : 'n5' }))
}

let grammarPromise: Promise<GrammarPoint[]> | null = null
/** All grammar points, N5 first, in authored order. */
export function loadGrammar(): Promise<GrammarPoint[]> {
  grammarPromise ??= Promise.all(Object.keys(files).sort().map((k) => files[k]())).then(parseGrammar)
  return grammarPromise
}

export const questionId = (pointId: string, i: number) => `g:${pointId}:${i}`

/** The play-screen question for one authored question of a point. */
export function toQuestion(g: GrammarPoint, i: number): Question {
  const q = g.q[i]
  return {
    id: questionId(g.id, i),
    type: g.type,
    level: g.level as LevelId,
    stage: GRAMMAR_STAGE,
    prompt: q.p,
    promptTranslation: q.t,
    options: q.o,
    answer: q.a,
    explanation_id: `${g.name}: ${q.w.id}`,
    explanation_en: `${g.name}: ${q.w.en}`,
    ...(q.x ? { distractorNotes: q.x } : {}),
    example: { jp: g.ex[0].jp, id: g.ex[0].id, en: g.ex[0].en },
    tags: ['grammar', `grammar:${g.id}`],
  }
}

/** Rebuilds a grammar question from its id (for Review). */
export function grammarQuestionById(points: GrammarPoint[], id: string): Question | null {
  const m = id.match(/^g:([^:]+):(\d+)$/)
  const g = m && points.find((p) => p.id === m[1])
  return g && g.q[Number(m[2])] ? toQuestion(g, Number(m[2])) : null
}

const allQuestions = (points: GrammarPoint[]) => points.flatMap((g) => g.q.map((_, i) => toQuestion(g, i)))

/** Quiz on one point: its questions in random order. */
export function drawPointQuiz(g: GrammarPoint, rng: Rng = Math.random): Question[] {
  return shuffle(g.q.map((_, i) => toQuestion(g, i)), rng).slice(0, POINT_QUIZ_SIZE)
}

/** Level challenge: one question each from 15 different points of the level. */
export function drawChallenge(points: GrammarPoint[], level: 'n5' | 'n4', rng: Rng = Math.random): Question[] {
  return shuffle(points.filter((g) => g.level === level), rng)
    .slice(0, CHALLENGE_SIZE)
    .map((g) => toQuestion(g, Math.floor(rng() * g.q.length)))
}

/** Today's grammar challenge: the same 10 questions for everyone on that day. */
export function drawGrammarDaily(points: GrammarPoint[], day: string, levels: ('n5' | 'n4')[]): Question[] {
  const rng = seededRng(daySeed(`grammar:${day}`))
  return shuffle(allQuestions(points.filter((g) => levels.includes(g.level))), rng).slice(0, GRAMMAR_DAILY_SIZE)
}

/** Grammar points matching a search: name (without ～) or meaning. */
export function searchGrammar(points: GrammarPoint[], q: string): GrammarPoint[] {
  const s = q.trim().toLowerCase().replace(/^[～〜~]/, '')
  if (!s) return []
  // Latin text matches the start of a word in the gloss, so "a" does not match everything.
  const word = new RegExp(`(^|[^a-z])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
  return points.filter((g) =>
    g.name.replace(/[～〜]/g, '').includes(s) ||
    (/[a-z]/.test(s) && s.length >= 2 && [g.title.id, g.title.en].some((t) => word.test(t.toLowerCase()))))
}
