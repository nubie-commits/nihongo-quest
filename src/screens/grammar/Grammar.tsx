import { useMemo, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Calendar, ChevronRight, Crown, Lock, Search, X } from '../../components/Icons'
import { JpText, plainJp } from '../../components/JpText'
import { Romaji } from '../../components/Romaji'
import { SpeakButton } from '../../components/SpeakButton'
import { Stars } from '../../components/Stars'
import { curriculum } from '../../content/loader'
import { liveDayStreak, localDay } from '../../db/db'
import { DictHeader, JlptBadge, QuizLink, Section, StatusText } from '../../dict/ui'
import { CHALLENGE_PASS, CHALLENGE_SIZE, GRAMMAR_DAILY_SIZE, searchGrammar, type GrammarPoint } from '../../grammar/grammar'
import { useGrammar } from '../../grammar/useGrammar'
import { useProgress } from '../../hooks/useProgress'
import { useT } from '../../i18n/useT'

const LEVELS = ['n5', 'n4'] as const

/** One grammar point in a list: pattern, then its short gloss. */
export function GrammarRow({ g }: { g: GrammarPoint }) {
  const { pick } = useT()
  return (
    <li>
      <Link to={`/grammar/${g.id}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-surface-2">
        <span className="min-w-0 flex-1">
          <span lang="ja" className="block text-lg font-bold leading-snug">{g.name}</span>
          <span className="block truncate text-sm text-muted">{pick(g.title)}</span>
        </span>
        <ChevronRight className="shrink-0 text-muted" width={18} height={18} />
      </Link>
    </li>
  )
}

/** /grammar — challenges, then every N5 and N4 grammar point. */
export function GrammarIndex() {
  const { t } = useT()
  const { points, error } = useGrammar()
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const setQuery = (q: string) => setParams(q ? { q } : {}, { replace: true })
  const found = useMemo(() => (points && query.trim() ? searchGrammar(points, query) : null), [points, query])

  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={t('grammar')} fallback="/dict" />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        <form role="search" onSubmit={(e) => { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur() }} className="mt-3">
          <label htmlFor="grammar-q" className="sr-only">{t('grammarSearchPh')}</label>
          <div className="flex items-center gap-2 rounded-2xl border-2 border-line bg-surface px-3 focus-within:border-brand">
            <Search width={20} height={20} className="shrink-0 text-muted" />
            <input id="grammar-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t('grammarSearchPh')}
              autoComplete="off" className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted" />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label={t('dismiss')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted">
                <X width={18} height={18} />
              </button>
            )}
          </div>
        </form>

        {error && <StatusText>{t('dictLoadFailed')}</StatusText>}
        {!points && !error && <StatusText>{t('dictLoading')}</StatusText>}

        {found && (
          found.length === 0 ? <StatusText>{t('grammarNoResults', { q: query.trim() })}</StatusText> : (
            <Section id="g-found" title={t('grammarResults')}>
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border-2 border-line bg-surface">
                {found.map((g) => <GrammarRow key={g.id} g={g} />)}
              </ul>
            </Section>
          )
        )}

        {points && !found && (
          <>
            <Challenges />
            {LEVELS.map((lv) => {
              const list = points.filter((g) => g.level === lv)
              return (
                <Section key={lv} id={`g-${lv}`} title={<>{lv.toUpperCase()} · {t('grammarCount', { n: list.length })}</>}>
                  <ul className="divide-y divide-line overflow-hidden rounded-2xl border-2 border-line bg-surface">
                    {list.map((g) => <GrammarRow key={g.id} g={g} />)}
                  </ul>
                </Section>
              )
            })}
          </>
        )}
      </main>
    </div>
  )
}

function Challenges() {
  const { t } = useT()
  const { grammarBests, grammarDaily } = useProgress()
  const doneToday = grammarDaily?.day === localDay()
  const streak = liveDayStreak(grammarDaily)
  return (
    <Section id="g-challenges" title={t('grammarChallenges')}>
      <div className="grid grid-cols-2 gap-3">
        <ChallengeCard to="/grammar/daily" highlight={!doneToday} wide
          icon={<Calendar width={28} height={28} className="shrink-0 text-brand-strong" />}
          title={t('grammarDaily')}
          sub={<>
            {t('grammarDailyHint', { n: GRAMMAR_DAILY_SIZE })}
            {streak > 0 && <> · <span className="font-bold text-ink">{t('grammarStreak', { n: streak })}</span></>}
          </>}
          badge={doneToday ? `${t('dailyDoneToday')} · ${grammarDaily!.percent}%` : null} />
        {LEVELS.map((lv) => {
          const best = grammarBests[lv]
          return (
            <ChallengeCard key={lv} to={`/grammar/challenge/${lv}`} highlight={false}
              icon={<Crown width={24} height={24} className="shrink-0 text-gold" />}
              title={t('grammarChallenge', { level: lv.toUpperCase() })}
              sub={t('grammarChallengeHint', { n: CHALLENGE_SIZE, p: CHALLENGE_PASS })}
              badge={null}
              extra={best
                ? <span className="flex items-center gap-1.5 text-sm text-muted"><Stars n={best.stars} /> {best.best}%</span>
                : <span className="text-sm text-muted">{t('grammarNotTried')}</span>} />
          )
        })}
      </div>
    </Section>
  )
}

function ChallengeCard({ to, icon, title, sub, badge, extra, highlight, wide }: {
  to: string; icon: ReactNode; title: string; sub: ReactNode; badge: string | null; extra?: ReactNode; highlight: boolean; wide?: boolean
}) {
  return (
    <Link to={to}
      className={`flex min-h-24 gap-3 rounded-2xl border-2 p-4 transition active:translate-y-[2px] ${wide ? 'col-span-2 items-center' : 'flex-col'} ${highlight ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-brand'}`}>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold leading-snug">{title}</span>
        <span className="mt-0.5 block text-sm text-muted">{sub}</span>
        {extra && <span className="mt-1 block">{extra}</span>}
      </span>
      {badge && <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-ok ring-1 ring-line">{badge}</span>}
    </Link>
  )
}

/** /grammar/:id — one grammar point: meaning, formation, notes, examples and links. */
export function GrammarPage() {
  const { id = '' } = useParams()
  const { t, pick } = useT()
  const { points, error } = useGrammar()
  const { isUnlocked } = useProgress()
  const g = points?.find((p) => p.id === id)
  const byId = useMemo(() => new Map((points ?? []).map((p) => [p.id, p])), [points])
  // Map stages that teach this point: chapters listing it, plus stages it names that are on the map.
  const where = g
    ? curriculum.levels.flatMap((l) => l.stages.map((s, i) => ({ s, l, i }))).filter(({ s }) => s.grammar.includes(g.id) || g.stages.includes(s.id))
    : []

  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={g ? <span lang="ja">{g.name}</span> : t('grammar')} fallback="/grammar" right={g && <QuizLink to={`/grammar/quiz/${g.id}`} />} />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        {error && <StatusText>{t('dictLoadFailed')}</StatusText>}
        {!points && !error && <StatusText>{t('dictLoading')}</StatusText>}
        {points && !g && <StatusText>{t('dictNotFound')}</StatusText>}
        {g && (
          <>
            <div className="mt-5 flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p lang="ja" className="text-3xl font-extrabold leading-tight">{g.name}</p>
                <p className="mt-1 text-lg font-bold text-brand-strong">{pick(g.title)}</p>
              </div>
              <JlptBadge level={g.level === 'n5' ? 5 : 4} className="mt-2" />
            </div>

            <Section id="gp-meaning" title={t('grammarMeaning')}>
              <p className="leading-relaxed"><JpText text={pick(g.meaning)} /></p>
            </Section>

            <Section id="gp-form" title={t('grammarForm')}>
              <ul className="space-y-2">
                {g.form.map((f, i) => (
                  <li key={i} className="rounded-2xl border-2 border-line bg-surface px-4 py-3 font-bold"><JpText text={pick(f)} /></li>
                ))}
              </ul>
            </Section>

            {g.notes.length > 0 && (
              <Section id="gp-notes" title={t('grammarNotes')}>
                <ul className="space-y-2">
                  {g.notes.map((n, i) => (
                    <li key={i} className="rounded-2xl bg-surface-2 px-4 py-3 leading-relaxed"><JpText text={pick(n)} /></li>
                  ))}
                </ul>
              </Section>
            )}

            <Section id="gp-ex" title={t('grammarExamples')}>
              <ul className="divide-y divide-line">
                {g.ex.map((e, i) => (
                  <li key={i} className="flex items-start gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p lang="ja" className="text-xl leading-loose"><JpText text={e.jp} /></p>
                      <Romaji text={e.jp} level={g.level} />
                      <p className="mt-0.5">{pick(e)}</p>
                    </div>
                    <SpeakButton text={plainJp(e.jp)} />
                  </li>
                ))}
              </ul>
            </Section>

            {g.see.length > 0 && (
              <Section id="gp-see" title={t('grammarSee')}>
                <ul className="flex flex-wrap gap-2">
                  {g.see.map((s) => byId.get(s)).filter((p): p is GrammarPoint => !!p).map((p) => (
                    <li key={p.id}>
                      <Link to={`/grammar/${p.id}`} className="flex min-h-11 items-center gap-2 rounded-2xl border-2 border-line bg-surface px-4 py-1 hover:border-brand">
                        <span lang="ja" className="shrink-0 whitespace-nowrap font-bold">{p.name}</span>
                        <span className="text-sm text-muted">{pick(p.title)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Section>
            )}

            {where.length > 0 && (
              <Section id="gp-lessons" title={t('grammarLessons')}>
                <ul className="overflow-hidden rounded-2xl border-2 border-line bg-surface">
                  {where.map(({ s, l, i: n }, i) => {
                    const sid = s.id
                    const tag = l.track === 'course' ? `${pick(l.title).replace(/:.*/, '')} · ${t('chapterLabel', { n: n + 1 })}` : sid.toUpperCase()
                    const label = <><span className="shrink-0 text-sm font-bold text-muted">{tag}</span><span className="min-w-0 flex-1 font-bold"><JpText text={pick(s.title)} /></span></>
                    return (
                      <li key={sid} className={i > 0 ? 'border-t border-line' : ''}>
                        {isUnlocked(sid) ? (
                          <Link to={`/lesson/${sid}`} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-surface-2">
                            {label}<ChevronRight className="shrink-0 text-muted" width={18} height={18} />
                          </Link>
                        ) : (
                          <div className="flex min-h-14 items-center gap-3 px-4 py-2 text-muted">
                            {label}<Lock label={t('locked')} className="shrink-0" width={18} height={18} />
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </Section>
            )}
          </>
        )}
      </main>
    </div>
  )
}
