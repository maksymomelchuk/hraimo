import type { Note } from '../../shell/sound'
import { ROOM } from './rules.ts'

/** Glass rings with overtones that do not fit together, and only for a moment. */
const glass = (f: number, at: number, vol: number, len: number): Note[] => [
  { f, at, len, vol },
  { f: f * 2.76, at, len: len * 0.5, vol: vol * 0.45 },
  { f: f * 5.4, at, len: len * 0.22, vol: vol * 0.22 },
]

/** Sweets leave the jar: a soft pull for each and a breath of glass. */
export const lift = (count: number): Note[] => [
  ...Array.from({ length: count }, (_, i): Note => ({ f: 340 + i * 60, to: 610 + i * 90, at: i * 0.045, len: 0.09, wave: 'triangle', vol: 0.42 - i * 0.08 })),
  ...glass(1870, 0.05 + (count - 1) * 0.045, 0.07, 0.16),
]
export const PUT_BACK: Note[] = [{ f: 480, to: 300, at: 0.05, len: 0.08, wave: 'triangle', vol: 0.4 }, ...glass(1480, 0.12, 0.08, 0.16)]

/** It lands: the fuller the jar, the higher the glass, as with real ones, so a few in a row are a little melody. `count` sweets are in it now. */
const HEIGHTS = [1175, 1319, 1480, 1760]
export const drop = (count: number, at: number): Note[] => [
  { f: 250 + count * 22, to: 120 + count * 12, at, len: 0.09, wave: 'triangle', vol: 0.75 },
  ...glass(HEIGHTS[Math.min(count, ROOM) - 1]!, at + 0.005, 0.24, 0.38),
]
/** The lid sits down, turns a little and the full jar rings. */
export const lid = (at: number): Note[] => [
  { f: 190, to: 95, at, len: 0.1, wave: 'triangle', vol: 0.9 },
  ...glass(988, at + 0.01, 0.2, 0.3),
  ...glass(1319, at + 0.13, 0.2, 0.4),
  ...glass(1976, at + 0.24, 0.24, 0.7),
]
export const NOT_HERE: Note[] = [{ f: 230, len: 0.07, wave: 'triangle', vol: 0.55 }, ...glass(830, 0, 0.09, 0.12), { f: 205, at: 0.11, len: 0.09, wave: 'triangle', vol: 0.55 }]
export const STEP_BACK: Note[] = [{ f: 560, to: 350, len: 0.12, wave: 'triangle', vol: 0.45 }]
export const RESTART: Note[] = [0, 0.07, 0.14].flatMap((at, i) => glass(1760 - i * 260, at, 0.13, 0.22))
export const HINT: Note[] = [...glass(1568, 0, 0.16, 0.3), ...glass(2093, 0.11, 0.16, 0.45)]
export const STUCK: Note[] = [{ f: 440, to: 392, len: 0.2, wave: 'triangle', vol: 0.4 }, { f: 330, at: 0.2, len: 0.32, wave: 'triangle', vol: 0.4 }]
