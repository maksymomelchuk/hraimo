import { beforeAll, describe, expect, it } from 'vitest'
import { COUNTS, type Count, type Deal, Deck, GAP, onPlate } from './deal.ts'
import { REACHES_MS, ROBOT, hardness, search } from './robot.ts'
import { CREAM_MS, GOAL, NO_POINTS, addPoints, creamMs, resultOf } from './rules.ts'
import { SWEETS } from './sweets.ts'
import { Fingers, NEAR_PX, TAP_MS, firstOf, under } from './touches.ts'

/** The same numbers in every run, so a deal that fails once fails always. */
function numbers(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const KINDS = SWEETS.length
const DEALS = 4000
const dealt = new Map<Count, Deal[]>()
const deals = (count: Count) => {
  if (!dealt.has(count)) {
    const deck = new Deck(KINDS, numbers(count))
    dealt.set(count, Array.from({ length: DEALS }, () => deck.deal(count)))
  }
  return dealt.get(count)!
}
/** The first deals that break the rule: thousands of `expect` would take minutes. */
const wrong = (all: readonly Deal[], isRight: (deal: Deal, i: number) => boolean) => all.filter((d, i) => !isRight(d, i)).slice(0, 2)
const both = ({ plates }: Deal) => [plates.X, plates.O]

describe.each(COUNTS)('%i sweets', (count) => {
  // Thousands of deals take a while on a busy computer.
  beforeAll(() => void deals(count), 60_000)

  it('exactly one lies on both plates, and no other one comes twice', () => {
    expect(
      wrong(deals(count), ({ plates, common }) => {
        const [x, o] = [plates.X, plates.O].map((p) => p.map((s) => s.kind)) as [number[], number[]]
        const shared = x.filter((kind) => o.includes(kind))
        return x.length === count && o.length === count && shared.length === 1 && shared[0] === common && new Set([...x, ...o]).size === 2 * count - 1
      }),
    ).toEqual([])
  })

  it('none touches another one or the rim', () => {
    const ok = 1e-6
    expect(
      wrong(deals(count), (deal) =>
        both(deal).every((plate) =>
          plate.every((a, i) => Math.hypot(a.x, a.y) + a.r <= 1 - GAP + ok && plate.slice(i + 1).every((b) => Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r + GAP - ok)),
        ),
      ),
    ).toEqual([])
  })

  it('never the same one twice in a row', () => {
    expect(wrong(deals(count), (deal, i) => deal.common !== deals(count)[i - 1]?.common)).toEqual([])
  })

  it('nothing gives it away: size, place and turn', () => {
    const rank = Array<number>(count).fill(0)
    const drawn = Array<number>(count).fill(0)
    const quarter = [0, 0, 0, 0]
    const [turns, inside] = [[0, 0, 0, 0], { common: 0, others: 0 }]
    for (const deal of deals(count))
      for (const plate of both(deal)) {
        const it = onPlate(plate, deal.common)
        rank[plate.filter((s) => s.r > it.r).length]!++
        drawn[plate.indexOf(it)]!++
        quarter[(it.x > 0 ? 1 : 0) + (it.y > 0 ? 2 : 0)]!++
        turns[Math.floor(it.turn / 90)]!++
        inside.common += Math.hypot(it.x, it.y)
        inside.others += plate.reduce((sum, s) => sum + (s === it ? 0 : Math.hypot(s.x, s.y)), 0) / (count - 1)
      }
    for (const list of [rank, drawn, quarter, turns]) {
      const usual = (2 * DEALS) / list.length
      for (const n of list) expect(Math.abs(n / usual - 1), list.join(' ')).toBeLessThan(0.15)
    }
    expect(inside.common / inside.others).toBeCloseTo(1, 1)
  })

  it('it is not equally large on both plates', () => {
    const times = deals(count).map(({ plates, common }) => {
      const [a, b] = [onPlate(plates.X, common).r, onPlate(plates.O, common).r]
      return Math.max(a, b) / Math.min(a, b)
    })
    expect(Math.min(...times)).toBeGreaterThan(1)
    expect(times.filter((t) => t > 1.1).length / times.length).toBeGreaterThan(0.7)
  })

  it('all sweets come equally often, and are the right one equally often', () => {
    const [seen, right] = [Array<number>(KINDS).fill(0), Array<number>(KINDS).fill(0)]
    for (const deal of deals(count)) {
      right[deal.common]!++
      for (const plate of both(deal)) for (const s of plate) if (s.kind !== deal.common || plate === deal.plates.X) seen[s.kind]!++
    }
    // Every deck is used up before the next one, so this is nearly exact.
    expect(Math.max(...seen) - Math.min(...seen)).toBeLessThanOrEqual(1)
    const usual = DEALS / KINDS
    expect(Math.min(...right)).toBeGreaterThan(usual * 0.5)
    expect(Math.max(...right)).toBeLessThan(usual * 1.6)
  })
})

describe('points', () => {
  it('seven sweets win', () => {
    let points = NO_POINTS
    for (let i = 1; i < GOAL; i++) expect(resultOf((points = addPoints(points, ['O'])))).toBeNull()
    expect(resultOf(addPoints(points, ['O']))).toEqual({ kind: 'win', winner: 'O' })
    expect(resultOf(addPoints(points, ['X']))).toBeNull()
  })
  it('found in the same moment, both get a point, also the last one', () => {
    expect(addPoints({ X: 2, O: 6 }, ['X', 'O'])).toEqual({ X: 3, O: 7 })
    expect(resultOf(addPoints({ X: 6, O: 6 }, ['X', 'O']))).toEqual({ kind: 'draw' })
  })
  it('the cream gets thicker, and not without end', () => {
    expect([1, 2, 3, 4, 50].map(creamMs)).toEqual([...CREAM_MS, CREAM_MS.at(-1), CREAM_MS.at(-1)])
  })
})

describe('touches', () => {
  const finger = (pointerId: number, timeStamp: number, more = {}) => ({ pointerId, timeStamp, pointerType: 'touch', clientX: 0, clientY: 0, width: 30, height: 30, ...more })

  it('whoever came first, however it was told', () => {
    expect(firstOf({ X: 100, O: 104 })).toEqual(['X'])
    expect(firstOf({ O: 100, X: 104 })).toEqual(['O'])
    expect(firstOf({ O: 100, X: 100 })).toEqual(['X', 'O'])
    expect(firstOf({ O: 100 })).toEqual(['O'])
    expect(firstOf({})).toEqual([])
  })
  it('a right one counts when the finger comes down, a wrong one when it is lifted', () => {
    const fingers = new Fingers()
    expect(fingers.down(finger(1, 0), false)).toBeNull()
    expect(fingers.up(finger(1, 90))).toBe('wrong')
    expect(fingers.down(finger(2, 200), true)).toBe('right')
    expect(fingers.up(finger(2, 290))).toBeNull()
  })
  it('a finger that rests is not wrong and is in nobody\'s way', () => {
    const fingers = new Fingers()
    fingers.down(finger(1, 0), false)
    expect(fingers.down(finger(2, TAP_MS), true)).toBe('right')
    expect(fingers.up(finger(1, 5000))).toBeNull()
  })
  it('pressing slowly is forgiven once, until the plate gets new sweets', () => {
    const fingers = new Fingers()
    const press = (id: number, from: number, ms: number) => {
      fingers.down(finger(id, from), false)
      return fingers.up(finger(id, from + ms))
    }
    expect(press(1, 0, TAP_MS)).toBeNull()
    expect(press(2, 2000, TAP_MS)).toBe('wrong')
    expect(press(3, 4000, 5000)).toBe('wrong')
    fingers.clear()
    expect(press(4, 10_000, 90)).toBe('wrong')
    expect(press(5, 11_000, TAP_MS)).toBeNull()
    expect(press(6, 12_000, TAP_MS)).toBe('wrong')
  })
  it('a thumb that stays does no harm, however long, also when a slow press was forgiven', () => {
    const fingers = new Fingers()
    fingers.down(finger(1, 0), false)
    fingers.down(finger(2, 1000), false)
    expect(fingers.up(finger(2, 2000))).toBeNull()
    expect(fingers.down(finger(3, 60_000), true)).toBe('right')
  })
  it('a whole hand finds nothing: not as a palm, and not as many fingers', () => {
    const fingers = new Fingers()
    expect(fingers.down(finger(1, 0, { width: 110 }), true)).toBeNull()
    expect(fingers.up(finger(1, 50))).toBeNull()
    fingers.down(finger(2, 100), false)
    expect(fingers.down(finger(3, 110), true)).toBeNull()
    // Nor is the right one punished.
    expect(fingers.up(finger(3, 150))).toBeNull()
  })
  it('a mouse does not rest', () => expect(new Fingers().down(finger(1, 0, { pointerType: 'mouse' }), false)).toBe('wrong'))
  it('a finger that the phone has taken away did nothing', () => {
    const fingers = new Fingers()
    fingers.down(finger(1, 0), false)
    fingers.forget({ pointerId: 1 })
    expect(fingers.up(finger(1, 60))).toBeNull()
  })
  it('close beside the right one is right, close beside a wrong one is nothing', () => {
    const circles = [
      { kind: 3, x: 0, y: 0, r: 20 },
      { kind: 5, x: 50, y: 0, r: 20 },
    ]
    expect(under(circles, 5, 0, 0)).toBe(3)
    expect(under(circles, 5, 50, 19)).toBe(5)
    expect(under(circles, 5, 50, 20 + NEAR_PX)).toBe(5)
    expect(under(circles, 5, 50, 21 + NEAR_PX)).toBeNull()
    expect(under(circles, 5, 0, 22)).toBeNull()
    // Both are near: what lies under the finger counts.
    expect(under(circles, 5, 19, 0)).toBe(3)
  })
})

describe('robot', () => {
  const searches = (level: keyof typeof ROBOT, count: Count) => {
    const random = numbers(7)
    return deals(count).map((deal) => ({ deal, ...search(deal, level, random) }))
  }
  const middle = (list: number[]) => list.sort((a, b) => a - b)[list.length >> 1]!

  it.each(['easy', 'medium', 'hard'] as const)('%s: looks from sweet to sweet and ends on the right one', (level) => {
    const all = searches(level, 8)
    expect(
      all.filter(({ deal, looks, takes }) => {
        const own = deal.plates.O.map((s) => s.kind)
        const kinds = looks.map((l) => l.kind)
        return (
          takes < ROBOT[level].atLeast ||
          kinds.at(-1) !== deal.common ||
          kinds.slice(0, -1).includes(deal.common) ||
          kinds.some((k, i) => !own.includes(k) || k === kinds[i - 1]) ||
          looks.some((l, i) => l.at < 0 || l.at >= takes || (i > 0 && l.at <= looks[i - 1]!.at)) ||
          // Everybody sees where it reaches before it touches.
          takes - looks.at(-1)!.at < REACHES_MS
        )
      }).length,
    ).toBe(0)
  })
  it('needs longer on a lower level, and for more or smaller sweets', () => {
    for (const count of COUNTS) {
      const [easy, medium, hard] = (['easy', 'medium', 'hard'] as const).map((level) => middle(searches(level, count).map((s) => s.takes)))
      expect(easy!).toBeGreaterThan(medium! * 1.6)
      expect(medium!).toBeGreaterThan(hard! * 1.6)
    }
    const times = COUNTS.map((count) => middle(searches('medium', count).map((s) => s.takes)))
    expect(times).toEqual([...times].sort((a, b) => a - b))
    const byHardness = searches('hard', 10).sort((a, b) => hardness(a.deal) - hardness(b.deal))
    const third = Math.floor(byHardness.length / 3)
    expect(middle(byHardness.slice(-third).map((s) => s.takes))).toBeGreaterThan(middle(byHardness.slice(0, third).map((s) => s.takes)) * 1.15)
  })
})

describe('sweets', () => {
  it('each has its own name and picture, and its circle lies in the picture', () => {
    expect(KINDS).toBeGreaterThanOrEqual(50)
    expect(new Set(SWEETS.map((s) => s.name)).size).toBe(KINDS)
    expect(new Set(SWEETS.map((s) => s.picture)).size).toBe(KINDS)
    for (const { name, circle } of SWEETS) {
      const [x, y, r] = circle
      expect(r, name).toBeGreaterThan(0.3)
      expect(r, name).toBeLessThan(0.72)
      expect(Math.max(Math.abs(x - 0.5), Math.abs(y - 0.5)), name).toBeLessThan(0.2)
    }
  })
})
