import { useT } from '../../i18n/useT'
import { Romaji } from '../Romaji'
import { SpeakButton } from '../SpeakButton'
import { ChoiceOptions } from './ChoiceOptions'
import { QuestionLayout } from './KanaChoice'
import { BlankSentence, completedSentence } from './SentenceParts'
import type { QuestionProps } from './types'

/** Particle and grammar questions: fill the blank in a sentence. The meaning is shown to remove ambiguity. */
export function SentenceChoice({ question, answered, onAnswer }: QuestionProps) {
  const { t, pick } = useT()
  return (
    <QuestionLayout
      answered={!!answered}
      instruction={question.type === 'particle' ? t('instrParticle') : t('instrGrammar')}
      prompt={
        <>
          <BlankSentence question={question} answered={answered} className="text-[1.7rem] font-bold" />
          <Romaji text={question.prompt} level={question.level} given={question.promptRomaji} className="text-base text-muted" />
          {question.promptTranslation && <p className="mt-3 text-base text-muted">“{pick(question.promptTranslation)}”</p>}
          {answered && <SpeakButton text={completedSentence(question).replace(/（[^）]*）/g, '')} className="mt-3" />}
        </>
      }
      options={<ChoiceOptions question={question} answered={answered} onAnswer={onAnswer} />}
    />
  )
}
