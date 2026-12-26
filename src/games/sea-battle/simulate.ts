// Only for the tests: whole games of two robots.
import { expect } from 'vitest'
import { type Level, type Mark, other } from '../../shell/types'
import { robotLook, seenOf } from './robot'
import { type Battle, type Size, hide, look, newBattle, winnerOf } from './rules'
import { seeded } from './seeded'

export const start = (size: Size, turn: Mark, random: () => number) => newBattle(size, { X: hide(size, random), O: hide(size, random) }, turn)

/** Plays to the end and tells how many looks and how many changes of the turn it took. */
export function play(size: Size, levels: Record<Mark, Level>, starter: Mark, random: () => number, watch?: (battle: Battle) => void) {
  let battle = start(size, starter, random)
  let passes = 0
  for (let looks = 0; ; looks++) {
    const winner = winnerOf(battle)
    if (winner) return { winner, looks, passes }
    watch?.(battle)
    const next = look(battle, robotLook(levels[battle.turn], seenOf(battle.seas[other(battle.turn)]), random))
    // It never wastes a look on a square that is known already.
    expect(next).not.toBe(battle)
    if (next.turn !== battle.turn) passes++
    battle = next
  }
}

/** Share of the games that `me` wins. */
export function share(me: Level, against: Level, size: Size, games: number, seed = size + 1) {
  const random = seeded(seed)
  let won = 0
  for (let i = 0; i < games; i++) if (play(size, { X: me, O: against }, i % 2 ? 'X' : 'O', random).winner === 'X') won++
  return won / games
}
