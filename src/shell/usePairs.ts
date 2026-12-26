import { useCallback, useEffect, useRef, useState } from 'react'
import { type Pairs, type Size, deal, isPair, openCard, pairsOf, pairsResult, robotMove, seenBy, settle } from '../engine/pairs'
import type { Mark } from '../engine/ticTacToe'
import type { Around } from './useApp'

/** The robot looks round before its first card, and lets everybody see that one before the second. */
const ROBOT = { first: 1100, second: 1300, sureSecond: 900, pairShows: 950 }
/** A long run would be a long wait: from its third pair on the robot is quicker. A card it is not sure of still takes its time. */
const ROBOT_ON_A_RUN = { ...ROBOT, first: 350, sureSecond: 450, pairShows: 800 }
const paceOf = (run: number) => (run >= 2 ? ROBOT_ON_A_RUN : ROBOT)
/** A pair is admired, then it flies to its new owner. */
const PAIR_SHOWS_MS = 950
/** Two different cards lie open for this long, those of the robot a little longer: nobody saw them coming. */
const MISS_SHOWS_MS = 2000
const ROBOT_MISS_SHOWS_MS = 2600
/** Whoever has seen enough may close them with a tap, but not with the end of a double tap. */
const MAY_CLOSE_AFTER_MS = 900
/** Until then the cards are on their way, and a tap was meant for the button before them. */
const CARDS_ARRIVE_MS = 400

/** One round of "Find the pair". */
export function usePairs({ play, live, paused, withBot, level, onResult }: Around) {
  const [game, setGame] = useState<Pairs>(() => deal(12, 'X'))
  const { open, turn, run } = game
  const result = pairsResult(game)
  const robots = withBot && turn === 'O' && !result
  const full = open.length === 2
  const pair = isPair(game)

  const turnUp = useCallback(
    (card: number) => {
      const next = openCard(game, card)
      if (next === game) return
      setGame(next)
      play('paper')
    },
    [game, play],
  )

  const finish = useCallback(() => {
    const next = settle(game)
    if (next === game) return
    setGame(next)
    if (!isPair(game)) play('shut')
    const over = pairsResult(next)
    if (over) onResult(over)
  }, [game, play, onResult])

  useEffect(() => {
    if (!live || paused || !robots || full) return
    const { card, sure } = robotMove(level, seenBy(game))
    const pace = paceOf(run)
    const timer = setTimeout(() => turnUp(card), open.length === 0 ? pace.first : sure ? pace.sureSecond : pace.second)
    return () => clearTimeout(timer)
  }, [live, paused, robots, full, open, run, turnUp, level, game])

  const openSince = useRef(0)
  useEffect(() => {
    if (full) openSince.current = performance.now()
  }, [full])

  useEffect(() => {
    if (!live || paused || !full) return
    const pairShows = robots ? paceOf(run).pairShows : PAIR_SHOWS_MS
    const timer = setTimeout(finish, pair ? pairShows : robots ? ROBOT_MISS_SHOWS_MS : MISS_SHOWS_MS)
    return () => clearTimeout(timer)
  }, [live, paused, full, pair, robots, run, finish])

  useEffect(() => {
    if (!live || !pair) return
    const timer = setTimeout(() => play('pair'), 380)
    return () => clearTimeout(timer)
  }, [live, pair, play])

  const startedAt = useRef(0)

  return {
    ...game,
    result,
    /** Two equal cards lie open. */
    pair,
    robots,
    found: { X: pairsOf(game, 'X'), O: pairsOf(game, 'O') } satisfies Record<Mark, number>,
    touched: game.shown.length > 0,
    start: (first: Mark, size: Size) => {
      startedAt.current = performance.now()
      setGame(deal(size, first))
    },
    tapCard: (card: number) => {
      if (result || performance.now() - startedAt.current < CARDS_ARRIVE_MS) return
      if (full) {
        if (!pair && performance.now() - openSince.current > MAY_CLOSE_AFTER_MS) finish()
      } else if (!robots) turnUp(card)
    },
  }
}
