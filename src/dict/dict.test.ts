import { describe, expect, it } from 'vitest'
import wordsJson from '../content/dict/words.json'
import kanjiJson from '../content/dict/kanji.json'
import strokesJson from '../content/dict/strokes.json'
import { conjClass, conjugate, type FormKey } from './conjugate'
import { buildDict, exampleRomaji, headword, kanjiOf, romajiToKana, searchKanji, searchWords, toFurigana, type Kanji, type Word } from './dict'
import { dictQuestion } from './myWords'
import { seededRng } from '../engine/random'
import { answersOf } from '../content/schema'

const dict = buildDict(wordsJson as Word[], kanjiJson as Kanji[])
const strokes = strokesJson as Record<string, string[]>
const word = (written: string) => dict.words.find((w) => w.k[0] === written || headword(w) === written)!

function forms(written: string): Record<string, string> {
  const w = word(written)
  const c = conjClass(w.s[0].p, w.r[0])
  if (!c) throw new Error(`${written} does not conjugate`)
  return Object.fromEntries(conjugate(headword(w), w.r[0], c).map((f) => [f.key, f.written]))
}
const pick = (f: Record<string, string>, keys: FormKey[]) => keys.map((k) => f[k])

describe('dictionary data', () => {
  it('has the N5 and N4 lists with meanings', () => {
    expect(dict.words.length).toBeGreaterThan(1300)
    expect(dict.words.filter((w) => w.l === 5).length).toBeGreaterThan(600)
    for (const w of dict.words) {
      expect(w.r.length).toBeGreaterThan(0)
      expect(w.s[0].g.length).toBeGreaterThan(0)
    }
  })

  it('has unique entry ids', () => {
    expect(new Set(dict.words.map((w) => w.i)).size).toBe(dict.words.length)
  })

  it('has kanji info and a stroke diagram for every kanji used in words', () => {
    for (const w of dict.words) {
      for (const c of kanjiOf(w)) {
        expect(dict.kanji.has(c), c).toBe(true)
        expect(strokes[c]?.length, c).toBeGreaterThan(0)
      }
    }
    // Stroke count in KANJIDIC matches the number of KanjiVG strokes for common kanji.
    for (const c of ['日', '本', '語', '会', '食']) expect(strokes[c].length).toBe(dict.kanji.get(c)!.s)
  })

  it('shows kana headwords for words usually written in kana', () => {
    expect(headword(word('会う'))).toBe('会う')
    const aru = dict.words.find((w) => w.r[0] === 'ある')!
    expect(aru.k[0]).toBe('在る')
    expect(headword(aru)).toBe('ある')
  })
})

describe('example sentence romaji', () => {
  it('reads particles as spoken and keeps endings on their word', () => {
    expect(exampleRomaji(word('会う'))).toBe('kare wa tokidoki watashi no musuko ni ai ni kuru.')
    const w = dict.words.find((x) => x.x?.j === 'あなたの手紙を間違ってあけてしまってすいませんでした。')
    if (w) expect(exampleRomaji(w)).toBe('anata no tegami o machigatte akete shimatte suimasen deshita.')
  })
  it('gives no romaji for sentences with numbers', () => {
    const withDigits = dict.words.filter((w) => w.x && /[0-9０-９]/.test(w.x.j))
    expect(withDigits.length).toBeGreaterThan(0)
    for (const w of withDigits) expect(exampleRomaji(w)).toBeNull()
  })
  it('has romaji for most example sentences, all in plain Latin letters', () => {
    const withX = dict.words.filter((w) => w.x)
    const withRomaji = withX.map(exampleRomaji).filter((r): r is string => !!r)
    expect(withRomaji.length / withX.length).toBeGreaterThan(0.85)
    for (const r of withRomaji) expect(r, r).toMatch(/^[A-Za-z' .,?!"…~+-]+$/)
  })
})

describe('conjugation', () => {
  it('godan verbs, including 行く', () => {
    expect(pick(forms('書く'), ['masu', 'nai', 'te', 'ta', 'potential', 'passive', 'causative', 'volitional', 'ba', 'imperative'])).toEqual(
      ['書きます', '書かない', '書いて', '書いた', '書ける', '書かれる', '書かせる', '書こう', '書けば', '書け'])
    expect(pick(forms('会う'), ['nai', 'te', 'volitional'])).toEqual(['会わない', '会って', '会おう'])
    expect(pick(forms('泳ぐ'), ['te', 'ta'])).toEqual(['泳いで', '泳いだ'])
    expect(pick(forms('飲む'), ['te', 'tara'])).toEqual(['飲んで', '飲んだら'])
    expect(pick(forms('話す'), ['te', 'masu'])).toEqual(['話して', '話します'])
    expect(pick(forms('待つ'), ['te', 'nai'])).toEqual(['待って', '待たない'])
    expect(pick(forms('行く'), ['te', 'ta', 'masu'])).toEqual(['行って', '行った', '行きます'])
  })

  it('ichidan, する, 来る', () => {
    expect(pick(forms('食べる'), ['masu', 'nai', 'te', 'potential', 'volitional', 'imperative'])).toEqual(
      ['食べます', '食べない', '食べて', '食べられる', '食べよう', '食べろ'])
    expect(pick(forms('勉強'), ['dict', 'masu', 'potential', 'te'])).toEqual(['勉強する', '勉強します', '勉強できる', '勉強して'])
    expect(pick(forms('する'), ['masu', 'nai', 'ba'])).toEqual(['します', 'しない', 'すれば'])
    const w = word('来る')
    const kuru = conjugate(w.k[0], w.r[0], conjClass(w.s[0].p, w.r[0])!)
    const k = (key: FormKey) => kuru.find((f) => f.key === key)!
    expect([k('nai').written, k('nai').reading]).toEqual(['来ない', 'こない'])
    expect([k('masu').written, k('masu').reading]).toEqual(['来ます', 'きます'])
    expect(k('ba').reading).toBe('くれば')
  })

  it('ある has a plain ない negative', () => {
    expect(pick(forms('ある'), ['nai', 'nakatta', 'masu'])).toEqual(['ない', 'なかった', 'あります'])
  })

  it('adjectives, including いい', () => {
    expect(pick(forms('高い'), ['nai', 'ta', 'nakatta', 'te', 'ba'])).toEqual(['高くない', '高かった', '高くなかった', '高くて', '高ければ'])
    expect(pick(forms('いい'), ['nai', 'ta'])).toEqual(['よくない', 'よかった'])
    const kirei = dict.words.find((w) => w.r[0] === 'きれい')!
    const f = Object.fromEntries(conjugate(kirei.k[0], kirei.r[0], conjClass(kirei.s[0].p, kirei.r[0])!).map((x) => [x.key, x.reading]))
    expect([f.nai, f.ta, f.te]).toEqual(['きれいじゃない', 'きれいだった', 'きれいで'])
  })

  it('plain nouns and adverbs do not conjugate', () => {
    expect(conjClass(word('本').s[0].p, 'ほん')).toBeNull()
  })
})

describe('furigana alignment', () => {
  it('splits okurigana from kanji', () => {
    expect(toFurigana('食べる', 'たべる')).toBe('食[た]べる')
    expect(toFurigana('勉強', 'べんきょう')).toBe('勉強[べんきょう]')
    expect(toFurigana('お金', 'おかね')).toBe('お金[かね]')
    expect(toFurigana('飲み物', 'のみもの')).toBe('飲[の]み物[もの]')
    expect(toFurigana('ほん', 'ほん')).toBe('ほん')
  })
  it('gives up when kana do not line up', () => {
    expect(toFurigana('食べる', 'のむ')).toBeNull()
  })
})

describe('romaji to kana', () => {
  it('reads Hepburn and kunrei spellings', () => {
    expect(romajiToKana('taberu')).toBe('たべる')
    expect(romajiToKana('shinbun')).toBe('しんぶん')
    expect(romajiToKana('sinbun')).toBe('しんぶん')
    expect(romajiToKana('kitte')).toBe('きって')
    expect(romajiToKana('matcha')).toBe('まっちゃ')
    expect(romajiToKana('kon\'ya')).toBe('こんや')
    expect(romajiToKana('benkyou')).toBe('べんきょう')
    expect(romajiToKana('tsukue')).toBe('つくえ')
    expect(romajiToKana('hello!')).toBeNull()
  })
})

describe('search', () => {
  const top = (q: string) => searchWords(dict, q, 5).map((w) => w.k[0] ?? w.r[0])
  it('finds words by kanji, kana, katakana and romaji', () => {
    expect(top('食べる')[0]).toBe('食べる')
    expect(top('たべる')[0]).toBe('食べる')
    expect(top('タベル')[0]).toBe('食べる')
    expect(top('taberu')[0]).toBe('食べる')
    expect(top('benkyou')[0]).toBe('勉強')
  })
  it('finds words by English and Indonesian meaning', () => {
    expect(top('eat')).toContain('食べる')
    expect(top('dokter')).toContain('医者')
  })
  it('puts the main English meaning first, ahead of romaji look-alikes and later senses', () => {
    const en = (q: string) => searchWords(dict, q, 3, 'en').map((w) => w.k[0] ?? w.r[0])
    expect(en('go')[0]).toBe('行く')
    expect(en('cold')).toEqual(expect.arrayContaining(['寒い', '冷たい']))
    expect(en('book')[0]).toBe('本')
    expect(en('to drink')[0]).toBe('飲む')
  })
  it('finds one-letter English words by exact meaning only', () => {
    const en = searchWords(dict, 'I', 10, 'en').map((w) => w.k[0] ?? w.r[0])
    expect(en.slice(0, 2)).toEqual(expect.arrayContaining(['私']))
    expect(en).toContain('僕')
    // Not every gloss that merely contains the letter.
    expect(en.length).toBeLessThan(10)
  })
  it('finds every word by its Indonesian meaning', () => {
    const id = (q: string) => searchWords(dict, q, 3, 'id').map((w) => w.k[0] ?? w.r[0])
    expect(id('makan')[0]).toBe('食べる')
    expect(id('minum')[0]).toBe('飲む')
    expect(id('pergi')[0]).toBe('行く')
    expect(id('buku')[0]).toBe('本')
    expect(id('kereta bawah tanah')[0]).toBe('地下鉄')
    expect(id('mak')).toContain('食べる')
    expect(dict.words.every((w) => !!w.id)).toBe(true)
  })
  it('lists kanji typed in the query or matching an English meaning', () => {
    expect(searchKanji(dict, '日本').map((k) => k.c)).toEqual(['日', '本'])
    expect(searchKanji(dict, 'water').map((k) => k.c)).toContain('水')
  })
  it('returns nothing for an empty query', () => {
    expect(searchWords(dict, '  ')).toEqual([])
  })
})

describe('review questions for starred words', () => {
  it('builds valid meaning and reading questions', () => {
    const rand = seededRng(7)
    for (const w of dict.words.slice(0, 300)) {
      for (const box of [1, 2]) {
        const q = dictQuestion(dict, w, box, rand)
        expect(q.options!.length).toBe(4)
        expect(new Set(q.options).size).toBe(4)
        expect(q.options).toContain(answersOf(q)[0])
        if (q.optionsEn) expect(q.optionsEn.length).toBe(4)
      }
    }
  })
  it('uses Indonesian options only when the word has an Indonesian meaning', () => {
    const isha = word('医者')
    const q = dictQuestion(dict, isha, 1, seededRng(1))
    expect(q.answer).toBe(isha.id)
    expect(q.options!.every((o) => dict.words.some((w) => w.id === o))).toBe(true)
  })
})
