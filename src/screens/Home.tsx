import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { displayStreak, localDay } from '../db/db'
import { rankFor } from '../engine/scoring'
import { useInstallPrompt } from '../hooks/useInstallPrompt'
import { useProgress } from '../hooks/useProgress'
import { useSettings } from '../hooks/useSettings'
import { useT } from '../i18n/useT'
import { BarChart, Book, ChevronRight, Crown, Download, Flame, Moon, Pencil, Play, Settings, Sun } from '../components/Icons'
import { JpText } from '../components/JpText'
import { useNextStep } from './Course'

export function Home() {
  const { t, pick, lang } = useT()
  const { settings, update } = useSettings()
  const { profile, ready, grammarDaily } = useProgress()
  const step = useNextStep()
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

        <nav aria-label={t('menuLabel')} className="mt-5 grid grid-cols-2 gap-3">
          <MenuCard to="/challenge" icon={<Crown width={30} height={30} />} title={t('menuChallenge')} hint={t('menuChallengeHint')} primary />
          <MenuCard to="/dict" icon={<Book width={30} height={30} />} title={t('dict')} hint={t('menuDictHint')} />
          <MenuCard to="/grammar" icon={<Pencil width={30} height={30} />} title={t('grammar')} hint={t('menuGrammarHint')}
            badge={grammarDaily?.day === localDay() ? t('dailyDoneToday') : null} />
          <MenuCard to="/kana" icon={<span lang="ja" className="text-[28px] font-extrabold leading-none">あ</span>} title={t('menuKana')} hint={t('menuKanaHint')} />
        </nav>

        {ready && step && (
          <Link to={step.to} className="mt-4 flex min-h-16 items-center gap-3 rounded-2xl border-2 border-brand bg-brand-soft px-4 py-3 text-brand-strong">
            <Play width={20} height={20} className="shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-bold">{t('continueAt', { where: pick(step.level.title) })}</span>
              <span className="block truncate font-extrabold text-ink">
                {step.chapter ? `${step.part ? t('partLabel', { n: step.chapter, m: step.part }) : `${t('chapterLabel', { n: step.chapter })} · ${t('chapterQuiz')}`} · ` : ''}<JpText text={pick(step.title)} />
              </span>
            </span>
            <ChevronRight width={20} height={20} className="shrink-0" />
          </Link>
        )}
      </main>
    </div>
  )
}

function MenuCard({ to, icon, title, hint, primary = false, badge = null }: { to: string; icon: ReactNode; title: string; hint: string; primary?: boolean; badge?: string | null }) {
  return (
    <Link to={to}
      className={`flex min-h-36 flex-col justify-between gap-3 rounded-3xl p-4 transition active:translate-y-[2px] ${primary ? 'bg-brand text-white shadow-[0_5px_0_var(--nq-brand-strong)] active:shadow-none' : 'border-2 border-line bg-surface hover:border-brand'}`}>
      <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${primary ? 'bg-white/20' : 'bg-brand-soft text-brand-strong'}`}>{icon}</span>
      <span>
        <span className="block text-lg font-extrabold leading-tight">{title}</span>
        <span className={`mt-0.5 block text-sm leading-snug ${primary ? 'text-white/90' : 'text-muted'}`}>{hint}</span>
        {badge && <span className="mt-1.5 inline-block rounded-full bg-surface-2 px-2 text-xs font-medium text-muted">{badge}</span>}
      </span>
    </Link>
  )
}
