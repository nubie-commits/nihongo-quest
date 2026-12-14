import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { speak } from '../../audio/tts'
import { ChevronRight } from '../../components/Icons'
import { SpeakButton } from '../../components/SpeakButton'
import { KANA_LISTS } from '../../content/lists/kana'
import { RADICALS, radicalStrokes, type Radical } from '../../content/lists/radicals'
import { READING_LISTS, type Entry } from '../../content/lists/readings'
import { romanizeChunk } from '../../engine/kanaToRomaji'
import { type Dict, type Kanji } from '../../dict/dict'
import { findList, kanjiOfLevel, LIST_GROUPS, listHref, type ListInfo } from '../../dict/lists'
import { DictHeader, QuizLink, StatusText } from '../../dict/ui'
import { useDict } from '../../dict/useDict'
import { useT } from '../../i18n/useT'

function itemCount(l: ListInfo, d: Dict | null): number | null {
  switch (l.kind) {
    case 'words': return d ? d.words.filter((w) => w.l === l.level).length : null
    case 'kanji': return d ? kanjiOfLevel(d, l.level ?? 0).length : null
    case 'radicals': return RADICALS.length
    case 'kana': return KANA_LISTS.find((k) => k.slug === l.slug)?.tables.flatMap((t) => t.rows.flat()).filter(Boolean).length ?? 0
    case 'readings': return READING_LISTS.find((r) => r.slug === l.slug)?.entries.length ?? 0
  }
}

/** /dict/lists — every study list, grouped. */
export function ListsIndex() {
  const { t, pick } = useT()
  const { dict } = useDict()
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={t('dictLists')} fallback="/dict" />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        {LIST_GROUPS.map((g) => (
          <section key={g.key} aria-labelledby={`g-${g.key}`} className="mt-6">
            <h2 id={`g-${g.key}`} className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{pick(g.title)}</h2>
            <ul className="overflow-hidden rounded-2xl border-2 border-line bg-surface">
              {g.lists.map((l, i) => {
                const n = itemCount(l, dict)
                return (
                  <li key={l.slug} className={i > 0 ? 'border-t border-line' : ''}>
                    <Link to={listHref(l)} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-surface-2">
                      <span className="min-w-0 flex-1 font-bold">{pick(l.title)}</span>
                      {n !== null && <span className="shrink-0 text-sm text-muted">{t(l.kind === 'kanji' ? 'dictKanjiCount' : l.kind === 'radicals' ? 'dictRadicalCount' : 'dictListItems', { n })}</span>}
                      <ChevronRight className="shrink-0 text-muted" width={18} height={18} />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </section>
        ))}
      </main>
    </div>
  )
}

/** /dict/lists/:slug — one study list. */
export function ListPage() {
  const { slug = '' } = useParams()
  const { t, pick } = useT()
  const info = findList(slug)
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={info ? pick(info.title) : t('dictLists')} fallback="/dict/lists" right={info && <QuizLink slug={info.slug} />} />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        {!info && <StatusText>{t('dictNotFound')}</StatusText>}
        {info?.kind === 'kanji' && <KanjiList level={info.level ?? 5} />}
        {info?.kind === 'radicals' && <RadicalList />}
        {info?.kind === 'kana' && <KanaList slug={info.slug} />}
        {info?.kind === 'readings' && <ReadingsList slug={info.slug} />}
      </main>
    </div>
  )
}

function Intro({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-muted">{children}</p>
}

function KanjiTile({ k }: { k: Kanji }) {
  return (
    <li>
      <Link to={`/dict/k/${encodeURIComponent(k.c)}`} className="flex h-full min-h-20 flex-col items-center justify-center rounded-2xl border-2 border-line bg-surface p-1 text-center hover:border-brand">
        <span lang="ja" className="text-3xl font-bold leading-tight">{k.c}</span>
        <span lang="en" className="line-clamp-1 w-full text-xs text-muted">{k.m[0]}</span>
      </Link>
    </li>
  )
}

function KanjiList({ level }: { level: number }) {
  const { t } = useT()
  const { dict, error } = useDict()
  const list = useMemo(() => (dict ? kanjiOfLevel(dict, level) : []), [dict, level])
  return (
    <>
      <Intro>{t('dictKanjiListIntro', { level: `N${level}` })}</Intro>
      {error && <StatusText>{t('dictLoadFailed')}</StatusText>}
      {!dict && !error && <StatusText>{t('dictLoading')}</StatusText>}
      <ul className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6">{list.map((k) => <KanjiTile key={k.c} k={k} />)}</ul>
    </>
  )
}

function RadicalList() {
  const { t } = useT()
  const { dict } = useDict()
  const [params] = useSearchParams()
  const target = Number(params.get('r') ?? 0)
  // Example kanji per radical: N5–N4 kanji first, then other kanji in the dictionary.
  const byRadical = useMemo(() => {
    const m = new Map<number, Kanji[]>()
    if (!dict) return m
    const all = [...dict.kanji.values()].sort((a, b) => (b.l - a.l) || (a.g || 99) - (b.g || 99) || a.s - b.s)
    for (const k of all) if (k.r) m.set(k.r, [...(m.get(k.r) ?? []), k])
    return m
  }, [dict])
  useEffect(() => {
    if (target) document.getElementById(`r-${target}`)?.scrollIntoView({ block: 'center' })
  }, [target, dict])

  const groups = useMemo(() => {
    const g = new Map<number, Radical[]>()
    for (const r of RADICALS) g.set(radicalStrokes(r.n), [...(g.get(radicalStrokes(r.n)) ?? []), r])
    return [...g]
  }, [])

  return (
    <>
      <Intro>{t('dictRadicalsIntro')}</Intro>
      {groups.map(([strokes, rads]) => (
        <section key={strokes} aria-labelledby={`s-${strokes}`} className="mt-6">
          <h2 id={`s-${strokes}`} className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{t('dictStrokes', { n: strokes })}</h2>
          <ul className="divide-y divide-line">
            {rads.map((r) => <RadicalRow key={r.n} r={r} kanji={byRadical.get(r.n) ?? []} highlight={r.n === target} />)}
          </ul>
        </section>
      ))}
    </>
  )
}

function RadicalRow({ r, kanji, highlight }: { r: Radical; kanji: Kanji[]; highlight: boolean }) {
  const { t, pick } = useT()
  return (
    <li id={`r-${r.n}`} className={`flex gap-3 py-3 ${highlight ? '-mx-2 rounded-2xl bg-brand-soft px-2' : ''}`}>
      <div className="flex w-16 shrink-0 flex-col items-center">
        <span lang="ja" className="text-4xl leading-tight">{r.c}</span>
        <span className="text-xs text-muted">{t('dictRadicalNo', { n: r.n })}</span>
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-bold">{pick(r)}</p>
        {r.v && <p className="text-sm text-muted">{t('dictRadicalForms')} <span lang="ja" className="text-base text-ink">{r.v.split(' ').join('、')}</span></p>}
        {kanji.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-1" aria-label={t('dictRadicalKanji')}>
            {kanji.slice(0, 8).map((k) => (
              <li key={k.c}>
                <Link to={`/dict/k/${encodeURIComponent(k.c)}`} lang="ja" className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-2 text-xl hover:ring-2 hover:ring-brand">{k.c}</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  )
}

function KanaList({ slug }: { slug: string }) {
  const { t, pick } = useT()
  const [missing, setMissing] = useState(false)
  const list = KANA_LISTS.find((k) => k.slug === slug)
  if (!list) return null
  const play = (c: string) => {
    setMissing(false)
    if (!speak(c, 0.8, () => setMissing(true))) setMissing(true)
  }
  return (
    <>
      <Intro>{pick(list.intro)}</Intro>
      {missing && <p role="status" className="mt-2 rounded-2xl bg-surface-2 p-3 text-sm">{t('noVoice')}</p>}
      {list.tables.map((table) => (
        <section key={table.title.en} className="mt-6">
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted">{pick(table.title)}</h2>
          <div className={`grid gap-2 ${table.cols === 3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
            {table.rows.flatMap((row, i) =>
              // Pad short rows so each row starts in the first column.
              Array.from({ length: table.cols }, (_, j) => row[j] ?? '').map((c, j) =>
                c ? (
                  <button key={`${i}-${j}`} type="button" onClick={() => play(c)} aria-label={`${c} ${romanizeChunk(c)}`}
                    className="flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 border-line bg-surface hover:border-brand active:scale-95">
                    <span lang="ja" className="text-2xl font-bold leading-tight">{c}</span>
                    <span className="text-xs text-muted">{romanizeChunk(c)}</span>
                  </button>
                ) : (
                  <span key={`${i}-${j}`} aria-hidden="true" />
                ),
              ),
            )}
          </div>
        </section>
      ))}
    </>
  )
}

function ReadingsList({ slug }: { slug: string }) {
  const { t, pick } = useT()
  const { dict } = useDict()
  const list = READING_LISTS.find((r) => r.slug === slug)
  // Dictionary entry for a written form and reading, when the dictionary has one.
  const lookup = useMemo(() => {
    const m = new Map<string, number>()
    for (const w of dict?.words ?? []) for (const f of [...w.k, ...w.r]) for (const r of w.r) m.set(`${f}|${r}`, w.i)
    return m
  }, [dict])
  if (!list) return null
  const hasSpecial = list.entries.some((e) => e.sp)
  return (
    <>
      <Intro>{pick(list.intro)}</Intro>
      {hasSpecial && <p className="mt-2 text-sm text-muted">{t('dictSpecialNote')}</p>}
      <ul className="mt-4 divide-y divide-line">
        {list.entries.map((e) => <ReadingRow key={e.jp} e={e} wordId={lookup.get(`${e.jp}|${e.kana[0]}`)} />)}
      </ul>
    </>
  )
}

function ReadingRow({ e, wordId }: { e: Entry; wordId?: number }) {
  const { t, pick, lang } = useT()
  const label = e.label ? pick(e.label) : new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'id-ID').format(e.n ?? 0)
  const jp = <span lang="ja" className="text-2xl font-bold">{e.jp}</span>
  return (
    <li className="flex items-center gap-3 py-2">
      <span className="w-20 shrink-0 text-sm font-bold text-muted">{label}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2">
          {wordId ? <Link to={`/dict/w/${wordId}`} className="underline decoration-line underline-offset-4 hover:decoration-brand">{jp}</Link> : jp}
          {e.sp && <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-bold text-brand-strong">{t('dictSpecial')}</span>}
        </div>
        <p className="text-sm">
          {e.kana.map((k, i) => (
            <span key={k}>
              {i > 0 && <span className="text-muted"> / </span>}
              <span lang="ja">{k}</span> <span lang="ja-Latn" className="text-muted">{romanizeChunk(k)}</span>
            </span>
          ))}
        </p>
      </div>
      <SpeakButton text={e.kana[0]} />
    </li>
  )
}
