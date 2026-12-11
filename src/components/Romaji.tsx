import type { LevelId } from '../content/schema'
import { kanaToRomaji } from '../engine/kanaToRomaji'
import { useSettings } from '../hooks/useSettings'

/** Whether romaji is shown for a question of this level: the setting, or automatic (Kana level only). */
export function useShowRomaji(level: LevelId): boolean {
  const { settings } = useSettings()
  return settings.romaji ?? level === 'kana'
}

/**
 * Romaji line under Japanese text. Renders nothing when romaji is off, or when the text has a
 * kanji without furigana (the romaji would be incomplete). `given` is authored romaji, used as is.
 */
export function Romaji({ text, level, given, className = 'text-sm text-muted' }: { text: string; level: LevelId; given?: string; className?: string }) {
  const show = useShowRomaji(level)
  if (!show) return null
  const r = given ?? kanaToRomaji(text)
  return r ? <p lang="ja-Latn" className={className}>{r}</p> : null
}
