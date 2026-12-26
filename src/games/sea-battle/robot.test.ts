import { describe, expect, it } from 'vitest'
import { LEVELS, other } from '../../shell/types'
import { robotLook, seenOf } from './robot'
import { type Boat, FLEETS, cellsOf, fits, hide, isFound, known, look } from './rules'
import { seeded } from './seeded'
import { play, start } from './simulate'

describe('robot', () => {
  it.each(LEVELS)('never uses what it could not know: hiding the unseen boats elsewhere changes nothing it does, %s', (level) => {
    const random = seeded(11)
    let compared = 0
    for (let i = 0; i < 6; i++)
      play(8, { X: level, O: level }, 'X', random, (battle) => {
        const sea = battle.seas[other(battle.turn)]
        const now = known(sea)
        // Another fleet that fits everything seen so far: found and hit boats stay, the others move.
        const stays = (boat: Boat) => isFound(sea, boat) || cellsOf(8, boat).some((cell) => sea.looked.includes(cell))
        const same = (boats: Boat[]) => {
          const twin = known({ ...sea, boats })
          return twin.every((k, cell) => k === now[cell])
        }
        for (let tries = 0; tries < 40; tries++) {
          const elsewhere = hide(8, random)
          const boats = sea.boats.map((boat, k) => (stays(boat) ? boat : elsewhere[k]!))
          if (!boats.every((boat, k) => fits(8, boat, boats.filter((_, n) => n !== k))) || !same(boats) || JSON.stringify(boats) === JSON.stringify(sea.boats)) continue
          compared++
          expect(robotLook(level, seenOf({ ...sea, boats }), seeded(5))).toBe(robotLook(level, seenOf(sea), seeded(5)))
          break
        }
      })
    expect(compared).toBeGreaterThan(60)
  })

  it('is told only what lies open on the sea', () => {
    const boats: Boat[] = [{ at: 0, length: 3, down: false }, { at: 24, length: 2, down: true }, { at: 26, length: 1, down: false }, { at: 35, length: 1, down: false }]
    const seen = seenOf({ size: 6, boats, looked: [26, 0, 9] })
    expect(Object.keys(seen).sort()).toEqual(['known', 'left', 'size'])
    expect(seen.left).toEqual([3, 2, 1])
    expect(seen.known.flatMap((k, i) => (k && k !== 'near' ? [`${i} ${k}`] : []))).toEqual(['0 hit', '9 miss', '26 found'])
  })

  it('finds its first boat only as often as luck allows', () => {
    for (const level of LEVELS) {
      const random = seeded(3)
      let lucky = 0
      for (let i = 0; i < 1500; i++) {
        const battle = start(6, 'X', random)
        const cell = robotLook(level, seenOf(battle.seas.O), random)
        if (known(look(battle, cell).seas.O)[cell] !== 'miss') lucky++
      }
      const chance = FLEETS[6].reduce((a, b) => a + b) / 36
      expect(lucky / 1500, level).toBeGreaterThan(chance - 0.06)
      expect(lucky / 1500, level).toBeLessThan(chance + 0.12)
    }
  })

  it('medium and hard follow a hit; after two hits hard looks only along the line', () => {
    const boats: Boat[] = [{ at: 9, length: 4, down: true }, ...hide(8, seeded(1)).slice(1)]
    const [one, two] = [[17], [17, 25]].map((looked) => seenOf({ size: 8, boats: boats.slice(0, 1), looked }))
    for (const level of ['medium', 'hard'] as const)
      for (let seed = 1; seed < 30; seed++) {
        expect([9, 16, 18, 25]).toContain(robotLook(level, one!, seeded(seed)))
        expect(level === 'hard' ? [9, 33] : [9, 16, 18, 24, 26, 33]).toContain(robotLook(level, two!, seeded(seed)))
      }
  })

  it('hard does not look where no boat fits any more', () => {
    // Everything is empty but two single squares and a place for the boat of 2.
    const seen = { size: 6 as const, left: [2], known: Array.from({ length: 36 }, (_, i) => ([0, 14, 28, 29].includes(i) ? null : ('miss' as const))) }
    for (let seed = 1; seed < 20; seed++) expect([28, 29]).toContain(robotLook('hard', seen, seeded(seed)))
  })
})
