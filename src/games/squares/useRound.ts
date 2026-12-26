import { useCallback, useEffect, useRef, useState } from 'react'
import type { Mark } from '../../shell/types'
import { heroName, standing } from '../../texts'
import type { Round, Table } from '../game'
import { NOTHING_YET, robotMove } from './robot'
import { type Side, type Squares, draw, lineAt, newSquares, squaresOwned, squaresResult } from './rules'
import { ICING, landing } from './sounds'
import { T } from './texts'

/** The robot looks at the board first. On a run every next line comes sooner: nobody waits long, and everybody can still follow. */
const ROBOT_LOOKS_MS = 1050
const ROBOT_ON_A_RUN_MS = [720, 600, 500, 430, 380]
/** The board is still coming: a touch, wherever it is, was meant for the screen before. */
const BOARD_ARRIVES_MS = 500

export interface SquaresRound extends Round, Omit<Squares, 'turn'> {
  turn: Mark
  owned: Record<Mark, number>
  /** It is the turn of the robot. */
  robots: boolean
  /** A person may draw now. */
  mayDraw: () => boolean
  drawLine: (line: number) => void
  /** A touch that meant no line. */
  refuse: () => void
}

export const lineName = (side: number, line: number) => {
  const { x, y, lies } = lineAt(side, line)
  return T.line(lies, y + 1, x + 1)
}

export function useRound({ play, paused, mode, level, starter, setting, heroes }: Table<Side>): SquaresRound {
  const [game, setGame] = useState(() => newSquares(setting, starter))
  const { side, lines, turn, last, run } = game
  const result = squaresResult(game)
  const robots = mode === 'bot' && turn === 'O' && !result

  const put = useCallback(
    (line: number) => {
      const next = draw(game, line)
      if (next === game) return
      setGame(next)
      play(next.run.length > 0 ? landing(next.run.length) : ICING)
    },
    [game, play],
  )

  const memory = useRef(NOTHING_YET)
  useEffect(() => {
    if (paused || !robots) return
    const wait = run.length === 0 ? ROBOT_LOOKS_MS : ROBOT_ON_A_RUN_MS[Math.min(run.length, ROBOT_ON_A_RUN_MS.length) - 1]
    const timer = setTimeout(() => {
      const move = robotMove(level, { side, drawn: lines.map((l) => l !== null) }, memory.current)
      memory.current = move.memory
      put(move.line)
    }, wait)
    return () => clearTimeout(timer)
  }, [paused, robots, run, put, level, side, lines])

  const [startedAt] = useState(() => performance.now())

  const drew = last !== null && mode === 'bot' && lines[last] === 'O' && T.drew(heroName(heroes.O), lineName(side, last))
  const closed = run.length > 0 && T.closed(heroName(heroes[turn]), run.length)

  return {
    ...game,
    result,
    robots,
    owned: { X: squaresOwned(game, 'X'), O: squaresOwned(game, 'O') },
    touched: last !== null,
    news: [drew, closed, standing(heroes, turn, result)].filter(Boolean).join('. '),
    mayDraw: () => !result && !robots && performance.now() - startedAt >= BOARD_ARRIVES_MS,
    drawLine: put,
    refuse: () => play('taken'),
  }
}
