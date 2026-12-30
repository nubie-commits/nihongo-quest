import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { speak } from '../audio/tts'
import { ChevronRight, Play } from '../components/Icons'
import { JpText } from '../components/JpText'
import { Romaji } from '../components/Romaji'
import { SpeakButton } from '../components/SpeakButton'
import { Stars } from '../components/Stars'
import { curriculum, loadStage, locate, mapPath, partsOf, romajiByDefault, splitPart } from '../content/loader'
import type { Bilingual, LevelId } from '../content/schema'
import { DictHeader, Section, StatusText } from '../dict/ui'
import { romanizeChunk } from '../engine/kanaToRomaji'
import { useGrammar } from '../grammar/useGrammar'
import { useProgress } from '../hooks/useProgress'
import { useT } from '../i18n/useT'
import { loadLessons, type Cell, type Lesson, type LessonSection } from '../lesson/lesson'

/** "A：…" speaker labels are shown but not read aloud or romanised. */
const spoken = (jp: string) => jp.replace(/^[AB]：/, '')

/** /lesson/:id — the explanation for a Kana stage or a sub-chapter (c01.2), then a button to its quiz. */
export function LessonRoute() {
  const { id = '' } = useParams()
  const { ready, isUnlocked } = useProgress()
  if (!ready) return null
  const loc = locate(id)
  if (!loc || loc.isBoss || !isUnlocked(id)) return <Navigate to={loc && splitPart(id) ? mapPath(id) : '/'} replace />
  // A chapter's explanation lives in its sub-chapters.
  if (partsOf(id).length) return <Navigate to={`/chapter/${id}`} replace />
  return <LessonPage key={id} id={id} />
}

function LessonPage({ id }: { id: string }) {
  const { t, pick } = useT()
  const navigate = useNavigate()
  const { stages } = useProgress()
  const { points } = useGrammar()
  const [lesson, setLesson] = useState<Lesson | null | undefined>(undefined)
  const [intro, setIntro] = useState<Bilingual | null>(null)
  const [level, setLevel] = useState<LevelId>('n5')
  const loc = locate(id)!
  const meta = curriculum.levels[loc.levelIndex].stages[loc.stageIndex]
  const best = stages[id]
  const chapter = loc.level.track === 'course' ? loc.stageIndex + 1 : null
  const split = splitPart(id)
  const stageId = split?.stageId ?? id
  const part = split ? partsOf(stageId)[split.part - 1] : null
  const title = part?.title ?? meta.title

  useEffect(() => {
    let alive = true
    Promise.all([loadLessons(), loadStage(stageId)]).then(
      ([all, stage]) => {
        if (!alive) return
        const full = all.get(stageId) ?? null
        setLesson(full && split ? { ...full, sections: full.sections.filter((s) => s.part === split.part) } : full)
        // A chapter's intro is on its own page.
        setIntro(split ? null : (stage.intro ?? null))
        // The first course levels show romaji by default, like Kana.
        setLevel(romajiByDefault(id) ? 'kana' : stage.level)
      },
      () => alive && setLesson(null),
    )
    return () => {
      alive = false
    }
    // The id fixes the chapter and part.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  const grammar = (points ?? []).filter((g) => (part ? part.grammar.includes(g.id) : meta.grammar.includes(g.id) || g.stages.includes(id)))

  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(7rem,calc(env(safe-area-inset-bottom)+6rem))]">
      <DictHeader title={<JpText text={pick(title)} />} fallback={mapPath(id)} />
      <main id="main" tabIndex={-1} className="px-4 outline-none">
        <p className="mt-5 text-sm font-bold uppercase tracking-wide text-brand-strong">
          {chapter ? `${pick(loc.level.title)} · ${split ? t('partLabel', { n: chapter, m: split.part }) : t('chapterLabel', { n: chapter })}` : t('lessonLabel', { n: id.toUpperCase() })}
        </p>
        <h2 className="mt-1 text-3xl font-extrabold leading-tight"><JpText text={pick(title)} /></h2>
        {best && (
          <p className="mt-2 flex items-center gap-2 text-sm text-muted"><Stars n={best.stars} /> {t('bestScore', { n: best.bestScore })}</p>
        )}
        {intro && <p className="mt-4 rounded-2xl bg-brand-soft px-4 py-3 leading-relaxed"><JpText text={pick(intro)} /></p>}

        {lesson === undefined && <StatusText>{t('loading')}</StatusText>}
        {lesson?.sections.map((s, i) => <LessonBlock key={i} s={s} n={i} level={level} heading={s.h.id === title.id ? t('lessonExplain') : pick(s.h)} />)}

        {grammar.length > 0 && (
          <Section id="l-grammar" title={t('lessonGrammar')}>
            <ul className="space-y-3">
              {grammar.map((g) => (
                <li key={g.id} className="rounded-2xl border-2 border-line bg-surface p-4">
                  <div className="flex items-baseline gap-2">
                    <span lang="ja" className="text-xl font-extrabold">{g.name}</span>
                    <span className="text-sm font-bold text-brand-strong">{pick(g.title)}</span>
                  </div>
                  <p className="mt-2 leading-relaxed"><JpText text={pick(g.meaning)} /></p>
                  <ul className="mt-2 space-y-1">
                    {g.form.map((f, j) => <li key={j} className="rounded-xl bg-surface-2 px-3 py-2 text-sm font-bold"><JpText text={pick(f)} /></li>)}
                  </ul>
                  <div className="mt-3 flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p lang="ja" className="text-lg leading-loose"><JpText text={g.ex[0].jp} /></p>
                      <Romaji text={g.ex[0].jp} level={g.level} />
                      <p className="text-sm">{pick(g.ex[0])}</p>
                    </div>
                    <SpeakButton text={g.ex[0].jp} />
                  </div>
                  <Link to={`/grammar/${g.id}`} className="mt-2 inline-flex min-h-11 items-center gap-1 font-bold text-brand-strong">
                    {t('lessonMore')} <ChevronRight width={16} height={16} />
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        )}
      </main>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur">
        <div className="mx-auto max-w-xl">
          <button type="button" onClick={() => navigate(`/play/${id}`)}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-brand text-lg font-bold text-white shadow-[0_4px_0_var(--nq-brand-strong)] transition active:translate-y-[3px] active:shadow-none">
            <Play width={18} height={18} /> {t('lessonStartQuiz')}
          </button>
        </div>
      </div>
    </div>
  )
}

function CellText({ c }: { c: Cell }) {
  const { pick } = useT()
  return <JpText text={typeof c === 'string' ? c : pick(c)} />
}

function LessonBlock({ s, n, level, heading }: { s: LessonSection; n: number; level: LevelId; heading: string }) {
  const { t, pick } = useT()
  const [missing, setMissing] = useState(false)
  const play = (c: string) => {
    setMissing(false)
    if (!speak(c, 0.8, () => setMissing(true))) setMissing(true)
  }
  return (
    <Section id={`l-${n}`} title={heading}>
      {s.p.map((p, i) => <p key={i} className="mt-2 leading-relaxed first:mt-0"><JpText text={pick(p)} /></p>)}

      {s.kana && (
        <>
          {missing && <p role="status" className="mt-2 rounded-2xl bg-surface-2 p-3 text-sm">{t('noVoice')}</p>}
          <div className={`mt-3 grid gap-2 ${Math.max(...s.kana.map((r) => r.length)) === 3 ? 'grid-cols-3' : 'grid-cols-5'}`}>
            {s.kana.flatMap((row, i) =>
              row.map((c, j) =>
                c ? (
                  <button key={`${i}-${j}`} type="button" onClick={() => play(c)} aria-label={`${c} ${romanizeChunk(c)}`}
                    className="flex min-h-16 flex-col items-center justify-center rounded-2xl border-2 border-line bg-surface hover:border-brand active:scale-95">
                    <span lang="ja" className="text-2xl font-bold leading-tight">{c}</span>
                    <span className="text-xs text-muted">{romanizeChunk(c)}</span>
                  </button>
                ) : <span key={`${i}-${j}`} aria-hidden="true" />,
              ),
            )}
          </div>
        </>
      )}

      {s.table && (
        <div className="mt-3 overflow-x-auto rounded-2xl border-2 border-line">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-surface-2">
              <tr>{s.table.head.map((h, i) => <th key={i} scope="col" className="px-3 py-2 font-bold text-muted [&_*]:[overflow-wrap:normal]!"><CellText c={h} /></th>)}</tr>
            </thead>
            <tbody className="bg-surface">
              {s.table.rows.map((r, i) => (
                <tr key={i} className="border-t border-line">
                  {r.map((c, j) => <td key={j} className={`px-3 py-2 align-top ${j === 0 ? 'font-bold' : ''}`}><span lang={typeof c === 'string' ? 'ja' : undefined}><CellText c={c} /></span></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {s.ex.length > 0 && (
        <ul className="mt-2 divide-y divide-line">
          {s.ex.map((e, i) => (
            <li key={i} className="flex items-start gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p lang="ja" className="text-xl leading-loose"><JpText text={e.jp} /></p>
                <Romaji text={spoken(e.jp)} level={level} />
                <p className="mt-0.5">{pick(e)}</p>
              </div>
              <SpeakButton text={spoken(e.jp)} />
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}
