import { T } from '../texts'
import type { App } from './useApp'

type Round = App['ticTacToe']

/** Behaviour and spoken label of one square; the look belongs to the kitchen. */
export const cellProps = (round: Round, cell: number) => ({
  type: 'button' as const,
  onClick: () => round.tapCell(cell),
  'aria-label': [T.cell(cell + 1), round.board[cell] && T.marks[round.board[cell]]].filter(Boolean).join(', '),
  'data-cell': cell,
  'data-mark': round.board[cell] ?? undefined,
  'data-line': round.line?.includes(cell) || undefined,
  'data-last': (round.last === cell && !round.result) || undefined,
})

/** Changes with every tap on a taken square, so the "no, taken" motion starts anew. */
export const takenKey = (round: Round, cell: number) => (round.taken?.cell === cell ? round.taken.times : 0)
