import Dexie, { type Table } from 'dexie'
import type { LevelId, QuestionType } from '../content/schema'
import type { SrsItem } from '../engine/srs'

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

/** A dictionary word the learner starred ("My words"). */
export interface MyWord {
  /** JMdict entry number. */
  id: number
  addedAt: number
}

interface KV {
  key: string
  value: unknown
}

class NihongoDB extends Dexie {
  stages!: Table<StageProgress, string>
  answers!: Table<AnswerLog, number>
  kv!: Table<KV, string>
  srs!: Table<SrsItem, string>
  words!: Table<MyWord, number>

  constructor() {
    super('nihongo-quest')
    this.version(1).stores({
      stages: 'stageId, level',
      answers: '++id, questionId, stageId, type, at',
      kv: 'key',
    })
    // v2: mistake review queue.
    this.version(2).stores({ srs: 'questionId, due, stageId' })
    // v3: starred dictionary words.
    this.version(3).stores({ words: 'id, addedAt' })
  }
}

export const db = new NihongoDB()

export interface DailyState {
  day: string
  percent: number
}

export async function getDaily(): Promise<DailyState | null> {
  return ((await db.kv.get('daily'))?.value as DailyState | undefined) ?? null
}

/** Time Attack personal best: correct answers in one run. */
export async function getTimeAttackBest(): Promise<number> {
  return ((await db.kv.get('timeAttackBest'))?.value as number | undefined) ?? 0
}

/** Best result per grammar level challenge (kept in kv, not in stages, so Stats stage counts stay as they are). */
export interface GrammarBest {
  best: number
  stars: number
  passed: boolean
  attempts: number
}
export type GrammarBests = Partial<Record<'n5' | 'n4', GrammarBest>>

export async function getGrammarBests(): Promise<GrammarBests> {
  return ((await db.kv.get('grammarBest'))?.value as GrammarBests | undefined) ?? {}
}

/** Daily grammar challenge: last day played, that day's best score, and days in a row played. */
export interface GrammarDailyState {
  day: string
  percent: number
  streak: number
}

export async function getGrammarDaily(): Promise<GrammarDailyState | null> {
  return ((await db.kv.get('grammarDaily'))?.value as GrammarDailyState | undefined) ?? null
}

/** Days in a row after playing on `today`: kept on the same day, +1 after yesterday, else restarts at 1. */
export function nextDayStreak(prev: { day: string; streak: number } | null, today = localDay()): number {
  if (!prev) return 1
  if (prev.day === today) return Math.max(prev.streak, 1)
  const y = new Date(today + 'T12:00:00')
  y.setDate(y.getDate() - 1)
  return prev.day === localDay(y) ? prev.streak + 1 : 1
}

/** A day streak as shown: 0 once a day has been missed. */
export function liveDayStreak(s: { day: string; streak: number } | null, today = localDay()): number {
  if (!s) return 0
  const y = new Date(today + 'T12:00:00')
  y.setDate(y.getDate() - 1)
  return s.day === today || s.day === localDay(y) ? s.streak : 0
}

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
