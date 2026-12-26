import { type Board, type Mark, freeCells, getResult, other, place, winningCell } from './ticTacToe'

export type Level = 'easy' | 'medium' | 'hard'
export const LEVELS: readonly Level[] = ['easy', 'medium', 'hard']

const pick = (cells: readonly number[], random: () => number): number =>
  cells[Math.floor(random() * cells.length)]!

/**
 * Easy does not look for its own win and does not block, so a small child's
 * three in a row really happens. It only takes a winning or blocking cell when
 * nothing else is free.
 */
function easyMove(board: Board, me: Mark, random: () => number): number {
  const free = freeCells(board)
  const tooClever = [winningCell(board, me), winningCell(board, other(me))]
  const plain = free.filter((cell) => !tooClever.includes(cell))
  return pick(plain.length > 0 ? plain : free, random)
}

const known = new Map<string, number>()

/** Value of a position for `me`; quick wins count more, late losses hurt less. */
function rate(board: Board, me: Mark, turn: Mark): number {
  const key = me + turn + board.map((c) => c ?? '.').join('')
  const seen = known.get(key)
  if (seen !== undefined) return seen
  const result = getResult(board)
  const left = freeCells(board).length
  let value = 0
  if (result?.kind === 'win') value = (result.winner === me ? 1 : -1) * (1 + left)
  else if (!result) {
    const values = freeCells(board).map((c) => rate(place(board, c, turn), me, other(turn)))
    value = turn === me ? Math.max(...values) : Math.min(...values)
  }
  known.set(key, value)
  return value
}

/** The moves that lead to the best result when both sides play perfectly. */
function perfectCells(board: Board, me: Mark): number[] {
  const rated = freeCells(board).map((cell) => ({ cell, value: rate(place(board, cell, me), me, other(me)) }))
  const best = Math.max(...rated.map((r) => r.value))
  return rated.filter((r) => r.value === best).map((r) => r.cell)
}

/** Medium is a real opponent: wins, blocks, mostly plays the best move. Now and then it slips, and a good player can use that. */
function mediumMove(board: Board, me: Mark, random: () => number): number {
  const win = winningCell(board, me)
  if (win !== undefined) return win
  const block = winningCell(board, other(me))
  if (block !== undefined && random() < 0.94) return block
  return pick(random() < 0.6 ? perfectCells(board, me) : freeCells(board), random)
}

/** Share of the other player's answers that would lose the game for them. */
function trap(board: Board, me: Mark): number {
  const answers = freeCells(board)
  if (answers.length === 0 || getResult(board)) return 0
  return answers.filter((cell) => rate(place(board, cell, other(me)), me, me) > 0).length / answers.length
}

/** Hard never loses, and of the equally good moves it takes the one that is easiest to answer wrongly. */
function hardMove(board: Board, me: Mark, random: () => number): number {
  const cells = perfectCells(board, me).map((cell) => ({ cell, trap: trap(place(board, cell, me), me) }))
  const most = Math.max(...cells.map((c) => c.trap))
  return pick(cells.filter((c) => c.trap === most).map((c) => c.cell), random)
}

const MOVES = { easy: easyMove, medium: mediumMove, hard: hardMove }

/** Must not be called on a finished board. */
export const botMove = (level: Level, board: Board, me: Mark, random: () => number = Math.random): number =>
  MOVES[level](board, me, random)
