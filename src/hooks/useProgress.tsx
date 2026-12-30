import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { curriculum, partId, partsOf, previousLevel, splitPart } from '../content/loader'
import type { LevelId } from '../content/schema'
import { db, getDaily, getGrammarBests, getGrammarDaily, getProfile, getTimeAttackBest, localDay, nextDayStreak, nextStreak, DEFAULT_PROFILE, type DailyState, type GrammarBests, type GrammarDailyState, type Profile, type StageProgress } from '../db/db'
import { DAILY_BONUS_XP } from '../engine/daily'
import type { AnswerRecord } from '../engine/quizSession'
import { FIRST_CLEAR_BONUS } from '../engine/scoring'
import { nextSrs } from '../engine/srs'

export type PlayMode = 'stage' | 'boss' | 'review' | 'daily' | 'timeattack' | 'list' | 'grammar' | 'grammar-challenge' | 'grammar-daily'

export interface AttemptResult {
  mode: PlayMode
  /** Stage or boss id (stage and boss modes); 'n5' / 'n4' for a grammar challenge. */
  stageId?: string
  level?: LevelId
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
  dailyBonus: boolean
  /** Stage: best score beaten. Time Attack: personal best beaten. */
  newBest: boolean
  /** Time Attack personal best before this run. */
  previousBest: number
  profileBefore: Profile
  profileAfter: Profile
}

interface ProgressCtx {
  ready: boolean
  stages: Record<string, StageProgress>
  profile: Profile
  daily: DailyState | null
  /** Mistake-review items due today. */
  dueCount: number
  /** Most correct answers in one Time Attack run. */
  timeAttackBest: number
  /** Best grammar challenge result per level. */
  grammarBests: GrammarBests
  grammarDaily: GrammarDailyState | null
  recordAttempt: (r: AttemptResult) => Promise<AttemptOutcome>
  isPassed: (id: string) => boolean
  isUnlocked: (id: string) => boolean
  /** Whether a quiz can be played: a chapter's own quiz waits for all its sub-chapters. */
  isQuizOpen: (id: string) => boolean
  isLevelUnlocked: (levelIndex: number) => boolean
  /** Every stage id the learner can currently open, in map order (no bosses). */
  unlockedStageIds: () => string[]
  /** Re-reads the review due count (after starring a dictionary word). */
  refreshDue: () => Promise<void>
}

const Ctx = createContext<ProgressCtx | null>(null)

const countDue = () => db.srs.where('due').belowOrEqual(localDay()).count()

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [stages, setStages] = useState<Record<string, StageProgress>>({})
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE)
  const [daily, setDaily] = useState<DailyState | null>(null)
  const [dueCount, setDueCount] = useState(0)
  const [timeAttackBest, setTimeAttackBest] = useState(0)
  const [grammarBests, setGrammarBests] = useState<GrammarBests>({})
  const [grammarDaily, setGrammarDaily] = useState<GrammarDailyState | null>(null)

  useEffect(() => {
    Promise.all([db.stages.toArray(), getProfile(), getDaily(), countDue(), getTimeAttackBest(), getGrammarBests(), getGrammarDaily()]).then(([rows, p, d, due, ta, gb, gd]) => {
      setTimeAttackBest(ta)
      setGrammarBests(gb)
      setGrammarDaily(gd)
      setStages(Object.fromEntries(rows.map((r) => [r.stageId, r])))
      setProfile(p)
      setDaily(d)
      setDueCount(due)
      setReady(true)
    })
  }, [])

  const refreshDue = useCallback(async () => setDueCount(await countDue()), [])

  const isPassed = useCallback((id: string) => !!stages[id]?.passed, [stages])

  const isLevelUnlocked = useCallback(
    (levelIndex: number) => {
      const level = curriculum.levels[levelIndex]
      if (!level || level.comingSoon) return false
      // The first level of each track is open; later ones need the previous level's test.
      const prev = previousLevel(levelIndex)
      if (!prev) return true
      return (!!prev.boss && isPassed(prev.boss.id)) || level.alsoUnlockedBy.some(isPassed)
    },
    [isPassed],
  )

  const isUnlocked = useCallback(
    (id: string): boolean => {
      const p = splitPart(id)
      if (p) {
        // Sub-chapters open one after another; all are open once the chapter itself is passed.
        if (p.part < 1 || p.part > partsOf(p.stageId).length || !isUnlocked(p.stageId)) return false
        return p.part === 1 || isPassed(p.stageId) || isPassed(id) || isPassed(partId(p.stageId, p.part - 1))
      }
      for (const [li, level] of curriculum.levels.entries()) {
        const si = level.stages.findIndex((s) => s.id === id)
        // A stage passed earlier stays open even if the map around it changed.
        if (si >= 0) return isPassed(id) || (isLevelUnlocked(li) && (si === 0 || isPassed(level.stages[si - 1].id)))
        if (level.boss?.id === id) {
          if (!isLevelUnlocked(li)) return false
          // Kana: the boss is open as soon as its level is (a "jump test").
          // Course levels: the level test opens after the last chapter is passed.
          return level.track === 'kana' || isPassed(id) || level.stages.length === 0 || isPassed(level.stages[level.stages.length - 1].id)
        }
      }
      return false
    },
    [isLevelUnlocked, isPassed],
  )

  const isQuizOpen = useCallback((id: string) => isUnlocked(id) && (isPassed(id) || partsOf(id).every((p) => isPassed(p.id))), [isUnlocked, isPassed])

  const unlockedStageIds = useCallback(
    () => curriculum.levels.flatMap((l) => l.stages.map((s) => s.id)).filter((id) => isUnlocked(id)),
    [isUnlocked],
  )

  const recordAttempt = useCallback(async (r: AttemptResult): Promise<AttemptOutcome> => {
    const now = Date.now()
    const today = localDay()
    const outcome = await db.transaction('rw', [db.stages, db.answers, db.kv, db.srs], async () => {
      let firstClear = false
      let newBest = false
      let row: StageProgress | null = null
      if ((r.mode === 'stage' || r.mode === 'boss') && r.stageId && r.level) {
        const prev = await db.stages.get(r.stageId)
        firstClear = r.passed && !prev?.passed
        newBest = r.percent > (prev?.bestScore ?? -1)
        row = {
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
      }

      let dailyBonus = false
      let dailyState: DailyState | null = null
      if (r.mode === 'daily') {
        const prev = await getDaily()
        dailyBonus = prev?.day !== today
        dailyState = { day: today, percent: Math.max(prev?.day === today ? prev.percent : 0, r.percent) }
        await db.kv.put({ key: 'daily', value: dailyState })
      }

      let gBests: GrammarBests | null = null
      if (r.mode === 'grammar-challenge' && (r.stageId === 'n5' || r.stageId === 'n4')) {
        const all = await getGrammarBests()
        const prev = all[r.stageId]
        firstClear = r.passed && !prev?.passed
        newBest = r.percent > (prev?.best ?? -1)
        gBests = {
          ...all,
          [r.stageId]: {
            best: Math.max(prev?.best ?? 0, r.percent),
            stars: Math.max(prev?.stars ?? 0, r.stars),
            passed: !!prev?.passed || r.passed,
            attempts: (prev?.attempts ?? 0) + 1,
          },
        }
        await db.kv.put({ key: 'grammarBest', value: gBests })
      }

      let gDaily: GrammarDailyState | null = null
      if (r.mode === 'grammar-daily') {
        const prev = await getGrammarDaily()
        dailyBonus = prev?.day !== today
        gDaily = { day: today, percent: Math.max(prev?.day === today ? prev.percent : 0, r.percent), streak: nextDayStreak(prev, today) }
        await db.kv.put({ key: 'grammarDaily', value: gDaily })
      }

      let previousBest = 0
      let taBest: number | null = null
      if (r.mode === 'timeattack') {
        previousBest = await getTimeAttackBest()
        const score = r.answers.filter((a) => a.correct).length
        newBest = score > previousBest
        if (newBest) {
          taBest = score
          await db.kv.put({ key: 'timeAttackBest', value: score })
        }
      }

      await db.answers.bulkAdd(
        r.answers.map((a) => ({ questionId: a.question.id, stageId: a.question.stage, type: a.question.type, tags: a.question.tags, correct: a.correct, chosen: a.chosen, at: now })),
      )

      // Mistake review queue.
      for (const a of r.answers) {
        const prev = await db.srs.get(a.question.id)
        const next = nextSrs(prev, { questionId: a.question.id, stageId: a.question.stage, correct: a.correct }, r.mode === 'review', today, now)
        if (next === null) await db.srs.delete(a.question.id)
        else if (next && next !== prev) await db.srs.put(next)
      }

      const before = await getProfile()
      const xpGained = r.xp + (firstClear ? FIRST_CLEAR_BONUS : 0) + (dailyBonus ? DAILY_BONUS_XP : 0)
      const after: Profile = {
        xp: before.xp + xpGained,
        streak: nextStreak(before, today),
        lastActiveDay: today,
        bestCombo: Math.max(before.bestCombo, r.bestCombo),
      }
      await db.kv.put({ key: 'profile', value: after })
      return { row, dailyState, taBest, gBests, gDaily, result: { xpGained, firstClear, dailyBonus, newBest, previousBest, profileBefore: before, profileAfter: after } }
    })
    const row = outcome.row
    if (row) setStages((s) => ({ ...s, [row.stageId]: row }))
    if (outcome.dailyState) setDaily(outcome.dailyState)
    if (outcome.taBest !== null) setTimeAttackBest(outcome.taBest)
    if (outcome.gBests) setGrammarBests(outcome.gBests)
    if (outcome.gDaily) setGrammarDaily(outcome.gDaily)
    setProfile(outcome.result.profileAfter)
    setDueCount(await countDue())
    return outcome.result
  }, [])

  return (
    <Ctx.Provider value={{ ready, stages, profile, daily, dueCount, timeAttackBest, grammarBests, grammarDaily, recordAttempt, isPassed, isUnlocked, isQuizOpen, isLevelUnlocked, unlockedStageIds, refreshDue }}>
      {children}
    </Ctx.Provider>
  )
}

export function useProgress() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useProgress outside ProgressProvider')
  return c
}
