import { KanaChoice } from './KanaChoice'
import { KanaTyped } from './KanaTyped'
import { KanjiReading } from './KanjiReading'
import { Listening } from './Listening'
import { MeaningChoice } from './MeaningChoice'
import { ReadingPassage } from './ReadingPassage'
import { SentenceBuilder } from './SentenceBuilder'
import { SentenceChoice } from './SentenceChoice'
import type { QuestionProps } from './types'

/** Maps each question type to its component. */
export function QuestionRenderer(props: QuestionProps) {
  switch (props.question.type) {
    case 'kana_to_romaji':
    case 'romaji_to_kana':
      return <KanaChoice {...props} />
    case 'kana_typed':
      return <KanaTyped {...props} />
    case 'listening':
      return <Listening {...props} />
    case 'vocab_jp_id':
    case 'vocab_id_jp':
    case 'translate':
      return <MeaningChoice {...props} />
    case 'particle':
    case 'grammar':
      return <SentenceChoice {...props} />
    case 'kanji_reading':
      return <KanjiReading {...props} />
    case 'builder':
      return <SentenceBuilder {...props} />
    case 'reading':
      return <ReadingPassage {...props} />
  }
}
