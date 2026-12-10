import { answersOf, type Question } from '../../content/schema'
import type { AnswerRecord } from '../../engine/quizSession'
import { JpText } from '../JpText'

/** Renders a sentence whose ＿ marks a blank; after answering the blank shows the chosen answer. */
export function BlankSentence({ question, answered, className = '' }: { question: Question; answered: AnswerRecord | null; className?: string }) {
  const parts = question.prompt.split(/＿+/)
  const fill = answered ? (answered.correct ? answered.chosen : answersOf(question)[0]) : null
  return (
    <p className={`leading-[2.4] ${className}`}>
      {parts.map((p, i) => (
        <span key={i}>
          <JpText text={p} />
          {i < parts.length - 1 && (
            <span
              className={[
                'mx-1 inline-block min-w-[2.5em] rounded-lg border-b-4 px-1.5 text-center align-baseline',
                fill ? (answered?.correct ? 'border-ok bg-ok-soft text-ok' : 'border-ok bg-ok-soft text-ok') : 'border-brand bg-brand-soft',
              ].join(' ')}
            >
              {fill ? <JpText text={fill} /> : ' '}
            </span>
          )}
        </span>
      ))}
    </p>
  )
}

/** The sentence with the correct answer filled in (for TTS and the explanation panel). */
export const completedSentence = (q: Question) => q.prompt.replace(/＿+/, answersOf(q)[0])
