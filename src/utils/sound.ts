export type Cue = "tick" | "press" | "added" | "valid" | "error"
type Note = readonly [frequency: number, delay: number, duration: number]
const notes: Record<Cue, readonly Note[]> = {
  tick: [[1120, 0, .025]],
  press: [[350, 0, .055], [540, .025, .065]],
  added: [[523, 0, .08], [784, .07, .12]],
  valid: [[392, 0, .15], [494, .022, .16], [587, .044, .18]],
  error: [[185, 0, .11], [147, .08, .12]],
}

export const soundKey = "aperture.sound.v1"
let context: AudioContext | undefined
let enabled = false
let lastTick = -Infinity

export function readSoundPreference() {
  try { return localStorage.getItem(soundKey) === "on" } catch { return false }
}

export function setSoundEnabled(next: boolean, save = false) {
  enabled = next
  if (save) {
    try { localStorage.setItem(soundKey, next ? "on" : "off") } catch { /* Session preference still works. */ }
  }
}

// Call only from a user gesture. Hover must never unlock or resume audio.
export function unlockSound() {
  if (!enabled || typeof AudioContext === "undefined") return
  try {
    context ??= new AudioContext()
    if (context.state === "suspended") void context.resume().catch(() => {})
  } catch { /* Audio is optional on devices without an output. */ }
}

export function playSound(cue: Cue) {
  if (!enabled || !context || context.state !== "running") return
  const now = context.currentTime
  if (cue === "tick") {
    if (now - lastTick < .12) return
    lastTick = now
  }
  for (const [frequency, delay, duration] of notes[cue]) {
    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    const start = now + delay
    oscillator.type = cue === "press" ? "triangle" : "sine"
    oscillator.frequency.value = frequency
    envelope.gain.setValueAtTime(.0001, start)
    envelope.gain.exponentialRampToValueAtTime(cue === "tick" ? .009 : .028, start + .008)
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration)
    oscillator.connect(envelope).connect(context.destination)
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
    oscillator.start(start)
    oscillator.stop(start + duration + .005)
  }
}
