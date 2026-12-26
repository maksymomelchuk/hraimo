export type Mark = 'X' | 'O'
export type Cell = Mark | null
export type Board = readonly Cell[]
export type Line = readonly [number, number, number]

export type Result =
  | { kind: 'win'; winner: Mark; line: Line }
  | { kind: 'draw' }

export const EMPTY_BOARD: Board = Array<Cell>(9).fill(null)

const LINES: readonly Line[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

export const other = (mark: Mark): Mark => (mark === 'X' ? 'O' : 'X')

export const freeCells = (board: Board): number[] =>
  board.flatMap((cell, i) => (cell === null ? [i] : []))

export function getResult(board: Board): Result | null {
  for (const line of LINES) {
    const mark = board[line[0]]
    if (mark && mark === board[line[1]] && mark === board[line[2]]) {
      return { kind: 'win', winner: mark, line }
    }
  }
  return freeCells(board).length === 0 ? { kind: 'draw' } : null
}

/** Whose turn it is follows from who started and how many marks are down. */
export function getTurn(board: Board, starter: Mark): Mark {
  return (9 - freeCells(board).length) % 2 === 0 ? starter : other(starter)
}

export function place(board: Board, cell: number, mark: Mark): Board {
  if (board[cell] !== null || getResult(board)) return board
  return board.map((c, i) => (i === cell ? mark : c))
}

/** The free cell that finishes a line for `mark`, if there is one. */
export function winningCell(board: Board, mark: Mark): number | undefined {
  return freeCells(board).find((cell) => getResult(place(board, cell, mark))?.kind === 'win')
}
