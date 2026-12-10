import { useCallback, useEffect, useReducer, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { answerFeedback, fanfare } from '../audio/feedback'
import { hasJapaneseVoice, stopSpeaking } from '../audio/tts'
import { curriculum, isBossId, loadBoss, loadStage, nextOnMap } from '../content/loader'
import { answersOf, type Bilingual, type BossFile, type LevelId, type QuestionType, type StageFile } from '../content/schema'
import { drawBoss, drawQuestions, type BossQuestion } from '../engine/draw'
import { correctCount, createSession, isCorrect, sessionReducer, type SessionState } from '../engine/quizSession'
import { LIVES_PER_ATTEMPT, rankFor, scorePercent, STAGE_PASS_PERCENT, starsFor, FIRST_CLEAR_BONUS } from '../engine/scoring'
import { useProgress, type AttemptOutcome } from '../hooks/useProgress'
import { useSettings } from '../hooks/useSettings'
import { useT } from '../i18n/useT'
import { ExplanationPanel } from '../components/ExplanationPanel'
import { Crown, Heart, X } from '../components/Icons'
import { JpText } from '../components/JpText'
import { QuestionRenderer } from '../components/questions/QuestionRenderer'
import { hasJapanese } from '../components/questions/types'
import { Stars } from '../components/Stars'

interface Loaded {
  id: string
  level: LevelId
  title: Bilingual
  intro?: Bilingual
  boss: BossFile | null
  stage: StageFile | null
  levelStages: StageFile[]
  passPercent: number
  count: number
}

/** Remounts per stage so moving on to the next stage starts clean. Locked stages go back to the map. */
export function PlayRoute() {
  const { id = '' } = useParams()
  const { ready, isUnlocked } = useProgress()
  if (!ready) return null
  if (!isUnlocked(id)) return <Navigate to="/" replace />
  return <Play key={id} id={id} />
}

function Play({ id }: { id: string }) {
  const { t, pick } = useT()
  const navigate = useNavigate()
  const { settings } = useSettings()
  const progress = useProgress()
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState(false)
  const [noVoice, setNoVoice] = useState(false)
  const [session, dispatch] = useReducer(sessionReducer, null, () => createSession([], LIVES_PER_ATTEMPT))
  const [started, setStarted] = useState(false)
  const [outcome, setOutcome] = useState<AttemptOutcome | null>(null)
  const recorded = useRef(false)

  // Load content (a boss also needs every stage of its level) and check for a Japanese voice.
  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const voice = await hasJapaneseVoice()
        let next: Loaded
        if (isBossId(id)) {
          const boss = await loadBoss(id)
          const level = curriculum.levels.find((l) => l.id === boss.level)!
          const levelStages = await Promise.all(level.stages.map((s) => loadStage(s.id)))
          const count = boss.sections.reduce((n, s) => n + s.count, 0)
          next = { id, level: boss.level, title: boss.title, intro: boss.intro, boss, stage: null, levelStages, passPercent: boss.passPercent, count }
        } else {
          const stage = await loadStage(id)
          next = { id, level: stage.level, title: stage.title, intro: stage.intro, boss: null, stage, levelStages: [], passPercent: STAGE_PASS_PERCENT, count: stage.drawCount }
        }
        if (alive) {
          setNoVoice(!voice)
          setLoaded(next)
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
  }, [id])

  const start = useCallback(() => {
    if (!loaded) return
    const excludeTypes = new Set<QuestionType>(noVoice ? ['listening'] : [])
    const recent = new Set(progress.stages[loaded.id]?.lastQuestionIds ?? [])
    const questions = loaded.boss
      ? drawBoss(loaded.boss, loaded.levelStages, { excludeTypes, recent })
      : drawQuestions(loaded.stage!.questions, loaded.count, { excludeTypes, recent })
    recorded.current = false
    setOutcome(null)
    dispatch({ type: 'reset', state: createSession(questions, loaded.boss ? null : LIVES_PER_ATTEMPT) })
    setStarted(true)
  }, [loaded, noVoice, progress.stages])

  // Save the attempt once when it ends.
  useEffect(() => {
    if (session.phase !== 'finished' || !loaded || recorded.current) return
    recorded.current = true
    const percent = scorePercent(correctCount(session), session.questions.length)
    const passed = session.endReason === 'completed' && percent >= loaded.passPercent
    const stars = passed ? starsFor(percent, loaded.passPercent) : 0
    progress
      .recordAttempt({ stageId: loaded.id, level: loaded.level, percent, stars, passed, xp: session.xp, bestCombo: session.bestCombo, answers: session.answers })
      .then((o) => {
        setOutcome(o)
        if (passed) fanfare(settings)
      })
  }, [session, loaded, progress, settings])

  const onAnswer = (chosen: string) => {
    const q = session.questions[session.index]
    answerFeedback(isCorrect(q, chosen), settings)
    dispatch({ type: 'answer', chosen })
  }

  const quit = () => {
    if (!started || session.phase === 'finished' || window.confirm(t('quitConfirm'))) navigate('/')
  }

  if (error) return <Centered><p>{t('loadError')}</p><Link className="mt-4 underline" to="/">{t('home')}</Link></Centered>
  if (!loaded) return <Centered><p className="text-muted">{t('loading')}</p></Centered>

  if (!started) {
    const best = progress.stages[loaded.id]
    return (
      <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <TopClose onClick={() => navigate('/')} label={t('back')} />
        <main id="main" className="flex flex-1 flex-col items-center justify-center text-center">
          {loaded.boss && <Crown width={56} height={56} className="mb-3 text-gold" />}
          <h1 className="text-3xl font-extrabold"><JpText text={pick(loaded.title)} /></h1>
          {loaded.intro && <p className="mt-4 max-w-md text-lg leading-relaxed">{pick(loaded.intro)}</p>}
          <p className="mt-6 rounded-full bg-surface-2 px-4 py-2 text-sm font-bold text-muted">
            {loaded.boss ? t('rulesBoss', { n: loaded.count, p: loaded.passPercent }) : t('rulesStage', { n: loaded.count, p: loaded.passPercent })}
          </p>
          {best && (
            <div className="mt-4 flex items-center gap-2 text-sm text-muted">
              <Stars n={best.stars} /> {t('bestScore', { n: best.bestScore })}
            </div>
          )}
          {noVoice && <p role="status" className="mt-6 max-w-md rounded-2xl bg-surface-2 p-3 text-sm text-muted">{t('noVoice')}</p>}
        </main>
        <PrimaryButton onClick={start}>{t('start')}</PrimaryButton>
      </div>
    )
  }

  if (session.phase === 'finished') {
    return <Result loaded={loaded} session={session} outcome={outcome} onRetry={start} />
  }

  const q = session.questions[session.index]
  const answered = session.phase === 'feedback' ? session.answers[session.answers.length - 1] : null
  const section = (q as BossQuestion).section
  const sectionTitle = loaded.boss?.sections.find((s) => s.key === section)?.title

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <TopClose onClick={quit} label={t('quit')} />
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-label={t('question', { i: session.index + 1, n: session.questions.length })}
          aria-valuemin={0} aria-valuemax={session.questions.length} aria-valuenow={session.index + (answered ? 1 : 0)}>
          <div className="h-full rounded-full bg-brand transition-all duration-300" style={{ width: `${((session.index + (answered ? 1 : 0)) / session.questions.length) * 100}%` }} />
        </div>
        {session.lives !== null && <Hearts lives={session.lives} />}
      </div>
      <div className="mt-2 flex h-7 items-center justify-between text-sm">
        <span className="text-muted">
          {sectionTitle ? <JpText text={pick(sectionTitle)} /> : t('question', { i: session.index + 1, n: session.questions.length })}
        </span>
        {session.combo >= 2 && (
          <span key={session.combo} className="animate-pop rounded-full bg-gold/15 px-2.5 py-0.5 font-extrabold text-gold">{t('combo', { n: session.combo })}</span>
        )}
      </div>
      <main id="main" className="flex flex-1 flex-col pt-2">
        <QuestionRenderer question={q} answered={answered} onAnswer={onAnswer} />
      </main>
      {answered && (
        <ExplanationPanel record={answered} onNext={() => dispatch({ type: 'next' })}
          isLast={session.index + 1 >= session.questions.length || session.lives === 0} />
      )}
    </div>
  )
}

function Result({ loaded, session, outcome, onRetry }: { loaded: Loaded; session: SessionState; outcome: AttemptOutcome | null; onRetry: () => void }) {
  const { t, pick, lang } = useT()
  const navigate = useNavigate()
  const { isUnlocked } = useProgress()
  const percent = scorePercent(correctCount(session), session.questions.length)
  const passed = session.endReason === 'completed' && percent >= loaded.passPercent
  const stars = passed ? starsFor(percent, loaded.passPercent) : 0
  const next = nextOnMap(loaded.id)
  const canContinue = passed && next && isUnlocked(next)
  const rankBefore = outcome && rankFor(outcome.profileBefore.xp).rank
  const rankAfter = outcome && rankFor(outcome.profileAfter.xp).rank
  const mistakes = session.answers.filter((a) => !a.correct)

  const title = loaded.boss
    ? passed ? t('resultBossPassed') : t('resultBossFailed')
    : passed ? t('resultPassed') : session.endReason === 'out_of_lives' ? t('resultOutOfLives') : t('resultFailed')

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <main id="main" className="flex flex-1 flex-col items-center text-center">
        <p className="text-sm font-bold text-muted"><JpText text={pick(loaded.title)} /></p>
        <h1 className={`mt-2 text-3xl font-extrabold ${passed ? 'text-ok' : 'text-bad'}`}>{title}</h1>
        <div className="mt-5"><Stars n={stars} size={44} animate /></div>
        <dl className="mt-6 grid w-full grid-cols-3 gap-2">
          <Stat label={t('score')} value={`${percent}%`} />
          <Stat label="XP" value={outcome ? `+${outcome.xpGained}` : '…'} />
          <Stat label={t('bestComboLabel')} value={`×${session.bestCombo}`} />
        </dl>
        {outcome?.firstClear && <p className="mt-3 text-sm font-bold text-brand-strong">{t('firstClear', { n: FIRST_CLEAR_BONUS })}</p>}
        {rankBefore && rankAfter && rankBefore.jp !== rankAfter.jp && (
          <p className="mt-3 animate-pop rounded-2xl bg-gold/15 px-4 py-2 font-extrabold text-gold">
            {t('rankUp', { rank: `${rankAfter.jp} (${lang === 'en' ? rankAfter.en : rankAfter.id})` })}
          </p>
        )}
        {!passed && <p className="mt-4 max-w-sm text-muted">{t('needPercent', { p: loaded.passPercent })}</p>}

        {mistakes.length > 0 && (
          <details className="mt-6 w-full rounded-2xl border border-line bg-surface p-3 text-left">
            <summary className="min-h-11 cursor-pointer content-center font-bold">{t('mistakes')} ({mistakes.length})</summary>
            <ul className="mt-2 divide-y divide-line">
              {mistakes.map((m, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2">
                  <span className="text-xl font-bold">{hasJapanese(m.question.prompt) ? <JpText text={m.question.prompt} /> : m.question.prompt}</span>
                  <span className="text-right text-sm">
                    <span className="block font-bold text-ok">{answersOf(m.question)[0]}</span>
                    <span className="block text-bad line-through">{m.chosen}</span>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </main>
      <div className="mt-6 flex flex-col gap-3">
        {canContinue ? (
          <PrimaryButton onClick={() => navigate(`/play/${next}`)}>{t('continue')}</PrimaryButton>
        ) : (
          <PrimaryButton onClick={onRetry}>{t('retry')}</PrimaryButton>
        )}
        <div className="grid grid-cols-2 gap-3">
          {canContinue && <SecondaryButton onClick={onRetry}>{t('retry')}</SecondaryButton>}
          <SecondaryButton onClick={() => navigate('/')} className={canContinue ? '' : 'col-span-2'}>{t('home')}</SecondaryButton>
        </div>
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

function Hearts({ lives }: { lives: number }) {
  const { t } = useT()
  return (
    <span className="flex items-center gap-0.5 text-brand" role="img" aria-label={t('lives', { n: lives })}>
      {Array.from({ length: LIVES_PER_ATTEMPT }, (_, i) => (
        <Heart key={`${i}-${i < lives}`} filled={i < lives} width={22} height={22} className={i < lives ? '' : 'animate-shake text-line'} />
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
