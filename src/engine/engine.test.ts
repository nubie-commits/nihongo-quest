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
