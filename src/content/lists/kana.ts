// Kana charts for the study lists: the basic syllabary, then voiced sounds and combinations,
// then (katakana only) the extra combinations used for foreign words. Empty strings are gaps.
import type { Bilingual } from '../schema'

export interface KanaTable {
  title: Bilingual
  cols: number
  rows: string[][]
}

export interface KanaList {
  slug: string
  title: Bilingual
  intro: Bilingual
  tables: KanaTable[]
}

const BASIC = [
  ['あ', 'い', 'う', 'え', 'お'], ['か', 'き', 'く', 'け', 'こ'], ['さ', 'し', 'す', 'せ', 'そ'], ['た', 'ち', 'つ', 'て', 'と'],
  ['な', 'に', 'ぬ', 'ね', 'の'], ['は', 'ひ', 'ふ', 'へ', 'ほ'], ['ま', 'み', 'む', 'め', 'も'], ['や', '', 'ゆ', '', 'よ'],
  ['ら', 'り', 'る', 'れ', 'ろ'], ['わ', '', '', '', 'を'], ['ん', '', '', '', ''],
]
const VOICED = [
  ['が', 'ぎ', 'ぐ', 'げ', 'ご'], ['ざ', 'じ', 'ず', 'ぜ', 'ぞ'], ['だ', 'ぢ', 'づ', 'で', 'ど'], ['ば', 'び', 'ぶ', 'べ', 'ぼ'],
  ['ぱ', 'ぴ', 'ぷ', 'ぺ', 'ぽ'],
]
const COMBOS = ['き', 'し', 'ち', 'に', 'ひ', 'み', 'り', 'ぎ', 'じ', 'び', 'ぴ'].map((c) => ['ゃ', 'ゅ', 'ょ'].map((y) => c + y))
const FOREIGN = [
  ['ファ', 'フィ', 'フェ', 'フォ'], ['ティ', 'ディ', 'トゥ', 'ドゥ'], ['ウィ', 'ウェ', 'ウォ', ''], ['シェ', 'ジェ', 'チェ', ''],
  ['ヴァ', 'ヴィ', 'ヴ', 'ヴェ', 'ヴォ'],
]

const kata = (s: string) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60))
const toKata = (rows: string[][]) => rows.map((r) => r.map(kata))

const T_BASIC: Bilingual = { id: 'Huruf dasar', en: 'Basic characters' }
const T_VOICED: Bilingual = { id: 'Dakuten ( ゛) dan handakuten ( ゜)', en: 'Dakuten ( ゛) and handakuten ( ゜)' }
const T_COMBOS: Bilingual = { id: 'Gabungan dengan ゃ ゅ ょ kecil', en: 'Combinations with small ゃ ゅ ょ' }

export const KANA_LISTS: KanaList[] = [
  {
    slug: 'hiragana',
    title: { id: 'Hiragana', en: 'Hiragana' },
    intro: { id: '46 huruf dasar hiragana. Tekan huruf untuk mendengar bunyinya.', en: 'The 46 basic hiragana. Tap a character to hear it.' },
    tables: [{ title: T_BASIC, cols: 5, rows: BASIC }],
  },
  {
    slug: 'katakana',
    title: { id: 'Katakana', en: 'Katakana' },
    intro: { id: '46 huruf dasar katakana, untuk kata serapan dan nama asing. Tekan huruf untuk mendengar bunyinya.', en: 'The 46 basic katakana, used for loanwords and foreign names. Tap a character to hear it.' },
    tables: [{ title: T_BASIC, cols: 5, rows: toKata(BASIC) }],
  },
  {
    slug: 'hiragana-extended',
    title: { id: 'Hiragana lanjutan', en: 'Hiragana extended' },
    intro: { id: 'Bunyi bersuara (が, ぱ …) dan gabungan (きゃ …). ぢ dan づ jarang dipakai; biasanya じ dan ず.', en: 'Voiced sounds (が, ぱ …) and combinations (きゃ …). ぢ and づ are rare; じ and ず are usual.' },
    tables: [{ title: T_VOICED, cols: 5, rows: VOICED }, { title: T_COMBOS, cols: 3, rows: COMBOS }],
  },
  {
    slug: 'katakana-extended',
    title: { id: 'Katakana lanjutan', en: 'Katakana extended' },
    intro: { id: 'Bunyi bersuara, gabungan, dan gabungan khusus untuk bunyi asing (ファ, ティ …). ー memanjangkan bunyi: コーヒー.', en: 'Voiced sounds, combinations, and special combinations for foreign sounds (ファ, ティ …). ー makes a sound long: コーヒー.' },
    tables: [
      { title: T_VOICED, cols: 5, rows: toKata(VOICED) },
      { title: T_COMBOS, cols: 3, rows: toKata(COMBOS) },
      { title: { id: 'Bunyi asing', en: 'Foreign sounds' }, cols: 5, rows: FOREIGN },
    ],
  },
]
