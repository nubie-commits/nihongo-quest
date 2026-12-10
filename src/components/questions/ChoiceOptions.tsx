import { answersOf, displayOption, type Question } from '../../content/schema'
import type { AnswerRecord } from '../../engine/quizSession'
import { useT } from '../../i18n/useT'
import { Check, X } from '../Icons'
import { JpText } from '../JpText'
import { hasJapanese } from './types'

/** Large answer buttons in the thumb zone (2×2, or one column for long text). Colour is backed by ✓/✗ icons. */
export function ChoiceOptions({ question, answered, onAnswer }: { question: Question; answered: AnswerRecord | null; onAnswer: (o: string) => void }) {
  const { lang } = useT()
  const options = question.options ?? []
  const correct = answersOf(question)[0]
  const labels = options.map((o) => displayOption(question, o, lang))
  const lens = labels.map((l) => [...l.replace(/\[[^\]]+\]/g, '')].length)
  const long = labels.some((l, i) => lens[i] > (hasJapanese(l) ? 6 : 12))
  // Two columns at 390px fit ~4 big kana per button; step the size down so words never break mid-word.
  const maxJp = Math.max(0, ...labels.map((l, i) => (hasJapanese(l) ? lens[i] : 0)))
  const jpSize = long ? 'text-xl' : maxJp <= 4 ? 'text-3xl' : maxJp === 5 ? 'text-2xl' : 'text-xl'
  return (
    <div className={`grid gap-3 ${long ? 'grid-cols-1' : 'grid-cols-2'}`} role="group">
      {options.map((o, i) => {
        const label = labels[i]
        const isCorrect = answered && o === correct
        const isWrongPick = answered && o === answered.chosen && !answered.correct
        const jp = hasJapanese(label)
        return (
          <button
            key={o}
            type="button"
            disabled={!!answered}
            onClick={() => onAnswer(o)}
            className={[
              'relative flex min-h-16 items-center justify-center rounded-2xl border-2 px-4 py-3 font-bold transition',
              jp ? jpSize : long ? 'text-base leading-snug' : 'text-xl',
              !answered && 'border-line bg-surface shadow-[0_3px_0_var(--nq-line)] active:translate-y-[3px] active:shadow-none',
              isCorrect && 'border-ok bg-ok-soft text-ok animate-pop',
              isWrongPick && 'border-bad bg-bad-soft text-bad animate-shake',
              answered && !isCorrect && !isWrongPick && 'border-line bg-surface opacity-50',
            ].filter(Boolean).join(' ')}
          >
            {jp ? <JpText text={label} /> : label}
            {isCorrect && <Check className="absolute right-3 top-3" width={18} height={18} label="✓" />}
            {isWrongPick && <X className="absolute right-3 top-3" width={18} height={18} label="✗" />}
          </button>
        )
      })}
    </div>
  )
}
