import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { answerFeedback, fanfare } from '../audio/feedback'
import { hasJapaneseVoice, stopSpeaking } from '../audio/tts'
import { curriculum, isBossId, loadBoss, loadStage, locate, mapPath, nextStepAfter, partId, partsOf, romajiByDefault, splitPart } from '../content/loader'
import { answersOf, displayOption, type Bilingual, type BossFile, type LevelId, type Question, type QuestionType } from '../content/schema'
import { db, localDay } from '../db/db'
import { DAILY_BONUS_XP, DAILY_COUNT, drawDaily } from '../engine/daily'
import { drawBoss, drawQuestions, partQuizSize, withShuffledOptions, type BossQuestion } from '../engine/draw'
import { correctCount, createSession, isCorrect, sessionReducer, type SessionState } from '../engine/quizSession'
import { LIVES_PER_ATTEMPT, livesFor, rankFor, scorePercent, STAGE_PASS_PERCENT, starsFor, FIRST_CLEAR_BONUS } from '../engine/scoring'
import { REVIEW_SESSION_SIZE } from '../engine/srs'
import { loadDict } from '../dict/dict'
import { DICT_STAGE, dictQuestion, myWordIds, wordIdOf } from '../dict/myWords'
import { drawListQuiz, LIST_STAGE_PREFIX, listQuestionById, MY_WORDS_SLUG, quizSize } from '../dict/listQuiz'
import { findList } from '../dict/lists'
import { CHALLENGE_PASS, CHALLENGE_SIZE, drawChallenge, drawGrammarDaily, drawPointQuiz, GRAMMAR_DAILY_SIZE, GRAMMAR_STAGE, grammarQuestionById, loadGrammar, POINT_QUIZ_SIZE } from '../grammar/grammar'
import { drawTimeAttack, TIME_ATTACK_PENALTY, TIME_ATTACK_SECONDS, timeLeft } from '../engine/timeAttack'
import { shuffle } from '../engine/random'
import { useProgress, type AttemptOutcome, type PlayMode } from '../hooks/useProgress'
import { useSettings } from '../hooks/useSettings'
import { useT } from '../i18n/useT'
import { ExplanationPanel } from '../components/ExplanationPanel'
import { Calendar, Crown, Heart, Repeat, Timer, X } from '../components/Icons'
import { JpText } from '../components/JpText'
import { QuestionRenderer } from '../components/questions/QuestionRenderer'
import { hasJapanese } from '../components/questions/types'
import { Stars } from '../components/Stars'

/** Everything a play session needs, whatever its mode. */
interface Source {
  mode: PlayMode
  /** Stage or boss id; null for review, daily and Time Attack. */
  id: string | null
  level?: LevelId
  title: Bilingual
  intro?: Bilingual
  boss: BossFile | null
  /** null = no pass mark (review, daily). */
  passPercent: number | null
  lives: number | null
  count: number
  draw: (excludeTypes: Set<QuestionType>, recent: Set<string>) => Question[]
  /** Where closing the session goes (default: home). */
  exit?: string
}

/** /play/:id — remounts per stage so moving on starts clean. Locked stages go back to the map. */
export function PlayRoute() {
  const { id = '' } = useParams()
  const { ready, isQuizOpen } = useProgress()
  if (!ready) return null
  if (!isQuizOpen(id)) return <Navigate to={locate(id) ? mapPath(id) : '/'} replace />
  return <Play key={id} mode={isBossId(id) ? 'boss' : 'stage'} id={id} />
}

export function ReviewRoute() {
  const { ready } = useProgress()
  return ready ? <Play mode="review" id={null} /> : null
}

export function DailyRoute() {
  const { ready } = useProgress()
  return ready ? <Play mode="daily" id={null} /> : null
}

/** /dict/quiz/:slug — a quiz on one dictionary study list, or on My words. */
export function ListQuizRoute() {
  const { slug = '' } = useParams()
  const { ready } = useProgress()
  return ready ? <Play key={slug} mode="list" id={slug} /> : null
}

/** /grammar/quiz/:id — a short quiz on one grammar point. */
export function GrammarQuizRoute() {
  const { id = '' } = useParams()
  const { ready } = useProgress()
  return ready ? <Play key={id} mode="grammar" id={id} /> : null
}

/** /grammar/challenge/:level — graded challenge over one level's grammar. */
export function GrammarChallengeRoute() {
  const { level = '' } = useParams()
  const { ready } = useProgress()
  if (level !== 'n5' && level !== 'n4') return <Navigate to="/grammar" replace />
  return ready ? <Play key={level} mode="grammar-challenge" id={level} /> : null
}

export function GrammarDailyRoute() {
  const { ready } = useProgress()
  return ready ? <Play mode="grammar-daily" id={null} /> : null
}

export function TimeAttackRoute() {
  const { ready } = useProgress()
  return ready ? <Play mode="timeattack" id={null} /> : null
}

// Tantangan quizzes warm up: reading kana and recognising words first, building sentences last.
const TYPE_STEP: Partial<Record<QuestionType, number>> = {
  kana_to_romaji: -1, romaji_to_kana: -1,
  vocab_jp_id: 0, vocab_id_jp: 0.5,
  listening: 1, kanji_reading: 1, kana_typed: 1,
  particle: 2, grammar: 2,
  translate: 3, reading: 3,
  builder: 4,
}
// Recalling a whole Japanese sentence is harder than understanding one.
const stepOf = (q: Question) => (q.tags.includes('sentence') ? 3.5 : (TYPE_STEP[q.type] ?? 2))
const easyFirst = (qs: Question[]) => [...qs].sort((a, b) => stepOf(a) - stepOf(b))

/**
 * Course stages: easy question types first, and in the first levels romaji by default.
 * Romaji follows the question's level ('kana' = shown while the setting is Auto); the stage's
 * own level is still what progress records.
 */
function shapeCourse(id: string, qs: Question[]): Question[] {
  if (locate(id)?.level.track !== 'course') return qs
  const ordered = easyFirst(qs)
  return romajiByDefault(id) ? ordered.map((q) => ({ ...q, level: 'kana' as const })) : ordered
}

async function loadSource(mode: PlayMode, id: string | null, unlocked: string[], isOpen: (id: string) => boolean): Promise<Source> {
  if (mode === 'boss' && id) {
    const boss = await loadBoss(id)
    const level = curriculum.levels.find((l) => l.boss?.id === id)!
    const levelStages = await Promise.all(level.stages.map((s) => loadStage(s.id)))
    return {
      mode, id, level: boss.level, title: boss.title, intro: boss.intro, boss, passPercent: boss.passPercent, lives: null,
      count: boss.sections.reduce((n, s) => n + s.count, 0),
      draw: (excludeTypes, recent) => drawBoss(boss, levelStages, { excludeTypes, recent }).map((q) => (romajiByDefault(id) ? { ...q, level: 'kana' as const } : q)),
      exit: mapPath(id),
    }
  }
  const part = id ? splitPart(id) : null
  if (mode === 'stage' && id && part) {
    const stage = await loadStage(part.stageId)
    const pool = stage.questions.filter((q) => q.part === part.part)
    const count = partQuizSize(pool.length)
    return {
      mode, id, level: stage.level, title: partsOf(part.stageId)[part.part - 1].title, boss: null, passPercent: STAGE_PASS_PERCENT, lives: livesFor(count),
      count,
      draw: (excludeTypes, recent) => shapeCourse(id, drawQuestions(pool, count, { excludeTypes, recent })),
      exit: mapPath(id),
    }
  }
  if (mode === 'stage' && id) {
    const stage = await loadStage(id)
    return {
      mode, id, level: stage.level, title: stage.title, intro: stage.intro, boss: null, passPercent: STAGE_PASS_PERCENT, lives: livesFor(stage.drawCount),
      count: stage.drawCount,
      draw: (excludeTypes, recent) => shapeCourse(id, drawQuestions(stage.questions, stage.drawCount, { excludeTypes, recent, mix: stage.mix })),
      exit: mapPath(id),
    }
  }
  if (mode === 'list' && id) {
    const [dict, mine] = await Promise.all([loadDict(), myWordIds()])
    const info = findList(id)
    const name = id === MY_WORDS_SLUG ? { id: 'Kata saya', en: 'My words' } : info?.title ?? { id, en: id }
    return {
      mode, id: null, title: { id: `Kuis · ${name.id}`, en: `Quiz · ${name.en}` },
      intro: { id: 'Soal acak dari daftar ini, dengan penjelasan setelah setiap jawaban. Jawaban yang salah akan muncul lagi di Ulangan.', en: 'Random questions from this list, with an explanation after every answer. Wrong answers come back in Review.' },
      boss: null, passPercent: null, lives: null,
      count: quizSize(dict, id, mine),
      draw: (excludeTypes) => drawListQuiz(dict, id, mine, excludeTypes).map((q) => withShuffledOptions(q)),
      exit: id === MY_WORDS_SLUG ? '/dict?f=mine' : info?.kind === 'words' ? `/dict?f=n${info.level}` : `/dict/lists/${id}`,
    }
  }
  if (mode === 'grammar' && id) {
    const g = (await loadGrammar()).find((p) => p.id === id)
    if (!g) throw new Error(`grammar point ${id} not found`)
    return {
      mode, id: null, level: g.level, title: { id: `Kuis · ${g.name}`, en: `Quiz · ${g.name}` },
      intro: { id: g.title.id, en: g.title.en }, boss: null, passPercent: null, lives: null,
      count: POINT_QUIZ_SIZE,
      draw: () => drawPointQuiz(g).map((q) => withShuffledOptions(q)),
      exit: `/grammar/${id}`,
    }
  }
  if (mode === 'grammar-challenge' && (id === 'n5' || id === 'n4')) {
    const points = await loadGrammar()
    const L = id.toUpperCase()
    return {
      mode, id, level: id, title: { id: `Ujian tata bahasa ${L}`, en: `${L} grammar challenge` },
      intro: {
        id: `Satu soal dari ${CHALLENGE_SIZE} pola ${L} yang dipilih acak. Dapatkan ${CHALLENGE_PASS}% untuk lulus dan meraih bintang.`,
        en: `One question from each of ${CHALLENGE_SIZE} random ${L} patterns. Score ${CHALLENGE_PASS}% to pass and earn stars.`,
      },
      boss: null, passPercent: CHALLENGE_PASS, lives: null,
      count: CHALLENGE_SIZE,
      draw: () => drawChallenge(points, id).map((q) => withShuffledOptions(q)),
      exit: '/grammar',
    }
  }
  if (mode === 'grammar-daily') {
    const points = await loadGrammar()
    // N4 grammar joins once the learner has reached the N4 level.
    const levels: ('n5' | 'n4')[] = unlocked.some((s) => s.startsWith('n4-')) ? ['n5', 'n4'] : ['n5']
    return {
      mode, id: null, title: { id: 'Tantangan tata bahasa harian', en: 'Daily grammar challenge' },
      intro: {
        id: 'Soal tata bahasa pilihan hari ini, sama untuk semua orang. Main setiap hari untuk menjaga rentetan harimu.',
        en: 'Today’s grammar questions, the same for everyone. Play every day to keep your streak.',
      },
      boss: null, passPercent: null, lives: null,
      count: GRAMMAR_DAILY_SIZE,
      draw: () => drawGrammarDaily(points, localDay(), levels).map((q) => withShuffledOptions(q)),
      exit: '/grammar',
    }
  }
  if (mode === 'review') {
    // Oldest-due first; questions whose stage file no longer has them are skipped.
    const due = await db.srs.where('due').belowOrEqual(localDay()).sortBy('due')
    const fromDict = (s: string) => s === DICT_STAGE || s.startsWith(LIST_STAGE_PREFIX)
    const stageIds = [...new Set(due.map((d) => d.stageId))].filter((s) => !fromDict(s) && s !== GRAMMAR_STAGE)
    const files = new Map((await Promise.all(stageIds.map((s) => loadStage(s).catch(() => null)))).filter(Boolean).map((f) => [f!.id, f!]))
    // Starred dictionary words become questions built from the dictionary data.
    const dict = due.some((d) => fromDict(d.stageId)) ? await loadDict() : null
    const grammar = due.some((d) => d.stageId === GRAMMAR_STAGE) ? await loadGrammar() : null
    const pool = due
      .map((d) => {
        if (d.stageId === GRAMMAR_STAGE) return grammar ? grammarQuestionById(grammar, d.questionId) ?? undefined : undefined
        if (d.stageId.startsWith(LIST_STAGE_PREFIX)) return dict ? listQuestionById(dict, d.questionId) ?? undefined : undefined
        if (d.stageId !== DICT_STAGE) return files.get(d.stageId)?.questions.find((q) => q.id === d.questionId)
        const w = dict?.byId.get(wordIdOf(d.questionId))
        return w && dict ? dictQuestion(dict, w, d.box) : undefined
      })
      .filter((q): q is Question => !!q)
    return {
      mode, id: null, title: { id: 'Ulangan', en: 'Review' }, boss: null, passPercent: null, lives: null, exit: '/challenge',
      count: Math.min(pool.length, REVIEW_SESSION_SIZE),
      draw: (excludeTypes) => shuffle(pool.filter((q) => !excludeTypes.has(q.type)).slice(0, REVIEW_SESSION_SIZE)).map((q) => withShuffledOptions(q)),
    }
  }
  // Only what has been taught: sub-chapters that are still locked are left out.
  const pools = (await Promise.all(unlocked.map((s) => loadStage(s)))).map((f) => f.questions.filter((q) => !q.part || !partsOf(f.id).length || isOpen(partId(f.id, q.part))))
  if (mode === 'timeattack') {
    return {
      mode, id: null, title: { id: 'Time Attack', en: 'Time Attack' }, boss: null, passPercent: null, lives: null, exit: '/challenge',
      count: TIME_ATTACK_SECONDS,
      draw: () => drawTimeAttack(pools),
    }
  }
  return {
    mode: 'daily', id: null, title: { id: 'Tantangan Harian', en: 'Daily Challenge' }, boss: null, passPercent: null, lives: null, exit: '/challenge',
    count: DAILY_COUNT,
    draw: (excludeTypes) => drawDaily(pools, localDay(), excludeTypes),
  }
}

function Play({ mode, id }: { mode: PlayMode; id: string | null }) {
  const { t, pick } = useT()
  const navigate = useNavigate()
  const { settings } = useSettings()
  const progress = useProgress()
  const [source, setSource] = useState<Source | null>(null)
  const [error, setError] = useState(false)
  const [noVoice, setNoVoice] = useState(false)
  const [session, dispatch] = useReducer(sessionReducer, null, () => createSession([], LIVES_PER_ATTEMPT))
  const [started, setStarted] = useState(false)
  const [outcome, setOutcome] = useState<AttemptOutcome | null>(null)
  const recorded = useRef(false)
  // Bumped to rebuild the source (e.g. "review again" after a review session).
  const [reloadKey, setReloadKey] = useState(0)

  // Time Attack clock: counts only while a question waits for an answer (not while reading the explanation
  // or while the app is in the background). Wrong answers take TIME_ATTACK_PENALTY seconds off.
  const isTA = mode === 'timeattack'
  const elapsed = useRef(0)
  const [, setTick] = useState(0)
  useEffect(() => {
    if (!isTA || !started || session.phase !== 'question') return
    let last = performance.now()
    const step = () => {
      const now = performance.now()
      if (!document.hidden) elapsed.current += now - last
      last = now
    }
    const timer = setInterval(() => { step(); setTick((n) => n + 1) }, 200)
    return () => { step(); clearInterval(timer) }
  }, [isTA, started, session.phase, session.index])
  const wrongCount = session.answers.filter((a) => !a.correct).length
  const msLeft = isTA ? timeLeft(elapsed.current, wrongCount) : 0
  useEffect(() => {
    if (isTA && started && session.phase === 'question' && msLeft <= 0) dispatch({ type: 'timeout' })
  }, [isTA, started, session.phase, msLeft])

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const [voice, src] = await Promise.all([hasJapaneseVoice(), loadSource(mode, id, progress.unlockedStageIds(), progress.isUnlocked)])
        if (alive) {
          setNoVoice(!voice)
          setSource(src)
        }
      } catch (e) {
        console.error(e)
        if (alive) setError(true)
      }
    })()
    return () => {
      alive = false
      stopSpeaking()
    }
    // Load once per mount (or reload); progress changes during play must not reload the source.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, id, reloadKey])

  const start = useCallback(() => {
    if (!source) return
    const excludeTypes = new Set<QuestionType>(noVoice ? ['listening'] : [])
    const recent = new Set(source.id ? (progress.stages[source.id]?.lastQuestionIds ?? []) : [])
    const questions = source.draw(excludeTypes, recent)
    recorded.current = false
    elapsed.current = 0
    setOutcome(null)
    dispatch({ type: 'reset', state: createSession(questions, source.lives) })
    setStarted(true)
  }, [source, noVoice, progress.stages])

  // Save the attempt once when it ends.
  useEffect(() => {
    if (session.phase !== 'finished' || !source || recorded.current) return
    recorded.current = true
    const percent = scorePercent(correctCount(session), source.mode === 'timeattack' ? session.answers.length : session.questions.length)
    const passed = source.passPercent === null || (session.endReason === 'completed' && percent >= source.passPercent)
    const stars = source.passPercent !== null && passed ? starsFor(percent, source.passPercent) : 0
    progress
      .recordAttempt({ mode: source.mode, stageId: source.id ?? undefined, level: source.level, percent, stars, passed, xp: session.xp, bestCombo: session.bestCombo, answers: session.answers })
      .then((o) => {
        setOutcome(o)
        if (passed) fanfare(settings)
      })
  }, [session, source, progress, settings])

  const onAnswer = (chosen: string) => {
    const q = session.questions[session.index]
    answerFeedback(isCorrect(q, chosen), settings)
    dispatch({ type: 'answer', chosen })
  }

  const quit = () => {
    if (!started || session.phase === 'finished' || window.confirm(t('quitConfirm'))) navigate(source?.exit ?? '/')
  }

  if (error) return <Centered><p>{t('loadError')}</p><Link className="mt-4 underline" to="/">{t('home')}</Link></Centered>
  if (!source) return <Centered><p className="text-muted">{t('loading')}</p></Centered>

  if (!started) {
    const best = source.id ? progress.stages[source.id] : undefined
    const empty = source.count === 0
    // Without a Japanese voice the listening-only boss sections are skipped.
    const bossCount = source.boss
      ? source.boss.sections.filter((sec) => !(noVoice && sec.types.every((ty) => ty === 'listening'))).reduce((n, sec) => n + sec.count, 0)
      : source.count
    const rules =
      source.mode === 'boss' ? t('rulesBoss', { n: bossCount, p: source.passPercent ?? 0 })
      : source.mode === 'stage' ? t('rulesStage', { n: source.count, l: source.lives ?? 0, p: source.passPercent ?? 0 })
      : source.mode === 'daily' ? t('rulesDaily', { n: source.count, b: DAILY_BONUS_XP })
      : source.mode === 'timeattack' ? t('rulesTimeAttack', { s: TIME_ATTACK_SECONDS, p: TIME_ATTACK_PENALTY })
      : source.mode === 'list' || source.mode === 'grammar' ? t('rulesList', { n: source.count })
      : source.mode === 'grammar-challenge' ? t('rulesChallenge', { n: source.count, p: source.passPercent ?? 0 })
      : source.mode === 'grammar-daily' ? t('rulesDaily', { n: source.count, b: DAILY_BONUS_XP })
      : t('rulesReview', { n: source.count })
    const intro =
      source.mode === 'review' ? t('reviewIntro') : source.mode === 'daily' ? t('dailyIntro') : source.mode === 'timeattack' ? t('timeAttackIntro')
      : source.intro ? pick(source.intro) : null
    const today = source.mode === 'grammar-daily'
      ? (progress.grammarDaily?.day === localDay() ? progress.grammarDaily : null)
      : (progress.daily?.day === localDay() ? progress.daily : null)
    const gBest = source.mode === 'grammar-challenge' && (source.id === 'n5' || source.id === 'n4') ? progress.grammarBests[source.id] : undefined
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <TopClose onClick={() => navigate(source.exit ?? '/')} label={t('back')} />
        <main id="main" className="flex flex-1 flex-col items-center justify-center text-center">
          {source.mode === 'stage' && source.id && (
            <Link to={`/lesson/${source.id}`} className="mb-4 inline-flex min-h-11 items-center rounded-full border-2 border-line bg-surface px-4 text-sm font-bold">{t('lessonRead')}</Link>
          )}
          {(source.mode === 'boss' || source.mode === 'grammar-challenge') && <Crown width={56} height={56} className="mb-3 text-gold" />}
          {source.mode === 'review' && <Repeat width={48} height={48} className="mb-3 text-brand-strong" />}
          {(source.mode === 'daily' || source.mode === 'grammar-daily') && <Calendar width={48} height={48} className="mb-3 text-brand-strong" />}
          {source.mode === 'timeattack' && <Timer width={48} height={48} className="mb-3 text-brand-strong" />}
          <h1 className="text-3xl font-extrabold"><JpText text={pick(source.title)} /></h1>
          {intro && <p className="mt-4 max-w-md text-lg leading-relaxed">{empty && source.mode === 'review' ? t('reviewEmpty') : intro}</p>}
          {!empty && <p className="mt-6 rounded-full bg-surface-2 px-4 py-2 text-sm font-bold text-muted">{rules}</p>}
          {best && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted">
              <Stars n={best.stars} /> {t('bestScore', { n: best.bestScore })}
            </div>
          )}
          {gBest && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted">
              <Stars n={gBest.stars} /> {t('bestScore', { n: gBest.best })}
            </div>
          )}
          {source.mode === 'timeattack' && progress.timeAttackBest > 0 && <p className="mt-4 text-sm font-bold text-muted">{t('taBest', { n: progress.timeAttackBest })}</p>}
          {(source.mode === 'daily' || source.mode === 'grammar-daily') && today && <p className="mt-4 text-sm font-bold text-ok">{t('dailyDoneToday')} · {t('dailyBest', { n: today.percent })}</p>}
          {noVoice && !empty && source.mode !== 'timeattack' && <p role="status" className="mt-6 max-w-md rounded-2xl bg-surface-2 p-3 text-sm text-muted">{t('noVoice')}</p>}
        </main>
        {empty ? <PrimaryButton onClick={() => navigate(source.exit ?? '/')}>{t('home')}</PrimaryButton> : <PrimaryButton onClick={start}>{t('start')}</PrimaryButton>}
      </div>
    )
  }

  if (session.phase === 'finished') {
    const reload = () => {
      setStarted(false)
      setSource(null)
      setReloadKey((k) => k + 1)
    }
    return <Result source={source} session={session} outcome={outcome} onRetry={start} onReload={reload} />
  }

  const q = session.questions[session.index]
  const answered = session.phase === 'feedback' ? session.answers[session.answers.length - 1] : null
  const section = (q as BossQuestion).section
  const sectionTitle = source.boss?.sections.find((s) => s.key === section)?.title

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <TopClose onClick={quit} label={t('quit')} />
        {isTA ? (
          <>
            <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2" aria-hidden="true">
              <div className={`h-full rounded-full transition-all duration-200 ${msLeft < 10_000 ? 'bg-bad' : 'bg-gold'}`} style={{ width: `${(msLeft / (TIME_ATTACK_SECONDS * 1000)) * 100}%` }} />
            </div>
            <span className={`flex min-w-14 items-center justify-end gap-1 font-extrabold tabular-nums ${msLeft < 10_000 ? 'text-bad' : ''}`} role="timer" aria-label={t('secondsLeft', { n: Math.ceil(msLeft / 1000) })}>
              <Timer width={18} height={18} />{Math.ceil(msLeft / 1000)}
            </span>
          </>
        ) : (
          <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={t('question', { i: session.index + 1, n: session.questions.length })}
            aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={session.index + (answered ? 1 : 0)}>
            <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${((session.index + (answered ? 1 : 0)) / session.questions.length) * 100}%` }} />
          </div>
        )}
        {session.lives !== null && <Hearts lives={session.lives} total={source.lives ?? session.lives} />}
      </div>
      <div className="mt-2 flex h-7 items-center justify-between text-sm">
        <span className="text-muted">
          {sectionTitle ? <JpText text={pick(sectionTitle)} />
            : isTA ? <>{t('taCorrect', { n: correctCount(session) })}{answered && !answered.correct && <span className="ml-2 font-bold text-bad">−{TIME_ATTACK_PENALTY}s</span>}</>
            : t('question', { i: session.index + 1, n: session.questions.length })}
        </span>
        {session.combo >= 2 && (
          <span key={session.combo} className="animate-pop rounded-full bg-gold/15 px-2.5 py-0.5 font-extrabold text-gold">{t('combo', { n: session.combo })}</span>
        )}
      </div>
      <main id="main" className={`flex flex-1 flex-col pt-2 ${answered ? 'pb-[45dvh]' : ''}`}>
        <QuestionRenderer key={q.id} question={q} answered={answered} onAnswer={onAnswer} />
      </main>
      {answered && (
        <ExplanationPanel record={answered} onNext={() => dispatch({ type: 'next' })}
          isLast={session.index + 1 >= session.questions.length || session.lives === 0 || (isTA && msLeft <= 0)} />
      )}
    </div>
  )
}

function Result({ source, session, outcome, onRetry, onReload }: { source: Source; session: SessionState; outcome: AttemptOutcome | null; onRetry: () => void; onReload: () => void }) {
  const { t, pick, lang } = useT()
  const navigate = useNavigate()
  const { isUnlocked, isQuizOpen, dueCount } = useProgress()
  const isTA = source.mode === 'timeattack'
  const percent = scorePercent(correctCount(session), isTA ? session.answers.length : session.questions.length)
  const graded = source.passPercent !== null
  const passed = !graded || (session.endReason === 'completed' && percent >= source.passPercent!)
  const stars = graded && passed ? starsFor(percent, source.passPercent!) : 0
  const next = source.id ? nextStepAfter(source.id) : null
  const canContinue = graded && passed && next && (next.to.startsWith('/play/') ? isQuizOpen(next.id) : isUnlocked(next.id))
  const rankBefore = outcome && rankFor(outcome.profileBefore.xp).rank
  const rankAfter = outcome && rankFor(outcome.profileAfter.xp).rank
  const mistakes = session.answers.filter((a) => !a.correct)
  // Tantangan chapters and level tests get their own wording; Kana keeps stages and the boss.
  const course = !!source.id && locate(source.id)?.level.track === 'course'

  const title =
    source.mode === 'review' ? t('resultReviewDone')
    : source.mode === 'daily' || source.mode === 'grammar-daily' ? t('resultDailyDone')
    : source.mode === 'list' || source.mode === 'grammar' ? t('resultListDone')
    : source.mode === 'grammar-challenge' ? (passed ? t('resultChallengePassed') : t('resultFailed'))
    : isTA ? t('resultTimeUp')
    : source.mode === 'boss' && course ? (passed ? t('resultTestPassed') : t('resultTestFailed'))
    : source.mode === 'boss' ? (passed ? t('resultBossPassed') : t('resultBossFailed'))
    : passed ? t(source.id && splitPart(source.id) ? 'resultPartPassed' : course ? 'resultChapterPassed' : 'resultPassed') : session.endReason === 'out_of_lives' ? t('resultOutOfLives') : t('resultFailed')

  const label = (q: Question, text: string) => {
    const l = displayOption(q, text, lang)
    return hasJapanese(l) ? <JpText text={l} /> : l
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <main id="main" className="flex flex-1 flex-col items-center text-center">
        <p className="text-sm font-bold text-muted"><JpText text={pick(source.title)} /></p>
        <h1 className={`mt-2 text-3xl font-extrabold ${passed ? 'text-ok' : 'text-bad'}`}>{title}</h1>
        {graded && <div className="mt-5"><Stars n={stars} size={44} animate /></div>}
        <dl className="mt-6 grid w-full grid-cols-3 gap-2">
          {isTA ? <Stat label={t('taCorrectLabel')} value={String(correctCount(session))} /> : <Stat label={t('score')} value={`${percent}%`} />}
          <Stat label="XP" value={outcome ? `+${outcome.xpGained}` : '…'} />
          <Stat label={t('bestComboLabel')} value={`×${session.bestCombo}`} />
        </dl>
        {outcome?.firstClear && <p className="mt-3 text-sm font-bold text-brand-strong">{t('firstClear', { n: FIRST_CLEAR_BONUS })}</p>}
        {isTA && outcome && (
          <p className={`mt-3 text-sm font-bold ${outcome.newBest ? 'animate-pop text-gold' : 'text-muted'}`}>
            {outcome.newBest ? t('taNewBest', { n: correctCount(session) }) : t('taBest', { n: outcome.previousBest })}
            {' · '}{t('taAccuracy', { n: percent })}
          </p>
        )}
        {outcome?.dailyBonus && <p className="mt-3 text-sm font-bold text-brand-strong">{t('dailyBonus', { n: DAILY_BONUS_XP })}</p>}
        {rankBefore && rankAfter && rankBefore.jp !== rankAfter.jp && (
          <p className="mt-3 animate-pop rounded-2xl bg-gold/15 px-4 py-2 font-extrabold text-gold">
            {t('rankUp', { rank: `${rankAfter.jp} (${lang === 'en' ? rankAfter.en : rankAfter.id})` })}
          </p>
        )}
        {graded && !passed && <p className="mt-4 max-w-sm text-muted">{t('needPercent', { p: source.passPercent! })}</p>}

        {mistakes.length > 0 && (
          <details className="mt-6 w-full rounded-2xl border border-line bg-surface p-3 text-left">
            <summary className="min-h-11 cursor-pointer content-center font-bold">{t('mistakes')} ({mistakes.length})</summary>
            <ul className="mt-2 divide-y divide-line">
              {mistakes.map((m, i) => (
                <li key={i} className="py-2">
                  <p className="font-bold">{hasJapanese(m.question.prompt) ? <JpText text={m.question.prompt} underline={m.question.target} /> : m.question.prompt}</p>
                  <p className="text-sm"><span className="font-bold text-ok">✓ {label(m.question, answersOf(m.question)[0])}</span></p>
                  <p className="text-sm text-bad"><span className="line-through">✗ {label(m.question, m.chosen)}</span></p>
                </li>
              ))}
            </ul>
          </details>
        )}
      </main>
      <div className="mt-6 flex flex-col gap-3">
        {canContinue ? (
          <PrimaryButton onClick={() => navigate(next.to)}>{t('continue')}</PrimaryButton>
        ) : source.mode === 'review' ? (
          dueCount > 0 ? <PrimaryButton onClick={onReload}>{t('review')} ({t('dueCount', { n: dueCount })})</PrimaryButton> : <PrimaryButton onClick={() => navigate(source.exit ?? '/')}>{t('back')}</PrimaryButton>
        ) : isTA ? (
          <PrimaryButton onClick={onRetry}>{t('retry')}</PrimaryButton>
        ) : source.mode === 'daily' ? (
          <PrimaryButton onClick={() => navigate(source.exit ?? '/')}>{t('back')}</PrimaryButton>
        ) : source.mode === 'grammar-daily' ? (
          <PrimaryButton onClick={() => navigate(source.exit ?? '/grammar')}>{t('grammarBack')}</PrimaryButton>
        ) : (
          <PrimaryButton onClick={onRetry}>{t('retry')}</PrimaryButton>
        )}
        {source.mode === 'stage' && source.id && !passed && <SecondaryButton onClick={() => navigate(`/lesson/${source.id}`)}>{t('lessonRead')}</SecondaryButton>}
        {(source.mode === 'list' || source.mode === 'grammar' || source.mode === 'grammar-challenge') && (
          <SecondaryButton onClick={() => navigate(source.exit ?? '/')}>
            {t(source.mode === 'list' ? 'dictBackToList' : source.mode === 'grammar' ? 'grammarBackPoint' : 'grammarBack')}
          </SecondaryButton>
        )}
        {(source.mode === 'stage' || source.mode === 'boss' || isTA || (source.mode === 'review' && dueCount > 0)) && (
          <div className="grid grid-cols-2 gap-3">
            {canContinue && <SecondaryButton onClick={onRetry}>{t('retry')}</SecondaryButton>}
            <SecondaryButton onClick={() => navigate(source.exit ?? '/')} className={canContinue ? '' : 'col-span-2'}>{t('back')}</SecondaryButton>
          </div>
        )}
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-surface p-3 ring-1 ring-line">
      <dt className="text-xs font-bold uppercase text-muted">{label}</dt>
      <dd className="mt-1 text-2xl font-extrabold">{value}</dd>
    </div>
  )
}

function Hearts({ lives, total }: { lives: number; total: number }) {
  const { t } = useT()
  return (
    <span className="flex items-center gap-0.5 text-brand" role="img" aria-label={t('lives', { n: lives, m: total })}>
      {Array.from({ length: total }, (_, i) => (
        <Heart key={`${i}-${i < lives}`} filled={i < lives} width={total > 3 ? 18 : 22} height={total > 3 ? 18 : 22} className={i < lives ? '' : 'animate-shake text-line'} />
      ))}
    </span>
  )
}

function TopClose({ onClick, label }: { onClick: () => void; label: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="-ml-2 flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2">
      <X />
    </button>
  )
}

function PrimaryButton({ onClick, children }: { onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className="h-14 w-full rounded-2xl bg-brand text-lg font-bold text-white shadow-[0_4px_0_var(--nq-brand-strong)] transition active:translate-y-[3px] active:shadow-none">
      {children}
    </button>
  )
}

function SecondaryButton({ onClick, children, className = '' }: { onClick: () => void; children: React.ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick}
      className={`h-14 rounded-2xl border-2 border-line bg-surface text-base font-bold transition active:translate-y-[2px] ${className}`}>
      {children}
    </button>
  )
}

function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">{children}</div>
}
