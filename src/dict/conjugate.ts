// Conjugation tables for dictionary words, driven by JMdict part-of-speech codes.
// Each form is produced for the written word and for its reading in parallel.

export type ConjClass =
  | { kind: 'godan'; end: string; special?: 'iku' | 'aru' | 'aru-hon' | 'tou' }
  | { kind: 'ichidan' }
  | { kind: 'suru'; noun: boolean }
  | { kind: 'kuru' }
  | { kind: 'i-adj'; ii: boolean }
  | { kind: 'na-adj' }

export type FormKey =
  | 'dict' | 'masu' | 'masen' | 'mashita' | 'masendeshita' | 'nai' | 'ta' | 'nakatta' | 'te'
  | 'potential' | 'passive' | 'causative' | 'volitional' | 'ba' | 'tara' | 'imperative'
  | 'desu' | 'adv' | 'nara'

export interface Form {
  key: FormKey
  written: string
  reading: string
}

const GODAN_ENDS: Record<string, string> = {
  v5u: 'う', 'v5u-s': 'う', v5k: 'く', 'v5k-s': 'く', v5g: 'ぐ', v5s: 'す', v5t: 'つ', v5n: 'ぬ', v5b: 'ぶ', v5m: 'む', v5r: 'る', 'v5r-i': 'る', v5aru: 'る',
}
// Row of each godan ending: [a, i, e, o].
const ROWS: Record<string, [string, string, string, string]> = {
  う: ['わ', 'い', 'え', 'お'], く: ['か', 'き', 'け', 'こ'], ぐ: ['が', 'ぎ', 'げ', 'ご'], す: ['さ', 'し', 'せ', 'そ'], つ: ['た', 'ち', 'て', 'と'],
  ぬ: ['な', 'に', 'ね', 'の'], ぶ: ['ば', 'び', 'べ', 'ぼ'], む: ['ま', 'み', 'め', 'も'], る: ['ら', 'り', 'れ', 'ろ'],
}
const TE: Record<string, string> = { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' }

/** How a word conjugates, from the part-of-speech codes of its first sense; null if it does not. */
export function conjClass(pos: string[], reading: string): ConjClass | null {
  for (const p of pos) {
    if (GODAN_ENDS[p] && reading.endsWith(GODAN_ENDS[p])) {
      const special = p === 'v5k-s' ? 'iku' : p === 'v5r-i' ? 'aru' : p === 'v5aru' ? 'aru-hon' : p === 'v5u-s' ? 'tou' : undefined
      return { kind: 'godan', end: GODAN_ENDS[p], ...(special ? { special } : {}) }
    }
    if ((p === 'v1' || p === 'v1-s') && reading.endsWith('る')) return { kind: 'ichidan' }
    if (p === 'vk') return { kind: 'kuru' }
    if (p === 'vs-i' || p === 'vs-s') return reading.endsWith('する') ? { kind: 'suru', noun: false } : null
    if (p === 'adj-ix') return { kind: 'i-adj', ii: true }
    if (p === 'adj-i' && reading.endsWith('い')) return { kind: 'i-adj', ii: false }
    if (p === 'adj-na') return { kind: 'na-adj' }
  }
  // Nouns that take する (勉強 → 勉強する).
  if (pos.includes('vs')) return { kind: 'suru', noun: true }
  return null
}

type Suffixes = Partial<Record<FormKey, string>>

/** Applies `cut` characters off the end and appends each suffix, to written and reading alike. */
function build(written: string, reading: string, cut: number, sfx: Suffixes): Form[] {
  const w = written.slice(0, written.length - cut)
  const r = reading.slice(0, reading.length - cut)
  return (Object.entries(sfx) as [FormKey, string][]).map(([key, s]) => ({ key, written: w + s, reading: r + s }))
}

function godan(written: string, reading: string, c: Extract<ConjClass, { kind: 'godan' }>): Form[] {
  const [a, i, e, o] = ROWS[c.end]
  // くださる・いらっしゃる…: polite stem and imperative use い, not り.
  const stemI = c.special === 'aru-hon' ? 'い' : i
  const te = c.special === 'iku' ? 'って' : c.special === 'tou' ? 'うて' : TE[c.end]
  const ta = te.replace(/て$/, 'た').replace(/で$/, 'だ')
  const forms = build(written, reading, 1, {
    dict: c.end, masu: stemI + 'ます', masen: stemI + 'ません', mashita: stemI + 'ました', masendeshita: stemI + 'ませんでした',
    nai: a + 'ない', ta, nakatta: a + 'なかった', te,
    potential: e + 'る', passive: a + 'れる', causative: a + 'せる', volitional: o + 'う', ba: e + 'ば', tara: ta + 'ら',
    imperative: c.special === 'aru-hon' ? 'い' : e,
  })
  if (c.special === 'aru') {
    // ある: the negative is plain ない, and it has no potential or passive in everyday use.
    const fix: Suffixes = { nai: 'ない', nakatta: 'なかった' }
    return forms
      .filter((f) => f.key !== 'potential' && f.key !== 'passive')
      .map((f) => (fix[f.key] ? { ...f, written: fix[f.key]!, reading: fix[f.key]! } : f))
  }
  return forms
}

function suru(written: string, reading: string, noun: boolean): Form[] {
  const w = noun ? written : written.slice(0, -2)
  const r = noun ? reading : reading.slice(0, -2)
  const sfx: Suffixes = {
    dict: 'する', masu: 'します', masen: 'しません', mashita: 'しました', masendeshita: 'しませんでした',
    nai: 'しない', ta: 'した', nakatta: 'しなかった', te: 'して',
    potential: 'できる', passive: 'される', causative: 'させる', volitional: 'しよう', ba: 'すれば', tara: 'したら', imperative: 'しろ',
  }
  return (Object.entries(sfx) as [FormKey, string][]).map(([key, s]) => ({ key, written: w + s, reading: r + s }))
}

function kuru(written: string): Form[] {
  // Stem vowel changes with the form: き (ます, て, た), こ (ない, よう, られる), く (れば).
  const table: [FormKey, string, string][] = [
    ['dict', 'く', 'る'], ['masu', 'き', 'ます'], ['masen', 'き', 'ません'], ['mashita', 'き', 'ました'], ['masendeshita', 'き', 'ませんでした'],
    ['nai', 'こ', 'ない'], ['ta', 'き', 'た'], ['nakatta', 'こ', 'なかった'], ['te', 'き', 'て'],
    ['potential', 'こ', 'られる'], ['passive', 'こ', 'られる'], ['causative', 'こ', 'させる'], ['volitional', 'こ', 'よう'],
    ['ba', 'く', 'れば'], ['tara', 'き', 'たら'], ['imperative', 'こ', 'い'],
  ]
  const kanji = written.startsWith('来')
  return table.map(([key, stem, s]) => ({ key, written: (kanji ? '来' : stem) + s, reading: stem + s }))
}

/** Every form of a word, in display order. Empty when the word does not conjugate. */
export function conjugate(written: string, reading: string, c: ConjClass): Form[] {
  switch (c.kind) {
    case 'godan':
      return godan(written, reading, c)
    case 'ichidan':
      return build(written, reading, 1, {
        dict: 'る', masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした',
        nai: 'ない', ta: 'た', nakatta: 'なかった', te: 'て',
        potential: 'られる', passive: 'られる', causative: 'させる', volitional: 'よう', ba: 'れば', tara: 'たら', imperative: 'ろ',
      })
    case 'suru':
      return suru(written, reading, c.noun)
    case 'kuru':
      return kuru(written)
    case 'i-adj': {
      // いい conjugates from よい: よくない, よかった.
      const w = c.ii ? 'よ' : written.slice(0, -1)
      const r = c.ii ? 'よ' : reading.slice(0, -1)
      const sfx: Suffixes = { nai: 'くない', ta: 'かった', nakatta: 'くなかった', te: 'くて', adv: 'く', ba: 'ければ' }
      return [
        { key: 'dict', written, reading },
        { key: 'desu', written: written + 'です', reading: reading + 'です' },
        ...(Object.entries(sfx) as [FormKey, string][]).map(([key, s]) => ({ key, written: w + s, reading: r + s })),
      ]
    }
    case 'na-adj':
      return build(written, reading, 0, { dict: 'だ', desu: 'です', nai: 'じゃない', ta: 'だった', nakatta: 'じゃなかった', te: 'で', adv: 'に', nara: 'なら' })
  }
}
