// Content validator: run with `npm run validate:content` (also part of `npm test` and CI).
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { answersOf, BossFile, Curriculum, StageFile, type Question } from './schema'

const ROOT = join(__dirname)
const LEVEL_DIRS = ['kana', 'n5', 'n4', 'n3']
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
  if (q.type === 'kana_typed' && q.options) p.push('typed question must not have options')
  if (q.type === 'builder' && (!q.tiles || q.tiles.join('') !== answers[0])) p.push('builder tiles must join to the answer')
  if (q.type === 'listening' && !q.audioText) p.push('listening question needs audioText')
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

  it('every curriculum stage and boss has a file', () => {
    const have = new Set(files.map((f) => f.data.id))
    const missing = curriculum.levels.flatMap((l) => [...l.stages.map((s) => s.id), ...(l.boss ? [l.boss.id] : [])]).filter((id) => !have.has(id))
    expect(missing).toEqual([])
  })

  for (const f of bosses) {
    it(`boss ${f.name} is valid and its sections have enough questions`, () => {
      const boss = BossFile.parse(f.data)
      const level = curriculum.levels.find((l) => l.id === boss.level)!
      const levelStages = stages.map((s) => StageFile.parse(s.data)).filter((s) => level.stages.some((ls) => ls.id === s.id))
      for (const sec of boss.sections) {
        const from = sec.fromStages.length ? levelStages.filter((s) => sec.fromStages.includes(s.id)) : levelStages
        const n = from.flatMap((s) => s.questions).filter((q) => sec.types.includes(q.type)).length
        expect(n, `${sec.key}`).toBeGreaterThanOrEqual(sec.count * 2)
      }
    })
  }
})
