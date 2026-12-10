import { useT } from '../../i18n/useT'
import { JpText } from '../JpText'
import { SpeakButton } from '../SpeakButton'
import { ChoiceOptions } from './ChoiceOptions'
import { QuestionLayout } from './KanaChoice'
import type { QuestionProps } from './types'

/** JLPT 漢字読み style: choose the reading of the underlined word. Its furigana is never shown. */
export function KanjiReading({ question, answered, onAnswer }: QuestionProps) {
  const { t, pick } = useT()
  return (
    <QuestionLayout
      answered={!!answered}
      instruction={t('instrKanji')}
      prompt={
        <>
          <p className="text-[1.7rem] font-bold leading-[2.4]"><JpText text={question.prompt} underline={question.target} /></p>
          {answered && question.promptTranslation && <p className="mt-2 text-base text-muted">“{pick(question.promptTranslation)}”</p>}
          {answered && question.audioText && <SpeakButton text={question.audioText} className="mt-3" />}
        </>
      }
      options={<ChoiceOptions question={question} answered={answered} onAnswer={onAnswer} />}
    />
  )
}
