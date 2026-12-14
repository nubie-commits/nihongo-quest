// Small building blocks shared by the dictionary screens.
import type { ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Play } from '../components/Icons'
import { JpText } from '../components/JpText'
import { useT } from '../i18n/useT'
import { headword, shortGloss, showsKanji, toFurigana, type Word } from './dict'

/** Header with a back button: goes back in history, or to `fallback` when opened directly. */
export function DictHeader({ title, fallback = '/', right }: { title: ReactNode; fallback?: string; right?: ReactNode }) {
  const { t } = useT()
  const navigate = useNavigate()
  const back = () => ((window.history.state?.idx ?? 0) > 0 ? navigate(-1) : navigate(fallback))
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 px-2 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 backdrop-blur">
      <div className="flex items-center gap-1">
        <button type="button" onClick={back} aria-label={t('back')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted hover:bg-surface-2">
          <ChevronLeft />
        </button>
        <h1 className="min-w-0 flex-1 truncate text-lg font-extrabold">{title}</h1>
        {right}
      </div>
    </header>
  )
}

/** Header button that starts a quiz on a study list (or on My words), or on another target via `to`. */
export function QuizLink({ slug, to }: { slug?: string; to?: string }) {
  const { t } = useT()
  return (
    <Link to={to ?? `/dict/quiz/${slug}`} aria-label={t('dictQuizStart')} title={t('dictQuizStart')}
      className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-brand px-4 font-bold text-white shadow-[0_3px_0_var(--nq-brand-strong)] active:translate-y-[2px] active:shadow-none">
      <Play width={16} height={16} /> {t('dictQuiz')}
    </Link>
  )
}

export function JlptBadge({ level, className = '' }: { level: number; className?: string }) {
  const { t } = useT()
  if (!level) return <span className={`rounded-full bg-surface-2 px-2 py-0.5 text-xs font-bold text-muted ${className}`}>{t('dictBeyond')}</span>
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${level === 5 ? 'bg-brand-soft text-brand-strong' : 'bg-surface-2 text-ink ring-1 ring-line'} ${className}`}>
      N{level}
    </span>
  )
}

/** Meaning in the UI language: Indonesian where the app has one, else JMdict's English. */
export function useMeaning() {
  const { lang } = useT()
  return (w: Word, n = 3) => (lang === 'id' && w.id ? w.id : shortGloss(w, n))
}

/** Headword with its reading as furigana (or just kana for kana words). */
export function Headword({ w, className = '' }: { w: Word; className?: string }) {
  const head = headword(w)
  if (!showsKanji(w)) return <span lang="ja" className={className}>{head}</span>
  const furi = toFurigana(head, w.r[0])
  return (
    <span lang="ja" className={className}>
      {furi ? <JpText text={furi} furigana /> : <>{head}<span className="ml-1 text-[0.5em] text-muted">（{w.r[0]}）</span></>}
    </span>
  )
}

export function WordRow({ w, starred }: { w: Word; starred?: boolean }) {
  const meaning = useMeaning()
  const head = headword(w)
  return (
    <li>
      <Link to={`/dict/w/${w.i}`} className="flex min-h-16 items-center gap-3 rounded-2xl px-3 py-2 hover:bg-surface-2">
        <span className="min-w-0 flex-1">
          <span className="flex items-baseline gap-2">
            <span lang="ja" className="text-xl font-bold">{head}</span>
            {showsKanji(w) && <span lang="ja" className="truncate text-sm text-muted">{w.r[0]}</span>}
            {starred && <span aria-hidden className="text-gold">★</span>}
          </span>
          <span className="block truncate text-sm text-muted">{meaning(w)}</span>
        </span>
        <JlptBadge level={w.l} />
        <ChevronRight width={18} height={18} className="shrink-0 text-muted" />
      </Link>
    </li>
  )
}

export function Section({ title, children, id }: { title: ReactNode; children: ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="mt-6">
      <h2 id={id} className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{title}</h2>
      {children}
    </section>
  )
}

export function StatusText({ children }: { children: ReactNode }) {
  return <p role="status" className="mt-10 text-center text-muted">{children}</p>
}
