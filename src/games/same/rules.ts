import type { Mark, Result } from '../../shell/types'

/** Whoever has so many sweets first has won. */
export const GOAL = 7

export type Points = Readonly<Record<Mark, number>>
export const NO_POINTS: Points = { X: 0, O: 0 }

export const addPoints = (points: Points, to: readonly Mark[]): Points => ({ X: points.X + Number(to.includes('X')), O: points.O + Number(to.includes('O')) })

/** Both get the last point only when they touched it in the very same moment. */
export function resultOf({ X, O }: Points): Result | null {
  if (X >= GOAL && O >= GOAL) return { kind: 'draw' }
  return X >= GOAL ? { kind: 'win', winner: 'X' } : O >= GOAL ? { kind: 'win', winner: 'O' } : null
}

/** For how long the cream covers a plate: with every wrong touch on the same plate it gets thicker. */
export const CREAM_MS = [1500, 2500, 4000]
export const creamMs = (wrong: number) => CREAM_MS[Math.min(wrong, CREAM_MS.length) - 1]!
