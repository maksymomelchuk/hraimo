import { memo, useLayoutEffect } from 'react'
import type { Game, Round, Table } from '../games/game'

interface Props {
  game: Game
  table: Table
  report: (round: Round) => void
}

/**
 * Runs the hook of the open game and draws nothing. The kitchen stays where it is while games come
 * and go, so it cannot call a different hook each time: it is told what the round looks like, before
 * the browser paints. Memo is needed: a report must not lead to the next one.
 */
export const OpenRound = memo(function OpenRound({ game, table, report }: Props) {
  const round = game.useRound(table)
  useLayoutEffect(() => report(round))
  return null
})
