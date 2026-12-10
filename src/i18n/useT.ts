import { useCallback } from 'react'
import type { Bilingual } from '../content/schema'
import { useSettings } from '../hooks/useSettings'
import { en, id, type StringKey } from './strings'

export function useT() {
  const { settings } = useSettings()
  const lang = settings.lang
  const t = useCallback(
    (key: StringKey, vars: Record<string, string | number> = {}) =>
      (lang === 'en' ? en : id)[key].replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)),
    [lang],
  )
  /** Picks the current language from a bilingual content field. */
  const pick = useCallback((b: Bilingual) => (lang === 'en' ? b.en : b.id), [lang])
  return { t, pick, lang }
}
