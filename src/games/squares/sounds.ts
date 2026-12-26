import type { Note } from '../../shell/sound'

/** Soft icing out of a bag. */
export const ICING: Note[] = [{ f: 240, to: 400, len: 0.13, vol: 0.55 }]

/** Eight steps up that sound well one after the other. A longer run stays on the last one. */
const STEPS = [523, 587, 659, 784, 880, 1047, 1175, 1319]

/** A sweet lands in its square, and its bell is one step higher than the one before. From the third on a second bell joins in. */
export function landing(run: number): Note[] {
  const f = STEPS[Math.min(run, STEPS.length) - 1]!
  return [
    { f: 420, to: 240, at: 0.09, len: 0.1, wave: 'triangle', vol: 0.7 },
    { f, at: 0.12, len: 0.26, wave: 'triangle', vol: 0.5 },
    ...(run > 2 ? [{ f: f * 1.5, at: 0.19, len: 0.3, wave: 'triangle' as const, vol: 0.26 }] : []),
  ]
}
