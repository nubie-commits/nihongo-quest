import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { curriculum } from '../content/loader'
import type { CurriculumLevel } from '../content/schema'
import { displayStreak, localDay } from '../db/db'
import { rankFor } from '../engine/scoring'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { useProgress } from '../hooks/useProgress'
import { useSettings } from '../hooks/useSettings'
import { useT } from '../i18n/useT'
import { BarChart, Book, Calendar, ChevronRight, Crown, Download, Flame, Lock, Moon, Pencil, Repeat, Search, Settings, Sun, Timer } from '../components/Icons'
import { Stars } from '../components/Stars'

// Horizontal offsets (px) that make the stage path zig-zag down the screen.
const ZIGZAG = [0, 56, 84, 56, 0, -56, -84, -56]

export function Home() {
  const { t, pick, lang } = useT()
  const { settings, update } = useSettings()
  const { profile, ready, daily, dueCount, timeAttackBest, grammarDaily } = useProgress()
  const { canInstall, install, dismiss } = useInstallPrompt()
  const { rank, next } = rankFor(profile.xp)
  const streak = displayStreak(profile)

  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-16">
      <header className="sticky top-0 z-20 border-b border-line bg-bg/90 px-4 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-extrabold tracking-tight">
            <span className="text-brand-strong">日本語</span> Quest
          </h1>
          <div className="ml-auto flex items-center gap-1">
            <Link to="/stats" aria-label={t('stats')} className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2">
              <BarChart width={20} height={20} />
            </Link>
            <button type="button" onClick={() => update({ lang: lang === 'id' ? 'en' : 'id' })} aria-label={t('switchLang')}
              className="h-11 min-w-11 rounded-xl px-2 text-sm font-bold text-muted hover:bg-surface-2">
              {lang === 'id' ? 'EN' : 'ID'}
            </button>
            <button type="button" onClick={() => update({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
              aria-label={settings.theme === 'dark' ? t('themeToLight') : t('themeToDark')}
              className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2">
              {settings.theme === 'dark' ? <Sun width={20} height={20} /> : <Moon width={20} height={20} />}
            </button>
            <Link to="/settings" aria-label={t('settings')} className="flex h-11 w-11 items-center justify-center rounded-xl text-muted hover:bg-surface-2">
              <Settings width={20} height={20} />
            </Link>
          </div>
        </div>
        <div className="mt-1 flex items-center gap-3 text-sm">
          <span className={`inline-flex items-center gap-1 font-bold ${streak ? 'text-gold' : 'text-muted'}`} title={t('streakDays', { n: streak })}>
            <Flame width={18} height={18} /> <span aria-label={t('streakDays', { n: streak })}>{streak}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-surface px-2.5 py-0.5 font-bold ring-1 ring-line">
            <span lang="ja">{rank.jp}</span>
            <span className="font-normal text-muted">· {t('xp', { n: profile.xp })}</span>
          </span>
          <span className="truncate text-xs text-muted">
            {next ? t('nextRank', { n: next.minXp - profile.xp, rank: next.jp }) : t('maxRank')}
          </span>
        </div>
      </header>

      <main id="main" className="px-4">
        {canInstall && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-brand-soft p-3">
            <Download className="shrink-0 text-brand-strong" />
            <div className="min-w-0 flex-1">
              <p className="font-bold">{t('install')}</p>
              <p className="text-sm text-muted">{t('installHint')}</p>
            </div>
            <button type="button" onClick={install} className="min-h-11 rounded-xl bg-brand px-3 text-sm font-bold text-white">OK</button>
            <button type="button" onClick={dismiss} aria-label={t('dismiss')} className="min-h-11 px-1 text-sm text-muted">✕</button>
          </div>
        )}

        <nav aria-label="Mode" className="mt-4 grid grid-cols-3 gap-2">
          <ModeLink to="/daily" icon={<Calendar width={22} height={22} />} label={t('daily')}
            badge={daily?.day === localDay() ? t('dailyDoneToday') : null} highlight={daily?.day !== localDay()} />
          <ModeLink to="/review" icon={<Repeat width={22} height={22} />} label={t('review')}
            badge={dueCount > 0 ? t('dueCount', { n: dueCount }) : t('noneDue')} highlight={dueCount > 0} />
          <ModeLink to="/time-attack" icon={<Timer width={22} height={22} />} label={t('timeAttack')}
            badge={timeAttackBest > 0 ? t('taBestShort', { n: timeAttackBest }) : null} highlight={false} />
        </nav>

        <Link to="/dict" className="mt-2 flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 text-muted hover:border-brand">
          <Book width={22} height={22} className="shrink-0 text-brand-strong" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-ink">{t('dict')}</span>
            <span className="block truncate text-sm">{t('dictSearch')}</span>
          </span>
          <Search width={20} height={20} className="shrink-0" />
        </Link>

        <Link to="/grammar" className="mt-2 flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 text-muted hover:border-brand">
          <Pencil width={22} height={22} className="shrink-0 text-brand-strong" />
          <span className="min-w-0 flex-1">
            <span className="block font-bold text-ink">{t('grammar')}</span>
            <span className="block truncate text-sm">{t('grammarHint')}</span>
          </span>
          {grammarDaily?.day === localDay()
            ? <span className="shrink-0 rounded-full bg-surface-2 px-2 text-xs font-medium text-muted">{t('dailyDoneToday')}</span>
            : <ChevronRight width={20} height={20} className="shrink-0" />}
        </Link>

        {ready && curriculum.levels.map((level, li) => <LevelSection key={level.id} level={level} levelIndex={li} pick={pick} />)}
      </main>
    </div>
  )
}

function ModeLink({ to, icon, label, badge, highlight }: { to: string; icon: ReactNode; label: string; badge: string | null; highlight: boolean }) {
  return (
    <Link to={to}
      className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 p-2 text-center text-sm font-bold transition active:translate-y-[2px] ${highlight ? 'border-brand bg-brand-soft text-brand-strong' : 'border-line bg-surface text-ink'}`}>
      {icon}
      <span className="leading-tight">{label}</span>
      {badge && <span className={`rounded-full px-2 text-xs font-medium ${highlight ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}>{badge}</span>}
    </Link>
  )
}

function LevelSection({ level, levelIndex, pick }: { level: CurriculumLevel; levelIndex: number; pick: (b: { id: string; en: string }) => string }) {
  const { t } = useT()
  const { stages, isUnlocked, isLevelUnlocked, isPassed } = useProgress()
  const unlocked = isLevelUnlocked(levelIndex)
  const done = level.stages.filter((s) => isPassed(s.id)).length
  const current = useRef<HTMLAnchorElement>(null)
  const currentId = [...level.stages.map((s) => s.id), ...(level.boss ? [level.boss.id] : [])].find((id) => isUnlocked(id) && !isPassed(id))

  useEffect(() => {
    current.current?.scrollIntoView({ block: 'center' })
  }, [])

  const nodes = [
    ...level.stages.map((s) => ({ id: s.id, title: pick(s.title), glyph: s.glyph, boss: false })),
    ...(level.boss ? [{ id: level.boss.id, title: pick(level.boss.title), glyph: '', boss: true }] : []),
  ]

  return (
    <section aria-labelledby={`lvl-${level.id}`} className="mt-8">
      <div className={`rounded-3xl p-4 ${unlocked ? 'bg-brand text-white' : 'bg-surface-2 text-muted'}`}>
        <h2 id={`lvl-${level.id}`} className="text-xl font-extrabold">{pick(level.title)}</h2>
        <p className={unlocked ? 'text-white/90' : ''}>{pick(level.subtitle)}</p>
        {unlocked && level.stages.length > 0 && (
          <>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25" aria-hidden>
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${(done / level.stages.length) * 100}%` }} />
            </div>
            <p className="mt-1 text-sm text-white/90">{t('levelProgress', { done, total: level.stages.length })}</p>
          </>
        )}
        {!unlocked && (
          <p className="mt-2 inline-flex items-center gap-1 text-sm"><Lock width={16} height={16} /> {level.comingSoon ? t('comingSoon') : t('levelLockedHint')}</p>
        )}
      </div>

      {nodes.length > 0 && (
        <ol className="mt-6 flex flex-col items-center gap-5">
          {nodes.map((n, i) => {
            const open = isUnlocked(n.id)
            const passed = isPassed(n.id)
            const stars = stages[n.id]?.stars ?? 0
            const isCurrent = n.id === currentId
            const state = passed ? t('statePassed') : open ? t('stateOpen') : t('stateLocked')
            const circle = [
              'relative flex items-center justify-center rounded-full font-extrabold transition',
              n.boss ? 'h-24 w-24 text-lg' : 'h-[72px] w-[72px] text-2xl',
              passed && 'bg-gold text-white shadow-[0_5px_0_#b45309]',
              open && !passed && 'bg-brand text-white shadow-[0_5px_0_var(--nq-brand-strong)] active:translate-y-[4px] active:shadow-none',
              !open && 'bg-surface-2 text-muted',
              isCurrent && 'ring-4 ring-brand/30 ring-offset-4 ring-offset-bg',
            ].filter(Boolean).join(' ')
            const body = (
              <>
                <span className={circle}>
                  {!open ? <Lock /> : n.boss ? <Crown width={36} height={36} /> : <span lang="ja">{n.glyph}</span>}
                </span>
                <span className="mt-1.5 flex flex-col items-center">
                  {passed && <Stars n={stars} />}
                  <span className={`mt-0.5 max-w-44 text-center text-sm leading-tight ${open ? 'font-bold' : 'text-muted'}`}>{n.title}</span>
                  {n.boss && open && !passed && <span className="mt-0.5 max-w-48 text-center text-xs text-muted">{t('bossJump')}</span>}
                </span>
              </>
            )
            return (
              <li key={n.id} style={{ transform: `translateX(${ZIGZAG[i % ZIGZAG.length]}px)` }}>
                {open ? (
                  <Link to={n.boss ? `/play/${n.id}` : `/lesson/${n.id}`} ref={isCurrent ? current : undefined} aria-label={t('stageNode', { title: n.title, state })}
                    className="flex flex-col items-center rounded-3xl p-1">
                    {body}
                  </Link>
                ) : (
                  <div aria-label={t('stageNode', { title: n.title, state })} role="img" className="flex flex-col items-center p-1">{body}</div>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
