import { describe, expect, it } from 'vitest'
import { type Boat, FLEETS, SIZES, type Sea, type Size, around, cellsOf, fits, hide, isFound, known, look, nearestPlace, newBattle, turned, winnerOf } from './rules'
import { seeded } from './seeded'

const legal = (size: Size, boats: readonly Boat[]) => boats.every((boat, i) => fits(size, boat, boats.filter((_, k) => k !== i)))

/** A small sea with a boat of 3 in the upper left corner and three others far away. */
const BOATS: Boat[] = [
  { at: 0, length: 3, down: false },
  { at: 24, length: 2, down: true },
  { at: 26, length: 1, down: false },
  { at: 35, length: 1, down: false },
]
const battle = () => newBattle(6, { X: BOATS, O: BOATS }, 'X')

describe('hiding', () => {
  it.each(SIZES)('the whole fleet lies straight, inside and without touching: %i', (size) => {
    const random = seeded(size)
    const seen = new Set<string>()
    for (let i = 0; i < 200; i++) {
      const boats = hide(size, random)
      expect(boats.map((b) => b.length)).toEqual(FLEETS[size])
      expect(legal(size, boats)).toBe(true)
      const cells = boats.map((b) => cellsOf(size, b))
      cells.forEach((a, k) => cells.slice(k + 1).forEach((b) => expect(a.some((cell) => around(size, cell).some((c) => b.includes(c)))).toBe(false)))
      seen.add(JSON.stringify(boats))
    }
    expect(seen.size).toBeGreaterThan(195)
  })

  it('a boat may not touch another, not even at a corner, and not hang over the edge', () => {
    const others = [BOATS[0]!]
    expect(fits(6, { at: 9, length: 1, down: false }, others)).toBe(false)
    expect(fits(6, { at: 4, length: 1, down: false }, others)).toBe(true)
    expect(fits(6, { at: 16, length: 3, down: false }, others)).toBe(false)
    expect(fits(6, { at: 27, length: 3, down: true }, others)).toBe(false)
  })

  it.each(SIZES)('dragging and turning never leave a boat in a wrong place: %i', (size) => {
    const random = seeded(size + 7)
    let turns = 0
    for (let i = 0; i < 40; i++) {
      let boats = hide(size, random)
      for (let k = 0; k < 20; k++) {
        const index = Math.floor(random() * boats.length)
        const moved = random() < 0.5 ? nearestPlace(size, boats, index, random() * (size + 4) - 2, random() * (size + 4) - 2) : turned(size, boats, index)
        if (moved.down !== boats[index]!.down) turns++
        boats = boats.map((b, n) => (n === index ? moved : b))
        expect(legal(size, boats)).toBe(true)
      }
    }
    expect(turns).toBeGreaterThan(80)
  })

  it('a boat lands where the finger holds it when there is room', () => {
    expect(nearestPlace(6, BOATS, 2, 4.2, 2.9)).toEqual({ at: 22, length: 1, down: false })
  })
})

describe('looking', () => {
  it('a hit goes again, a miss passes the turn, a known square changes nothing', () => {
    const hit = look(battle(), 0)
    expect(hit.turn).toBe('X')
    expect(known(hit.seas.O)[0]).toBe('hit')
    expect(look(hit, 0)).toBe(hit)
    const miss = look(hit, 21)
    expect(miss.turn).toBe('O')
    expect(known(miss.seas.O)[21]).toBe('miss')
    expect(known(miss.seas.X).every((k) => k === null)).toBe(true)
  })

  it('a hit says nothing about the rest of the boat', () => {
    const game = look(battle(), 1)
    expect(known(game.seas.O).filter((k) => k !== null)).toEqual(['hit'])
  })

  it('a whole boat is shown and the squares around it are empty by themselves', () => {
    const game = [0, 1, 2].reduce(look, battle())
    const now = known(game.seas.O)
    expect([0, 1, 2].map((i) => now[i])).toEqual(['found', 'found', 'found'])
    expect([3, 6, 7, 8, 9].map((i) => now[i])).toEqual(Array(5).fill('near'))
    expect(now.filter(Boolean)).toHaveLength(8)
    expect(look(game, 9)).toBe(game)
    expect(game.turn).toBe('X')
  })

  it('whoever finds every boat first wins, and then nothing moves any more', () => {
    const cells = BOATS.flatMap((b) => cellsOf(6, b))
    const almost = cells.slice(0, -1).reduce(look, battle())
    expect(winnerOf(almost)).toBeNull()
    const won = look(almost, cells.at(-1)!)
    expect(winnerOf(won)).toBe('X')
    expect(look(won, 21)).toBe(won)
    const sea: Sea = won.seas.O
    expect(sea.boats.every((b) => isFound(sea, b))).toBe(true)
  })
})
