// Lesson pages: the explanation a learner reads before a stage's quiz. Written for this app;
// files live in src/content/lessons/ (one per level) and load on demand.
import { z } from 'zod'
import { Bilingual } from '../content/schema'

/** A table cell: plain text (Japanese, romaji, numbers) or text that differs per UI language. */
const Cell = z.union([z.string(), Bilingual])
export type Cell = z.infer<typeof Cell>

export const LessonSection = z.object({
  /** The sub-chapter (1-based) this section belongs to, in chapters that have them. */
  part: z.number().int().min(1).optional(),
  /** Heading. */
  h: Bilingual,
  /** Paragraphs; kanji carry furigana as 漢字[かんじ]. */
  p: z.array(Bilingual).default([]),
  /** Kana chart: rows of characters, '' leaves a cell empty. Each cell plays its sound. */
  kana: z.array(z.array(z.string())).optional(),
  table: z.object({ head: z.array(Cell).min(1), rows: z.array(z.array(Cell)).min(1) }).optional(),
  /** Example sentences or words, with audio. */
  ex: z.array(z.object({ jp: z.string().min(1), id: z.string().min(1), en: z.string().min(1) })).default([]),
})
export type LessonSection = z.infer<typeof LessonSection>

export const Lesson = z.object({
  /** Stage id this lesson comes before. */
  stage: z.string().min(1),
  sections: z.array(LessonSection).min(1),
})
export type Lesson = z.infer<typeof Lesson>

const files = import.meta.glob<unknown>('../content/lessons/*.json', { import: 'default' })

export function parseLessons(raw: unknown[]): Map<string, Lesson> {
  return new Map(raw.flatMap((f) => z.array(Lesson).parse(f)).map((l) => [l.stage, l]))
}

let lessonsPromise: Promise<Map<string, Lesson>> | null = null
/** Every lesson, keyed by stage id. */
export function loadLessons(): Promise<Map<string, Lesson>> {
  lessonsPromise ??= Promise.all(Object.keys(files).sort().map((k) => files[k]())).then(parseLessons)
  return lessonsPromise
}
