import { describe, expect, it } from 'vitest'
import kanjiJson from '../content/dict/kanji.json'
import wordsJson from '../content/dict/words.json'
import { READING_LISTS } from '../content/lists/readings'
import { answersOf } from '../content/schema'
import { romanizeChunk } from '../engine/kanaToRomaji'
import { seededRng } from '../engine/random'
import { buildDict, type Kanji, type Word } from './dict'
import { drawListQuiz, listQuestionById, MY_WORDS_SLUG, QUIZ_SIZE, quizSize, readingDistractors, readingVariants } from './listQuiz'
import { LIST_GROUPS } from './lists'

const dict = buildDict(wordsJson as Word[], kanjiJson as Kanji[])
const slugs = LIST_GROUPS.flatMap((g) => g.lists.map((l) => l.slug))

describe('reading slips', () => {
  it('changes one voicing mark, drops っ or shortens a long vowel', () => {
    expect(readingVariants('さんぼん')).toEqual(expect.arrayContaining(['さんほん', 'さんぽん']))
    expect(readingVariants('いっぽん')).toContain('いぽん')
    expect(readingVariants('きゅうほん')).toContain('きゅほん')
    expect(readingVariants('ちか').some((v) => v.includes('ぢ'))).toBe(false)
  })
  it('never offers a valid reading as a wrong choice', () => {
    const d = readingDistractors('さんがい', ['さんがい', 'さんかい'], ['にかい', 'よんかい', 'ごかい'], seededRng(1))
    expect(d).not.toContain('さんかい')
    expect(d).toHaveLength(3)
  })
})

describe('list quizzes', () => {
  for (const slug of [...slugs, MY_WORDS_SLUG]) {
    it(`${slug}: well-formed questions`, () => {
      for (let seed = 1; seed <= 5; seed++) {
        const mine = [1358280, 1356440, 1169870]
        const qs = drawListQuiz(dict, slug, mine, new Set(), seededRng(seed))
        expect(qs.length).toBe(quizSize(dict, slug, mine))
        expect(new Set(qs.map((q) => q.id)).size).toBe(qs.length)
        for (const q of qs) {
          const opts = q.options!
          expect(opts.length, q.id).toBeGreaterThanOrEqual(3)
          expect(new Set(opts).size, `${q.id} ${opts}`).toBe(opts.length)
          expect(opts, q.id).toContain(answersOf(q)[0])
          expect(q.explanation_id.length).toBeGreaterThan(5)
          if (q.optionsEn) expect(new Set(q.optionsEn).size, `${q.id} ${q.optionsEn}`).toBe(opts.length)
          // Kana choices never sound the same (じ and ぢ).
          if (q.type === 'romaji_to_kana' || q.type === 'listening') {
            if (q.level === 'kana') expect(new Set(opts.map(romanizeChunk)).size, q.id).toBe(opts.length)
          }
          // Questions from lists can be rebuilt in Review with the same answer.
          if (q.id.startsWith('list:')) {
            const again = listQuestionById(dict, q.id, seededRng(seed + 100))!
            expect(again.type).toBe(q.type)
            expect(answersOf(again)).toEqual(answersOf(q))
          } else {
            expect(q.id).toMatch(/^dict:\d+$/)
          }
        }
      }
    })
  }

  it('reading questions never list another valid reading', () => {
    for (const l of READING_LISTS) {
      for (let seed = 1; seed <= 20; seed++) {
        for (const q of drawListQuiz(dict, l.slug, [], new Set(['listening']), seededRng(seed)).filter((q) => q.type === 'kanji_reading')) {
          const e = l.entries.find((x) => x.jp === q.prompt)!
          expect(q.options!.filter((o) => e.kana.includes(o)), q.id).toEqual([e.kana[0]])
        }
      }
    }
  })

  it('full lists give 10 questions; listening can be left out', () => {
    expect(quizSize(dict, 'kanji-n5', [])).toBe(QUIZ_SIZE)
    expect(quizSize(dict, 'days-of-week', [])).toBe(8)
    expect(quizSize(dict, MY_WORDS_SLUG, [])).toBe(0)
    const qs = drawListQuiz(dict, 'hiragana', [], new Set(['listening']), seededRng(3))
    expect(qs).toHaveLength(QUIZ_SIZE)
    expect(qs.some((q) => q.type === 'listening')).toBe(false)
  })

  it('unknown ids are ignored', () => {
    expect(listQuestionById(dict, 'list:nope|x|m')).toBeNull()
    expect(listQuestionById(dict, 'h01-q001')).toBeNull()
  })
})
