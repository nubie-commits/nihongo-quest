import { answersOf, type Question } from '../../content/schema'
import type { AnswerRecord } from '../../engine/quizSession'
import { Check, X } from '../Icons'
import { JpText } from '../JpText'
import { hasJapanese } from './types'

/** 2×2 grid of large answer buttons in the thumb zone. Colour is backed by ✓/✗ icons. */
export function ChoiceOptions({ question, answered, onAnswer }: { question: Question; answered: AnswerRecord | null; onAnswer: (o: string) => void }) {
  const options = question.options ?? []
  const correct = answersOf(question)[0]
  const long = options.some((o) => [...o].length > 6)
  return (
    <div className={`grid gap-3 ${long ? 'grid-cols-1' : 'grid-cols-2'}`} role="group">
      {options.map((o) => {
        const isCorrect = answered && o === correct
        const isWrongPick = answered && o === answered.chosen && !answered.correct
        const jp = hasJapanese(o)
        return (
          <button
            key={o}
            type="button"
            disabled={!!answered}
            onClick={() => onAnswer(o)}
            className={[
              'relative flex min-h-16 items-center justify-center rounded-2xl border-2 px-3 py-3 font-bold transition',
              jp ? 'text-3xl' : 'text-2xl',
              !answered && 'border-line bg-surface shadow-[0_3px_0_var(--nq-line)] active:translate-y-[3px] active:shadow-none',
              isCorrect && 'border-ok bg-ok-soft text-ok animate-pop',
              isWrongPick && 'border-bad bg-bad-soft text-bad animate-shake',
              answered && !isCorrect && !isWrongPick && 'border-line bg-surface opacity-50',
            ].filter(Boolean).join(' ')}
          >
            {jp ? <JpText text={o} /> : o}
            {isCorrect && <Check className="absolute right-3 top-3" width={18} height={18} label="✓" />}
            {isWrongPick && <X className="absolute right-3 top-3" width={18} height={18} label="✗" />}
          </button>
        )
      })}
    </div>
  )
}
