import { answersOf, type Question } from '../content/schema'
import { normalizeRomaji } from './romaji'
import { comboBonus, XP_PER_CORRECT } from './scoring'

export interface AnswerRecord {
  question: Question
  chosen: string
  correct: boolean
  xp: number
}

export interface SessionState {
  questions: Question[]
  index: number
  /** null = no hearts (boss tests). */
  lives: number | null
  combo: number
  bestCombo: number
  xp: number
  answers: AnswerRecord[]
  phase: 'question' | 'feedback' | 'finished'
  endReason: 'completed' | 'out_of_lives' | 'timeout' | null
}

export type SessionAction = { type: 'answer'; chosen: string } | { type: 'next' } | { type: 'timeout' } | { type: 'reset'; state: SessionState }

export function createSession(questions: Question[], lives: number | null): SessionState {
  return { questions, index: 0, lives, combo: 0, bestCombo: 0, xp: 0, answers: [], phase: 'question', endReason: null }
}

const squash = (s: string) => s.replace(/[\s　]/g, '')

export function isCorrect(q: Question, chosen: string): boolean {
  const accepted = answersOf(q)
  if (q.type === 'kana_typed') return accepted.map(normalizeRomaji).includes(normalizeRomaji(chosen))
  // Builder answers are joined tiles: ignore spacing differences.
  if (q.type === 'builder') return accepted.map(squash).includes(squash(chosen))
  return accepted.includes(chosen)
}

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'reset':
      return action.state
    case 'answer': {
      if (state.phase !== 'question') return state
      const question = state.questions[state.index]
      const correct = isCorrect(question, action.chosen)
      const combo = correct ? state.combo + 1 : 0
      const xp = correct ? XP_PER_CORRECT + comboBonus(combo) : 0
      return {
        ...state,
        combo,
        bestCombo: Math.max(state.bestCombo, combo),
        xp: state.xp + xp,
        lives: state.lives === null || correct ? state.lives : state.lives - 1,
        answers: [...state.answers, { question, chosen: action.chosen, correct, xp }],
        phase: 'feedback',
      }
    }
    case 'timeout':
      // Time Attack: the clock ran out. An unanswered question on screen is simply not counted.
      return state.phase === 'finished' ? state : { ...state, phase: 'finished', endReason: 'timeout' }
    case 'next': {
      if (state.phase !== 'feedback') return state
      if (state.lives === 0) return { ...state, phase: 'finished', endReason: 'out_of_lives' }
      if (state.index + 1 >= state.questions.length) return { ...state, phase: 'finished', endReason: 'completed' }
      return { ...state, index: state.index + 1, phase: 'question' }
    }
  }
}

export const correctCount = (s: SessionState) => s.answers.filter((a) => a.correct).length
