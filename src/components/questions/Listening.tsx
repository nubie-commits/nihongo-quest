import { useEffect } from 'react'
import { speak } from '../../audio/tts'
import { useT } from '../../i18n/useT'
import { JpText, speechJp } from '../JpText'
import { SpeakButton } from '../SpeakButton'
import { ChoiceOptions } from './ChoiceOptions'
import { QuestionLayout } from './KanaChoice'
import type { QuestionProps } from './types'

/** Plays TTS audio; the learner picks what was said. The text is revealed after answering. */
export function Listening({ question, answered, onAnswer }: QuestionProps) {
  const { t, pick } = useT()
  const audio = question.audioText ?? question.prompt
  useEffect(() => {
    const id = setTimeout(() => speak(speechJp(audio)), 250)
    return () => clearTimeout(id)
  }, [question.id, audio])
  return (
    <QuestionLayout
      answered={!!answered}
      instruction={t('instrListening')}
      prompt={
        <>
          <SpeakButton text={audio} slow size="lg" />
          {answered && (
            <p className="mt-5 animate-pop text-5xl font-bold"><JpText text={question.prompt} /></p>
          )}
          {answered && question.promptTranslation && <p className="mt-2 text-muted">“{pick(question.promptTranslation)}”</p>}
        </>
      }
      options={<ChoiceOptions question={question} answered={answered} onAnswer={onAnswer} />}
    />
  )
}
