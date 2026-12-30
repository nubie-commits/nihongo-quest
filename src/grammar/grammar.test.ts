import { describe, expect, it } from 'vitest'
import curriculum from '../content/curriculum.json'
import { kanaToRomaji } from '../engine/kanaToRomaji'
import { seededRng } from '../engine/random'
import { liveDayStreak, nextDayStreak } from '../db/db'
import { CHALLENGE_SIZE, drawChallenge, drawGrammarDaily, drawPointQuiz, grammarQuestionById, parseGrammar, searchGrammar, toQuestion, type GrammarPoint } from './grammar'

const raw = import.meta.glob<unknown>('../content/grammar/*.json', { eager: true, import: 'default' })
const points: GrammarPoint[] = parseGrammar(Object.keys(raw).sort().map((k) => raw[k]))
type Cur = { levels: { stages: { id: string; grammar?: string[] }[] }[] }
const curStages = (curriculum as Cur).levels.flatMap((l) => l.stages)
// Grammar points may name stages of the first N5 course: their files are still on disk.
const stageFiles = import.meta.glob('../content/{kana,course,n5,n4}/*.json')
const stageIds = new Set(Object.keys(stageFiles).map((k) => k.split('/').pop()!.replace('.json', '')))
const ids = new Set(points.map((g) => g.id))

// Every kanji needs furigana, so romaji and readings are complete.
const KANJI_OUTSIDE_FURIGANA = /[㐀-鿿豈-﫿々](?![㐀-鿿豈-﫿々]*\[)/
const furiganaOk = (s: string) => !KANJI_OUTSIDE_FURIGANA.test(s) && /^[^[\]]*(\[[ぁ-ゖー]+\][^[\]]*)*$/.test(s)

describe('grammar content', () => {
  it('unique ids, valid links', () => {
    expect(ids.size).toBe(points.length)
    for (const g of points) {
      for (const s of g.see) expect(ids.has(s), `${g.id} see ${s}`).toBe(true)
      for (const s of g.stages) expect(stageIds.has(s), `${g.id} stage ${s}`).toBe(true)
      expect(g.see).not.toContain(g.id)
    }
  })

  it('chapter grammar lists name real grammar points', () => {
    for (const s of curStages) for (const g of s.grammar ?? []) expect(ids.has(g), `${s.id} grammar ${g}`).toBe(true)
  })

  it('questions have one blank and exactly one listed answer', () => {
    for (const g of points) {
      expect(new Set(g.q.map((q) => q.p)).size, g.id).toBe(g.q.length)
      for (const q of g.q) {
        const where = `${g.id}: ${q.p}`
        expect(q.p.match(/＿/g)?.length, where).toBe(1)
        expect(new Set(q.o).size, where).toBe(q.o.length)
        expect(q.o, where).toContain(q.a)
        for (const k of Object.keys(q.x ?? {})) expect(q.o, `${where} note ${k}`).toContain(k)
        expect(Object.keys(q.x ?? {}), where).not.toContain(q.a)
      }
    }
  })

  it('all Japanese has furigana and romaji', () => {
    for (const g of points) {
      const texts = [...g.ex.map((e) => e.jp), ...g.q.flatMap((q) => [q.p.replace('＿', q.a), ...q.o]), ...g.notes.flatMap((n) => [n.id, n.en])]
      for (const s of texts) expect(furiganaOk(s), `${g.id}: ${s}`).toBe(true)
      for (const e of g.ex) expect(kanaToRomaji(e.jp), `${g.id}: ${e.jp}`).toMatch(/^[a-z' .,?!"~()-]+$/i)
      for (const q of g.q) expect(kanaToRomaji(q.p.replace('＿', q.a)), `${g.id}: ${q.p}`).not.toBeNull()
    }
  })
})

describe('grammar quizzes', () => {
  it('builds play questions and rebuilds them by id', () => {
    for (const g of points) {
      g.q.forEach((_, i) => {
        const q = toQuestion(g, i)
        expect(grammarQuestionById(points, q.id)).toEqual(q)
      })
    }
    expect(grammarQuestionById(points, 'g:nope:0')).toBeNull()
  })

  it('point quiz, level challenge and daily draw', () => {
    expect(drawPointQuiz(points[0], seededRng(1))).toHaveLength(4)
    for (const level of ['n5', 'n4'] as const) {
      const c = drawChallenge(points, level, seededRng(2))
      if (points.filter((g) => g.level === level).length >= CHALLENGE_SIZE) expect(c).toHaveLength(CHALLENGE_SIZE)
      expect(new Set(c.map((q) => q.tags[1])).size).toBe(c.length)
      expect(c.every((q) => q.level === level)).toBe(true)
    }
    const a = drawGrammarDaily(points, '2026-12-14', ['n5'])
    expect(a.map((q) => q.id)).toEqual(drawGrammarDaily(points, '2026-12-14', ['n5']).map((q) => q.id))
    expect(a.map((q) => q.id)).not.toEqual(drawGrammarDaily(points, '2026-12-15', ['n5']).map((q) => q.id))
    expect(a.every((q) => q.level === 'n5')).toBe(true)
  })

  it('search finds points by name and meaning', () => {
    expect(searchGrammar(points, 'は').map((g) => g.id)).toContain('n5-wa')
    expect(searchGrammar(points, 'topik').map((g) => g.id)).toContain('n5-wa')
    expect(searchGrammar(points, '')).toEqual([])
    expect(searchGrammar(points, 'may').map((g) => g.id)).toContain('n4-temoii')
    expect(searchGrammar(points, 'a')).toEqual([])
    // Word starts only: "an" must not match inside "jangan".
    expect(searchGrammar(points, 'an').map((g) => g.id)).not.toContain('n5-naidekudasai')
  })
})

describe('day streak', () => {
  it('extends after yesterday, keeps on the same day, restarts after a gap', () => {
    expect(nextDayStreak(null, '2026-12-14')).toBe(1)
    expect(nextDayStreak({ day: '2026-12-13', streak: 4 }, '2026-12-14')).toBe(5)
    expect(nextDayStreak({ day: '2026-12-14', streak: 4 }, '2026-12-14')).toBe(4)
    expect(nextDayStreak({ day: '2026-12-11', streak: 4 }, '2026-12-14')).toBe(1)
    expect(liveDayStreak({ day: '2026-12-13', streak: 4 }, '2026-12-14')).toBe(4)
    expect(liveDayStreak({ day: '2026-12-12', streak: 4 }, '2026-12-14')).toBe(0)
  })
})
