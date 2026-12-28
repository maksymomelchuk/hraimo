import type { Note } from '../../shell/sound'
import { type Blast, GATHERS_MS, type Step } from './rules.ts'
import { beatMs } from './stage.ts'

/** Five notes that always sound well together: each link of a chain is a step higher. */
const SCALE = [392, 440, 523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760, 2093]
const high = (i: number) => SCALE[Math.min(i, SCALE.length - 1)]!

/** Something soft bursts: a small plop below, a bell above. */
const plop = (i: number, at: number, vol: number): Note[] => [
  { f: high(i) * 0.42, to: high(i) * 0.95, at, len: 0.075, wave: 'triangle', vol: 0.75 * vol },
  { f: high(i), at: at + 0.035, len: 0.26, vol: 0.42 * vol },
  { f: high(i) * 2, at: at + 0.035, len: 0.12, vol: 0.12 * vol },
]
/** From below, felt more than heard. */
const thump = (at: number, vol: number, len = 0.32): Note[] => [{ f: 150, to: 44, at, len, wave: 'triangle', vol }, { f: 88, to: 38, at, len: len * 1.2, vol: vol * 0.8 }]
const rattle = (at: number, count: number): Note[] => Array.from({ length: count }, (_, i) => ({ f: i % 2 ? 190 : 235, to: 130, at: at + i * 0.045, len: 0.05, wave: 'triangle', vol: 0.42 }))
const run = (from: number, count: number, at: number, every: number, vol = 0.3): Note[] => Array.from({ length: count }, (_, i) => ({ f: high(from + i), at: at + i * every, len: 0.2, vol }))

const blastNotes = ({ what, at }: Blast, count: number): Note[] => {
  const t = at / 1000
  const gathers = GATHERS_MS[what]
  if (gathers) return [{ f: 130, to: 620, at: t - gathers / 1000, len: gathers / 1000, wave: 'triangle', vol: 0.42 }, ...bigNotes(what, t)]
  if (what === 'pin-row' || what === 'pin-col') return [...thump(t, 0.5, 0.2), ...rattle(t, 6)]
  if (what === 'bee') return Array.from({ length: 5 }, (_, i) => ({ f: 300 + (i % 2) * 45, to: 340 + (i % 2) * 60, at: t + i * 0.075, len: 0.08, wave: 'triangle' as const, vol: 0.4 }))
  if (what === 'pot') return [{ f: 220, to: 520, at: t, len: 0.09, wave: 'triangle', vol: 0.5 }, ...thump(t + 0.05, 0.95)]
  if (what === 'ring') return run(2, Math.min(count, 11), t + 0.12, 0.038)
  return []
}
const bigNotes = (what: Blast['what'], t: number): Note[] => {
  if (what === 'cross') return [...thump(t, 0.8), ...rattle(t, 7), ...run(4, 4, t + 0.08, 0.05)]
  if (what === 'wide-cross') return [...thump(t, 1), ...thump(t + 0.12, 0.7), ...rattle(t, 8), ...run(3, 6, t + 0.08, 0.05)]
  if (what === 'big-pot') return [...thump(t, 1, 0.5), ...thump(t + 0.14, 0.8, 0.4), ...run(1, 7, t + 0.06, 0.045)]
  return [...thump(t, 1, 0.7), ...thump(t + 0.2, 0.8, 0.5), ...run(0, 13, t + 0.05, 0.05, 0.34)]
}

/** At most so many blasts of one step are heard: a slow phone has to make every note. */
const HEARD = 4

export function soundOf(step: Step): Note[] {
  switch (step.do) {
    case 'swap':
      return [{ f: 330, to: 470, len: 0.07, wave: 'triangle', vol: 0.4 }]
    case 'back':
      return [{ f: 330, to: 420, len: 0.06, wave: 'triangle', vol: 0.4 }, { f: 300, to: 210, at: 0.14, len: 0.09, wave: 'triangle', vol: 0.4 }]
    case 'boom': {
      const { hits, blasts, made, chain } = step
      const collected = blasts.length ? hits.filter((h) => h.into !== undefined).length : 0
      const cracked = hits.some((h) => h.chocolate || (h.piece && !h.gone))
      return [
        ...(blasts.length ? [] : [...plop(chain, 0, 1), ...plop(chain + 2, 0.05, 0.7)]),
        ...blasts.slice(0, HEARD).flatMap((b) => blastNotes(b, collected)),
        ...(cracked ? [{ f: 1900, to: 700, at: 0.03, len: 0.03, wave: 'square' as const, vol: 0.09 }, { f: 1400, to: 500, at: 0.075, len: 0.03, wave: 'square' as const, vol: 0.08 }] : []),
        ...(made.length ? [{ f: 784, at: 0.16, len: 0.16, vol: 0.3 }, { f: 1175, at: 0.23, len: 0.3, vol: 0.34 }] : []),
      ]
    }
    case 'fall': {
      // Soft steps: the more land at once, the heavier.
      const lands = new Map<number, number>()
      for (const { path } of step.ways) lands.set(path.at(-1)!.beat, (lands.get(path.at(-1)!.beat) ?? 0) + 1)
      return [...lands].slice(0, 5).map(([beat, count]) => ({ f: 190, to: 85, at: beatMs(beat) / 1000, len: 0.055, wave: 'triangle' as const, vol: Math.min(0.3, 0.1 + count * 0.03) }))
    }
    case 'arrive':
      return [784, 988, 1175, 1568].map((f, i) => ({ f, at: i * 0.07, len: 0.3, vol: 0.36 }))
    case 'turn':
      if (step.why === 'jam') return [{ f: 170, to: 320, len: 0.22, wave: 'triangle', vol: 0.5 }]
      if (step.why === 'oven') return [{ f: 1760, len: 0.6, vol: 0.4 }, { f: 2640, len: 0.35, vol: 0.14 }]
      return run(1, Math.min(step.pieces.length, 10), 0, 0.07, 0.3)
    case 'mix':
      return Array.from({ length: 7 }, (_, i) => ({ f: 300 + (i % 2) * 90, to: 420, at: i * 0.055, len: 0.06, wave: 'triangle' as const, vol: 0.35 }))
    case 'run':
      return [{ f: 1480, to: 1960, len: 0.06, vol: 0.26 }, { f: 1660, to: 2200, at: 0.09, len: 0.06, vol: 0.22 }, { f: 260, to: 180, at: 0.26, len: 0.05, wave: 'triangle', vol: 0.4 }]
    case 'come':
      return [{ f: 1320, to: 1980, len: 0.09, vol: 0.28 }]
    case 'roll':
      return Array.from({ length: 4 }, (_, i) => ({ f: 150, to: 120, at: i * 0.07, len: 0.035, wave: 'triangle' as const, vol: 0.34 }))
    case 'tick':
      return step.burnt.length ? [{ f: 240, to: 70, len: 0.35, wave: 'triangle', vol: 0.55 }] : step.pies.some((p) => p.piece.layers <= 2) ? [{ f: 990, len: 0.05, vol: 0.24 }, { f: 990, at: 0.1, len: 0.05, vol: 0.24 }] : []
    case 'lids':
      return [{ f: 1480, to: 1320, len: 0.05, vol: 0.2 }, { f: 1100, at: 0.07, len: 0.09, vol: 0.18 }]
    case 'pour':
      return step.drops.length ? Array.from({ length: 4 }, (_, i) => ({ f: 210 + (i % 2) * 70, to: 330 + (i % 2) * 80, at: i * 0.07, len: 0.07, wave: 'triangle' as const, vol: 0.45 })) : []
    case 'drift':
      return [{ f: 420, to: 260, len: 0.2, vol: 0.12 }]
    case 'moves':
      return [{ f: 880, len: 0.12, vol: 0.4 }, { f: 1319, at: 0.1, len: 0.3, vol: 0.4 }]
    default:
      return []
  }
}
export const TOUCH: Note[] = [{ f: 480, to: 560, len: 0.045, wave: 'triangle', vol: 0.32 }]
export const NOT_HERE: Note[] = [{ f: 230, len: 0.07, wave: 'triangle', vol: 0.5 }, { f: 205, at: 0.1, len: 0.09, wave: 'triangle', vol: 0.5 }]
export const TAKE: Note[] = [{ f: 523, len: 0.09, vol: 0.32 }, { f: 784, at: 0.06, len: 0.16, vol: 0.32 }]
