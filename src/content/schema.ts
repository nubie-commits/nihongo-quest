import { z } from 'zod'

/** Text that exists in both UI languages. */
export const Bilingual = z.object({ id: z.string().min(1), en: z.string().min(1) })
export type Bilingual = z.infer<typeof Bilingual>

export const LevelId = z.enum(['kana', 'n5', 'n4', 'n3'])
export type LevelId = z.infer<typeof LevelId>

export const QuestionType = z.enum([
  'kana_to_romaji', // show kana, choose romaji
  'romaji_to_kana', // show romaji, choose kana
  'kana_typed', // show kana, type romaji
  'vocab_jp_id', // show Japanese word, choose meaning
  'vocab_id_jp', // show meaning, choose Japanese word
  'particle', // fill the ＿ with a particle
  'translate', // Japanese sentence -> Indonesian meaning
  'builder', // arrange tiles into a sentence
  'listening', // hear TTS, choose what was said / meant
  'kanji_reading', // choose the reading of the underlined kanji
  'grammar', // choose the correct form
  'reading', // passage + comprehension question
])
export type QuestionType = z.infer<typeof QuestionType>

export const Example = z.object({
  /** Japanese, may contain inline furigana: 漢字[かんじ] */
  jp: z.string().min(1),
  romaji: z.string().optional(),
  id: z.string().min(1),
  en: z.string().min(1),
})
export type Example = z.infer<typeof Example>

export const Question = z.object({
  id: z.string().min(1),
  type: QuestionType,
  level: LevelId,
  stage: z.string().min(1),
  /** What the learner sees. Japanese may contain inline furigana: 私[わたし]. ＿ marks a blank. */
  prompt: z.string().min(1),
  promptRomaji: z.string().optional(),
  promptTranslation: Bilingual.optional(),
  /** Text read aloud by TTS (listening questions, and the 🔊 on the prompt). */
  audioText: z.string().optional(),
  options: z.array(z.string().min(1)).optional(),
  tiles: z.array(z.string().min(1)).optional(),
  /** For typed questions an array lists every accepted spelling. */
  answer: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
  passageId: z.string().optional(),
  explanation_id: z.string().min(1),
  explanation_en: z.string().min(1),
  /** Notes keyed by a wrong option: why that option is wrong. */
  distractorNotes: z.record(z.string(), Bilingual).optional(),
  example: Example.optional(),
  tags: z.array(z.string()),
})
export type Question = z.infer<typeof Question>

export const StageFile = z.object({
  id: z.string().min(1),
  level: LevelId,
  title: Bilingual,
  intro: Bilingual.optional(),
  /** How many questions one attempt draws from the pool. */
  drawCount: z.number().int().min(10).max(15),
  questions: z.array(Question).min(25),
})
export type StageFile = z.infer<typeof StageFile>

/** A boss test draws from other stages' pools, section by section. */
export const BossSection = z.object({
  key: z.enum(['moji_goi', 'bunpou', 'dokkai', 'choukai']),
  title: Bilingual,
  count: z.number().int().min(1),
  /** Stage ids to draw from (empty = every stage of the level). */
  fromStages: z.array(z.string()).default([]),
  types: z.array(QuestionType).min(1),
})
export type BossSection = z.infer<typeof BossSection>

export const BossFile = z.object({
  id: z.string().min(1),
  level: LevelId,
  title: Bilingual,
  intro: Bilingual.optional(),
  passPercent: z.number().int().min(1).max(100),
  sections: z.array(BossSection).min(1),
})
export type BossFile = z.infer<typeof BossFile>

export const CurriculumStage = z.object({
  id: z.string().min(1),
  title: Bilingual,
  /** Short glyph shown on the map node, e.g. あ */
  glyph: z.string().min(1),
})

export const CurriculumLevel = z.object({
  id: LevelId,
  title: Bilingual,
  subtitle: Bilingual,
  /** Content not built yet: shown on the map as "coming soon". */
  comingSoon: z.boolean().default(false),
  stages: z.array(CurriculumStage),
  boss: z.object({ id: z.string(), title: Bilingual }).nullable(),
})

export const Curriculum = z.object({ levels: z.array(CurriculumLevel).min(1) })
export type Curriculum = z.infer<typeof Curriculum>
export type CurriculumLevel = z.infer<typeof CurriculumLevel>
export type CurriculumStage = z.infer<typeof CurriculumStage>

export const answersOf = (q: Question): string[] => (Array.isArray(q.answer) ? q.answer : [q.answer])
