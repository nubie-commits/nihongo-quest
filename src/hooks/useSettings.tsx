import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'

export interface Settings {
  lang: 'id' | 'en'
  theme: 'light' | 'dark'
  sound: boolean
  vibration: boolean
  furigana: boolean
  /** null = automatic: romaji shown during the Kana level only. */
  romaji: boolean | null
}

const KEY = 'nq-settings'
const defaults = (): Settings => ({
  lang: 'id',
  theme: document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  sound: true,
  vibration: true,
  furigana: true,
  romaji: null,
})

function load(): Settings {
  try {
    return { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }
  } catch {
    return defaults()
  }
}

const Ctx = createContext<{ settings: Settings; update: (patch: Partial<Settings>) => void } | null>(null)

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load)
  const update = useCallback((patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch })), [])

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(settings))
    localStorage.setItem('nq-theme', settings.theme)
    document.documentElement.classList.toggle('dark', settings.theme === 'dark')
    document.documentElement.lang = settings.lang
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', settings.theme === 'dark' ? '#15131C' : '#FFF8F0')
  }, [settings])

  return <Ctx.Provider value={{ settings, update }}>{children}</Ctx.Provider>
}

export function useSettings() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useSettings outside SettingsProvider')
  return c
}
