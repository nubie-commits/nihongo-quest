export const STAGE_PASS_PERCENT = 80
export const LIVES_PER_ATTEMPT = 3

/** Longer quizzes get more hearts: they run out only once the pass mark is out of reach. */
export function livesFor(count: number): number {
  return Math.max(LIVES_PER_ATTEMPT, count < 20 ? 0 : Math.floor((count * (100 - STAGE_PASS_PERCENT)) / 100) + 1)
}
export const XP_PER_CORRECT = 10
export const FIRST_CLEAR_BONUS = 50

/** Bonus for answering several in a row correctly: +2 per step after the first, capped at +10. */
export function comboBonus(combo: number): number {
  return Math.min(Math.max(combo - 1, 0) * 2, 10)
}

export function scorePercent(correct: number, total: number): number {
  return total === 0 ? 0 : Math.round((correct / total) * 100)
}

/** 1–3 stars for a passing score, 0 otherwise. */
export function starsFor(percent: number, passPercent = STAGE_PASS_PERCENT): 0 | 1 | 2 | 3 {
  if (percent < passPercent) return 0
  if (percent >= 100) return 3
  if (percent >= 90) return 2
  return 1
}

export interface Rank {
  jp: string
  reading: string
  minXp: number
  id: string
  en: string
}

export const RANKS: Rank[] = [
  { jp: '初心者', reading: 'shoshinsha', minXp: 0, id: 'Pemula', en: 'Beginner' },
  { jp: '見習い', reading: 'minarai', minXp: 500, id: 'Murid magang', en: 'Apprentice' },
  { jp: '初級者', reading: 'shokyuusha', minXp: 1500, id: 'Tingkat dasar', en: 'Elementary' },
  { jp: '中級者', reading: 'chuukyuusha', minXp: 4000, id: 'Tingkat menengah', en: 'Intermediate' },
  { jp: '上級者', reading: 'joukyuusha', minXp: 9000, id: 'Tingkat lanjut', en: 'Advanced' },
  { jp: '達人', reading: 'tatsujin', minXp: 20000, id: 'Ahli', en: 'Master' },
]

export function rankFor(xp: number): { rank: Rank; next: Rank | null; progress: number } {
  let i = 0
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].minXp) i++
  const rank = RANKS[i]
  const next = RANKS[i + 1] ?? null
  const progress = next ? (xp - rank.minXp) / (next.minXp - rank.minXp) : 1
  return { rank, next, progress }
}
