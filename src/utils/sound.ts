export type Cue = "tick" | "press" | "added" | "valid" | "error" | "portal" | "hydraulic" | "chamber" | "teleport" | "launch" | "radar"
type Note = readonly [frequency: number, delay: number, duration: number]
const notes: Record<Cue, readonly Note[]> = {
  launch: [[85,0,.67],[158,.18,.47],[292,.31,.36]],
  radar: [[1096,0,.06],[1595,.046,.08]],
  portal: [[169,0,.37],[480,.035,.29]],
  hydraulic: [[82,0,.24],[225,.08,.16]],
  chamber: [[70,0,.42],[106,.015,.38]],
  teleport: [[330,0,.15],[798,.045,.22]],
  tick: [[1120, 0, .025]],
  press: [[350, 0, .055], [540, .025, .065]],
  added: [[523, 0, .08], [784, .07, .12]],
  valid: [[392, 0, .15], [494, .022, .16], [587, .044, .18]],
  error: [[185, 0, .11], [147, .08, .12]],
}

export const soundKey = "aperture.sound.v1"
let context: AudioContext | undefined
let enabled = false
let noise: AudioBuffer | undefined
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
  if (["portal","hydraulic","chamber","teleport","launch"].includes(cue)) playNoise(context,now,cue)
  for (const [frequency, delay, duration] of notes[cue]) {
    const oscillator = context.createOscillator()
    const envelope = context.createGain()
    const start = now + delay
    oscillator.type = cue === "press" ? "triangle" : "sine"
    oscillator.frequency.value = frequency
    if (cue === "portal" || cue === "hydraulic" || cue === "teleport") {
      oscillator.frequency.setValueAtTime?.(frequency,start)
      oscillator.frequency.exponentialRampToValueAtTime?.(frequency*(cue==="hydraulic" ? .42 : 2.3), start+duration)
    }
    envelope.gain.setValueAtTime(.0001, start)
    envelope.gain.exponentialRampToValueAtTime(cue === "tick" ? .009 : .028, start + .008)
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration)
    oscillator.connect(envelope).connect(context.destination)
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect() }
    oscillator.start(start)
    oscillator.stop(start + duration + .005)
  }
}

function playNoise(audio: AudioContext, start: number, cue: Cue) {
  if (typeof audio.createBuffer !== "function" || typeof audio.createBiquadFilter !== "function" || typeof audio.createBufferSource !== "function") return
  if (!noise) {
    noise=audio.createBuffer(1,Math.ceil(audio.sampleRate*.8),audio.sampleRate)
    const samples=noise.getChannelData(0)
    for (let i=0;i<samples.length;i++) samples[i]=Math.random()*2-1
  }
  const source=audio.createBufferSource(), filter=audio.createBiquadFilter(), volume=audio.createGain()
  const duration=cue==="launch" ? .73 : .31
  source.buffer=noise;filter.type="bandpass";filter.Q.value=.8
  filter.frequency.setValueAtTime(cue==="launch" ? 115 : 740,start)
  filter.frequency.exponentialRampToValueAtTime(cue==="hydraulic" ? 124 : 1250,start+duration)
  volume.gain.setValueAtTime(.0001,start)
  volume.gain.exponentialRampToValueAtTime(.036,start+.065)
  volume.gain.exponentialRampToValueAtTime(.0001,start+duration)
  source.connect(filter).connect(volume).connect(audio.destination)
  source.onended=()=>{source.disconnect();filter.disconnect();volume.disconnect()}
  source.start(start);source.stop(start+duration)
}
