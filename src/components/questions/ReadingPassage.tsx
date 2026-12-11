import { useState } from 'react'
import { useT } from '../../i18n/useT'
import { JpText } from '../JpText'
import { Romaji } from '../Romaji'
import { SpeakButton } from '../SpeakButton'
import { ChoiceOptions } from './ChoiceOptions'
import type { QuestionProps } from './types'

/** A short passage followed by one comprehension question. */
export function ReadingPassage({ question, answered, onAnswer }: QuestionProps) {
  const { t, pick } = useT()
  const [showTr, setShowTr] = useState(false)
  const p = question.passage
  return (
    <div className="flex flex-1 flex-col gap-4">
      <h2 className="text-center text-base font-medium text-muted">{t('instrReading')}</h2>
      {p && (
        <article className="rounded-2xl border border-line bg-surface p-4" aria-label={t('passage')}>
          <p className="text-xl leading-[2.3]"><JpText text={p.jp} /></p>
          <Romaji text={p.jp} level={question.level} className="mt-1 text-sm text-muted" />
          <div className="mt-2 flex items-center gap-3">
            <SpeakButton text={p.jp} slow />
            {answered && (
              <button type="button" onClick={() => setShowTr((v) => !v)} className="min-h-11 text-sm font-bold text-brand-strong underline">
                {t('showTranslation')}
              </button>
            )}
          </div>
          {showTr && answered && <p className="mt-2 text-muted">{pick(p.translation)}</p>}
        </article>
      )}
      <div className="text-center">
        <p className="text-2xl font-bold leading-[2.2]"><JpText text={question.prompt} /></p>
        <Romaji text={question.prompt} level={question.level} given={question.promptRomaji} />
        {question.promptTranslation && <p className="text-muted">“{pick(question.promptTranslation)}”</p>}
      </div>
      <div className="mt-auto pb-2">
        <ChoiceOptions question={question} answered={answered} onAnswer={onAnswer} />
      </div>
    </div>
  )
}
