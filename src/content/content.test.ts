// Content validator: run with `npm run validate:content` (also part of `npm test` and CI).
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseLessons } from '../lesson/lesson'
import { answersOf, BossFile, Curriculum, StageFile, type Question } from './schema'

const hasJapanese = (t: string) => /[\u3040-\u30ff\u3400-\u9fff]/.test(t)
const chars = (t: string) => [...t.replace(/\s/g, '')].sort().join('')

const ROOT = join(__dirname)
const LEVEL_DIRS = ['kana', 'course', 'n5', 'n4', 'n3']
const CHOICE_TYPES = new Set(['kana_to_romaji', 'romaji_to_kana', 'vocab_jp_id', 'vocab_id_jp', 'particle', 'translate', 'listening', 'kanji_reading', 'grammar', 'reading'])

const files = LEVEL_DIRS.flatMap((dir) => {
  try {
    return readdirSync(join(ROOT, dir)).filter((f) => f.endsWith('.json')).map((f) => ({ dir, name: f, data: JSON.parse(readFileSync(join(ROOT, dir, f), 'utf8')) }))
  } catch {
    return []
  }
})
const isBoss = (d: { sections?: unknown }) => Array.isArray(d.sections)
const stages = files.filter((f) => !isBoss(f.data))
const bosses = files.filter((f) => isBoss(f.data))
const curriculum = Curriculum.parse(JSON.parse(readFileSync(join(ROOT, 'curriculum.json'), 'utf8')))

function problems(q: Question): string[] {
  const p: string[] = []
  const answers = answersOf(q)
  if (CHOICE_TYPES.has(q.type)) {
    if (!q.options || q.options.length < 2) p.push('choice question needs options')
    else {
      if (new Set(q.options).size !== q.options.length) p.push('duplicate options')
      if (answers.length !== 1) p.push('choice question must have exactly one answer')
      if (!q.options.includes(answers[0])) p.push('answer not among options')
      for (const k of Object.keys(q.distractorNotes ?? {})) if (!q.options.includes(k)) p.push(`distractor note for unknown option "${k}"`)
    }
  }
  if (q.options && q.optionsEn && q.optionsEn.length !== q.options.length) p.push('optionsEn must match options in length')
  // Meaning choices (Indonesian text) need an English twin so the English UI works.
  if (q.options && !q.optionsEn && q.options.some((o) => !hasJapanese(o) && !/^[\d.,]+$/.test(o) && !/^[a-z]+$/.test(o))) p.push('meaning options need optionsEn')
  if (!hasJapanese(q.prompt) && q.type !== 'romaji_to_kana' && q.type !== 'listening' && !q.promptEn) p.push('Indonesian prompt needs promptEn')
  if (q.type === 'kana_typed' && q.options) p.push('typed question must not have options')
  if (q.type === 'builder') {
    if (!q.tiles || q.tiles.length < 2) p.push('builder needs at least two tiles')
    else {
      if (q.tiles.join('') !== answers[0]) p.push('builder tiles (in order) must join to the first answer')
      for (const a of answers) if (chars(a) !== chars(q.tiles.join(''))) p.push(`builder answer "${a}" is not made of the tiles`)
    }
  }
  if (q.type === 'listening' && !q.audioText) p.push('listening question needs audioText')
  if (q.type === 'kanji_reading' && (!q.target || !q.prompt.includes(q.target))) p.push('kanji_reading needs a target that appears in the prompt')
  if (q.type === 'kanji_reading' && q.target && q.prompt.includes(q.target + '[')) p.push('kanji_reading target must not carry furigana')
  if (q.type === 'reading' && !q.passage) p.push('reading question needs a passageId that exists in the stage file')
  if (/[\u3400-\u9fff]\[\s*\]/.test(q.prompt)) p.push('empty furigana')
  // は and が can both be grammatical: such items must say so in their tags and explanation.
  if (q.type === 'particle' && q.options?.includes('は') && q.options.includes('が') && !q.tags.includes('ambiguity-explained')) {
    const other = answers[0] === 'は' ? 'が' : answers[0] === 'が' ? 'は' : null
    if (other && !q.distractorNotes?.[other]) p.push('は/が item needs a distractor note for the other particle')
  }
  return p
}

describe('content', () => {
  it('finds content files', () => {
    expect(stages.length).toBeGreaterThan(0)
  })

  for (const f of stages) {
    describe(`${f.dir}/${f.name}`, () => {
      const parsed = StageFile.safeParse(f.data)
      it('matches the schema', () => {
        expect(parsed.success ? [] : parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`)).toEqual([])
      })
      if (!parsed.success) return
      it('file name matches stage id, questions match stage and level', () => {
        expect(f.name).toBe(`${parsed.data.id}.json`)
        expect(parsed.data.questions.filter((q) => q.stage !== parsed.data.id || q.level !== parsed.data.level).map((q) => q.id)).toEqual([])
      })
      it('question ids start with the stage id', () => {
        expect(parsed.data.questions.filter((q) => !q.id.startsWith(parsed.data.id + '-')).map((q) => q.id)).toEqual([])
      })
      it('every question is well-formed', () => {
        const bad = parsed.data.questions.map((q) => ({ id: q.id, p: problems(q) })).filter((x) => x.p.length)
        expect(bad).toEqual([])
      })
    })
  }

  it('question ids are unique across all content', () => {
    const ids = stages.flatMap((f) => (f.data.questions as Question[]).map((q) => q.id))
    const dupes = ids.filter((id, i) => ids.indexOf(id) !== i)
    expect(dupes).toEqual([])
  })

  it('Level 1 chapters start gently: no kanji-reading questions', () => {
    const first = curriculum.levels.find((l) => l.track === 'course')!
    const ids = new Set(first.stages.map((s) => s.id))
    const hard = stages.filter((f) => ids.has(f.data.id)).flatMap((f) => (f.data.questions as Question[]).filter((q) => q.type === 'kanji_reading').map((q) => q.id))
    expect(hard).toEqual([])
  })

  it('Level 1 chapters open with kana reading', () => {
    const first = curriculum.levels.find((l) => l.track === 'course')!
    for (const s of first.stages) expect(StageFile.parse(stages.find((f) => f.data.id === s.id)!.data).mix?.kana_to_romaji, s.id).toBeGreaterThanOrEqual(4)
  })

  it('every Tantangan chapter asks at least 20 questions, with particle blanks, from a pool that can vary', () => {
    for (const s of curriculum.levels.filter((l) => l.track === 'course').flatMap((l) => l.stages)) {
      const file = StageFile.parse(stages.find((f) => f.data.id === s.id)!.data)
      expect(file.drawCount, s.id).toBeGreaterThanOrEqual(20)
      expect(file.questions.length, s.id).toBeGreaterThanOrEqual(40)
      expect(file.mix?.particle, s.id).toBeGreaterThanOrEqual(2)
      for (const [type, n] of Object.entries(file.mix ?? {})) {
        expect(file.questions.filter((q) => q.type === type).length, `${s.id} ${type}`).toBeGreaterThan(n)
      }
    }
  })

  it('every Tantangan chapter is split into sub-chapters that each teach and ask enough', () => {
    const lessons = parseLessons(['course', 'n5', 'n4'].map((f) => JSON.parse(readFileSync(join(ROOT, 'lessons', `${f}.json`), 'utf8'))))
    for (const s of curriculum.levels.filter((l) => l.track === 'course').flatMap((l) => l.stages)) {
      expect(s.parts.length, s.id).toBeGreaterThanOrEqual(4)
      const file = StageFile.parse(stages.find((f) => f.data.id === s.id)!.data)
      // Nothing may be left without a home: every question and lesson section belongs to a sub-chapter.
      expect(file.questions.filter((q) => !q.part || q.part > s.parts.length).map((q) => q.id)).toEqual([])
      const sections = lessons.get(s.id)!.sections
      expect(sections.filter((x) => !x.part || x.part > s.parts.length).map((x) => `${s.id} ${x.h.en}`)).toEqual([])
      s.parts.forEach((_, i) => {
        expect(sections.some((x) => x.part === i + 1), `${s.id}.${i + 1} explanation`).toBe(true)
        // Phones without a Japanese voice skip listening questions, so those do not count.
        expect(file.questions.filter((q) => q.part === i + 1 && q.type !== 'listening').length, `${s.id}.${i + 1}`).toBeGreaterThanOrEqual(10)
      })
      const cards = s.parts.flatMap((p) => p.grammar)
      expect(s.grammar.filter((g) => !cards.includes(g)), s.id).toEqual([])
    }
  })

  it('every curriculum stage and boss has a file', () => {
    const have = new Set(files.map((f) => f.data.id))
    const missing = curriculum.levels.flatMap((l) => [...l.stages.map((s) => s.id), ...(l.boss ? [l.boss.id] : [])]).filter((id) => !have.has(id))
    expect(missing).toEqual([])
  })

  for (const f of bosses) {
    it(`boss ${f.name} is valid and its sections have enough questions`, () => {
      const boss = BossFile.parse(f.data)
      const level = curriculum.levels.find((l) => l.boss?.id === boss.id)
      // n5-boss belongs to the first N5 course: it is kept but no longer on the map.
      if (!level) return
      const levelStages = stages.map((s) => StageFile.parse(s.data)).filter((s) => level.stages.some((ls) => ls.id === s.id))
      for (const sec of boss.sections) {
        const from = sec.fromStages.length ? levelStages.filter((s) => sec.fromStages.includes(s.id)) : levelStages
        const n = from.flatMap((s) => s.questions).filter((q) => sec.types.includes(q.type)).length
        expect(n, `${sec.key}`).toBeGreaterThanOrEqual(sec.count * 2)
      }
    })
  }
})
