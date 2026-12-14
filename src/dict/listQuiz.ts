// Quizzes built from the dictionary's study lists. Vocabulary questions reuse the "My words"
// builder (ids dict:<seq>); every other question has the id list:<slug>|<key>|<form>, so a
// wrong answer can be rebuilt later in Review from the id alone.
import { KANA_LISTS } from '../content/lists/kana'
import { RADICALS, radicalStrokes } from '../content/lists/radicals'
import { READING_LISTS, type Entry } from '../content/lists/readings'
import type { LevelId, Question, QuestionType } from '../content/schema'
import { romanizeChunk } from '../engine/kanaToRomaji'
import { shuffle } from '../engine/random'
import { KANJI_RE, wordsWithKanji, type Dict, type Kanji, type Word } from './dict'
import { findList, kanjiOfLevel } from './lists'
import { dictQuestion } from './myWords'

export const LIST_STAGE_PREFIX = 'list:'
export const MY_WORDS_SLUG = 'my-words'
export const QUIZ_SIZE = 10

/**
 * Question forms. m: meaning, w: reading of a word with the kanji, r: reading, l: listening,
 * kr: kana to romaji, rk: romaji to kana, v: vocabulary (reading or meaning, picked per word).
 */
type Form = 'm' | 'w' | 'r' | 'l' | 'kr' | 'rk' | 'v'
const FORM_TYPE: Record<Form, QuestionType> = {
  m: 'vocab_jp_id', w: 'kanji_reading', r: 'kanji_reading', l: 'listening', kr: 'kana_to_romaji', rk: 'romaji_to_kana', v: 'vocab_jp_id',
}

interface Item { key: string; forms: Form[] }
type Rand = () => number

const listId = (slug: string, key: string, form: Form) => `${LIST_STAGE_PREFIX}${slug}|${key}|${form}`
const pickOne = <T,>(xs: T[], rand: Rand): T => xs[Math.floor(rand() * xs.length)]

// ---------- Wrong readings that look right ----------

const VOICING = ['かが', 'きぎ', 'くぐ', 'けげ', 'こご', 'さざ', 'しじ', 'すず', 'せぜ', 'そぞ', 'ただ', 'ちぢ', 'つづ', 'てで', 'とど', 'はばぱ', 'ひびぴ', 'ふぶぷ', 'へべぺ', 'ほぼぽ']
const GROUP = new Map<string, string>()
for (const g of VOICING) for (const c of g) GROUP.set(c, g)

/** Readings one small slip away: a voicing mark changed, a small っ dropped, a long vowel shortened. */
export function readingVariants(r: string): string[] {
  const out = new Set<string>()
  ;[...r].forEach((c, i) => {
    for (const alt of GROUP.get(c) ?? '') if (alt !== c) out.add(r.slice(0, i) + alt + r.slice(i + 1))
    if (c === 'っ' || (c === 'う' && i > 0) || c === 'ー') out.add(r.slice(0, i) + r.slice(i + 1))
  })
  out.delete(r)
  // ぢ and づ are rare spellings: only offer them when the word itself has them.
  return [...out].filter((v) => v.length > 0 && (/[ぢづ]/.test(r) || !/[ぢづ]/.test(v)))
}

/** Up to three wrong readings: two near misses, the rest other readings of similar length. */
export function readingDistractors(correct: string, valid: string[], pool: string[], rand: Rand): string[] {
  const bad = new Set(valid)
  const picked = shuffle(readingVariants(correct), rand).filter((v) => !bad.has(v)).slice(0, 2)
  const rest = shuffle([...new Set(pool)], rand)
    .filter((p) => !bad.has(p) && !picked.includes(p))
    .sort((a, b) => Math.abs(a.length - correct.length) - Math.abs(b.length - correct.length))
  return [...picked, ...rest].slice(0, 3)
}

// ---------- Items per list ----------

const kanaCells = (slug: string) => {
  const list = KANA_LISTS.find((l) => l.slug === slug)
  return list ? list.tables.flatMap((t, ti) => t.rows.flat().filter(Boolean).map((c) => ({ c, table: ti }))) : []
}

/** Kanji word for the reading question: the first dictionary word written with that kanji. */
const kanjiWord = (d: Dict, c: string): Word | undefined => wordsWithKanji(d, c).find((w) => w.k[0]?.includes(c))

function items(d: Dict, slug: string, myWords: number[]): Item[] {
  if (slug === MY_WORDS_SLUG) return myWords.filter((i) => d.byId.has(i)).map((i) => ({ key: String(i), forms: ['v'] }))
  const info = findList(slug)
  if (!info) return []
  switch (info.kind) {
    case 'words':
      return d.words.filter((w) => w.l === info.level).map((w) => ({ key: String(w.i), forms: ['v'] }))
    case 'kanji':
      return kanjiOfLevel(d, info.level ?? 5).map((k) => ({ key: k.c, forms: kanjiWord(d, k.c) ? ['m', 'w'] : ['m'] }))
    case 'radicals':
      return RADICALS.map((r) => ({ key: String(r.n), forms: ['m'] }))
    case 'kana':
      return kanaCells(slug).map(({ c }) => ({ key: c, forms: ['kr', 'rk', 'l'] }))
    case 'readings': {
      const list = READING_LISTS.find((l) => l.slug === slug)!
      return list.entries.map((e) => {
        const forms: Form[] = ['l']
        if (KANJI_RE.test(e.jp)) forms.push('r')
        // Meaning → word only where the label says something (months, weekdays, numbers).
        if ((e.label && e.n === undefined && !isAsk(e)) || slug === 'numbers') forms.push('m')
        return { key: e.jp, forms }
      })
    }
  }
}

const isAsk = (e: Entry) => /[?？]/.test(e.label?.en ?? '')

// ---------- Questions ----------

const levelOf = (slug: string): LevelId => {
  const info = findList(slug)
  if (info?.kind === 'kana') return 'kana'
  return info?.level === 4 ? 'n4' : 'n5'
}

function kanjiQuestion(d: Dict, slug: string, k: Kanji, form: Form, rand: Rand): Question | null {
  const base = { id: listId(slug, k.c, form), level: levelOf(slug), stage: LIST_STAGE_PREFIX + slug, tags: ['kanji', `kanji:${k.c}`] }
  const readings = `On’yomi: ${k.on.join('、') || '–'}; kun’yomi: ${k.kun.join('、') || '–'}.`
  if (form === 'w') {
    const w = kanjiWord(d, k.c)
    if (!w) return null
    const pool = d.words.filter((o) => o.i !== w.i && o.k.length).map((o) => o.r[0])
    const line = `${w.k[0]}（${w.r[0]}）`
    const mean = w.s[0].g.slice(0, 2).join(', ')
    return {
      ...base, type: 'kanji_reading', prompt: w.k[0], target: w.k[0], audioText: w.r[0],
      options: [w.r[0], ...readingDistractors(w.r[0], w.r, pool, rand)], answer: w.r[0],
      explanation_id: `${line} = ${w.id ?? mean}. ${k.c}: ${readings}`,
      explanation_en: `${line} = ${mean}. ${k.c}: ${readings}`,
    }
  }
  // KANJIDIC also lists the kanji's role as a radical ("one radical (no.1)"): not a meaning.
  const meaning = (x: Kanji) => x.m.filter((m) => !/radical \(no\./.test(m)).slice(0, 2).join(', ')
  const others = shuffle(kanjiOfLevel(d, k.l || 5).filter((o) => o.c !== k.c && meaning(o) !== meaning(k)), rand).slice(0, 3)
  const opts = [k, ...others].map(meaning)
  return {
    ...base, type: 'vocab_jp_id', prompt: k.c, options: opts, optionsEn: opts, answer: meaning(k),
    explanation_id: `${k.c} berarti “${meaning(k)}” (arti dari KANJIDIC2, bahasa Inggris). ${readings}`,
    explanation_en: `${k.c} means “${meaning(k)}”. ${readings}`,
  }
}

function radicalQuestion(d: Dict, slug: string, n: number, rand: Rand): Question | null {
  const r = RADICALS[n - 1]
  if (!r) return null
  const near = RADICALS.filter((o) => o.n !== n && o.id !== r.id && o.en !== r.en && Math.abs(radicalStrokes(o.n) - radicalStrokes(n)) <= 1)
  const opts = [r, ...shuffle(near, rand).slice(0, 3)]
  const examples = [...d.kanji.values()].filter((k) => k.r === n && k.l > 0).slice(0, 3).map((k) => k.c).join('、')
  const forms = r.v ? { id: ` Bentuk lain: ${r.v}.`, en: ` Other forms: ${r.v}.` } : { id: '', en: '' }
  const ex = examples ? { id: ` Contoh kanji: ${examples}.`, en: ` Example kanji: ${examples}.` } : { id: '', en: '' }
  return {
    id: listId(slug, String(n), 'm'), level: 'n5', stage: LIST_STAGE_PREFIX + slug, tags: ['radical'],
    type: 'vocab_jp_id', prompt: r.c, options: opts.map((o) => o.id), optionsEn: opts.map((o) => o.en), answer: r.id,
    explanation_id: `Radikal no. ${n} ${r.c} (${radicalStrokes(n)} goresan) = ${r.id}.${forms.id}${ex.id}`,
    explanation_en: `Radical no. ${n} ${r.c} (${radicalStrokes(n)} strokes) = ${r.en}.${forms.en}${ex.en}`,
  }
}

function kanaQuestion(slug: string, c: string, form: Form, rand: Rand): Question | null {
  const cells = kanaCells(slug)
  const me = cells.find((x) => x.c === c)
  if (!me) return null
  const rom = romanizeChunk(c)
  // Same chart first, and never two options that sound the same (じ/ぢ).
  const seen = new Set([rom])
  const others: string[] = []
  for (const x of [...shuffle(cells.filter((x) => x.table === me.table), rand), ...shuffle(cells, rand)]) {
    const r = romanizeChunk(x.c)
    if (others.length < 3 && !seen.has(r)) { seen.add(r); others.push(x.c) }
  }
  const script = /[ァ-ヺ]/.test(c) ? 'katakana' : 'hiragana'
  const base = { id: listId(slug, c, form), level: 'kana' as const, stage: LIST_STAGE_PREFIX + slug, tags: [`kana:${script}`, `char:${c}`] }
  const read = { explanation_id: `${c} dibaca “${rom}”.`, explanation_en: `${c} is read “${rom}”.` }
  if (form === 'kr') return { ...base, type: 'kana_to_romaji', prompt: c, audioText: c, options: [rom, ...others.map(romanizeChunk)], answer: rom, ...read }
  if (form === 'rk') return { ...base, type: 'romaji_to_kana', prompt: rom, options: [c, ...others], answer: c, ...read }
  return { ...base, type: 'listening', prompt: c, audioText: c, options: [c, ...others], answer: c, explanation_id: `Yang diucapkan adalah ${c} (${rom}).`, explanation_en: `The sound was ${c} (${rom}).` }
}

function readingQuestion(slug: string, jp: string, form: Form, rand: Rand): Question | null {
  const list = READING_LISTS.find((l) => l.slug === slug)
  const e = list?.entries.find((x) => x.jp === jp)
  if (!list || !e) return null
  const others = list.entries.filter((o) => o !== e)
  const said = (k: string) => `${k} (${romanizeChunk(k)})`
  const alt = e.kana.slice(1)
  const label = e.label && !isAsk(e) ? { id: ` = ${e.label.id}`, en: ` = ${e.label.en}` } : { id: '', en: '' }
  const sp = e.sp ? { id: ' Bacaan khusus: bunyinya berubah, jadi perlu dihafal.', en: ' Special reading: the sound changes, so learn it by heart.' } : { id: '', en: '' }
  const explanation_id = `${e.jp}${label.id} dibaca ${said(e.kana[0])}${alt.length ? `, juga ${alt.map(said).join(', ')}` : ''}.${sp.id}`
  const explanation_en = `${e.jp}${label.en} is read ${said(e.kana[0])}${alt.length ? `, also ${alt.map(said).join(', ')}` : ''}.${sp.en}`
  const base = { id: listId(slug, jp, form), level: 'n5' as const, stage: LIST_STAGE_PREFIX + slug, tags: ['vocab', `list:${slug}`], explanation_id, explanation_en }
  // Other entries of the list as wrong choices, nearest first (三本 next to 二本 and 四本).
  const near = (n = 3) => {
    const i = list.entries.indexOf(e)
    const nearest = shuffle(others, rand).sort((a, b) => Math.abs(list.entries.indexOf(a) - i) - Math.abs(list.entries.indexOf(b) - i))
    return shuffle(nearest.slice(0, 6), rand).slice(0, n)
  }

  if (form === 'r') {
    return {
      ...base, type: 'kanji_reading', prompt: e.jp, target: e.jp, audioText: e.kana[0],
      options: [e.kana[0], ...readingDistractors(e.kana[0], e.kana, others.map((o) => o.kana[0]), rand)], answer: e.kana[0],
    }
  }
  if (form === 'l') return { ...base, type: 'listening', prompt: e.jp, audioText: e.kana[0], options: [e.jp, ...near().map((o) => o.jp)], answer: e.jp }
  // m: meaning (month, weekday) or number → choose the Japanese.
  const prompt = e.label ? e.label : { id: (e.n ?? 0).toLocaleString('id-ID'), en: (e.n ?? 0).toLocaleString('en-US') }
  const pool = others.filter((o) => !isAsk(o))
  return { ...base, type: 'vocab_id_jp', prompt: prompt.id, promptEn: prompt.en, audioText: e.kana[0], options: [e.jp, ...shuffle(pool, rand).slice(0, 3).map((o) => o.jp)], answer: e.jp }
}

function build(d: Dict, slug: string, key: string, form: Form, rand: Rand): Question | null {
  if (form === 'v') {
    const w = d.byId.get(Number(key))
    // Box 2 asks the reading of a kanji word, box 1 the meaning (see dictQuestion).
    return w ? dictQuestion(d, w, rand() < 0.5 ? 1 : 2, rand) : null
  }
  const info = findList(slug)
  switch (info?.kind) {
    case 'kanji': {
      const k = d.kanji.get(key)
      return k ? kanjiQuestion(d, slug, k, form, rand) : null
    }
    case 'radicals': return radicalQuestion(d, slug, Number(key), rand)
    case 'kana': return kanaQuestion(slug, key, form, rand)
    case 'readings': return readingQuestion(slug, key, form, rand)
    default: return null
  }
}

/** Rebuilds a list question from its id (for Review). */
export function listQuestionById(d: Dict, id: string, rand: Rand = Math.random): Question | null {
  if (!id.startsWith(LIST_STAGE_PREFIX)) return null
  const [slug, key, form] = id.slice(LIST_STAGE_PREFIX.length).split('|')
  return slug && key && form ? build(d, slug, key, form as Form, rand) : null
}

/** How many questions a quiz on this list has (fewer when the list is short). */
export const quizSize = (d: Dict, slug: string, myWords: number[]) => Math.min(QUIZ_SIZE, items(d, slug, myWords).length)

/** A quiz: random items of the list, each in one of its forms, skipping excluded question types. */
export function drawListQuiz(d: Dict, slug: string, myWords: number[], exclude: Set<QuestionType>, rand: Rand = Math.random): Question[] {
  const out: Question[] = []
  for (const it of shuffle(items(d, slug, myWords), rand)) {
    if (out.length >= QUIZ_SIZE) break
    const forms = it.forms.filter((f) => !exclude.has(FORM_TYPE[f]))
    if (!forms.length) continue
    const q = build(d, slug, it.key, pickOne(forms, rand), rand)
    if (q && (q.options?.length ?? 0) >= 2) out.push(q)
  }
  return out
}
