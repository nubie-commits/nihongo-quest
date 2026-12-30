import { useT } from '../../i18n/useT'
import { JpText } from '../JpText'
import { Romaji } from '../Romaji'
import { SpeakButton } from '../SpeakButton'
import { ChoiceOptions } from './ChoiceOptions'
import { QuestionLayout } from './KanaChoice'
import { hasJapanese, isReadQuestion, type QuestionProps } from './types'

/**
 * vocab_jp_id and translate: Japanese prompt, choose the meaning.
 * vocab_id_jp: Indonesian/English prompt, choose the Japanese word.
 */
export function MeaningChoice({ question, answered, onAnswer }: QuestionProps) {
  const { t, lang } = useT()
  const jpPrompt = hasJapanese(question.prompt)
  const instr = question.type === 'translate' ? t('instrTranslate') : question.type === 'vocab_id_jp' ? t(question.tags.includes('sentence') ? 'instrSentenceIdJp' : 'instrVocabIdJp') : t('instrVocabJpId')
  const long = [...question.prompt].length > 10
  return (
    <QuestionLayout
      answered={!!answered}
      instruction={instr}
      prompt={
        jpPrompt ? (
          <>
            <p className={`font-bold ${long ? 'text-2xl leading-[2.2]' : 'text-5xl leading-[1.8]'}`}><JpText text={question.prompt} /></p>
            {(answered || !isReadQuestion(question)) && <Romaji text={question.prompt} level={question.level} given={question.promptRomaji} className="mt-1 text-base text-muted" />}
            {(answered || question.type === 'translate') && <SpeakButton text={question.audioText ?? question.prompt} className="mt-3" />}
          </>
        ) : (
          <p className="text-3xl font-bold">“{lang === 'en' && question.promptEn ? question.promptEn : question.prompt}”</p>
        )
      }
      options={<ChoiceOptions question={question} answered={answered} onAnswer={onAnswer} />}
    />
  )
}
