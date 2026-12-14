// Japanese text-to-speech via the Web Speech API.
//
// Android Chrome quirks handled here:
// - getVoices() is often empty at first (or always), even when a Japanese voice is installed.
//   An empty list therefore means "unknown": we still speak with lang ja-JP and let the system pick.
// - Voices can arrive late, so a "no voice" result is not remembered; the next check looks again.
// - An utterance queued in the same tick as cancel() can be dropped silently, so we wait briefly.
const JA = 'ja-JP'
let voice: SpeechSynthesisVoice | null = null
let checking: Promise<boolean> | null = null

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window
const isJapanese = (v: SpeechSynthesisVoice) => v.lang.replace('_', '-').toLowerCase().startsWith('ja')

/** Picks the best Japanese voice. Returns 'yes', 'no' (voices listed, none Japanese) or 'unknown' (none listed). */
function pickVoice(): 'yes' | 'no' | 'unknown' {
  const voices = window.speechSynthesis.getVoices()
  // Prefer a local (offline-capable) voice.
  voice = voices.filter(isJapanese).sort((a, b) => Number(b.localService) - Number(a.localService))[0] ?? null
  if (voice) return 'yes'
  return voices.length ? 'no' : 'unknown'
}

/**
 * Resolves false only when the browser lists voices and none of them is Japanese.
 * Voices load asynchronously on Chrome, so this waits for them (at most 2 s).
 */
export function hasJapaneseVoice(): Promise<boolean> {
  if (!supported()) return Promise.resolve(false)
  if (voice) return Promise.resolve(true)
  if (!checking) {
    checking = new Promise<boolean>((resolve) => {
      if (pickVoice() === 'yes') return resolve(true)
      const done = () => resolve(pickVoice() !== 'no')
      window.speechSynthesis.addEventListener('voiceschanged', done, { once: true })
      setTimeout(done, 2000)
    }).then((ok) => {
      // Do not remember a negative answer: voices may still arrive later.
      if (!voice) checking = null
      return ok
    })
  }
  return checking
}

/**
 * Speaks Japanese text. Returns false when it certainly cannot (no Japanese voice listed).
 * `onError` runs if the system later reports that speaking failed (e.g. voice data missing).
 */
export function speak(text: string, rate = 0.9, onError?: () => void): boolean {
  if (!supported()) return false
  if (!voice && pickVoice() === 'no') return false
  const synth = window.speechSynthesis
  const busy = synth.speaking || synth.pending
  if (busy) synth.cancel()
  if (synth.paused) synth.resume()
  const u = new SpeechSynthesisUtterance(text)
  if (voice) u.voice = voice
  u.lang = JA
  u.rate = rate
  u.onerror = (e) => {
    if (e.error !== 'interrupted' && e.error !== 'canceled') onError?.()
  }
  if (busy) setTimeout(() => synth.speak(u), 60)
  else synth.speak(u)
  return true
}

export function stopSpeaking() {
  if (supported()) window.speechSynthesis.cancel()
}
