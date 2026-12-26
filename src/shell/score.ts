import type { Mark, Result } from './types'

/** Rounds won since the players sat down. */
export type Score = Readonly<Record<Mark, number>>
export const NO_SCORE: Score = { X: 0, O: 0 }

export const addResult = (score: Score, result: Result): Score =>
  result.kind === 'win' ? { ...score, [result.winner]: score[result.winner] + 1 } : score
