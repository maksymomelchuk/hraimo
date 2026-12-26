import { useCallback, useEffect, useState } from 'react'
import { heroName, standing } from '../../texts'
import type { Round, Table } from '../game'
import { botMove } from './bot'
import { type Board, type Line, EMPTY_BOARD, getResult, getTurn, place } from './rules'
import { T } from './texts'

const BOT_THINKS_MS = 850
/** Until then the tray is on its way, and a tap was meant for the button before it. */
const TRAY_ARRIVES_MS = 400

export interface TicTacToe extends Round {
  board: Board
  last: number | null
  line: Line | null
  /** The last tap on a square that was taken. */
  taken: { cell: number; times: number } | null
  tapCell: (cell: number) => void
}

export function useRound({ play, paused, mode, level, starter, heroes }: Table): TicTacToe {
  const [{ board, last }, setMatch] = useState<{ board: Board; last: number | null }>({ board: EMPTY_BOARD, last: null })
  const [taken, setTaken] = useState<TicTacToe['taken']>(null)
  const result = getResult(board)
  const turn = getTurn(board, starter)
  /** The bot is choosing its move. */
  const botTurn = mode === 'bot' && turn === 'O' && !result

  const put = useCallback(
    (cell: number) => {
      const next = place(board, cell, turn)
      if (next === board) return
      setMatch({ board: next, last: cell })
      setTaken(null)
      play(turn)
    },
    [board, turn, play],
  )

  useEffect(() => {
    if (!botTurn || paused) return
    const timer = setTimeout(() => put(botMove(level, board, 'O')), BOT_THINKS_MS)
    return () => clearTimeout(timer)
  }, [botTurn, paused, put, level, board])

  const [startedAt] = useState(() => performance.now())
  const robotMoved = mode === 'bot' && last !== null && board[last] === 'O'

  return {
    board,
    last,
    turn,
    result,
    line: result?.kind === 'win' ? result.line : null,
    taken,
    touched: last !== null,
    news: robotMoved ? `${T.moved(heroName(heroes.O), last + 1)}. ${standing(heroes, turn, result)}` : null,
    tapCell: (cell) => {
      if (result || performance.now() - startedAt < TRAY_ARRIVES_MS) return
      if (board[cell] !== null) {
        setTaken((t) => ({ cell, times: (t?.times ?? 0) + 1 }))
        play('taken')
      } else if (!botTurn) put(cell)
    },
  }
}
