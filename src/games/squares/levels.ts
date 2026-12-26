import { expect } from 'vitest'
import type { Level, Mark } from '../../shell/types'
import { NOTHING_YET, robotMove } from './robot'
import { type Side, draw, newSquares, squaresResult } from './rules'

const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

/** Plays a round between two robots. */
function winnerOf(side: Side, levels: Record<Mark, Level>, starter: Mark, random: () => number): Mark | null {
  let game = newSquares(side, starter)
  const memory = { X: NOTHING_YET, O: NOTHING_YET }
  for (;;) {
    const result = squaresResult(game)
    if (result) return result.kind === 'win' ? result.winner : null
    const { turn } = game
    const move = robotMove(levels[turn], { side, drawn: game.lines.map((l) => l !== null) }, memory[turn], random)
    memory[turn] = move.memory
    game = draw(game, move.line)
  }
}

/** In per cent. Both begin equally often. */
export function compare(side: Side, better: Level, worse: Level, rounds: number) {
  const random = seeded(side * 7919 + rounds)
  const winners = Array.from({ length: rounds }, (_, i) => winnerOf(side, { X: better, O: worse }, i % 2 ? 'O' : 'X', random))
  const share = (mark: Mark | null) => (100 * winners.filter((w) => w === mark).length) / rounds
  return { won: share('X'), drawn: share(null), lost: share('O') }
}

/** Every size has a file of its own, so they are played side by side. */
export function eachLevelBeatsTheOneBelow(side: Side) {
  const medium = compare(side, 'medium', 'easy', 1000)
  const hard = compare(side, 'hard', 'medium', 60)
  console.log(`${side}x${side}: medium against easy ${JSON.stringify(medium)}, hard against medium ${JSON.stringify(hard)}`)
  expect(medium.won).toBeGreaterThan(80)
  expect(hard.won).toBeGreaterThan(75)
}
