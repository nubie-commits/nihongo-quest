// "My words": starred dictionary words. Each one also gets a review item, so it shows up in
// Review alongside mistakes and moves through the same Leitner boxes.
import type { Question } from '../content/schema'
import { db, localDay } from '../db/db'
import { shuffle } from '../engine/random'
import type { SrsItem } from '../engine/srs'
import { headword, KANJI_RE, shortGloss, toFurigana, type Dict, type Word } from './dict'

export const DICT_STAGE = 'dict'
export const dictQuestionId = (wordId: number) => `dict:${wordId}`
export const wordIdOf = (questionId: string) => Number(questionId.slice(5))

export async function starWord(id: number, today = localDay(), now = Date.now()) {
  await db.transaction('rw', [db.words, db.srs], async () => {
    await db.words.put({ id, addedAt: now })
    const qid = dictQuestionId(id)
    if (!(await db.srs.get(qid))) {
      const item: SrsItem = { questionId: qid, stageId: DICT_STAGE, box: 1, due: today, lapses: 0, updatedAt: now }
      await db.srs.put(item)
    }
  })
}

export async function unstarWord(id: number) {
  await db.transaction('rw', [db.words, db.srs], async () => {
    await db.words.delete(id)
    await db.srs.delete(dictQuestionId(id))
  })
}

/** Starred word ids, newest first. */
export async function myWordIds(): Promise<number[]> {
  return (await db.words.orderBy('addedAt').reverse().toArray()).map((w) => w.id)
}

/** Meaning used in quiz options: Indonesian when the lesson data has it, else English. */
const meaningId = (w: Word) => w.id ?? shortGloss(w, 2)
const meaningEn = (w: Word) => shortGloss(w, 2)

/** Broad word class, so distractors are the same kind of word (verb with verbs …). */
function kind(w: Word): string {
  const p = w.s[0].p
  if (p.some((x) => x.startsWith('v5') || x.startsWith('v1') || x === 'vk' || x === 'vs-i')) return 'verb'
  if (p.some((x) => x.startsWith('adj'))) return 'adj'
  if (p.includes('adv')) return 'adv'
  return 'noun'
}

function pickDistractors(d: Dict, w: Word, ok: (o: Word) => boolean, n: number, rand: () => number): Word[] {
  const pool = d.words.filter((o) => o.i !== w.i && ok(o))
  const same = pool.filter((o) => kind(o) === kind(w))
  return shuffle(same.length >= n ? same : pool, rand).slice(0, n)
}

/**
 * Builds a review question for a starred word. Words with kanji alternate between a reading
 * question (by box) and a meaning question; kana words always get the meaning question.
 */
export function dictQuestion(d: Dict, w: Word, box: number, rand: () => number = Math.random): Question {
  const head = headword(w)
  const level = w.l === 5 ? 'n5' : 'n4'
  const base = { id: dictQuestionId(w.i), level, stage: DICT_STAGE, tags: ['vocab', 'dict'] } satisfies Partial<Question>
  const written = w.k[0]
  const furi = written ? toFurigana(written, w.r[0]) : null
  const line = `${written ? `${written}（${w.r[0]}）` : w.r[0]}`

  if (written && KANJI_RE.test(head) && box % 2 === 0) {
    const others = pickDistractors(d, w, (o) => o.r[0] !== w.r[0], 12, rand)
    // Prefer readings of similar length so the answer does not stand out.
    const readings = [...new Set(others.map((o) => o.r[0]))].sort((a, b) => Math.abs(a.length - w.r[0].length) - Math.abs(b.length - w.r[0].length)).slice(0, 3)
    return {
      ...base,
      type: 'kanji_reading',
      prompt: written,
      target: written,
      audioText: w.r[0],
      options: [w.r[0], ...readings],
      answer: w.r[0],
      explanation_id: `${line} = ${meaningId(w)}.`,
      explanation_en: `${line} = ${meaningEn(w)}.`,
    }
  }

  // Indonesian options only when every option has an Indonesian meaning; otherwise all English.
  const useId = !!w.id
  const label = (o: Word) => (useId ? o.id! : meaningEn(o))
  // Two words can share a meaning (工業 and 産業 are both "industri"): keep each option text once.
  const seen = new Set([label(w), meaningEn(w)])
  const others: Word[] = []
  for (const o of pickDistractors(d, w, (o) => (useId ? !!o.id : true), 30, rand)) {
    if (others.length === 3 || seen.has(label(o)) || seen.has(meaningEn(o))) continue
    seen.add(label(o)).add(meaningEn(o))
    others.push(o)
  }
  const opts = [w, ...others]
  return {
    ...base,
    type: 'vocab_jp_id',
    prompt: KANJI_RE.test(head) ? (furi ?? head) : head,
    audioText: w.r[0],
    options: opts.map((o) => (useId ? o.id! : meaningEn(o))),
    optionsEn: opts.map(meaningEn),
    answer: useId ? w.id! : meaningEn(w),
    explanation_id: `${line} = ${meaningId(w)}.${useId ? '' : ' (Arti dari kamus, dalam bahasa Inggris.)'}`,
    explanation_en: `${line} = ${meaningEn(w)}.`,
  }
}
