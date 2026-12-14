import { useEffect, useRef } from 'react'
import { answersOf, displayOption } from '../content/schema'
import type { AnswerRecord } from '../engine/quizSession'
import { useT } from '../i18n/useT'
import { Check, X } from './Icons'
import { JpText } from './JpText'
import { Romaji } from './Romaji'
import { SpeakButton } from './SpeakButton'
import { hasJapanese } from './questions/types'
import { completedSentence } from './questions/SentenceParts'

/** Bottom sheet shown after every answer. Never advances on its own. */
export function ExplanationPanel({ record, onNext, isLast }: { record: AnswerRecord; onNext: () => void; isLast: boolean }) {
  const { t, pick, lang } = useT()
  const heading = useRef<HTMLHeadingElement>(null)
  const q = record.question
  const correctAnswer = answersOf(q)[0]
  const note = !record.correct ? q.distractorNotes?.[record.chosen] : undefined
  const why = lang === 'en' ? q.explanation_en : q.explanation_id

  useEffect(() => {
    heading.current?.focus()
  }, [record])

  const Ans = ({ text }: { text: string }) => {
    const label = displayOption(q, text, lang)
    return hasJapanese(label) ? <JpText text={label} className="text-xl" /> : <span>{label}</span>
  }
  const blank = (q.type === 'particle' || q.type === 'grammar') && q.prompt.includes('＿')
  const full = blank ? completedSentence(q) : null

  return (
    <section
      aria-labelledby="feedback-title"
      className={`fixed inset-x-0 bottom-0 z-30 mx-auto max-w-xl animate-sheet rounded-t-3xl border-t-4 bg-surface shadow-[0_-12px_40px_rgba(0,0,0,0.18)] ${record.correct ? 'border-ok' : 'border-bad'}`}
    >
      <div className="max-h-[68dvh] overflow-y-auto px-5 pt-5 pb-3">
        <div className="flex items-center gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${record.correct ? 'bg-ok-soft text-ok' : 'bg-bad-soft text-bad'}`}>
            {record.correct ? <Check /> : <X />}
          </span>
          <h2 id="feedback-title" ref={heading} tabIndex={-1} className={`text-2xl font-extrabold outline-none ${record.correct ? 'text-ok' : 'text-bad'}`}>
            {record.correct ? t('correct') : t('incorrect')}
          </h2>
          {record.xp > 0 && <span className="ml-auto rounded-full bg-brand-soft px-3 py-1 text-sm font-bold text-brand-strong">{t('xpGained', { n: record.xp })}</span>}
        </div>

        {!record.correct && (
          <dl className="mt-4 grid grid-cols-[auto_1fr] items-baseline gap-x-3 gap-y-1 rounded-2xl bg-surface-2 p-3 text-base">
            <dt className="text-muted">{t('correctAnswer')}</dt>
            <dd className="font-bold text-ok"><Ans text={correctAnswer} /></dd>
            <dt className="text-muted">{t('yourAnswer')}</dt>
            <dd className="font-bold text-bad line-through decoration-2"><Ans text={record.chosen} /></dd>
          </dl>
        )}

        {full && (
          <div className="mt-4 flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted">{t('fullSentence')}</h3>
              <p className="mt-1 text-xl font-bold leading-[2.2]"><JpText text={full} /></p>
              <Romaji text={full.replace(/（[^）]*）/g, '')} level={q.level} />
              {q.promptTranslation && <p className="text-sm text-muted">{pick(q.promptTranslation)}</p>}
            </div>
            <SpeakButton text={full.replace(/（[^）]*）/g, '')} />
          </div>
        )}

        <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-muted">{t('why')}</h3>
        <p className="mt-1 leading-relaxed"><JpText text={why} /></p>

        {note && (
          <>
            <h3 className="mt-4 text-sm font-bold uppercase tracking-wide text-muted">{t('whyWrong')}</h3>
            <p className="mt-1 leading-relaxed"><JpText text={pick(note)} /></p>
          </>
        )}

        {q.example && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-line p-3">
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-bold uppercase tracking-wide text-muted">{t('example')}</h3>
              <p className="mt-1 text-2xl font-bold"><JpText text={q.example.jp} /></p>
              <Romaji text={q.example.jp} level={q.level} given={q.example.romaji} />
              <p className="mt-1">{lang === 'en' ? q.example.en : q.example.id}</p>
            </div>
            <SpeakButton text={q.example.jp} />
          </div>
        )}
      </div>
      <div className="px-5 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={onNext}
          className={`h-14 w-full rounded-2xl text-lg font-bold text-white transition active:translate-y-[3px] active:shadow-none ${record.correct ? 'bg-[#15803d] shadow-[0_4px_0_#14532d]' : 'bg-brand shadow-[0_4px_0_var(--nq-brand-strong)]'}`}
        >
          {isLast ? t('finish') : t('next')}
        </button>
      </div>
    </section>
  )
}
