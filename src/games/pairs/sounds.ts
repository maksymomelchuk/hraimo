import type { Note } from '../../shell/sound'

/** A parcel opens. */
export const PAPER: Note[] = [0, 0.045, 0.1, 0.13].map((at, i) => ({ f: 1500 + i * 420, to: 700 + i * 300, at, len: 0.04, wave: 'sawtooth', vol: 0.09 }))
/** Two parcels close. */
export const SHUT: Note[] = [{ f: 330, to: 220, len: 0.08, wave: 'triangle', vol: 0.5 }]
/** A pair is found. */
export const PAIR: Note[] = [{ f: 784, len: 0.16, wave: 'triangle', vol: 0.45 }, { f: 1175, at: 0.1, len: 0.28, wave: 'triangle', vol: 0.45 }]
