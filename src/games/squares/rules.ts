import { type Mark, type Result, other } from '../../shell/types'

/** How many squares lie side by side. */
export const SIDES = [3, 4, 5] as const
export type Side = (typeof SIDES)[number]

/**
 * Lines are numbered row by row: first all that lie, then all that stand.
 * Squares are numbered row by row too.
 */
export interface Squares {
  readonly side: Side
  /** Who has drawn the line. */
  readonly lines: readonly (Mark | null)[]
  /** Who has closed the square. */
  readonly owner: readonly (Mark | null)[]
  readonly turn: Mark
  readonly last: number | null
  /** Squares closed one after the other in this turn. */
  readonly run: readonly number[]
}

export const lineCount = (side: number): number => 2 * side * (side + 1)

/** Where a line begins, counted in dots, and whether it lies or stands. */
export function lineAt(side: number, line: number): { x: number; y: number; lies: boolean } {
  const lying = side * (side + 1)
  if (line < lying) return { x: line % side, y: Math.floor(line / side), lies: true }
  return { x: (line - lying) % (side + 1), y: Math.floor((line - lying) / (side + 1)), lies: false }
}

/** The four lines around a square: above, below, left, right. */
export function linesOf(side: number, square: number): [number, number, number, number] {
  const x = square % side, y = Math.floor(square / side), standing = side * (side + 1) + y * (side + 1) + x
  return [y * side + x, (y + 1) * side + x, standing, standing + 1]
}

/** The one or two squares a line belongs to. */
export function squaresOf(side: number, line: number): number[] {
  const { x, y, lies } = lineAt(side, line)
  const both = lies ? [[x, y - 1], [x, y]] : [[x - 1, y], [x, y]]
  return both.filter(([a, b]) => a! >= 0 && b! >= 0 && a! < side && b! < side).map(([a, b]) => b! * side + a!)
}

export const newSquares = (side: Side, starter: Mark): Squares => ({
  side,
  lines: Array(lineCount(side)).fill(null),
  owner: Array(side * side).fill(null),
  turn: starter,
  last: null,
  run: [],
})

/** Draws a line. Whoever closes a square goes again. The same object comes back when the line is already there. */
export function draw(game: Squares, line: number): Squares {
  if (game.lines[line] !== null) return game
  const { side, turn } = game
  const lines = game.lines.map((l, i) => (i === line ? turn : l))
  const closed = squaresOf(side, line).filter((square) => linesOf(side, square).every((l) => lines[l] !== null))
  if (closed.length === 0) return { ...game, lines, turn: other(turn), last: line, run: [] }
  return { ...game, lines, owner: game.owner.map((o, i) => (closed.includes(i) ? turn : o)), last: line, run: [...game.run, ...closed] }
}

export const squaresOwned = (game: Squares, mark: Mark): number => game.owner.filter((o) => o === mark).length

/** Nothing is decided before the last line, even when the other one cannot catch up any more. */
export function squaresResult(game: Squares): Result | null {
  if (game.owner.includes(null)) return null
  const x = squaresOwned(game, 'X'), o = squaresOwned(game, 'O')
  return x === o ? { kind: 'draw' } : { kind: 'win', winner: x > o ? 'X' : 'O' }
}
