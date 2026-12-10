import { KanaChoice } from './KanaChoice'
import { KanaTyped } from './KanaTyped'
import { Listening } from './Listening'
import type { QuestionProps } from './types'

/** Maps each question type to its component. New types plug in here. */
export function QuestionRenderer(props: QuestionProps) {
  switch (props.question.type) {
    case 'kana_to_romaji':
    case 'romaji_to_kana':
      return <KanaChoice {...props} />
    case 'kana_typed':
      return <KanaTyped {...props} />
    case 'listening':
      return <Listening {...props} />
    default:
      // Types arriving in Phase 2 render as a plain choice question until their component exists.
      return <KanaChoice {...props} />
  }
}
