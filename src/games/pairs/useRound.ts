import { useCallback, useEffect, useRef, useState } from 'react'
import type { Mark } from '../../shell/types'
import { T as APP } from '../../texts'
import type { Round, Table } from '../game'
import { type Pairs, type Size, deal, isPair, openCard, pairsOf, pairsResult, robotMove, seenBy, settle } from './rules'
import { PAIR, PAPER, SHUT } from './sounds'
import { T } from './texts'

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

export interface PairsRound extends Round, Omit<Pairs, 'turn'> {
  /** Two equal cards lie open. */
  pair: boolean
  found: Record<Mark, number>
  tapCard: (card: number) => void
}

export function useRound({ play, paused, mode, level, starter, setting }: Table<Size>): PairsRound {
  const [game, setGame] = useState<Pairs>(() => deal(setting, starter))
  const { open, turn, run } = game
  const result = pairsResult(game)
  const robots = mode === 'bot' && turn === 'O' && !result
  const full = open.length === 2
  const pair = isPair(game)

  const turnUp = useCallback(
    (card: number) => {
      const next = openCard(game, card)
      if (next === game) return
      setGame(next)
      play(PAPER)
    },
    [game, play],
  )

  const finish = useCallback(() => {
    const next = settle(game)
    if (next === game) return
    setGame(next)
    if (!isPair(game)) play(SHUT)
  }, [game, play])

  useEffect(() => {
    if (paused || !robots || full) return
    const { card, sure } = robotMove(level, seenBy(game))
    const pace = paceOf(run)
    const timer = setTimeout(() => turnUp(card), open.length === 0 ? pace.first : sure ? pace.sureSecond : pace.second)
    return () => clearTimeout(timer)
  }, [paused, robots, full, open, run, turnUp, level, game])

  const openSince = useRef(0)
  useEffect(() => {
    if (full) openSince.current = performance.now()
  }, [full])

  useEffect(() => {
    if (paused || !full) return
    const pairShows = robots ? paceOf(run).pairShows : PAIR_SHOWS_MS
    const timer = setTimeout(finish, pair ? pairShows : robots ? ROBOT_MISS_SHOWS_MS : MISS_SHOWS_MS)
    return () => clearTimeout(timer)
  }, [paused, full, pair, robots, run, finish])

  useEffect(() => {
    if (!pair) return
    const timer = setTimeout(() => play(PAIR), 380)
    return () => clearTimeout(timer)
  }, [pair, play])

  const [startedAt] = useState(() => performance.now())

  const last = open.at(-1)

  return {
    ...game,
    result,
    pair,
    found: { X: pairsOf(game, 'X'), O: pairsOf(game, 'O') },
    touched: game.shown.length > 0,
    // The cards in words, as they open.
    news: last === undefined ? null : [robots && APP.robot, `${T.card(last + 1)}, ${T.sweets[game.cards[last]!]}`, full && (pair ? T.same : T.different)].filter(Boolean).join('. '),
    tapCard: (card) => {
      if (result || performance.now() - startedAt < CARDS_ARRIVE_MS) return
      if (full) {
        if (!pair && performance.now() - openSince.current > MAY_CLOSE_AFTER_MS) finish()
      } else if (!robots) turnUp(card)
    },
  }
}
