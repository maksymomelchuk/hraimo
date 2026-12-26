import type { Note } from '../../shell/sound'

/** The first drop leaves the bag. */
export const SQUEEZE: Note[] = [{ f: 190, to: 330, len: 0.09, wave: 'sine', vol: 0.4 }]
/** Another bag is taken. */
export const BAG: Note[] = [{ f: 440, to: 620, len: 0.06, wave: 'triangle', vol: 0.4 }]
/** A line goes back into the bag. */
export const BACK: Note[] = [{ f: 420, to: 210, len: 0.1, wave: 'sine', vol: 0.5 }]
/** The paper with the word opens or closes. */
export const PAPER: Note[] = [0, 0.045, 0.1, 0.13].map((at, i) => ({ f: 1500 + i * 420, to: 700 + i * 300, at, len: 0.04, wave: 'sawtooth', vol: 0.09 }))
/** The kitchen clock, once and softly. */
export const TIME: Note[] = [{ f: 1480, len: 0.5, vol: 0.35 }, { f: 1480, at: 0.28, len: 0.6, vol: 0.28 }]
/** Not this one. */
export const NO: Note[] = [{ f: 260, len: 0.07, wave: 'triangle', vol: 0.6 }, { f: 220, at: 0.11, len: 0.1, wave: 'triangle', vol: 0.6 }]
/** Guessed: on top of the bell that rings at every end. */
export const GUESSED: Note[] = [659, 784, 988, 1319].map((f, i) => ({ f, at: i * 0.09, len: 0.28, wave: 'triangle', vol: 0.45 }))
