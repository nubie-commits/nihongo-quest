import { useT } from '../../i18n/useT'
import { JpText } from '../JpText'
import { SpeakButton } from '../SpeakButton'
import { ChoiceOptions } from './ChoiceOptions'
import { hasJapanese, isWordQuestion, type QuestionProps } from './types'

/** kana → romaji and romaji → kana (single kana and whole words). */
export function KanaChoice({ question, answered, onAnswer }: QuestionProps) {
  const { t, pick } = useT()
  const word = isWordQuestion(question)
  const jpPrompt = hasJapanese(question.prompt)
  const instr = question.type === 'kana_to_romaji' ? t('instrKanaToRomaji') : word ? t('instrRomajiToKanaWord') : t('instrRomajiToKana')
  return (
    <QuestionLayout
      answered={!!answered}
      instruction={instr}
      prompt={
        <>
          <p className={`font-bold leading-tight ${jpPrompt ? (word ? 'text-6xl' : 'text-8xl') : 'text-5xl tracking-wide'}`}>
            {jpPrompt ? <JpText text={question.prompt} /> : question.prompt}
          </p>
          {question.promptTranslation && (!jpPrompt || answered) && (
            <p className="mt-3 text-base text-muted">“{pick(question.promptTranslation)}”</p>
          )}
          {answered && question.audioText && <SpeakButton text={question.audioText} className="mt-4" />}
        </>
      }
      options={<ChoiceOptions question={question} answered={answered} onAnswer={onAnswer} />}
    />
  )
}

/**
 * Instruction on top, prompt in the middle, answers in the thumb zone. Once answered the prompt
 * moves up so it stays visible above the explanation sheet.
 */
export function QuestionLayout({ instruction, prompt, options, answered }: { instruction: string; prompt: React.ReactNode; options: React.ReactNode; answered: boolean }) {
  return (
    <div className="flex flex-1 flex-col">
      <h2 className="text-center text-base font-medium text-muted">{instruction}</h2>
      <div className={`flex flex-1 flex-col items-center text-center ${answered ? 'justify-start pt-3' : 'justify-center py-6'}`}>{prompt}</div>
      <div className="pb-2">{options}</div>
    </div>
  )
}
