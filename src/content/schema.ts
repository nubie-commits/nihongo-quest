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

export const Passage = z.object({
  id: z.string().min(1),
  /** Japanese text, may contain inline furigana. */
  jp: z.string().min(1),
  translation: Bilingual,
})
export type Passage = z.infer<typeof Passage>

const QuestionFields = z.object({
  id: z.string().min(1),
  type: QuestionType,
  /** Optional in stage files: filled in from the file's level and id. */
  level: LevelId.optional(),
  stage: z.string().min(1).optional(),
  /** What the learner sees. Japanese may contain inline furigana: 私[わたし]. ＿ marks a blank. */
  prompt: z.string().min(1),
  /** English version of an Indonesian prompt (vocab_id_jp). */
  promptEn: z.string().optional(),
  promptRomaji: z.string().optional(),
  promptTranslation: Bilingual.optional(),
  /** Text read aloud by TTS (listening questions, and the 🔊 on the prompt). */
  audioText: z.string().optional(),
  /** Choices. When they are meanings, `options` holds Indonesian and `optionsEn` English, same order. */
  options: z.array(z.string().min(1)).optional(),
  optionsEn: z.array(z.string().min(1)).optional(),
  /** Sentence builder: the tiles, in the correct order (shuffled on screen). */
  tiles: z.array(z.string().min(1)).optional(),
  /** kanji_reading: the word in the prompt whose reading is asked (shown underlined, no furigana). */
  target: z.string().optional(),
  /** Typed and builder questions: an array lists every accepted answer. */
  answer: z.union([z.string().min(1), z.array(z.string().min(1)).min(1)]),
  passageId: z.string().optional(),
  /** Tantangan chapters: the sub-chapter (1-based) that teaches and asks this question. */
  part: z.number().int().min(1).optional(),
  explanation_id: z.string().min(1),
  explanation_en: z.string().min(1),
  /** Notes keyed by a wrong option (its Indonesian text for meaning choices): why it is wrong. */
  distractorNotes: z.record(z.string(), Bilingual).optional(),
  example: Example.optional(),
  tags: z.array(z.string()).default([]),
})
export type QuestionInput = z.infer<typeof QuestionFields>
export type Question = QuestionInput & { level: LevelId; stage: string; passage?: Passage }
export const Question = QuestionFields

export const StageFile = z
  .object({
    id: z.string().min(1),
    level: LevelId,
    title: Bilingual,
    intro: Bilingual.optional(),
    /** How many questions one attempt draws from the pool. */
    drawCount: z.number().int().min(10).max(25),
    /** How many of those questions come from given types; the rest are drawn from the other types. */
    mix: z.partialRecord(QuestionType, z.number().int().min(1)).optional(),
    passages: z.array(Passage).default([]),
    questions: z.array(QuestionFields).min(25),
  })
  .transform((f) => ({
    ...f,
    questions: f.questions.map(
      (q): Question => ({
        ...q,
        level: q.level ?? f.level,
        stage: q.stage ?? f.id,
        passage: q.passageId ? f.passages.find((p) => p.id === q.passageId) : undefined,
      }),
    ),
  }))
export type StageFile = z.output<typeof StageFile>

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

/** A sub-chapter: a short explanation and its own quiz. Its id is `<chapter>.<n>`, n from 1. */
export const CurriculumPart = z.object({
  title: Bilingual,
  /** Grammar point ids explained in this sub-chapter. */
  grammar: z.array(z.string()).default([]),
})
export type CurriculumPart = z.infer<typeof CurriculumPart>

export const CurriculumStage = z.object({
  id: z.string().min(1),
  title: Bilingual,
  /** Short glyph shown on the map node, e.g. あ */
  glyph: z.string().min(1),
  /** Grammar point ids explained with this chapter (shown on its lesson page). */
  grammar: z.array(z.string()).default([]),
  /** Sub-chapters, in order. Empty for Kana stages, which stay a single lesson and quiz. */
  parts: z.array(CurriculumPart).default([]),
})

/**
 * Levels belong to a track: 'kana' (the Kana menu) or 'course' (the Tantangan menu).
 * Inside a track, each level opens when the previous level's test is passed.
 */
export const CurriculumLevel = z.object({
  id: z.string().min(1),
  track: z.enum(['kana', 'course']).default('course'),
  title: Bilingual,
  subtitle: Bilingual,
  /** Content not built yet: shown on the map as "coming soon". */
  comingSoon: z.boolean().default(false),
  stages: z.array(CurriculumStage),
  boss: z.object({ id: z.string(), title: Bilingual }).nullable(),
  /** Romaji shows by default here (while the romaji setting is on Auto): the first course levels. */
  romaji: z.boolean().default(false),
  /** Passing any of these also opens the level (tests from the earlier course layout). */
  alsoUnlockedBy: z.array(z.string()).default([]),
})

export const Curriculum = z.object({ levels: z.array(CurriculumLevel).min(1) })
export type Curriculum = z.infer<typeof Curriculum>
export type CurriculumLevel = z.infer<typeof CurriculumLevel>
export type CurriculumStage = z.infer<typeof CurriculumStage>

export const answersOf = (q: Pick<QuestionInput, 'answer'>): string[] => (Array.isArray(q.answer) ? q.answer : [q.answer])

/** How an option is shown: meaning choices have an English twin at the same index. */
export function displayOption(q: Pick<QuestionInput, 'options' | 'optionsEn'>, option: string, lang: 'id' | 'en'): string {
  if (lang !== 'en' || !q.optionsEn || !q.options) return option
  const i = q.options.indexOf(option)
  return i >= 0 ? q.optionsEn[i] : option
}
