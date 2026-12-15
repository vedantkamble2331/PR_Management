// Door scanner feedback: a short tone + vibration on each result.

let ctx: AudioContext | null = null
function audio(): AudioContext | null {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
    return ctx
  } catch {
    return null
  }
}

function beep(freq: number, durationMs: number, type: OscillatorType = 'sine') {
  const a = audio()
  if (!a) return
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.0001, a.currentTime)
  gain.gain.exponentialRampToValueAtTime(0.25, a.currentTime + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + durationMs / 1000)
  osc.connect(gain)
  gain.connect(a.destination)
  osc.start()
  osc.stop(a.currentTime + durationMs / 1000)
}

function vibrate(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* not supported */
  }
}

/** Rising two-note chime + short buzz — admit. */
export function feedbackSuccess() {
  beep(660, 90)
  setTimeout(() => beep(990, 140), 90)
  vibrate(60)
}

/** Low double buzz — reject / do not admit. */
export function feedbackReject() {
  beep(200, 250, 'square')
  vibrate([90, 60, 90])
}

/** Neutral blip — already in / needs attention. */
export function feedbackWarn() {
  beep(440, 160, 'triangle')
  vibrate(40)
}
