import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { curriculum } from '../content/loader'
import type { LevelId } from '../content/schema'
import { db, getProfile, localDay, nextStreak, DEFAULT_PROFILE, type Profile, type StageProgress } from '../db/db'
import type { AnswerRecord } from '../engine/quizSession'
import { FIRST_CLEAR_BONUS } from '../engine/scoring'

export interface AttemptResult {
  stageId: string
  level: LevelId
  percent: number
  stars: number
  passed: boolean
  xp: number
  bestCombo: number
  answers: AnswerRecord[]
}

export interface AttemptOutcome {
  xpGained: number
  firstClear: boolean
  newBest: boolean
  profileBefore: Profile
  profileAfter: Profile
}

interface ProgressCtx {
  ready: boolean
  stages: Record<string, StageProgress>
  profile: Profile
  recordAttempt: (r: AttemptResult) => Promise<AttemptOutcome>
  isPassed: (id: string) => boolean
  isUnlocked: (id: string) => boolean
  isLevelUnlocked: (levelIndex: number) => boolean
}

const Ctx = createContext<ProgressCtx | null>(null)

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [stages, setStages] = useState<Record<string, StageProgress>>({})
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE)

  useEffect(() => {
    Promise.all([db.stages.toArray(), getProfile()]).then(([rows, p]) => {
      setStages(Object.fromEntries(rows.map((r) => [r.stageId, r])))
      setProfile(p)
      setReady(true)
    })
  }, [])

  const isPassed = useCallback((id: string) => !!stages[id]?.passed, [stages])

  const isLevelUnlocked = useCallback(
    (levelIndex: number) => {
      const level = curriculum.levels[levelIndex]
      if (!level || level.comingSoon) return false
      if (levelIndex === 0) return true
      const prev = curriculum.levels[levelIndex - 1]
      return !!prev.boss && isPassed(prev.boss.id)
    },
    [isPassed],
  )

  const isUnlocked = useCallback(
    (id: string) => {
      for (const [li, level] of curriculum.levels.entries()) {
        const si = level.stages.findIndex((s) => s.id === id)
        if (si >= 0) return isLevelUnlocked(li) && (si === 0 || isPassed(level.stages[si - 1].id))
        if (level.boss?.id === id) return isLevelUnlocked(li) && level.stages.every((s) => isPassed(s.id))
      }
      return false
    },
    [isLevelUnlocked, isPassed],
  )

  const recordAttempt = useCallback(async (r: AttemptResult): Promise<AttemptOutcome> => {
    const now = Date.now()
    return db.transaction('rw', db.stages, db.answers, db.kv, async () => {
      const prev = await db.stages.get(r.stageId)
      const firstClear = r.passed && !prev?.passed
      const row: StageProgress = {
        stageId: r.stageId,
        level: r.level,
        bestScore: Math.max(prev?.bestScore ?? 0, r.percent),
        stars: Math.max(prev?.stars ?? 0, r.stars),
        passed: !!prev?.passed || r.passed,
        attempts: (prev?.attempts ?? 0) + 1,
        lastQuestionIds: r.answers.map((a) => a.question.id),
        updatedAt: now,
      }
      await db.stages.put(row)
      await db.answers.bulkAdd(
        r.answers.map((a) => ({ questionId: a.question.id, stageId: r.stageId, type: a.question.type, tags: a.question.tags, correct: a.correct, chosen: a.chosen, at: now })),
      )
      const before = await getProfile()
      const xpGained = r.xp + (firstClear ? FIRST_CLEAR_BONUS : 0)
      const today = localDay()
      const after: Profile = {
        xp: before.xp + xpGained,
        streak: nextStreak(before, today),
        lastActiveDay: today,
        bestCombo: Math.max(before.bestCombo, r.bestCombo),
      }
      await db.kv.put({ key: 'profile', value: after })
      setStages((s) => ({ ...s, [row.stageId]: row }))
      setProfile(after)
      return { xpGained, firstClear, newBest: r.percent > (prev?.bestScore ?? -1), profileBefore: before, profileAfter: after }
    })
  }, [])

  return <Ctx.Provider value={{ ready, stages, profile, recordAttempt, isPassed, isUnlocked, isLevelUnlocked }}>{children}</Ctx.Provider>
}

export function useProgress() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useProgress outside ProgressProvider')
  return c
}
