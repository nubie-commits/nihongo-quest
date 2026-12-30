// The Tantangan (challenge) menu: practice modes, then course levels, each a list of chapters
// ending in a level test. Also the Kana screen, which keeps the original zig-zag map.
import { useEffect, useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { curriculum, loadBoss } from '../content/loader'
import type { CurriculumLevel } from '../content/schema'
import { localDay } from '../db/db'
import { useProgress } from '../hooks/useProgress'
import { useT } from '../i18n/useT'
import { Calendar, Check, ChevronRight, Crown, Lock, Repeat, Timer } from '../components/Icons'
import { JpText } from '../components/JpText'
import { LevelSection, ModeLink } from '../components/LevelMap'
import { Stars } from '../components/Stars'
import { DictHeader } from '../dict/ui'

const indexed = curriculum.levels.map((level, index) => ({ level, index }))
const courseLevels = indexed.filter((l) => l.level.track === 'course')

export interface NextStep {
  id: string
  to: string
  level: CurriculumLevel
  /** 1-based chapter number; null for a level test. */
  chapter: number | null
  title: { id: string; en: string }
}

/** The first course chapter (or level test) that is open but not yet passed. */
export function useNextStep(): NextStep | null {
  const { isUnlocked, isPassed } = useProgress()
  for (const { level } of courseLevels) {
    for (const [i, s] of level.stages.entries()) {
      if (isUnlocked(s.id) && !isPassed(s.id)) return { id: s.id, to: `/lesson/${s.id}`, level, chapter: i + 1, title: s.title }
    }
    if (level.boss && isUnlocked(level.boss.id) && !isPassed(level.boss.id)) return { id: level.boss.id, to: `/play/${level.boss.id}`, level, chapter: null, title: level.boss.title }
  }
  return null
}

/** /kana — the hiragana and katakana map, unchanged from the first home screen. */
export function KanaScreen() {
  const { t, pick } = useT()
  const { ready } = useProgress()
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-16">
      <DictHeader title={t('menuKana')} />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        {ready && indexed.filter((l) => l.level.track === 'kana').map(({ level, index }) => <LevelSection key={level.id} level={level} levelIndex={index} pick={pick} />)}
      </main>
    </div>
  )
}

/** /challenge — Daily, Review and Time Attack, then every course level. */
export function ChallengeScreen() {
  const { t } = useT()
  const { ready, daily, dueCount, timeAttackBest } = useProgress()
  const next = useNextStep()
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-16">
      <DictHeader title={t('menuChallenge')} />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        <h2 className="mt-5 text-sm font-bold uppercase tracking-wide text-muted">{t('practice')}</h2>
        <nav aria-label={t('practice')} className="mt-2 grid grid-cols-3 gap-2">
          <ModeLink to="/daily" icon={<Calendar width={22} height={22} />} label={t('daily')}
            badge={daily?.day === localDay() ? t('dailyDoneToday') : null} highlight={daily?.day !== localDay()} />
          <ModeLink to="/review" icon={<Repeat width={22} height={22} />} label={t('review')}
            badge={dueCount > 0 ? t('dueCount', { n: dueCount }) : t('noneDue')} highlight={dueCount > 0} />
          <ModeLink to="/time-attack" icon={<Timer width={22} height={22} />} label={t('timeAttack')}
            badge={timeAttackBest > 0 ? t('taBestShort', { n: timeAttackBest }) : null} highlight={false} />
        </nav>

        <h2 className="mt-8 text-sm font-bold uppercase tracking-wide text-muted">{t('levels')}</h2>
        {ready && (
          <ul className="mt-2 space-y-3">
            {courseLevels.map(({ level, index }) => <LevelCard key={level.id} level={level} levelIndex={index} current={next?.level.id === level.id} />)}
          </ul>
        )}
        {ready && !next && <p className="mt-6 text-center text-muted">{t('allDone')}</p>}
      </main>
    </div>
  )
}

function LevelCard({ level, levelIndex, current }: { level: CurriculumLevel; levelIndex: number; current: boolean }) {
  const { t, pick } = useT()
  const { isLevelUnlocked, isPassed } = useProgress()
  const open = isLevelUnlocked(levelIndex)
  const done = level.stages.filter((s) => isPassed(s.id)).length
  const cleared = !!level.boss && isPassed(level.boss.id)
  const body = (
    <>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-extrabold leading-tight">{pick(level.title)}</h3>
          <p className={`mt-0.5 text-sm ${current ? 'text-white/90' : 'text-muted'}`}>{pick(level.subtitle)}</p>
        </div>
        {cleared ? <Crown width={26} height={26} className={`shrink-0 ${current ? '' : 'text-gold'}`} />
          : open ? <ChevronRight className="shrink-0" /> : <Lock className="shrink-0" />}
      </div>
      {open && level.stages.length > 0 && (
        <>
          <div className={`mt-3 h-2 overflow-hidden rounded-full ${current ? 'bg-white/25' : 'bg-surface-2'}`} aria-hidden>
            <div className={`h-full rounded-full ${current ? 'bg-white' : 'bg-brand'}`} style={{ width: `${(done / level.stages.length) * 100}%` }} />
          </div>
          <p className={`mt-1 text-sm ${current ? 'text-white/90' : 'text-muted'}`}>{t('chaptersPassed', { done, total: level.stages.length })}</p>
        </>
      )}
      {!open && !level.comingSoon && <p className="mt-2 text-sm">{t('levelLockedTest')}</p>}
    </>
  )
  const cls = current ? 'bg-brand text-white shadow-[0_4px_0_var(--nq-brand-strong)]' : open ? 'border-2 border-line bg-surface hover:border-brand' : 'bg-surface-2 text-muted'
  return (
    <li>
      {open ? (
        <Link to={`/challenge/${level.id}`} aria-label={t('levelOpen', { title: pick(level.title) })} className={`block rounded-3xl p-4 ${cls}`}>{body}</Link>
      ) : (
        <div className={`rounded-3xl p-4 ${cls}`}>{body}</div>
      )}
    </li>
  )
}

/** /challenge/:level — one level's chapters in order, then its test. */
export function LevelRoute() {
  const { level = '' } = useParams()
  const { ready, isLevelUnlocked } = useProgress()
  if (!ready) return null
  const found = indexed.find((l) => l.level.id === level && l.level.track === 'course')
  if (!found || !isLevelUnlocked(found.index)) return <Navigate to="/challenge" replace />
  return <LevelPage key={level} level={found.level} />
}

function LevelPage({ level }: { level: CurriculumLevel }) {
  const { t, pick } = useT()
  const { stages, isUnlocked, isPassed } = useProgress()
  const [pass, setPass] = useState<number | null>(null)
  const done = level.stages.filter((s) => isPassed(s.id)).length
  const boss = level.boss

  useEffect(() => {
    if (boss) loadBoss(boss.id).then((b) => setPass(b.passPercent), () => setPass(null))
  }, [boss])

  const testOpen = !!boss && isUnlocked(boss.id)
  const testPassed = !!boss && isPassed(boss.id)

  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-16">
      <DictHeader title={pick(level.title)} fallback="/challenge" />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        <div className="mt-4 rounded-3xl bg-brand p-4 text-white">
          <h2 className="text-xl font-extrabold">{pick(level.title)}</h2>
          <p className="text-white/90">{pick(level.subtitle)}</p>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25" aria-hidden>
            <div className="h-full rounded-full bg-white" style={{ width: `${(done / Math.max(1, level.stages.length)) * 100}%` }} />
          </div>
          <p className="mt-1 text-sm text-white/90">{t('chaptersPassed', { done, total: level.stages.length })}</p>
        </div>

        <ol className="mt-4 space-y-2">
          {level.stages.map((s, i) => {
            const open = isUnlocked(s.id)
            const passed = isPassed(s.id)
            const state = passed ? t('statePassed') : open ? t('stateOpen') : t('stateLocked')
            const label = `${t('chapterLabel', { n: i + 1 })}: ${pick(s.title)}. ${state}`
            const row = (
              <>
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-lg font-extrabold ${passed ? 'bg-gold text-white' : open ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}>
                  {open ? i + 1 : <Lock width={20} height={20} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-bold uppercase tracking-wide text-muted">{t('chapterLabel', { n: i + 1 })}</span>
                  <span className={`block leading-tight ${open ? 'font-bold' : 'text-muted'}`}><JpText text={pick(s.title)} /></span>
                  {passed && <span className="mt-1 block"><Stars n={stages[s.id]?.stars ?? 0} /></span>}
                </span>
                {passed ? <Check className="shrink-0 text-ok" /> : open ? <ChevronRight className="shrink-0 text-muted" /> : null}
              </>
            )
            return (
              <li key={s.id}>
                {open ? (
                  <Link to={`/lesson/${s.id}`} aria-label={label} className="flex min-h-16 items-center gap-3 rounded-2xl border-2 border-line bg-surface p-3 hover:border-brand">{row}</Link>
                ) : (
                  <div role="img" aria-label={label} className="flex min-h-16 items-center gap-3 rounded-2xl bg-surface-2/60 p-3">{row}</div>
                )}
              </li>
            )
          })}
        </ol>

        {boss && (
          <section aria-labelledby="lvl-test" className="mt-6">
            {(() => {
              const body = (
                <>
                  <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full ${testPassed ? 'bg-gold text-white' : testOpen ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}>
                    {testOpen ? <Crown width={28} height={28} /> : <Lock />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-bold uppercase tracking-wide text-muted">{t('levelTest')}</span>
                    <span id="lvl-test" className="block font-extrabold leading-tight">{pick(boss.title)}</span>
                    <span className="mt-0.5 block text-sm text-muted">
                      {testPassed ? <Stars n={stages[boss.id]?.stars ?? 0} /> : testOpen ? (pass !== null ? t('levelTestHint', { p: pass }) : '') : t('levelTestLocked')}
                    </span>
                  </span>
                  {testOpen && <ChevronRight className="shrink-0 text-muted" />}
                </>
              )
              return testOpen ? (
                <Link to={`/play/${boss.id}`} className="flex min-h-20 items-center gap-3 rounded-3xl border-2 border-gold/60 bg-surface p-4 hover:border-gold">{body}</Link>
              ) : (
                <div className="flex min-h-20 items-center gap-3 rounded-3xl bg-surface-2/60 p-4">{body}</div>
              )
            })()}
          </section>
        )}
      </main>
    </div>
  )
}
