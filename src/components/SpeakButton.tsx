import { useState } from 'react'
import { speak } from '../audio/tts'
import { useT } from '../i18n/useT'
import { speechJp } from './JpText'
import { Turtle, Volume } from './Icons'

/** 🔊 button for Japanese text. Shows a short notice when no Japanese voice is installed. */
export function SpeakButton({ text, slow, size = 'md', className = '' }: { text: string; slow?: boolean; size?: 'md' | 'lg'; className?: string }) {
  const { t } = useT()
  const [missing, setMissing] = useState(false)
  const dim = size === 'lg' ? 'h-16 w-16' : 'h-11 w-11'
  const play = (rate: number) => {
    setMissing(false)
    if (!speak(speechJp(text), rate, () => setMissing(true))) setMissing(true)
  }
  return (
    <span className={`inline-flex flex-col items-center gap-2 ${className}`}>
      <span className="inline-flex gap-2">
        <button type="button" onClick={() => play(0.9)} aria-label={t('play')}
          className={`${dim} inline-flex items-center justify-center rounded-full bg-brand-soft text-brand-strong transition active:scale-95`}>
          <Volume width={size === 'lg' ? 30 : 22} height={size === 'lg' ? 30 : 22} />
        </button>
        {slow && (
          <button type="button" onClick={() => play(0.55)} aria-label={t('playSlow')}
            className={`${dim} inline-flex items-center justify-center rounded-full bg-surface-2 text-muted transition active:scale-95`}>
            <Turtle width={size === 'lg' ? 28 : 20} height={size === 'lg' ? 28 : 20} />
          </button>
        )}
      </span>
      {missing && <span role="status" className="max-w-xs text-center text-xs text-muted">{t('noVoice')}</span>}
    </span>
  )
}
