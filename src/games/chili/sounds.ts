import type { Note } from '../../shell/sound'

const TRIANGLE = { wave: 'triangle' } as const
/** Many short rough notes make a noise: crumbs, fire. The numbers only have to look random. */
const noise = (count: number, from: number, to: number, seconds: number, vol: number, len: number): Note[] =>
  Array.from({ length: count }, (_, i) => {
    const f = from + (((i * 137) % 89) / 89) * (to - from)
    return { f, to: f * 0.55, at: (i / count) * seconds, len, wave: 'sawtooth', vol }
  })
const later = (notes: Note[], by: number): Note[] => notes.map((n) => ({ ...n, at: (n.at ?? 0) + by }))

export const LIFT: Note[] = [{ f: 260, to: 520, len: 0.22, ...TRIANGLE, vol: 0.45 }]
/** A heart that beats before the bite. */
export const HEART: Note[] = [{ f: 92, to: 58, len: 0.13, vol: 1 }, { f: 82, to: 52, at: 0.17, len: 0.14, vol: 0.8 }]
export const CRUNCH: Note[] = [...noise(9, 500, 1900, 0.13, 0.16, 0.035), { f: 190, to: 90, len: 0.1, ...TRIANGLE, vol: 0.9 }, ...later(noise(6, 400, 1300, 0.09, 0.1, 0.03), 0.2)]
export const CHERRY: Note[] = [{ f: 880, len: 0.12, ...TRIANGLE, vol: 0.45 }, { f: 1319, at: 0.08, len: 0.22, ...TRIANGLE, vol: 0.4 }]
/** Oh-oh. */
export const OH: Note[] = [{ f: 392, to: 330, len: 0.2, ...TRIANGLE, vol: 0.7 }, { f: 262, to: 185, at: 0.27, len: 0.36, ...TRIANGLE, vol: 0.7 }]
export const FIRE: Note[] = [{ f: 240, to: 980, len: 0.32, ...TRIANGLE, vol: 0.5 }, ...later(noise(46, 70, 420, 1.25, 0.2, 0.09), 0.24), { f: 700, to: 180, at: 1.6, len: 0.5, vol: 0.25 }]
export const TRAY: Note[] = [{ f: 150, to: 260, len: 0.24, ...TRIANGLE, vol: 0.5 }, { f: 220, to: 130, at: 0.36, len: 0.12, ...TRIANGLE, vol: 0.8 }]
/** One tick for every cherry that drops into the jar, a little higher each time, then the lid. */
export const intoJar = (cherries: number): Note[] => [
  ...Array.from({ length: cherries }, (_, i): Note => ({ f: 660 * 1.09 ** i, at: 0.38 + i * 0.09, len: 0.1, ...TRIANGLE, vol: 0.5 })),
  { f: 420, to: 250, at: 0.5 + cherries * 0.09, len: 0.12, ...TRIANGLE, vol: 0.8 },
]
