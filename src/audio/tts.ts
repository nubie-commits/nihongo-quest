// Japanese text-to-speech via the Web Speech API.
let voice: SpeechSynthesisVoice | null = null
let checked: Promise<boolean> | null = null

const isJapanese = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase().startsWith('ja')

function pickVoice(): boolean {
  const voices = window.speechSynthesis.getVoices()
  // Prefer a local (offline-capable) voice.
  voice = voices.filter(isJapanese).sort((a, b) => Number(b.localService) - Number(a.localService))[0] ?? null
  return !!voice
}

/** Resolves true when a Japanese voice exists. Voices load asynchronously on Chrome. */
export function hasJapaneseVoice(): Promise<boolean> {
  if (!('speechSynthesis' in window)) return Promise.resolve(false)
  if (!checked) {
    checked = new Promise((resolve) => {
      if (pickVoice()) return resolve(true)
      const done = () => resolve(pickVoice())
      window.speechSynthesis.addEventListener('voiceschanged', done, { once: true })
      setTimeout(done, 2000)
    })
  }
  return checked
}

export function speak(text: string, rate = 0.9): boolean {
  if (!('speechSynthesis' in window) || !voice) return false
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.voice = voice
  u.lang = voice.lang
  u.rate = rate
  window.speechSynthesis.speak(u)
  return true
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
