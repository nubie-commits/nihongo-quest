import { useMemo, useState } from 'react'
import { answersOf } from '../../content/schema'
import { shuffle } from '../../engine/random'
import { useT } from '../../i18n/useT'
import { Check, X } from '../Icons'
import { JpText } from '../JpText'
import { SpeakButton } from '../SpeakButton'
import { QuestionLayout } from './KanaChoice'
import type { QuestionProps } from './types'

/** Tap word tiles to build the sentence; tap a placed tile to send it back. */
export function SentenceBuilder({ question, answered, onAnswer }: QuestionProps) {
  const { t, lang } = useT()
  const tiles = question.tiles ?? []
  // Shuffle once per question, never leaving the tiles already in the right order.
  const order = useMemo(() => {
    const idx = tiles.map((_, i) => i)
    let s = shuffle(idx)
    for (let n = 0; n < 5 && tiles.length > 1 && s.every((v, i) => v === i); n++) s = shuffle(idx)
    return s
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id])
  const [picked, setPicked] = useState<number[]>([])
  const resetKey = question.id
  const [seenKey, setSeenKey] = useState(resetKey)
  if (seenKey !== resetKey) {
    setSeenKey(resetKey)
    setPicked([])
  }

  const built = picked.map((i) => tiles[i]).join('')
  const done = picked.length === tiles.length
  const tile = (i: number, placed: boolean) => (
    <button
      key={i}
      type="button"
      disabled={!!answered}
      onClick={() => setPicked((p) => (placed ? p.filter((x) => x !== i) : [...p, i]))}
      className="min-h-12 rounded-xl border-2 border-line bg-surface px-3 py-1.5 text-xl font-bold shadow-[0_3px_0_var(--nq-line)] transition active:translate-y-[2px] active:shadow-none disabled:shadow-none"
    >
      <JpText text={tiles[i]} />
    </button>
  )

  return (
    <QuestionLayout
      answered={!!answered}
      instruction={t('instrBuilder')}
      prompt={
        <>
          <p className="text-2xl font-bold">“{lang === 'en' && question.promptEn ? question.promptEn : question.prompt}”</p>
          {answered && <SpeakButton text={answersOf(question)[0]} className="mt-3" />}
        </>
      }
      options={
        <div className="flex flex-col gap-4">
          <div
            aria-live="polite"
            className={[
              'relative flex min-h-20 flex-wrap content-start items-start gap-2 rounded-2xl border-2 border-dashed p-3',
              !answered && 'border-line',
              answered?.correct && 'border-ok bg-ok-soft',
              answered && !answered.correct && 'border-bad bg-bad-soft animate-shake',
            ].filter(Boolean).join(' ')}
          >
            {picked.length === 0 && <span className="self-center text-sm text-muted">{t('builderEmpty')}</span>}
            {picked.map((i) => tile(i, true))}
            {answered && (answered.correct
              ? <Check className="absolute right-3 top-3 text-ok" label="✓" />
              : <X className="absolute right-3 top-3 text-bad" label="✗" />)}
          </div>
          <div className="flex min-h-12 flex-wrap justify-center gap-2">{order.filter((i) => !picked.includes(i)).map((i) => tile(i, false))}</div>
          {!answered && (
            <button type="button" disabled={!done} onClick={() => onAnswer(built)}
              className="h-14 rounded-2xl bg-brand text-lg font-bold text-white shadow-[0_4px_0_var(--nq-brand-strong)] transition active:translate-y-[3px] active:shadow-none disabled:opacity-40 disabled:shadow-none">
              {t('check')}
            </button>
          )}
        </div>
      }
    />
  )
}
