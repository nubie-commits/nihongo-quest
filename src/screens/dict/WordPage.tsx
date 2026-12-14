import { useId, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Star } from '../../components/Icons'
import { SpeakButton } from '../../components/SpeakButton'
import { conjClass, conjugate } from '../../dict/conjugate'
import { exampleRomaji, headword, KANJI_RE, kanjiOf, toFurigana, toHiragana, type Word } from '../../dict/dict'
import { FORM_LABELS, miscLabel, posLabel } from '../../dict/labels'
import { DictHeader, Headword, JlptBadge, Section, StatusText } from '../../dict/ui'
import { useDict, useMyWords } from '../../dict/useDict'
import { romanizeChunk } from '../../engine/kanaToRomaji'
import { useT } from '../../i18n/useT'
import { JpText } from '../../components/JpText'

/** /dict/w/:id — one dictionary entry. */
export function WordPage() {
  const { id = '' } = useParams()
  const { t } = useT()
  const { dict, error } = useDict()
  const w = dict?.byId.get(Number(id))

  if (error) return <Shell title={t('dict')}><StatusText>{t('dictLoadFailed')}</StatusText></Shell>
  if (!dict) return <Shell title={t('dict')}><StatusText>{t('dictLoading')}</StatusText></Shell>
  if (!w) return <Shell title={t('dict')}><StatusText>{t('dictNotFound')}</StatusText></Shell>
  return <WordView w={w} />
}

function Shell({ title, children, right }: { title: ReactNode; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-xl pb-[max(2rem,env(safe-area-inset-bottom))]">
      <DictHeader title={title} fallback="/dict" right={right} />
      <main id="main" tabIndex={-1} className="px-4 outline-none">{children}</main>
    </div>
  )
}

function WordView({ w }: { w: Word }) {
  const { t, pick, lang } = useT()
  const { dict } = useDict()
  const { ids, toggle } = useMyWords()
  const [justStarred, setJustStarred] = useState(false)
  const starred = !!ids?.includes(w.i)
  const head = headword(w)
  const otherForms = [...w.k, ...(w.ak ?? [])].filter((k) => k !== head)
  const otherReadings = w.r.slice(1)
  const romaji = romanizeChunk(toHiragana(w.r[0]))
  const kanji = kanjiOf(w).map((c) => dict?.kanji.get(c)).filter((k) => !!k)

  const onStar = async () => {
    await toggle(w.i)
    setJustStarred(!starred)
  }

  const star = (
    <button type="button" onClick={onStar} aria-pressed={starred} aria-label={starred ? t('dictUnstar') : t('dictStar')}
      className={`flex h-11 w-11 items-center justify-center rounded-xl hover:bg-surface-2 ${starred ? 'text-gold' : 'text-muted'}`}>
      <Star filled={starred} />
    </button>
  )

  return (
    <Shell title={<span lang="ja">{head}</span>} right={star}>
      <div className="mt-4 flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-5xl font-bold leading-[1.6]"><Headword w={w} /></p>
          <p className="mt-1 text-muted">
            {KANJI_RE.test(head) && <span lang="ja" className="mr-2">{w.r[0]}</span>}
            <span>{romaji}</span>
          </p>
        </div>
        <SpeakButton text={w.r[0]} slow />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <JlptBadge level={w.l} />
        {[...new Set(w.s[0].p)].filter((p) => p !== 'vi' && p !== 'vt').slice(0, 2).map((p) => (
          <span key={p} className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">{pick(posLabel(p))}</span>
        ))}
      </div>
      {justStarred && <p role="status" className="mt-3 rounded-xl bg-ok-soft px-3 py-2 text-sm text-ok">{t('dictStarred')}</p>}

      {(otherForms.length > 0 || otherReadings.length > 0) && (
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          {otherForms.length > 0 && <><dt className="text-muted">{t('dictAlso')}</dt><dd lang="ja">{otherForms.join('、')}</dd></>}
          {otherReadings.length > 0 && <><dt className="text-muted">{t('dictReadings')}</dt><dd lang="ja">{otherReadings.join('、')}</dd></>}
        </dl>
      )}

      {w.id && (
        <Section id="m-id" title={t('dictMeaningId')}>
          <p className="rounded-2xl bg-brand-soft px-4 py-3 text-lg font-bold text-ink">{w.id}</p>
        </Section>
      )}

      <Section id="m-en" title={t('dictMeaningEn')}>
        <ol className="space-y-3">
          {w.s.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-2 text-xs font-bold text-muted">{i + 1}</span>
              <div className="min-w-0">
                <p lang="en" className={i === 0 ? 'text-lg font-bold' : ''}>{s.g.join('; ')}</p>
                <p className="text-xs text-muted">
                  {[...s.p.map((p) => pick(posLabel(p))), ...(s.m ?? []).map((m) => pick(miscLabel(m)))].join(' · ')}
                  {s.n && <span lang="en"> · {s.n}</span>}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      {w.x && (
        <Section id="ex" title={t('dictExample')}>
          <div className="rounded-2xl bg-surface p-4 ring-1 ring-line">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p lang="ja" className="text-lg">{w.x.j}</p>
                {exampleRomaji(w) && <p lang="ja-Latn" className="mt-0.5 text-sm text-muted">{exampleRomaji(w)}</p>}
              </div>
              <SpeakButton text={w.x.j} />
            </div>
            <p lang="en" className="mt-1 text-muted">{w.x.e}</p>
            <p className="mt-2 text-xs text-muted">{t('dictExampleNote')}</p>
          </div>
        </Section>
      )}

      <Conjugation w={w} />

      {kanji.length > 0 && (
        <Section id="kanji" title={t('dictKanjiInWord')}>
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {kanji.map((k) => (
              <li key={k!.c}>
                <Link to={`/dict/k/${encodeURIComponent(k!.c)}`} className="flex min-h-16 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-3 py-2 hover:border-brand">
                  <span lang="ja" className="text-3xl font-bold">{k!.c}</span>
                  <span className="min-w-0 text-sm leading-tight text-muted">{k!.m.slice(0, 2).join(', ')}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <p className="mt-10 text-center text-xs text-muted">
        <Link to="/credits" className="inline-flex min-h-11 items-center underline">JMdict · Tatoeba · KanjiVG — {lang === 'en' ? 'data sources' : 'sumber data'}</Link>
      </p>
    </Shell>
  )
}

function Conjugation({ w }: { w: Word }) {
  const { t, lang } = useT()
  const [open, setOpen] = useState(false)
  const panel = useId()
  const head = headword(w)
  const cls = conjClass(w.s[0].p, w.r[0])
  if (!cls) return null
  const forms = conjugate(head, w.r[0], cls)
  return (
    <Section id="conj" title={t('dictConj')}>
      <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => setOpen((o) => !o)}
        className="min-h-12 w-full rounded-2xl border-2 border-line bg-surface px-4 text-left font-bold hover:border-brand">
        {open ? t('dictConjHide') : t('dictConjShow')}
      </button>
      <div id={panel} hidden={!open}>
        <table className="mt-2 w-full border-collapse text-left">
          <thead className="sr-only">
            <tr><th scope="col">{t('dictPos')}</th><th scope="col">{t('dictConj')}</th></tr>
          </thead>
          <tbody>
            {forms.map((f) => {
              const label = FORM_LABELS[f.key]
              const furi = KANJI_RE.test(f.written) ? toFurigana(f.written, f.reading) : null
              return (
                <tr key={f.key} className="border-b border-line">
                  <th scope="row" className="py-2 pr-3 align-top font-normal">
                    <span lang="ja" className="block text-sm font-bold">{label.jp}</span>
                    <span className="block text-xs text-muted">{lang === 'en' ? label.en : label.id}</span>
                  </th>
                  <td className="py-2 text-xl">
                    <span lang="ja">{furi ? <JpText text={furi} furigana /> : f.written}</span>
                    {KANJI_RE.test(f.written) && !furi && <span lang="ja" className="ml-2 text-sm text-muted">{f.reading}</span>}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Section>
  )
}
