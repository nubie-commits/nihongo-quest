import { describe, expect, it } from 'vitest'
import kanjiData from '../content/dict/kanji.json'
import wordData from '../content/dict/words.json'
import { KANA_LISTS } from '../content/lists/kana'
import { RADICALS, radicalStrokes } from '../content/lists/radicals'
import { READING_LISTS } from '../content/lists/readings'
import { romanizeChunk } from '../engine/kanaToRomaji'
import type { Kanji, Word } from './dict'
import { findList, LIST_GROUPS, listHref } from './lists'

const words = wordData as Word[]
const kanji = kanjiData as Kanji[]

describe('radicals', () => {
  it('has the 214 classical radicals, each once', () => {
    expect(RADICALS).toHaveLength(214)
    expect(new Set(RADICALS.map((r) => r.c)).size).toBe(214)
    expect(RADICALS.map((r) => r.n)).toEqual(Array.from({ length: 214 }, (_, i) => i + 1))
  })
  it('knows stroke counts from the radical order', () => {
    expect([1, 6, 7, 29, 30, 61, 85, 94, 95, 118, 140, 147, 167, 187, 195, 205, 211, 212, 214].map(radicalStrokes))
      .toEqual([1, 1, 2, 2, 3, 4, 4, 4, 5, 6, 6, 7, 8, 10, 11, 13, 15, 16, 17])
  })
  it('every dictionary kanji has a radical', () => {
    expect(kanji.filter((k) => !k.r || k.r > 214).map((k) => k.c)).toEqual([])
    expect(kanji.find((k) => k.c === '海')?.r).toBe(85)
  })
})

describe('kana lists', () => {
  it('every character has romaji', () => {
    for (const l of KANA_LISTS) for (const t of l.tables) for (const c of t.rows.flat().filter(Boolean)) expect(romanizeChunk(c), c).toMatch(/^[a-z]+$/)
  })
  it('basic charts have 46 characters', () => {
    for (const slug of ['hiragana', 'katakana']) expect(KANA_LISTS.find((l) => l.slug === slug)!.tables[0].rows.flat().filter(Boolean)).toHaveLength(46)
  })
  it('spot checks', () => {
    expect(['を', 'ファ', 'きゃ', 'しゃ', 'ヂ', 'ヴ'].map(romanizeChunk)).toEqual(['o', 'fa', 'kya', 'sha', 'ji', 'vu'])
  })
})

describe('reading lists', () => {
  const all = READING_LISTS.flatMap((l) => l.entries.map((e) => ({ list: l.slug, ...e })))
  it('readings are kana with romaji', () => {
    for (const e of all) for (const k of e.kana) {
      expect(k, `${e.list} ${e.jp}`).toMatch(/^[ぁ-ゖァ-ヺー]+$/)
      expect(romanizeChunk(k)).toMatch(/^[a-z']+$/)
    }
  })
  it('has numbers, 19 counters and 3 calendar lists', () => {
    expect(READING_LISTS.filter((l) => l.group === 'counting')).toHaveLength(20)
    expect(READING_LISTS.filter((l) => l.group === 'calendar').map((l) => l.entries.length)).toEqual([13, 32, 8])
  })
  it('agrees with JMdict where the dictionary has the word', () => {
    const readings = new Map<string, Set<string>>()
    for (const w of words) for (const f of [...w.k, ...w.r]) readings.set(f, new Set([...(readings.get(f) ?? []), ...w.r]))
    const hira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    // Same spelling, different word: 十分 じゅうぶん (enough), 一月 ひとつき (one month).
    const homographs = new Set(['十分', '一月'])
    const wrong = all.filter((e) => readings.has(e.jp) && !homographs.has(e.jp) && !e.kana.some((k) => [...readings.get(e.jp)!].some((r) => hira(r) === hira(k))))
    expect(wrong.map((e) => `${e.jp} ${e.kana.join('/')} vs ${[...readings.get(e.jp)!].join('/')}`)).toEqual([])
  })
  it('spot checks', () => {
    const get = (slug: string, jp: string) => READING_LISTS.find((l) => l.slug === slug)!.entries.find((e) => e.jp === jp)!
    expect(get('long', '一本').kana).toEqual(['いっぽん'])
    expect(get('days-of-month', '二十日').kana).toEqual(['はつか'])
    expect(get('months', '九月').kana).toEqual(['くがつ'])
    expect(get('numbers', '六百').sp).toBe(true)
  })
})

describe('list registry', () => {
  it('every list can be opened', () => {
    const lists = LIST_GROUPS.flatMap((g) => g.lists)
    expect(new Set(lists.map((l) => l.slug)).size).toBe(lists.length)
    expect(lists).toHaveLength(2 + 3 + 4 + 20 + 3)
    for (const l of lists) expect(findList(l.slug)).toBe(l)
    expect(listHref(findList('vocabulary-n4')!)).toBe('/dict?f=n4')
    expect(listHref(findList('radicals')!)).toBe('/dict/lists/radicals')
  })
})
