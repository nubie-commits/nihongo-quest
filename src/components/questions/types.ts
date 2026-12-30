import type { Question } from '../../content/schema'
import type { AnswerRecord } from '../../engine/quizSession'

export interface QuestionProps {
  question: Question
  /** Set once the learner has answered: the component shows the result and locks input. */
  answered: AnswerRecord | null
  onAnswer: (chosen: string) => void
}

export const hasJapanese = (s: string) => /[぀-ヿ㐀-鿿]/.test(s)
/** Kana reading practice: the romaji stays hidden until the learner has answered. */
export const isReadQuestion = (q: Question) => q.tags.includes('read')
export const isWordQuestion = (q: Question) => q.tags.includes('word')
