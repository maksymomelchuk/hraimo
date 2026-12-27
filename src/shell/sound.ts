import { recall, remember } from './memory'

/** Simple sounds made in the browser. A note may glide from `f` to `to`. */
export interface Note {
  f: number
  to?: number
  at?: number
  len: number
  wave?: OscillatorType
  vol?: number
}
export type SoundName = 'tap' | 'X' | 'O' | 'taken' | 'win' | 'draw' | 'lose'
export type SoundKit = Record<SoundName, readonly Note[]>

const KEY = 'sound'
const MASTER_VOLUME = 0.35
/** A sound that comes later than this no longer belongs to what is on the screen. */
const TOO_LATE_MS = 400

let on = recall(KEY) !== 'off'
export const isSoundOn = () => on
export function setSoundOn(value: boolean) {
  on = value
  remember(KEY, on ? 'on' : 'off')
  if (on) wake()
  else drop()
}

let context: AudioContext | undefined
/** The clock of the context at the last tap. If it stands still, the context is dead, whatever its state says. */
let seen = { clock: -1, at: 0 }

function drop() {
  context?.close().catch(() => {})
  context = undefined
}

/** iPhone lets sound start only inside a tap, and a new context needs a tap of its own. */
function wake() {
  if (!on) return
  try {
    const now = performance.now()
    if (context && now - seen.at > 1000 && context.currentTime === seen.clock) drop()
    if (!context) {
      // "ambient": plays together with the music of the phone and obeys the silent switch.
      const session = (navigator as { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'ambient'
      context = new AudioContext()
      seen.clock = -1
    }
    if (context.currentTime !== seen.clock) seen = { clock: context.currentTime, at: now }
    if (context.state !== 'running') context.resume().catch(() => {})
  } catch {
    context = undefined
  }
}

export function keepSoundAlive() {
  // A slide has no click, and many boards answer to `pointerup`, which comes before it. Not every Safari
  // takes `pointerup` for a touch that may start sound (webkit.org/b/259028); `touchend` and the click follow.
  // Icing asks for its sound when the finger comes down, so that is a chance too. A phone that refuses it
  // leaves a context that waits for the next one.
  for (const touched of ['pointerdown', 'pointerup', 'touchend', 'click']) document.addEventListener(touched, wake, true)
  // After a call or some time in the background iPhone may leave a context that says "running" and is
  // silent (webkit.org/b/263627). A new one with the next tap always works.
  document.addEventListener('visibilitychange', () => document.hidden && drop())
}

export function playSound(notes: readonly Note[]) {
  if (!on || !context) return
  const current = context
  if (current.state === 'running') return schedule(current, notes)
  const asked = performance.now()
  current.resume().then(
    () => performance.now() - asked < TOO_LATE_MS && schedule(current, notes),
    () => {},
  )
}

function schedule(context: AudioContext, notes: readonly Note[]) {
  try {
    const start = context.currentTime + 0.01
    for (const { f, to, at = 0, len, wave = 'sine', vol = 0.5 } of notes) {
      const osc = context.createOscillator()
      const gain = context.createGain()
      const t = start + at
      osc.type = wave
      osc.frequency.setValueAtTime(f, t)
      if (to) osc.frequency.exponentialRampToValueAtTime(to, t + len)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(vol * MASTER_VOLUME, t + 0.012)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
      osc.connect(gain).connect(context.destination)
      osc.start(t)
      osc.stop(t + len + 0.02)
    }
  } catch {
    // A game without this sound is better than no game.
  }
}
