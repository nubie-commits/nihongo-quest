// Short generated sounds (no audio files) and Android vibration for answer feedback.
let ctx: AudioContext | null = null

function tone(freq: number, start: number, duration: number, type: OscillatorType, gain = 0.12) {
  if (!ctx) return
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  const t0 = ctx.currentTime + start
  g.gain.setValueAtTime(0, t0)
  g.gain.linearRampToValueAtTime(gain, t0 + 0.01)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(g).connect(ctx.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AC) return false
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return true
}

export function answerFeedback(correct: boolean, opts: { sound: boolean; vibration: boolean }) {
  if (opts.sound && ensureCtx()) {
    if (correct) {
      tone(784, 0, 0.12, 'sine')
      tone(1175, 0.09, 0.18, 'sine')
    } else {
      tone(196, 0, 0.22, 'triangle', 0.16)
    }
  }
  if (opts.vibration && 'vibrate' in navigator) navigator.vibrate(correct ? 25 : [60, 50, 60])
}

export function fanfare(opts: { sound: boolean }) {
  if (!opts.sound || !ensureCtx()) return
  ;[523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.25, 'sine', 0.1))
}
