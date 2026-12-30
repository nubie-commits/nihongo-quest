import { describe, expect, it } from 'vitest'
import curriculum from '../content/curriculum.json'
import { kanaToRomaji, romanizeChunk } from '../engine/kanaToRomaji'
import { parseLessons } from './lesson'

const raw = import.meta.glob<unknown>('../content/lessons/*.json', { eager: true, import: 'default' })
const lessons = parseLessons(Object.keys(raw).sort().map((k) => raw[k]))
const stageIds = (curriculum as { levels: { stages: { id: string }[] }[] }).levels.flatMap((l) => l.stages.map((s) => s.id))
// Lessons of the first N5 course stay for stages that are no longer on the map; their files remain.
const stageFiles = new Set(Object.keys(import.meta.glob('../content/{kana,course,n5,n4}/*.json')).map((k) => k.split('/').pop()!.replace('.json', '')))

// Every kanji in running text needs furigana (tables may pair kanji with a kana column instead).
const KANJI_OUTSIDE_FURIGANA = /[㐀-鿿豈-﫿々](?![㐀-鿿豈-﫿々]*\[)/
const furiganaOk = (s: string) => !KANJI_OUTSIDE_FURIGANA.test(s) && /^[^[\]]*(\[[ぁ-ゖー]+\][^[\]]*)*$/.test(s)

describe('lessons', () => {
  it('every map stage has a lesson, and every lesson has a stage file', () => {
    expect(stageIds.filter((id) => !lessons.has(id))).toEqual([])
    expect([...lessons.keys()].filter((id) => !stageFiles.has(id))).toEqual([])
  })

  it('running text has furigana, examples have romaji', () => {
    for (const l of lessons.values()) {
      for (const s of l.sections) {
        for (const t of [s.h.id, s.h.en, ...s.p.flatMap((p) => [p.id, p.en]), ...s.ex.map((e) => e.jp)]) {
          expect(furiganaOk(t), `${l.stage}: ${t}`).toBe(true)
        }
        for (const e of s.ex) expect(kanaToRomaji(e.jp.replace(/^[AB]：/, '')), `${l.stage}: ${e.jp}`).toMatch(/^[a-z' .,?!"~()…-]+$/i)
      }
    }
  })

  it('kana charts hold single kana with a known reading', () => {
    for (const l of lessons.values()) {
      for (const row of l.sections.flatMap((s) => s.kana ?? [])) {
        for (const c of row.filter(Boolean)) expect(romanizeChunk(c), `${l.stage}: ${c}`).toMatch(/^[a-z]+$/)
      }
    }
  })

  it('table rows match their header width', () => {
    for (const l of lessons.values()) {
      for (const s of l.sections) if (s.table) for (const r of s.table.rows) expect(r.length, `${l.stage}: ${s.h.en}`).toBe(s.table.head.length)
    }
  })
})
