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

const MASTER_VOLUME = 0.35
let context: AudioContext | undefined

/** Only ever called from a tap or after one, so nothing plays before the first tap. */
export function playSound(notes: readonly Note[]) {
  context ??= new AudioContext()
  void context.resume()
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
}
