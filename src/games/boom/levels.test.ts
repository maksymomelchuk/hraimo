import { createHash } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { build, planOf, recipeOf, thingsIn } from './levels.ts'
import { MEASURED, PIECE, bring, listedAt } from './lists.ts'
import { NOVELTIES, boardOf, newIn } from './novelties.ts'
import { child } from './players.ts'
import { numbers, seedOf } from './random.ts'
import { FROM } from './recipes.ts'
import { type Board, SETTLED, W, act, begin, cellAt, groupsOf, isWon, movesOf } from './rules.ts'
import { MOST, TOOLS, reward } from './tools.ts'
import { twinsOf } from './twins.ts'

await bring(MEASURED)

const LEVELS = [...Array.from({ length: MEASURED + 700 }, (_, i) => i + 1), 9_999, 10_453, 19_453, 25_453, 123_456, 2 ** 31, Number.MAX_SAFE_INTEGER - 1]
const same = (b: Board) => JSON.stringify([b.cells, b.chocolate, b.net, b.wanted, b.moves])
/** Through the whole list, on a computer that has other things to do. */
const LONG_WALK_MS = 60_000

describe('levels', () => {
  it('moves are chosen for each measured level', async () => {
    for (let piece = 1; piece <= MEASURED / PIECE; piece++) expect((await import(`./moves/${piece}.ts`)).MOVES).toHaveLength(2 * PIECE)
  })

  // When a new rule changes one of these numbers, it is the rule that has to give way.
  it.each([
    [1, SETTLED, 'a147c10200c691c13568742ff6bc3b76af7bce7bc808b0160bf04577dd2222ae'],
    [SETTLED + 1, 10_000, '52d74af8bcecb94a8bb0e027504179b19fa901ebfda1b8590409241f5d6ae6e6'],
  ])('levels %i to %i stay for ever as they were published, and so does what falls in them', (first, last, sum) => {
    const spelled = Array.from({ length: last - first + 1 }, (_, i) => {
      const b = begin(planOf(first + i))
      const { goals, moves } = b.plan
      const look = () => [b.cells.map((p) => p && [p.what, p.kind, p.layers]), [...b.chocolate], [...b.net], [...b.wanted]]
      const before = look()
      for (let n = 0; n < 5; n++) act(b, movesOf(b)[0]!)
      // What came later was not looked at when the first ones were published.
      const later = first > SETTLED ? [b.cloud, b.plan.holes, b.plan.belts, b.plan.things] : []
      return JSON.stringify([goals, moves, before, look(), ...later])
    })
    expect(createHash('sha256').update(spelled.join('\n')).digest('hex')).toBe(sum)
  }, LONG_WALK_MS)

  it('no level begins with a line or without a move, and each has a goal that can be reached', () => {
    for (const level of LEVELS) {
      const plan = planOf(level)
      const b = begin(plan)
      const where = `level ${level}`
      expect(groupsOf(b), where).toEqual([])
      expect(movesOf(b).length, where).toBeGreaterThanOrEqual(4)
      expect(plan.goals.length, where).toBeGreaterThan(0)
      expect(plan.moves, where).toBeGreaterThanOrEqual(8)
      expect(b.cells.every((p, cell) => !!p === plan.floor[cell]), where).toBe(true)
      // Nothing gets at the chocolate below an oven.
      expect(plan.things.some((t) => t.what === 'oven' && plan.chocolate[t.cell]), where).toBe(false)
    }
  }, LONG_WALK_MS)

  it('the same number is the same level, and another try begins the same but falls differently', () => {
    for (const level of [1, 30, 77, 1500]) {
      expect(same(begin(planOf(level)))).toBe(same(begin(planOf(level))))
      const [one, two] = [begin(planOf(level), 0), begin(planOf(level), 1)]
      expect(same(one)).toBe(same(two))
      for (let i = 0; i < 3; i++) act(one, movesOf(one)[0]!)
      for (let i = 0; i < 3; i++) act(two, movesOf(two)[0]!)
      expect(same(one)).not.toBe(same(two))
    }
  })

  it('whatever is played, the board stays whole, every step ends, and there is always a move', () => {
    for (let level = 1; level <= MEASURED; level += 9) {
      const random = numbers(level)
      const plan = planOf(level)
      const b = begin(plan)
      for (let i = 0; i < 25 && !isWon(b); i++) {
        const before = b.moves
        const steps = act(b, child(b, random))!
        const where = `level ${level}, move ${i + 1}`
        expect(b.moves, where).toBe(before - 1)
        expect(steps.length, where).toBeLessThan(120)
        expect(groupsOf(b), where).toEqual([])
        const ids = b.cells.flatMap((p) => p?.id ?? [])
        expect(new Set(ids).size, where).toBe(ids.length)
        if (!isWon(b)) expect(movesOf(b).length, where).toBeGreaterThan(0)
      }
    }
  }, LONG_WALK_MS)

  it('there is still a move when something falls after the mixing', () => {
    const plan = build(8864, recipeOf(8864, 4), 0)
    const b = begin(plan, 34)
    const random = numbers(seedOf(8864, 33, 6))
    let mixed = 0
    for (let i = 0; i < 25 && !isWon(b); i++) {
      if (act(b, child(b, random))!.some((s) => s.do === 'mix')) mixed++
      expect(movesOf(b).length, `move ${i + 1}`).toBeGreaterThan(0)
    }
    expect(mixed).toBeGreaterThan(0)
  })

  it('no two of the measured levels are the same, not even one the mirror of the other', () => {
    expect(twinsOf(Array.from({ length: MEASURED }, (_, i) => ({ level: i + 1, ...listedAt(i + 1) })))).toEqual([])
  })

  it('behind the first ones there are never more than three goals, and three things besides the sweets', () => {
    for (let level = 65; level <= MEASURED; level++) {
      const plan = planOf(level)
      expect(plan.goals.length, `level ${level}`).toBeLessThanOrEqual(3)
      expect(thingsIn(plan), `level ${level}`).toBeLessThanOrEqual(3)
    }
  })

  it('something new lies on the board in its first four levels', () => {
    for (const [what, from] of Object.entries(FROM)) {
      for (let level = from; level < from + 4; level++) {
        const plan = planOf(level)
        const there = what === 'bee' ? plan.bees : what === 'belt' ? plan.belts : what === 'holes' ? plan.holes : what === 'cloud' ? plan.cloud : what === 'jar' ? plan.goals.some((g) => g.what === 'jar') : plan.things.some((t) => t.what === what)
        expect(there, `${what} in level ${level}`).toBeTruthy()
      }
    }
  })

  it('only one new thing at a time', () => {
    expect(new Set(NOVELTIES.map((n) => n.level)).size).toBe(NOVELTIES.length)
    expect(NOVELTIES.map((n) => n.level)).toEqual(NOVELTIES.map((n) => n.level).sort((a, b) => a - b))
  })

  it('a mirrored level is the same one the other way round', () => {
    const one = build(5, { shape: 'steps', kinds: 5, chocolate: ['corners', 1] }, 20)
    const two = build(5, { shape: 'steps', kinds: 5, chocolate: ['corners', 1] }, 20, true)
    expect(two.floor).toEqual(one.floor.map((_, cell) => one.floor[Math.floor(cell / 7) * 7 + 6 - (cell % 7)]))
  })
})

describe('what is new', () => {
  const ids = (level: number, furthest: number, known: string[], seen: string[] = []) => newIn(planOf(level), furthest, new Set(seen), (id) => known.includes(id)).map((n) => n.id)
  const all = NOVELTIES.map((n) => n.id as string)
  const without = (id: string) => all.filter((n) => n !== id)
  const jam = NOVELTIES.find((n) => n.id === 'jam')!.level
  const later = (there: boolean) => Array.from({ length: 200 }, (_, i) => i + 70).find((l) => planOf(l).things.some((t) => t.what === 'jam') === there)!

  it('is shown before its level, once since the app is open', () => {
    expect(ids(jam, jam, without('jam'))).toEqual(['jam'])
    expect(ids(jam, 100, all)).toEqual(['jam'])
    expect(ids(jam, 100, all, ['jam'])).toEqual([])
    expect(ids(jam + 1, jam + 1, all)).toEqual([])
  })
  it('is shown to whoever was further already, as soon as it lies on the board', () => {
    expect(ids(later(false), 300, without('jam'))).toEqual([])
    expect(ids(later(true), 300, without('jam'))).toEqual(['jam'])
    expect(ids(later(false), 300, without('glove'))).toEqual(['glove'])
    expect(ids(2, 300, without('pairs'))).toEqual(['pairs'])
    expect(ids(2, 2, ['slide'])).toEqual([])
  })
})

describe('the small trays that show what is new', () => {
  it.each(NOVELTIES.map((n) => [n.id, n] as const))('%s: nothing bursts before the first move, and every move does something', (_, novelty) => {
    const board = boardOf(novelty)
    const tool = TOOLS.find((t) => t.id === novelty.id)
    expect(groupsOf(board)).toEqual([])
    for (const [x, y, x2, y2] of novelty.moves) {
      const [a, b] = [cellAt(x, y), cellAt(x2, y2)]
      const steps = act(board, tool ? tool.does([a, b]) : a === b ? { do: 'fire', cell: a } : { do: 'swap', a, b })
      expect(steps && steps[0]!.do !== 'back').toBe(true)
    }
  })
})

describe('superpowers', () => {
  it('a level brings the one there are fewest of, only known ones, and never more than fit', () => {
    expect(reward({}, 11)).toBeNull()
    expect(reward({ spoon: 2, whisk: 0 }, 30)).toBe('whisk')
    expect(reward({ spoon: 2, whisk: 1, glove: 0 }, 30)).toBe('whisk')
    expect(reward({ spoon: MOST, whisk: MOST }, 30)).toBeNull()
  })
})

describe('when something is missing', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.resetModules()
  })

  it('without its list a level is still a whole one, made like those behind the first piece', async () => {
    vi.resetModules()
    const alone = await import('./levels.ts')
    for (let level = 1001; level <= MEASURED + 700; level += 7) {
      const { goals, moves } = alone.planOf(level)
      expect(goals.length, `level ${level}`).toBeGreaterThan(0)
      expect(goals.length, `level ${level}`).toBeLessThanOrEqual(3)
      expect(moves).toBeGreaterThanOrEqual(8)
    }
  })

  it('a phone that can be read but is full keeps what was won until the app is closed', async () => {
    const old = JSON.stringify({ level: 53, stars: '1'.repeat(52), tools: { spoon: 2, whisk: 3, glove: 3 } })
    vi.stubGlobal('localStorage', { getItem: (key: string) => (key === 'boom' ? old : null), setItem: () => { throw new Error('full') } })
    vi.resetModules()
    const progress = await import('./progress.ts')
    expect(progress.solve(1, 3)).toEqual({ gift: 'spoon', baked: null })
    progress.spend('whisk')
    expect([progress.starsOf(1), progress.stockOf('spoon'), progress.stockOf('whisk')]).toEqual([3, 3, 2])
  })

  it('what another window has used up stays used up', async () => {
    const kept: Record<string, string> = { boom: JSON.stringify({ level: 53, stars: '1'.repeat(52), tools: { spoon: 2 } }) }
    vi.stubGlobal('localStorage', { getItem: (key: string) => kept[key] ?? null, setItem: (key: string, value: string) => void (kept[key] = value) })
    vi.resetModules()
    const one = await import('./progress.ts')
    vi.resetModules()
    const two = await import('./progress.ts')
    one.spend('spoon')
    two.spend('spoon')
    expect(JSON.parse(kept.boom!).tools.spoon).toBe(0)
  })

  it('what another window has baked already is not new', async () => {
    const kept: Record<string, string> = { boom: JSON.stringify({ level: 8, stars: '1'.repeat(7) }) }
    vi.stubGlobal('localStorage', { getItem: (key: string) => kept[key] ?? null, setItem: (key: string, value: string) => void (kept[key] = value) })
    vi.resetModules()
    const one = await import('./progress.ts')
    vi.resetModules()
    const two = await import('./progress.ts')
    expect(one.solve(8, 1).baked).toBe(0)
    expect(two.solve(8, 2).baked).toBe(null)
  })
})

it('nobody is shown the bee on a tray where it does not come', () => {
  const ids = (level: number) => newIn(planOf(level), 200, new Set(), (id) => id !== 'bee').map((n) => n.id)
  expect(ids(2)).not.toContain('bee')
  expect(ids(70)).toContain('bee')
})

it('in the mirror a mouse and a pie lie on the other side', () => {
  let met = 0
  for (let level = 81; level <= 400; level++) {
    const [one, other] = [false, true].map((mirrored) => build(level, recipeOf(level, listedAt(level).salt), 20, mirrored))
    const of = (plan: typeof one, side: (cell: number) => number) => plan!.things.flatMap(({ cell, what }) => (what === 'mouse' || what === 'pie' ? `${what} ${side(cell)}` : [])).sort()
    const there = of(one, (cell) => cell)
    // Only a tray that is itself alike on both sides can be compared.
    if (!there.length || one!.belts || JSON.stringify(one!.floor) !== JSON.stringify(other!.floor)) continue
    met++
    expect(of(other, (cell) => cell - (cell % W) + W - 1 - (cell % W)), `level ${level}`).toEqual(there)
  }
  expect(met).toBeGreaterThan(5)
})
