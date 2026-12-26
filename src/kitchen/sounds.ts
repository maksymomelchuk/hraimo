import type { SoundKit } from '../shell/sound'

/** Wood, dough and the bell of the oven. A piece sounds when it touches the tray. */
export const SOUNDS: SoundKit = {
  tap: [{ f: 520, to: 390, len: 0.06, wave: 'triangle', vol: 0.6 }],
  X: [{ f: 300, to: 170, at: 0.09, len: 0.11, wave: 'triangle', vol: 0.9 }],
  O: [{ f: 420, to: 240, at: 0.09, len: 0.12, wave: 'triangle', vol: 0.9 }],
  taken: [{ f: 230, len: 0.06, wave: 'triangle', vol: 0.7 }, { f: 210, at: 0.1, len: 0.08, wave: 'triangle', vol: 0.7 }],
  win: [{ f: 1760, len: 0.7, vol: 0.4 }, { f: 2640, len: 0.4, vol: 0.14 }, ...[659, 784, 988, 1319].map((f, i) => ({ f, at: 0.18 + i * 0.11, len: 0.3, wave: 'triangle' as const, vol: 0.45 }))],
  draw: [{ f: 1760, len: 0.6, vol: 0.35 }, { f: 784, at: 0.18, len: 0.3, wave: 'triangle', vol: 0.45 }],
  lose: [{ f: 1760, len: 0.6, vol: 0.35 }, { f: 659, at: 0.18, len: 0.22, wave: 'triangle' }, { f: 587, at: 0.38, len: 0.3, wave: 'triangle' }],
}
