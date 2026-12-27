import type { Note } from '../../shell/sound'

const TRIANGLE = { wave: 'triangle' } as const

/** Two lids come down on their plates. */
export const LIDS: Note[] = [{ f: 330, to: 190, len: 0.12, ...TRIANGLE, vol: 0.55 }, { f: 1180, at: 0.02, len: 0.1, vol: 0.12 }]
/** And up again: go! */
export const GO: Note[] = [{ f: 392, to: 784, len: 0.16, ...TRIANGLE, vol: 0.55 }, { f: 988, at: 0.1, len: 0.14, ...TRIANGLE, vol: 0.35 }]
/** Cream: splat. */
export const SPLAT: Note[] = [
  { f: 420, to: 70, len: 0.16, ...TRIANGLE, vol: 0.9 },
  { f: 760, to: 160, at: 0.02, len: 0.08, wave: 'sawtooth', vol: 0.14 },
  { f: 150, to: 330, at: 0.17, len: 0.12, vol: 0.5 },
]
/** Every player has their own chord. */
export const FOUND = {
  X: [{ f: 659, len: 0.14, ...TRIANGLE, vol: 0.5 }, { f: 880, at: 0.09, len: 0.14, ...TRIANGLE, vol: 0.5 }, { f: 1319, at: 0.18, len: 0.3, ...TRIANGLE, vol: 0.45 }],
  O: [{ f: 523, len: 0.14, ...TRIANGLE, vol: 0.5 }, { f: 698, at: 0.09, len: 0.14, ...TRIANGLE, vol: 0.5 }, { f: 1047, at: 0.18, len: 0.3, ...TRIANGLE, vol: 0.45 }],
} satisfies Record<'X' | 'O', Note[]>
