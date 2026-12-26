import { T } from '../texts'
import type { App } from './useApp'

/** Behaviour and spoken label of one square; the look belongs to the kitchen. */
export const cellProps = (app: App, cell: number) => ({
  type: 'button' as const,
  onClick: () => app.tapCell(cell),
  'aria-label': [T.cell(cell + 1), app.board[cell] && T.marks[app.board[cell]]].filter(Boolean).join(', '),
  'data-cell': cell,
  'data-mark': app.board[cell] ?? undefined,
  'data-line': app.line?.includes(cell) || undefined,
  'data-last': (app.last === cell && !app.result) || undefined,
})

/** Changes with every tap on a taken square, so the "no, taken" motion starts anew. */
export const takenKey = (app: App, cell: number) => (app.taken?.cell === cell ? app.taken.times : 0)
