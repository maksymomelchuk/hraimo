import { useCallback, useEffect, useRef, useState } from 'react'
import { botMove } from '../engine/bot'
import { type Board, EMPTY_BOARD, type Mark, getResult, getTurn, place } from '../engine/ticTacToe'
import type { Around } from './useApp'

const BOT_THINKS_MS = 850
/** Until then the tray is on its way, and a tap was meant for the button before it. */
const TRAY_ARRIVES_MS = 400

interface Match {
  board: Board
  starter: Mark
  last: number | null
}
const newMatch = (starter: Mark): Match => ({ board: EMPTY_BOARD, starter, last: null })

/** One round of Tic-Tac-Toe. */
export function useTicTacToe({ play, live, paused, withBot, level, onResult }: Around) {
  const [match, setMatch] = useState<Match>(() => newMatch('X'))
  const [taken, setTaken] = useState<{ cell: number; times: number } | null>(null)
  const { board, starter, last } = match
  const result = getResult(board)
  const turn = getTurn(board, starter)
  /** The bot is choosing its move. */
  const botTurn = withBot && turn === 'O' && !result

  const put = useCallback(
    (cell: number) => {
      const next = place(board, cell, turn)
      if (next === board) return
      setMatch({ board: next, starter, last: cell })
      setTaken(null)
      play(turn)
      const over = getResult(next)
      if (over) onResult(over)
    },
    [board, turn, starter, play, onResult],
  )

  useEffect(() => {
    if (!live || !botTurn || paused) return
    const timer = setTimeout(() => put(botMove(level, board, 'O')), BOT_THINKS_MS)
    return () => clearTimeout(timer)
  }, [live, botTurn, paused, put, level, board])

  const startedAt = useRef(0)

  return {
    board,
    last,
    turn,
    result,
    line: result?.kind === 'win' ? result.line : null,
    taken,
    touched: last !== null,
    start: (first: Mark) => {
      startedAt.current = performance.now()
      setMatch(newMatch(first))
      setTaken(null)
    },
    tapCell: (cell: number) => {
      if (result || performance.now() - startedAt.current < TRAY_ARRIVES_MS) return
      if (board[cell] !== null) {
        setTaken((t) => ({ cell, times: (t?.times ?? 0) + 1 }))
        play('taken')
      } else if (!botTurn) put(cell)
    },
  }
}
