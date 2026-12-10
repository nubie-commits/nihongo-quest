// Mistake review with Leitner boxes. Every wrong answer puts the question in box 1.
// A correct review moves it up one box; after box 5 it is mastered and leaves the queue.

/** Days until the next review, by box (index 1–5). */
export const BOX_INTERVAL_DAYS = [0, 1, 2, 4, 7, 14] as const
export const MAX_BOX = 5
export const REVIEW_SESSION_SIZE = 15

export interface SrsItem {
  questionId: string
  stageId: string
  box: number
  /** Local date YYYY-MM-DD from which the item is due. */
  due: string
  lapses: number
  updatedAt: number
}

export function addDays(day: string, n: number): string {
  const d = new Date(day + 'T12:00:00')
  d.setDate(d.getDate() + n)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/**
 * Next state of an item after an answer. Returns null when the item is mastered.
 * - Wrong in a stage/daily: box 1, due today (shows up in Review right away).
 * - Wrong in review: box 1, due tomorrow (so one session does not loop on it).
 * - Correct in review: next box, due after that box's interval.
 * - Correct outside review: unchanged (only review moves items up).
 */
export function nextSrs(
  prev: SrsItem | undefined,
  ans: { questionId: string; stageId: string; correct: boolean },
  inReview: boolean,
  today: string,
  now = Date.now(),
): SrsItem | null | undefined {
  if (!ans.correct) {
    return { questionId: ans.questionId, stageId: ans.stageId, box: 1, due: inReview ? addDays(today, 1) : today, lapses: (prev?.lapses ?? 0) + 1, updatedAt: now }
  }
  if (!prev || !inReview) return prev
  if (prev.box >= MAX_BOX) return null
  const box = prev.box + 1
  return { ...prev, box, due: addDays(today, BOX_INTERVAL_DAYS[box]), updatedAt: now }
}

export const isDue = (item: SrsItem, today: string) => item.due <= today
