import { describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../shell/types'
import { CUPCAKES, GOAL, PEPPERS, type Chili, bite, coolDown, cupcakesLeft, isEnough, isTrayOver, newGame, newTray, peppersLeft, robotMove, seenBy, stop, winner } from './rules'

/** The same "random" numbers every time. */
const dice = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296
  return seed / 4294967296
}
const good = (game: Chili) => seenBy(game).closed.filter((i) => !game.peppers.includes(i))
const eat = (game: Chili, times: number): Chili => (times === 0 ? game : eat(bite(game, good(game)[0]!), times - 1))
const burn = (game: Chili) => bite(game, game.peppers.find((i) => !game.eaten.includes(i))!)

describe('rules', () => {
  const start = newGame('X', dice(1))

  it('hides three different peppers among twelve cupcakes, everywhere on the tray', () => {
    const random = dice(5), places = new Set<number>()
    for (let i = 0; i < 300; i++) {
      const { peppers } = newGame('X', random)
      expect(new Set(peppers).size).toBe(PEPPERS)
      for (const p of peppers) places.add(p)
    }
    expect([...places].sort((a, b) => a - b)).toEqual(Array.from({ length: CUPCAKES }, (_, i) => i))
  })

  it('keeps good cupcakes in the hands until the player stops', () => {
    const game = eat(start, 3)
    expect(game).toMatchObject({ hands: 3, jar: { X: 0, O: 0 }, turn: 'X' })
    expect(stop(game)).toMatchObject({ hands: 0, jar: { X: 3, O: 0 }, turn: 'O' })
  })

  it('takes only what is in the hands after a pepper, never what is safe', () => {
    const safe = { ...eat(start, 2), jar: { X: 4, O: 5 } }
    const burnt = burn(safe)
    expect(burnt).toMatchObject({ burnt: true, turn: 'X', hands: 2 })
    expect(bite(burnt, good(burnt)[0]!)).toBe(burnt)
    expect(stop(burnt)).toBe(burnt)
    expect(coolDown(burnt)).toMatchObject({ burnt: false, turn: 'O', hands: 0, jar: { X: 4, O: 5 } })
  })

  it('needs a bite before stopping, and no cupcake can be bitten twice', () => {
    expect(stop(start)).toBe(start)
    const once = eat(start, 1)
    expect(bite(once, once.eaten[0]!)).toBe(once)
  })

  it('counts the peppers that are still hidden', () => {
    expect(peppersLeft(start)).toBe(3)
    expect(peppersLeft(burn(start))).toBe(2)
    expect(peppersLeft(eat(start, 5))).toBe(3)
  })

  it('brings a new tray when nothing is left to guess, and the turn goes on', () => {
    const onlyPeppers = eat({ ...start, jar: { X: 0, O: 0 } }, 9)
    expect(isTrayOver(onlyPeppers)).toBe(true)
    expect(bite(onlyPeppers, onlyPeppers.peppers[0]!)).toBe(onlyPeppers)
    expect(newTray(onlyPeppers, dice(3))).toMatchObject({ hands: 9, turn: 'X', eaten: [] })
    let game = start
    for (let i = 0; i < 3; i++) game = coolDown(burn(game))
    expect([peppersLeft(game), cupcakesLeft(game), isTrayOver(game)]).toEqual([0, 9, true])
  })

  it('ends with ten in the jar; with enough in the hands nobody bites on', () => {
    const game = eat({ ...start, jar: { X: 8, O: 9 } }, 2)
    expect(winner(game)).toBeNull()
    expect(isEnough(game)).toBe(true)
    expect(bite(game, good(game)[0]!)).toBe(game)
    expect(stop(game).jar.X).toBe(GOAL)
    expect(winner(stop(game))).toBe('X')
  })
})

/** One round without a screen; gives the winner and the number of turns. */
function round(levels: Record<'X' | 'O', Level>, first: 'X' | 'O', random: () => number) {
  let game = newGame(first, random), turns = 1
  while (!winner(game)) {
    const before = game.turn
    if (isTrayOver(game)) game = newTray(game, random)
    const move = isEnough(game) ? 'stop' : robotMove(levels[game.turn], seenBy(game), random)
    game = coolDown(move === 'stop' ? stop(game) : bite(game, move))
    if (game.turn !== before && !winner(game)) turns++
  }
  return { winner: winner(game), turns }
}
/** How often the first level beats the second. */
function wins(a: Level, b: Level, rounds = 2500) {
  const random = dice(11)
  let won = 0
  for (let i = 0; i < rounds; i++) if (round({ X: a, O: b }, i % 2 ? 'X' : 'O', random).winner === 'X') won++
  return won / rounds
}

describe('robot', () => {
  it('sees nothing of where the peppers are', () => {
    const random = dice(8)
    for (let n = 0; n < 200; n++) {
      const game = eat(newGame('O', random), n % 6), closed = seenBy(game).closed
      // The same table with the peppers somewhere else.
      const moved = { ...game, peppers: closed.slice(-3) }
      expect(seenBy(moved)).toEqual(seenBy(game))
      for (const level of LEVELS) expect(robotMove(level, seenBy(moved), dice(n))).toBe(robotMove(level, seenBy(game), dice(n)))
    }
  })

  it('finds peppers exactly as often as chance does', () => {
    const random = dice(21)
    for (const level of LEVELS) {
      let found = 0
      for (let i = 0; i < 6000; i++) {
        const game = newGame('O', random)
        if (bite(game, robotMove(level, seenBy(game), random) as number).burnt) found++
      }
      expect(found / 6000).toBeCloseTo(PEPPERS / CUPCAKES, 1)
    }
  })

  it('only bites what is closed and never stops with empty hands', () => {
    const random = dice(4)
    for (const level of LEVELS)
      for (let i = 0; i < 300; i++) {
        const seen = seenBy(eat(newGame('O', random), i % 8)), move = robotMove(level, { ...seen, hands: 0 }, random)
        expect(seen.closed).toContain(move)
      }
  })

  it('hard risks more while the danger is small and when the other one is about to win', () => {
    const seen = { closed: [0, 1, 2, 3, 4, 5, 6, 7, 8], peppers: 3, hands: 2, mine: 0, theirs: 0 }
    expect(robotMove('hard', seen)).toBe('stop')
    expect(robotMove('hard', { ...seen, peppers: 1 })).not.toBe('stop')
    expect(robotMove('hard', { ...seen, theirs: 9 })).not.toBe('stop')
  })

  it('every level beats the one below it, and every level can be beaten', () => {
    const [mediumEasy, hardMedium, hardEasy] = [wins('medium', 'easy'), wins('hard', 'medium'), wins('hard', 'easy')]
    expect(mediumEasy).toBeGreaterThan(0.63)
    expect(hardMedium).toBeGreaterThan(0.56)
    expect(hardEasy).toBeGreaterThan(0.7)
    expect(hardEasy).toBeLessThan(0.85)
  })
})
