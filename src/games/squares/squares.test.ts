import { describe, expect, it } from 'vitest'
import type { Level, Mark } from '../../shell/types'
import { NOTHING_YET, robotMove } from './robot'
import { SIDES, type Side, type Squares, draw, lineAt, lineCount, linesOf, newSquares, squaresOf, squaresOwned, squaresResult } from './rules'
import { lineUnder } from './touch'

/** Repeatable random numbers, so a failure can be reproduced. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const after = (side: Side, ...lines: number[]) => lines.reduce(draw, newSquares(side, 'X'))
/** The line of a robot that has just sat down. */
const robotLine = (level: Level, table: ReturnType<typeof tableOf>, random: () => number) => robotMove(level, table, NOTHING_YET, random).line
const tableOf = (game: Squares) => ({ side: game.side, drawn: game.lines.map((l) => l !== null) })

describe('rules', () => {
  it('every square has four lines and every line knows its squares', () => {
    for (const side of SIDES) {
      const belongs = Array.from({ length: lineCount(side) }, (_, line) => squaresOf(side, line))
      expect(belongs.flat()).toHaveLength(side * side * 4)
      belongs.forEach((squares, line) => squares.forEach((s) => expect(linesOf(side, s)).toContain(line)))
      expect(belongs.filter((s) => s.length === 1)).toHaveLength(side * 4)
    }
  })

  it('a line without a square passes the turn, and the same line cannot be drawn twice', () => {
    const one = after(3, 0)
    expect(one).toMatchObject({ turn: 'O', last: 0, run: [] })
    expect(one.lines[0]).toBe('X')
    expect(draw(one, 0)).toBe(one)
  })

  it('whoever closes a square owns it and goes again, whoever drew the other lines', () => {
    const [a, b, c, d] = linesOf(3, 4)
    const game = after(3, a, b, c, d)
    expect(game.owner[4]).toBe('O')
    expect(game).toMatchObject({ turn: 'O', run: [4] })
    expect(draw(game, 0)).toMatchObject({ turn: 'X', run: [] })
  })

  it('one line can close two squares, and a run grows square by square', () => {
    const [top, bottom, left, right] = linesOf(3, 0), [top2, bottom2, , right2] = linesOf(3, 1), [top3, bottom3, , right3] = linesOf(3, 2)
    const ready = after(3, top, bottom, left, top2, bottom2, top3, bottom3, right3)
    const two = draw(ready, right)
    expect(two.run).toEqual([0])
    const three = draw(two, right2)
    expect(three.run).toEqual([0, 1, 2])
    expect(squaresOwned(three, ready.turn)).toBe(3)
    // The line in the middle closes both of its squares.
    expect(draw(after(3, top, bottom, left, top2, bottom2, right2), right).run).toEqual([0, 1])
  })

  it('is decided with the last line and not before; equal is a draw', () => {
    for (const side of SIDES) {
      let game = newSquares(side, 'O')
      for (let line = 0; line < lineCount(side); line++) {
        expect(squaresResult(game)).toBeNull()
        game = draw(game, line)
      }
      const x = squaresOwned(game, 'X'), o = squaresOwned(game, 'O')
      expect(x + o).toBe(side * side)
      expect(squaresResult(game)).toEqual(x === o ? { kind: 'draw' } : { kind: 'win', winner: x > o ? 'X' : 'O' })
    }
    const half = { ...newSquares(4, 'X'), owner: Array.from({ length: 16 }, (_, i): Mark => (i % 2 ? 'X' : 'O')) }
    expect(squaresResult(half)).toEqual({ kind: 'draw' })
  })
})

describe('finger', () => {
  const none: null[] = Array(lineCount(4)).fill(null)
  const without = (...lines: number[]) => none.map((_, i) => !lines.includes(i))

  it('finds the nearest line, far away from the line itself', () => {
    for (let line = 0; line < lineCount(4); line++) {
      const { x, y, lies } = lineAt(4, line)
      for (const off of [-0.3, 0, 0.3]) expect(lineUnder(4, none, lies ? x + 0.5 : x + off, lies ? y + off : y + 0.5)).toBe(line)
    }
  })

  it('draws nothing when nobody can say which line is meant', () => {
    expect(lineUnder(4, none, 1.5, 1.5)).toBeNull()
    expect(lineUnder(4, none, 2, 2)).toBeNull()
    expect(lineUnder(4, none, -0.7, 1.5)).toBeNull()
  })

  it('draws no neighbour when a drawn line was touched', () => {
    const line = 5, { x, y } = lineAt(4, line)
    expect(lineUnder(4, none.map((_, i) => i === line), x + 0.5, y + 0.05)).toBeNull()
  })

  it('the last missing line answers to the whole square', () => {
    const [top, , left] = linesOf(4, 5)
    for (const [x, y] of [[1.5, 1.5], [1.5, 1.8], [1.8, 1.5]]) expect(lineUnder(4, without(top), x!, y!)).toBe(top)
    expect(lineUnder(4, without(left), 1.5, 1.5)).toBe(left)
  })

  it('a line that shows itself stays while the finger rolls, and changes when it slides', () => {
    const [top, bottom] = linesOf(4, 5)
    expect(lineUnder(4, none, 1.5, 1.05)).toBe(top)
    expect(lineUnder(4, none, 1.5, 1.55, top)).toBe(top)
    expect(lineUnder(4, none, 1.5, 1.7, top)).toBe(bottom)
    // From dot to dot, as children draw: at the second dot the line is still the same.
    expect(lineUnder(4, none, 2.1, 1, top)).toBe(top)
    expect(lineUnder(4, none, 1.5, -0.8, 1)).toBeNull()
    // Off the board in one quick step, past the lines at its edge.
    expect(lineUnder(4, none, 1.5, 5.2, top)).toBeNull()
  })
})

describe('robot', () => {
  it('always draws a free line, on every size and level', () => {
    const random = seeded(5)
    for (const side of SIDES)
      for (const level of ['easy', 'medium', 'hard'] as const) {
        let game = newSquares(side, 'X')
        while (!squaresResult(game)) {
          const next = draw(game, robotLine(level, tableOf(game), random))
          expect(next).not.toBe(game)
          game = next
        }
      }
  })

  it('knows only which lines are drawn: who drew them and who leads changes nothing', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const random = seeded(11)
      let game = newSquares(4, 'X')
      while (!squaresResult(game)) {
        const asked = new Set<string>()
        const table = new Proxy(tableOf(game), { get: (t, key) => (asked.add(String(key)), Reflect.get(t, key)) })
        const line = robotLine(level, table, seeded(3))
        // Exactly the two things a table shows, and the same answer when everything else is different.
        expect([...asked].sort()).toEqual(['drawn', 'side'])
        const swapped: Squares = { ...game, turn: 'O', lines: game.lines.map((l) => l && (l === 'X' ? 'O' : 'X')), owner: game.owner.map((o) => o && 'X') }
        expect(robotLine(level, tableOf(swapped), seeded(3))).toBe(line)
        game = draw(game, robotLine('medium', tableOf(game), random))
      }
    }
  })

  it('medium slips now and then, but never twice in a row and never on a square that has just been made possible', () => {
    const random = seeded(21)
    for (const side of SIDES) {
      let looked = 0, slips = 0
      for (let n = 0; n < 60; n++) {
        let game = newSquares(side, n % 2 ? 'O' : 'X')
        let memory = NOTHING_YET, slippedBefore = false
        const missing = (g: Squares, square: number) => linesOf(side, square).filter((l) => g.lines[l] === null).length
        const ready = (g: Squares) => g.owner.flatMap((_, s) => (missing(g, s) === 1 ? [s] : []))
        let known: number[] = []
        while (!squaresResult(game)) {
          if (game.turn === 'X') {
            // Somebody who draws anywhere leaves many squares behind.
            game = draw(game, robotLine('easy', tableOf(game), random))
            continue
          }
          const open = ready(game)
          const safe = game.lines.some((l, i) => l === null && squaresOf(side, i).every((s) => missing(game, s) > 2))
          const move = robotMove('medium', tableOf(game), memory, random)
          const next = draw(game, move.line)
          const slipped = open.length > 0 ? next.turn !== game.turn : safe && ready(next).length > 0
          looked++
          if (slipped) {
            slips++
            expect(slippedBefore).toBe(false)
            expect(open.every((s) => known.includes(s))).toBe(true)
          }
          ;({ memory } = move)
          slippedBefore = slipped
          known = ready(next)
          game = next
        }
      }
      expect(slips / looked).toBeGreaterThan(0.02)
      expect(slips / looked).toBeLessThan(0.2)
    }
  })

  /** Four corridors, one above the other: every line that lies is drawn, and the first corridor is open. `used`: nothing is left of the others. */
  const corridors = (used = 0) => {
    const lying = Array.from({ length: 4 * 5 }, (_, i) => i)
    const gone = Array.from({ length: used * 5 }, (_, i) => 4 * 5 + 3 * 5 - 1 - i + 5)
    let game = [...lying, ...gone].reduce(draw, newSquares(4, 'X'))
    return (game = draw(game, linesOf(4, 0)[2]))
  }

  // With many lines left it counts the chains, with few it tries everything.
  it.each([0, 2])('hard leaves the last two squares of a long row to win the next ones (%i rows used up)', (used) => {
    let game = corridors(used)
    const robot = game.turn
    const before = game.owner.filter(Boolean).length
    while (game.turn === robot && !squaresResult(game)) game = draw(game, robotLine('hard', tableOf(game), seeded(1)))
    expect(game.owner.filter(Boolean).length - before).toBe(2)
    // The two squares are a present: one line closes both.
    const present = game.lines.findIndex((l, i) => l === null && draw(game, i).run.length === 2)
    expect(present).toBeGreaterThanOrEqual(0)
    game = draw(game, present)
    while (!squaresResult(game)) game = draw(game, robotLine('hard', tableOf(game), seeded(1)))
    const own = game.owner.slice(0, 16 - 4 * used)
    expect(own.filter((o) => o === robot).length).toBeGreaterThan(own.length / 2)
  })

  it('medium takes all of them there, when it does not slip', () => {
    let game = corridors()
    const robot = game.turn
    const before = game.owner.filter(Boolean).length
    while (game.turn === robot && !squaresResult(game)) game = draw(game, robotLine('medium', tableOf(game), seeded(1)))
    expect(game.owner.filter(Boolean).length - before).toBe(4)
  })

  it('hard decides quickly even with an empty table', () => {
    for (const side of SIDES) robotLine('hard', tableOf(newSquares(side, 'X')), Math.random)
    const started = performance.now()
    for (let i = 0; i < 5; i++) robotLine('hard', tableOf(newSquares(5, 'X')), Math.random)
    const each = (performance.now() - started) / 5
    console.log(`first line of hard on 5x5: ${each.toFixed(1)} ms`)
    expect(each).toBeLessThan(200)
  })
})
