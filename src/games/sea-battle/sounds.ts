import type { Note } from '../../shell/sound'

/** A boat is put down. */
export const PUT: Note[] = [{ f: 330, to: 220, len: 0.08, wave: 'triangle', vol: 0.5 }]
/** All boats are mixed. */
export const MIX: Note[] = [0, 0.07, 0.14].map((at, i) => ({ f: 360 + i * 60, to: 240 + i * 40, at, len: 0.07, wave: 'triangle', vol: 0.4 }))
/** The cherry lies on a boat. */
export const BERRY: Note[] = [{ f: 520, to: 700, len: 0.1, wave: 'triangle', vol: 0.7 }, { f: 880, at: 0.09, len: 0.18, wave: 'triangle', vol: 0.4 }]
/** Only jelly. */
export const SPLASH: Note[] = [{ f: 420, to: 150, len: 0.16, vol: 0.7 }, { f: 620, to: 300, at: 0.12, len: 0.1, vol: 0.3 }]
/** A whole boat. */
export const BOAT: Note[] = [659, 784, 1047].map((f, i) => ({ f, at: i * 0.09, len: 0.24, wave: 'triangle', vol: 0.45 }))
