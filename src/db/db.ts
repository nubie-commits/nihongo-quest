import Dexie, { type Table } from 'dexie'
import type { LevelId, QuestionType } from '../content/schema'

export interface StageProgress {
  stageId: string
  level: LevelId
  bestScore: number
  stars: number
  passed: boolean
  attempts: number
  /** Question ids of the last attempt, so the next one prefers different questions. */
  lastQuestionIds: string[]
  updatedAt: number
}

export interface AnswerLog {
  id?: number
  questionId: string
  stageId: string
  type: QuestionType
  tags: string[]
  correct: boolean
  chosen: string
  at: number
}

export interface Profile {
  xp: number
  streak: number
  /** Local date YYYY-MM-DD of the last finished attempt. */
  lastActiveDay: string | null
  bestCombo: number
}

interface KV {
  key: string
  value: unknown
}

class NihongoDB extends Dexie {
  stages!: Table<StageProgress, string>
  answers!: Table<AnswerLog, number>
  kv!: Table<KV, string>

  constructor() {
    super('nihongo-quest')
    this.version(1).stores({
      stages: 'stageId, level',
      answers: '++id, questionId, stageId, type, at',
      kv: 'key',
    })
  }
}

export const db = new NihongoDB()

export const DEFAULT_PROFILE: Profile = { xp: 0, streak: 0, lastActiveDay: null, bestCombo: 0 }

export async function getProfile(): Promise<Profile> {
  const row = await db.kv.get('profile')
  return { ...DEFAULT_PROFILE, ...((row?.value as Partial<Profile>) ?? {}) }
}

export function localDay(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** Streak after activity today: same day keeps it, the next day extends it, a gap restarts it. */
export function nextStreak(profile: Profile, today = localDay()): number {
  if (profile.lastActiveDay === today) return Math.max(profile.streak, 1)
  const y = new Date(today + 'T12:00:00')
  y.setDate(y.getDate() - 1)
  return profile.lastActiveDay === localDay(y) ? profile.streak + 1 : 1
}

/** Streak as shown on the home screen: 0 once a day has been missed. */
export function displayStreak(profile: Profile, today = localDay()): number {
  if (!profile.lastActiveDay) return 0
  const y = new Date(today + 'T12:00:00')
  y.setDate(y.getDate() - 1)
  return profile.lastActiveDay === today || profile.lastActiveDay === localDay(y) ? profile.streak : 0
}
