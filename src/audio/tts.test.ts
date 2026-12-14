import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

interface FakeVoice { lang: string; name: string; localService: boolean }
interface FakeUtterance { text: string; lang: string; rate: number; voice: FakeVoice | null; onerror: ((e: { error: string }) => void) | null }

/** Minimal stand-in for the browser's speechSynthesis. */
function installFakeSpeech(voices: FakeVoice[]) {
  const spoken: FakeUtterance[] = []
  const listeners: (() => void)[] = []
  const synth = {
    voices,
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => synth.voices,
    speak: (u: FakeUtterance) => { spoken.push(u) },
    cancel: vi.fn(),
    resume: vi.fn(),
    addEventListener: (_: string, fn: () => void) => { listeners.push(fn) },
  }
  class Utterance implements FakeUtterance {
    lang = ''
    rate = 1
    voice: FakeVoice | null = null
    onerror: FakeUtterance['onerror'] = null
    constructor(public text: string) {}
  }
  vi.stubGlobal('window', { speechSynthesis: synth })
  vi.stubGlobal('SpeechSynthesisUtterance', Utterance)
  return { synth, spoken, fireVoicesChanged: () => listeners.splice(0).forEach((f) => f()) }
}

const JA: FakeVoice = { lang: 'ja_JP', name: 'Japanese', localService: true }
const EN: FakeVoice = { lang: 'en-US', name: 'English', localService: true }

beforeEach(() => {
  vi.resetModules()
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('speak', () => {
  it('works without an earlier voice check (dictionary pages)', async () => {
    const { spoken } = installFakeSpeech([EN, JA])
    const { speak } = await import('./tts')
    expect(speak('ねこ')).toBe(true)
    vi.runAllTimers()
    expect(spoken).toHaveLength(1)
    expect(spoken[0].voice).toBe(JA)
    expect(spoken[0].lang).toBe('ja-JP')
  })

  it('still speaks in Japanese when the browser lists no voices yet (Android)', async () => {
    const { spoken } = installFakeSpeech([])
    const { speak } = await import('./tts')
    expect(speak('ねこ')).toBe(true)
    vi.runAllTimers()
    expect(spoken[0].lang).toBe('ja-JP')
    expect(spoken[0].voice).toBeNull()
  })

  it('refuses when voices are listed and none is Japanese', async () => {
    const { spoken } = installFakeSpeech([EN])
    const { speak } = await import('./tts')
    expect(speak('ねこ')).toBe(false)
    vi.runAllTimers()
    expect(spoken).toHaveLength(0)
  })

  it('waits a moment after cancelling speech that is still playing', async () => {
    const { synth, spoken } = installFakeSpeech([JA])
    const { speak } = await import('./tts')
    synth.speaking = true
    speak('いぬ')
    expect(synth.cancel).toHaveBeenCalled()
    expect(spoken).toHaveLength(0)
    vi.runAllTimers()
    expect(spoken).toHaveLength(1)
  })

  it('reports a failed utterance, but not one that was interrupted', async () => {
    const { spoken } = installFakeSpeech([JA])
    const { speak } = await import('./tts')
    const onError = vi.fn()
    speak('いぬ', 0.9, onError)
    vi.runAllTimers()
    spoken[0].onerror?.({ error: 'interrupted' })
    expect(onError).not.toHaveBeenCalled()
    spoken[0].onerror?.({ error: 'language-unavailable' })
    expect(onError).toHaveBeenCalledOnce()
  })
})

describe('hasJapaneseVoice', () => {
  it('checks again later instead of remembering "no voice" for the whole session', async () => {
    const { synth, fireVoicesChanged } = installFakeSpeech([EN])
    const { hasJapaneseVoice } = await import('./tts')
    const first = hasJapaneseVoice()
    fireVoicesChanged()
    expect(await first).toBe(false)
    synth.voices = [EN, JA]
    expect(await hasJapaneseVoice()).toBe(true)
  })

  it('treats an empty voice list as "maybe" (true), since Android often lists none', async () => {
    installFakeSpeech([])
    const { hasJapaneseVoice } = await import('./tts')
    const p = hasJapaneseVoice()
    vi.advanceTimersByTime(2000)
    expect(await p).toBe(true)
  })
})
