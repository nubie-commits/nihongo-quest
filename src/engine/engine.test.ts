import { describe, expect, it } from 'vitest'
import type { Question } from '../content/schema'
import { drawQuestions } from './draw'
import { seededRng } from './random'
import { normalizeRomaji } from './romaji'
import { createSession, isCorrect, sessionReducer } from './quizSession'
import { comboBonus, rankFor, scorePercent, starsFor } from './scoring'

const q = (id: string, extra: Partial<Question> = {}): Question => ({
  id, type: 'kana_to_romaji', level: 'kana', stage: 't', prompt: id, options: ['a', 'i', 'u', 'e'], answer: 'a',
  explanation_id: 'x', explanation_en: 'x', tags: [], ...extra,
})

describe('romaji', () => {
  it('normalizes case, spaces and full-width letters', () => {
    expect(normalizeRomaji('  SHI ')).toBe('shi')
    expect(normalizeRomaji('ｓｈｉ')).toBe('shi')
    expect(normalizeRomaji("kin'en")).toBe('kinen')
  })
  it('accepts every listed spelling for typed questions', () => {
    const typed = q('し', { type: 'kana_typed', options: undefined, answer: ['shi', 'si'] })
    expect(isCorrect(typed, 'Si')).toBe(true)
    expect(isCorrect(typed, 'chi')).toBe(false)
  })
})

describe('scoring', () => {
  it('gives stars only from the pass mark', () => {
    expect(starsFor(79)).toBe(0)
    expect(starsFor(80)).toBe(1)
    expect(starsFor(92)).toBe(2)
    expect(starsFor(100)).toBe(3)
    expect(starsFor(70, 70)).toBe(1)
  })
  it('caps the combo bonus', () => {
    expect(comboBonus(1)).toBe(0)
    expect(comboBonus(3)).toBe(4)
    expect(comboBonus(20)).toBe(10)
  })
  it('rounds percentages and finds ranks', () => {
    expect(scorePercent(10, 12)).toBe(83)
    expect(rankFor(0).rank.jp).toBe('初心者')
    expect(rankFor(600).rank.jp).toBe('見習い')
    expect(rankFor(999999).next).toBeNull()
  })
})

describe('session', () => {
  it('tracks lives, combo and xp, and never auto-advances', () => {
    let s = createSession([q('1'), q('2'), q('3')], 3)
    s = sessionReducer(s, { type: 'answer', chosen: 'a' })
    expect(s.phase).toBe('feedback')
    expect(s.index).toBe(0)
    s = sessionReducer(s, { type: 'next' })
    s = sessionReducer(s, { type: 'answer', chosen: 'a' })
    expect(s.combo).toBe(2)
    expect(s.xp).toBe(10 + 12)
    s = sessionReducer(s, { type: 'next' })
    s = sessionReducer(s, { type: 'answer', chosen: 'i' })
    expect(s.lives).toBe(2)
    expect(s.combo).toBe(0)
    s = sessionReducer(s, { type: 'next' })
    expect(s.phase).toBe('finished')
    expect(s.endReason).toBe('completed')
  })
  it('ends the attempt when hearts run out', () => {
    let s = createSession([q('1'), q('2'), q('3'), q('4')], 1)
    s = sessionReducer(s, { type: 'answer', chosen: 'u' })
    s = sessionReducer(s, { type: 'next' })
    expect(s.endReason).toBe('out_of_lives')
  })
  it('ignores answers while feedback is shown', () => {
    let s = createSession([q('1')], 3)
    s = sessionReducer(s, { type: 'answer', chosen: 'i' })
    const again = sessionReducer(s, { type: 'answer', chosen: 'a' })
    expect(again).toBe(s)
  })
  it('has no hearts in boss mode', () => {
    let s = createSession([q('1'), q('2')], null)
    s = sessionReducer(s, { type: 'answer', chosen: 'i' })
    expect(s.lives).toBeNull()
  })
})

describe('draw', () => {
  const pool = Array.from({ length: 30 }, (_, i) => q(`q${i}`, { prompt: `p${i % 15}` }))
  it('draws the requested count with unique prompts', () => {
    const d = drawQuestions(pool, 12, { rng: seededRng(1) })
    expect(d).toHaveLength(12)
    expect(new Set(d.map((x) => x.prompt)).size).toBe(12)
  })
  it('prefers questions not seen last time', () => {
    const recent = new Set(pool.slice(0, 15).map((x) => x.id))
    const d = drawQuestions(pool, 12, { recent, rng: seededRng(2) })
    expect(d.every((x) => !recent.has(x.id))).toBe(true)
  })
  it('can exclude question types', () => {
    const mixed = [...pool, ...pool.map((x) => ({ ...x, id: x.id + 'L', type: 'listening' as const, prompt: x.prompt + 'L' }))]
    const d = drawQuestions(mixed, 12, { excludeTypes: new Set(['listening']), rng: seededRng(3) })
    expect(d.some((x) => x.type === 'listening')).toBe(false)
  })
})

import { addDays, nextSrs, type SrsItem } from './srs'
import { daySeed, drawDaily } from './daily'

describe('srs', () => {
  const today = '2026-12-10'
  const base = { questionId: 'q', stageId: 's', correct: false }
  it('puts wrong answers in box 1, due today outside review', () => {
    const it1 = nextSrs(undefined, base, false, today)!
    expect(it1.box).toBe(1)
    expect(it1.due).toBe(today)
  })
  it('wrong in review is due tomorrow', () => {
    expect(nextSrs(undefined, base, true, today)!.due).toBe('2026-12-11')
  })
  it('promotes on correct review and masters after box 5', () => {
    const item: SrsItem = { questionId: 'q', stageId: 's', box: 1, due: today, lapses: 1, updatedAt: 0 }
    const up = nextSrs(item, { ...base, correct: true }, true, today)!
    expect(up.box).toBe(2)
    expect(up.due).toBe(addDays(today, 2))
    expect(nextSrs({ ...item, box: 5 }, { ...base, correct: true }, true, today)).toBeNull()
  })
  it('does not move items on correct answers outside review', () => {
    const item: SrsItem = { questionId: 'q', stageId: 's', box: 2, due: today, lapses: 1, updatedAt: 0 }
    expect(nextSrs(item, { ...base, correct: true }, false, today)).toBe(item)
  })
  it('handles month ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  })
})

describe('daily', () => {
  const pools = Array.from({ length: 5 }, (_, s) => Array.from({ length: 30 }, (_, i) => ({
    id: `s${s}-${i}`, type: 'kana_to_romaji' as const, level: 'kana' as const, stage: `s${s}`, prompt: `s${s}p${i}`, options: ['a', 'b'], answer: 'a', explanation_id: 'x', explanation_en: 'x', tags: [],
  })))
  it('is the same all day and differs between days', () => {
    const a = drawDaily(pools, '2026-12-10').map((q) => q.id)
    expect(drawDaily(pools, '2026-12-10').map((q) => q.id)).toEqual(a)
    expect(drawDaily(pools, '2026-12-11').map((q) => q.id)).not.toEqual(a)
    expect(a).toHaveLength(10)
    expect(new Set(a).size).toBe(10)
    expect(daySeed('2026-12-10')).not.toBe(daySeed('2026-12-11'))
  })
})

describe('builder answers', () => {
  it('ignore spaces', () => {
    const b = q('b', { type: 'builder', options: undefined, tiles: ['私は', '学生', 'です'], answer: '私は学生です' })
    expect(isCorrect(b, '私は 学生 です')).toBe(true)
    expect(isCorrect(b, '学生は私です')).toBe(false)
  })
})
