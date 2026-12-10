import { useEffect, useRef, useState } from 'react'
import { answersOf } from '../../content/schema'
import { useT } from '../../i18n/useT'
import { Check, X } from '../Icons'
import { JpText } from '../JpText'
import { SpeakButton } from '../SpeakButton'
import { QuestionLayout } from './KanaChoice'
import type { QuestionProps } from './types'

/** Show kana, type the romaji. Every spelling listed in `answer` is accepted. */
export function KanaTyped({ question, answered, onAnswer }: QuestionProps) {
  const { t } = useT()
  const [value, setValue] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    setValue('')
    input.current?.focus()
  }, [question.id])
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (value.trim() && !answered) onAnswer(value)
  }
  return (
    <QuestionLayout
      answered={!!answered}
      instruction={t('instrTyped')}
      prompt={
        <>
          <p className="text-8xl font-bold leading-tight"><JpText text={question.prompt} /></p>
          {answered && question.audioText && <SpeakButton text={question.audioText} className="mt-4" />}
        </>
      }
      options={
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="sr-only" htmlFor="typed-answer">{t('instrTyped')}</label>
          <div className="relative">
            <input
              id="typed-answer"
              ref={input}
              value={answered ? answered.chosen : value}
              onChange={(e) => setValue(e.target.value)}
              disabled={!!answered}
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
              placeholder={t('typePlaceholder')}
              className={[
                'h-16 w-full rounded-2xl border-2 bg-surface px-5 text-center text-2xl font-bold outline-none placeholder:font-normal placeholder:text-muted/60 focus:border-brand',
                !answered && 'border-line',
                answered?.correct && 'border-ok bg-ok-soft text-ok',
                answered && !answered.correct && 'border-bad bg-bad-soft text-bad animate-shake',
              ].filter(Boolean).join(' ')}
            />
            {answered && (answered.correct
              ? <Check className="absolute right-4 top-5 text-ok" label="✓" />
              : <X className="absolute right-4 top-5 text-bad" label="✗" />)}
          </div>
          {answered && !answered.correct && (
            <p className="text-center text-lg font-bold text-ok">{answersOf(question)[0]}</p>
          )}
          {!answered && (
            <button type="submit" disabled={!value.trim()}
              className="h-14 rounded-2xl bg-brand text-lg font-bold text-white shadow-[0_4px_0_var(--nq-brand-strong)] transition active:translate-y-[3px] active:shadow-none disabled:opacity-40 disabled:shadow-none">
              {t('check')}
            </button>
          )}
        </form>
      }
    />
  )
}
