import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Play } from '../../components/Icons'
import { RADICALS } from '../../content/lists/radicals'
import { loadStrokes, wordsWithKanji, type Kanji } from '../../dict/dict'
import { DictHeader, JlptBadge, Section, StatusText, WordRow } from '../../dict/ui'
import { useDict, useMyWords } from '../../dict/useDict'
import { useT } from '../../i18n/useT'

/** /dict/k/:c — one kanji: readings, meaning, stroke order and the words that use it. */
export function KanjiPage() {
  const { c = '' } = useParams()
  const { t } = useT()
  const { dict, error } = useDict()
  const k = dict?.kanji.get(c)
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={<span lang="ja">{k ? k.c : t('dict')}</span>} fallback="/dict" />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        {error && <StatusText>{t('dictLoadFailed')}</StatusText>}
        {!dict && !error && <StatusText>{t('dictLoading')}</StatusText>}
        {dict && !k && <StatusText>{t('dictNotFound')}</StatusText>}
        {dict && k && <KanjiView k={k} />}
      </main>
    </div>
  )
}

/** Kun readings mark okurigana with a dot (た.べる): show the okurigana muted. */
function KunReading({ r }: { r: string }) {
  const [stem, oku] = r.split('.')
  return <span lang="ja" className="whitespace-nowrap">{stem}{oku && <span className="text-muted">-{oku}</span>}</span>
}

function KanjiView({ k }: { k: Kanji }) {
  const { t, pick } = useT()
  const { dict } = useDict()
  const { ids } = useMyWords()
  const [paths, setPaths] = useState<string[] | null>(null)
  useEffect(() => {
    let alive = true
    loadStrokes().then((s) => alive && setPaths(s[k.c] ?? []))
    return () => { alive = false }
  }, [k.c])
  const words = useMemo(() => (dict ? wordsWithKanji(dict, k.c) : []), [dict, k.c])
  const starred = new Set(ids ?? [])
  const rad = k.r ? RADICALS[k.r - 1] : undefined

  return (
    <>
      <div className="mt-4 flex items-center gap-4">
        <span lang="ja" className="flex h-28 w-28 shrink-0 items-center justify-center rounded-3xl bg-surface text-7xl font-bold ring-1 ring-line">{k.c}</span>
        <div className="min-w-0">
          <p lang="en" className="text-xl font-bold">{k.m.join(', ')}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <JlptBadge level={k.l} />
            <span>{t('dictStrokes', { n: k.s })}</span>
            {k.g > 0 && k.g <= 6 && <span>{t('dictGrade', { n: k.g })}</span>}
            {rad && (
              <Link to={`/dict/lists/radicals?r=${rad.n}`} className="inline-flex min-h-11 items-center gap-1 underline underline-offset-4">
                {t('dictRadical')} <span lang="ja" className="text-base text-ink">{rad.c}</span> {pick(rad)}
              </Link>
            )}
          </div>
        </div>
      </div>

      <dl className="mt-5 space-y-2">
        {k.on.length > 0 && (
          <div className="flex gap-3">
            <dt className="w-24 shrink-0 text-sm font-bold text-muted">{t('dictOn')}</dt>
            <dd lang="ja" className="text-lg">{k.on.map((r, i) => <span key={r} className="whitespace-nowrap">{i > 0 && '、'}{r}</span>)}</dd>
          </div>
        )}
        {k.kun.length > 0 && (
          <div className="flex gap-3">
            <dt className="w-24 shrink-0 text-sm font-bold text-muted">{t('dictKun')}</dt>
            <dd className="text-lg">{k.kun.map((r, i) => <span key={r}>{i > 0 && '、'}<KunReading r={r} /></span>)}</dd>
          </div>
        )}
      </dl>

      {paths && paths.length > 0 && (
        <Section id="strokes" title={t('dictStrokeOrder')}>
          <StrokeOrder paths={paths} kanji={k.c} />
        </Section>
      )}

      <Section id="words" title={t('dictWordsWith', { c: k.c })}>
        {words.length ? (
          <ul className="-mx-3 divide-y divide-line">{words.slice(0, 40).map((w) => <WordRow key={w.i} w={w} starred={starred.has(w.i)} />)}</ul>
        ) : (
          <p className="text-muted">{t('dictNoWordsWith')}</p>
        )}
      </Section>

      <p className="mt-10 text-center text-xs text-muted">
        <Link to="/credits" className="inline-flex min-h-11 items-center underline">KANJIDIC2 · KanjiVG</Link>
      </p>
    </>
  )
}

/**
 * Stroke number positions: a little before each stroke's start, against its direction,
 * nudged apart when two numbers would overlap.
 */
export function numberPositions(paths: string[]): [number, number][] {
  const placed: [number, number][] = []
  for (const d of paths) {
    const nums = (d.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    const [x0, y0] = [nums[0] ?? 0, nums[1] ?? 0]
    // First control point of the curve after M gives the starting direction (relative c/C).
    const rel = /^M[^a-zA-Z]*c/.test(d)
    const [x1, y1] = rel ? [x0 + (nums[2] ?? 0), y0 + (nums[3] ?? 0)] : [nums[2] ?? x0, nums[3] ?? y0]
    const len = Math.hypot(x1 - x0, y1 - y0) || 1
    let x = x0 - ((x1 - x0) / len) * 7
    let y = y0 - ((y1 - y0) / len) * 7 + 3
    for (let tries = 0; tries < 6 && placed.some(([px, py]) => Math.hypot(px - x, py - y) < 8); tries++) y += 8
    x = Math.min(103, Math.max(4, x))
    y = Math.min(106, Math.max(8, y))
    placed.push([x, y])
  }
  return placed
}

const GRID = (
  <g stroke="currentColor" strokeWidth={0.5} strokeDasharray="2 2" className="text-line">
    <line x1="54.5" y1="0" x2="54.5" y2="109" />
    <line x1="0" y1="54.5" x2="109" y2="54.5" />
  </g>
)

/** Big numbered diagram with a replay button, plus one small panel per stroke. */
function StrokeOrder({ paths, kanji }: { paths: string[]; kanji: string }) {
  const { t } = useT()
  const [run, setRun] = useState(0)
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const step = 0.6
  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <svg viewBox="0 0 109 109" className="h-56 w-56 shrink-0 rounded-3xl bg-surface ring-1 ring-line" role="img"
          aria-label={`${t('dictStrokeOrder')}: ${kanji}, ${t('dictStrokes', { n: paths.length })}`}>
          {GRID}
          <g key={run} fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" className="text-ink">
            {paths.map((d, i) => (
              <path key={i} d={d} pathLength={1}
                className={run > 0 && !reduced ? 'nq-stroke-anim' : undefined}
                style={run > 0 && !reduced ? { animationDelay: `${i * step}s` } : undefined} />
            ))}
          </g>
          <g className="text-brand-strong" fill="currentColor" fontSize={7.5} fontWeight={700} textAnchor="middle"
            stroke="var(--nq-surface)" strokeWidth={2.5} paintOrder="stroke">
            {numberPositions(paths).map(([x, y], i) => <text key={i} x={x} y={y}>{i + 1}</text>)}
          </g>
        </svg>
        <button type="button" onClick={() => setRun((n) => n + 1)}
          className="inline-flex min-h-12 items-center gap-2 whitespace-nowrap rounded-2xl bg-brand-soft px-4 font-bold text-brand-strong">
          <Play width={18} height={18} /> {t('dictStrokePlay')}
        </button>
      </div>

      <ol className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-6">
        {paths.map((_, i) => (
          <li key={i}>
            <svg viewBox="0 0 109 109" className="w-full rounded-xl bg-surface ring-1 ring-line" role="img" aria-label={t('dictStrokeStep', { n: i + 1 })}>
              {GRID}
              <g fill="none" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round">
                {paths.slice(0, i + 1).map((d, j) => (
                  <path key={j} d={d} stroke="currentColor" className={j === i ? 'text-brand' : 'text-muted'} />
                ))}
              </g>
            </svg>
          </li>
        ))}
      </ol>
    </div>
  )
}
