import type { Mark } from './ticTacToe'

export type Score = Readonly<Record<Mark, number>>
export const NO_SCORE: Score = { X: 0, O: 0 }

export const addResult = (score: Score, result: { kind: 'win'; winner: Mark; line?: unknown } | { kind: 'draw' }): Score =>
  result.kind === 'win' ? { ...score, [result.winner]: score[result.winner] + 1 } : score
