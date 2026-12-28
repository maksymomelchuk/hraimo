import { describe, expect, it } from 'vitest'
import { pieceFrom } from './novelties.ts'
import { type Action, type Board, CELLS, type Goal, type Plan, type Step, SETTLED, W, act, beeTarget, belowOf, begin, cellAt, copyOf, finale, groupsOf, isWon, movesOf, neighbours, signOf, starsFor } from './rules.ts'
import { staysFor } from './stage.ts'

/** A board from words, one for each row: 1 to 6 are sweets, the letters those of novelties.ts, a dot is a hole; * chocolate, # caramel, ~ flour. What is missing below is no floor. */
function boardOf(rows: string[], more: Partial<Plan> = {}): Board {
  const signs = Array.from({ length: CELLS }, (_, cell) => rows[Math.floor(cell / W)]?.split(' ').filter(Boolean)[cell % W] ?? '.')
  const plan: Plan = { level: 1, kinds: [0, 1, 2, 3], floor: signs.map((s) => s[0] !== '.'), things: [], chocolate: signs.map((s) => (s.includes('*') ? 1 : 0)), net: signs.map((s) => s.includes('#')), goals: [], cakes: 0, moves: 20, ...more }
  const open = { ...plan, floor: signs.map(() => true), net: signs.map(() => false) }
  const b = begin(open)
  b.plan = plan
  b.net = [...plan.net]
  b.wanted = plan.goals.map((g) => g.count)
  b.cloud = signs.some((s) => s.includes('~')) ? signs.map((s) => s.includes('~')) : []
  b.cells = signs.map((sign, i) => (sign[0] === '.' ? null : pieceFrom(sign === 'V' ? 'V3' : sign, 1000 + i)))
  return b
}
const at = cellAt
const swap = (x: number, y: number, x2: number, y2: number): Action => ({ do: 'swap', a: at(x, y), b: at(x2, y2) })
type Boom = Extract<Step, { do: 'boom' }>
const firstBoom = (steps: Step[] | null) => steps?.find((s): s is Boom => s.do === 'boom')
const madeBy = (steps: Step[] | null) => firstBoom(steps)?.made.map((m) => m.piece.what)
const hitBy = (steps: Step[] | null) => [...new Set(firstBoom(steps)!.hits.filter((h) => h.piece).map((h) => h.cell))].sort((a, b) => a - b)

/** Nothing is missing, doubled, or left hanging in the air. */
function whole(b: Board) {
  const ids = b.cells.flatMap((p) => p?.id ?? [])
  expect(new Set(ids).size).toBe(ids.length)
  expect(groupsOf(b)).toEqual([])
  b.cells.forEach((piece, cell) => piece && expect(b.plan.floor[cell]).toBe(true))
}

const QUIET = ['1 2 3 4 1 2 3', '3 4 1 2 3 4 1', '2 1 4 3 2 1 4', '4 3 2 1 4 3 2']

describe('swapping', () => {
  it('three in a row burst and cost one move; the board fills up again', () => {
    const b = boardOf(['1 1 2 1 3', '3 4 1 4 2', '2 3 4 3 4'])
    const steps = act(b, swap(2, 0, 2, 1))
    expect(steps?.map((s) => s.do).slice(0, 3)).toEqual(['swap', 'boom', 'fall'])
    expect(b.moves).toBe(19)
    expect(b.cells.filter(Boolean)).toHaveLength(15)
    whole(b)
  })
  it('a swap from which nothing comes goes back, costs nothing and changes nothing', () => {
    const b = boardOf(QUIET)
    const before = copyOf(b)
    expect(act(b, swap(0, 0, 1, 0))).toEqual([{ do: 'back', a: 0, b: 1 }])
    expect(b).toEqual(before)
  })
  it('is not possible across a hole, with a box, in caramel or between squares that do not touch', () => {
    const b = boardOf(['1 . 2 B', '3 4# 1 2'])
    for (const action of [swap(0, 0, 1, 0), swap(2, 0, 3, 0), swap(0, 1, 1, 1), swap(0, 0, 2, 0)]) expect(act(b, action)).toBeNull()
    expect(b.moves).toBe(20)
  })
  it('the end of one row is no neighbour of the beginning of the next', () => {
    expect(act(boardOf(QUIET), { do: 'swap', a: at(6, 0), b: at(0, 1) })).toBeNull()
  })
})

describe('special sweets', () => {
  it('four become a rolling pin that rolls the way the finger went', () => {
    expect(madeBy(act(boardOf(['3 4 1 2 3', '1 1 3 1 4', '2 4 2 3 2']), swap(2, 0, 2, 1)))).toEqual(['pin-col'])
    expect(madeBy(act(boardOf(['3 1 2', '4 1 3', '1 4 1', '3 1 4']), swap(0, 2, 1, 2)))).toEqual(['pin-row'])
  })
  it('a corner becomes a pot, five become a doughnut, three nothing', () => {
    expect(madeBy(act(boardOf(['4 3 1 2 4', '3 2 1 3 2', '1 1 4 3 2', '2 3 1 4 3']), swap(2, 3, 2, 2)))).toEqual(['pot'])
    expect(madeBy(act(boardOf(['2 3 1 3 2', '1 1 4 1 1', '3 2 3 4 3']), swap(2, 0, 2, 1)))).toEqual(['ring'])
    expect(madeBy(act(boardOf(['3 4 1 2', '1 1 3 4', '2 3 4 2']), swap(2, 0, 2, 1)))).toEqual([])
  })
  it('a pin takes its row or column, a pot everything around it, a tap is enough', () => {
    const row = act(boardOf(['1 2 3 4 1', '3 4 - 2 3', '2 1 4 3 2']), { do: 'fire', cell: at(2, 1) })
    expect(hitBy(row)).toEqual([7, 8, 9, 10, 11])
    const around = act(boardOf(['1 2 3 4 1', '3 4 1 2 3', '2 1 P 3 2', '4 3 2 1 4', '1 2 3 4 1']), { do: 'fire', cell: at(2, 2) })
    expect(hitBy(around)).toHaveLength(13)
  })
  it('a doughnut takes all of the kind it is swapped with', () => {
    const b = boardOf(['1 2 3 4 1', '3 O 1 2 3', '2 1 4 3 2'])
    const kinds = firstBoom(act(b, swap(1, 1, 2, 1)))!.hits.flatMap((h) => (h.piece && h.piece.kind >= 0 ? h.piece.kind : []))
    expect(kinds).toEqual([0, 0, 0, 0])
  })
  it('chocolate under two of them melts, wherever they go off', () => {
    const b = boardOf(['2 3 2 3 2 3 1', '3 2 3 2 3 2 3', '2 O* P* 3 2 3 2'], { goals: [{ what: 'chocolate', kind: -1, count: 2 }] })
    act(b, swap(1, 2, 2, 2), true)
    expect([b.chocolate[at(1, 2)], b.chocolate[at(2, 2)]]).toEqual([0, 0])
  })
  it('one that is hit goes off too', () => {
    const steps = act(boardOf(['1 2 3 4 1', '3 - 1 | 3', '2 1 4 3 2']), { do: 'fire', cell: at(1, 1) })
    expect(firstBoom(steps)!.blasts.map((b) => b.what)).toEqual(['pin-row', 'pin-col'])
  })
  const tray = (one: string, two: string) => ['1 2 3 4 1 2 3', '3 4 1 2 3 4 1', '2 1 4 3 2 1 4', `4 3 ${one} ${two} 4 3 2`, '1 2 3 4 1 2 3', '3 4 1 2 3 4 1', '2 1 4 3 2 1 4']
  it.each([
    ['-', '|', 'cross', 13],
    ['-', 'P', 'wide-cross', 33],
    ['P', 'P', 'big-pot', 35],
    ['O', 'O', 'everything', 49],
  ])('%s and %s together are a %s', (one, two, what, count) => {
    const steps = act(boardOf(tray(one, two)), swap(2, 3, 3, 3))
    expect(firstBoom(steps)!.blasts[0]!.what).toBe(what)
    expect(hitBy(steps).length).toBeGreaterThanOrEqual(count)
  })
  it.each(['-', 'P'])('a doughnut and %s turn a whole kind into them, and all go off', (other) => {
    const steps = act(boardOf(tray('O', other)), swap(2, 3, 3, 3))!
    const turn = steps.find((s) => s.do === 'turn')!
    expect(turn.do === 'turn' && turn.pieces.length).toBeGreaterThan(8)
    expect(firstBoom(steps)!.blasts.length).toBeGreaterThan(8)
  })
})

describe('a third doughnut', () => {
  it.each([0, 6, 42, 48])('at %i goes off although two others have left nothing to collect', (far) => {
    const b = boardOf(Array.from({ length: 7 }, (_, y) => (y % 2 ? '3 4 1 2 3 4 1' : '1 2 3 4 1 2 3')))
    for (const cell of [24, 25, far]) b.cells[cell] = { id: 2000 + cell, what: 'ring', kind: -1, layers: 1 }
    const { hits, blasts } = firstBoom(act(b, { do: 'swap', a: 24, b: 25 }))!
    expect(hits.some((h) => h.cell === far)).toBe(true)
    // A browser refuses to move anything for less than no time, and then the board would stand still for ever.
    for (const hit of hits) expect(staysFor(hit, hits, blasts)).toBeGreaterThanOrEqual(0)
  })
})

describe('what lies on the board', () => {
  it('chocolate melts under what bursts, and counts', () => {
    const b = boardOf(['3 2 1 4', '1* 1* 3* 2', '2 4 3 4'], { goals: [{ what: 'chocolate', kind: -1, count: 3 }] })
    act(b, swap(2, 0, 2, 1))
    expect(isWon(b)).toBe(true)
  })
  it('a box feels what bursts beside it, once for each boom', () => {
    const b = boardOf(['2 3 1 4', '1 1 2 3', '3 B 4 2'], { goals: [{ what: 'box', kind: -1, count: 1 }] })
    b.cells[at(1, 2)] = { ...b.cells[at(1, 2)]!, layers: 3 }
    const boom = firstBoom(act(b, swap(2, 0, 2, 1)))!
    expect(boom.hits.filter((h) => h.cell === at(1, 2))).toHaveLength(1)
  })
  it('caramel holds a sweet until a line goes through it', () => {
    const b = boardOf(['3 2 1 4', '1# 1# 3 2', '2 4 3 4'])
    act(b, swap(2, 0, 2, 1))
    expect(b.net.some(Boolean)).toBe(false)
  })
  it('a cake is never hurt and has arrived at the bottom of its column', () => {
    const b = boardOf(['3 K 2 4', '2 3 4 1', '1 2 1 1', '4 1 3 2'], { goals: [{ what: 'cake', kind: -1, count: 1 }] })
    b.cells[at(1, 1)] = { id: 1, what: 'pin-row', kind: -1, layers: 1 }
    act(b, { do: 'fire', cell: at(1, 1) })
    expect(b.cells.some((p) => p?.what === 'cake')).toBe(true)
    const low = boardOf(['3 2 4', '2 K 1', '4 | 3'], { goals: [{ what: 'cake', kind: -1, count: 1 }] })
    const steps = act(low, { do: 'fire', cell: at(1, 2) })!
    expect(steps.some((s) => s.do === 'arrive')).toBe(true)
    expect(isWon(low)).toBe(true)
  })
  it('jam runs on after a move that did not touch it, and stays after one that did', () => {
    const goals = [{ what: 'jam' as const, kind: -1, count: 1 }]
    const calm = boardOf(['1 1 3 1 2', '3 4 1 4 3', '2 3 4 2 4', '4 2 3 1 J'], { goals })
    const steps = act(calm, swap(2, 0, 2, 1))!
    if (!steps.some((s) => s.do === 'boom' && s.hits.some((h) => h.piece?.what === 'jam'))) {
      expect(calm.wanted).toEqual([2])
      expect(calm.cells.filter((p) => p?.what === 'jam')).toHaveLength(2)
    }
    const hit = boardOf(['2 3 1 4', '1 1 2 3', '3 J 4 2'], { goals })
    act(hit, swap(2, 0, 2, 1))
    expect(isWon(hit)).toBe(true)
  })
  it('an oven bakes after three hits and is cold again', () => {
    const b = boardOf(['2 3 1 4 2', '1 1 4 3 4', '4 V 3 2 3', '3 2 4 1 2'], { goals: [{ what: 'oven', kind: -1, count: 5 }] })
    b.cells[at(1, 2)] = { ...b.cells[at(1, 2)]!, layers: 1 }
    const steps = act(b, swap(2, 0, 2, 1))!
    expect(steps.some((s) => s.do === 'turn' && s.why === 'oven' && s.pieces.length === 2)).toBe(true)
    expect(b.wanted[0]).toBeLessThan(5)
    expect(b.cells.find((p) => p?.what === 'oven')!.layers).toBeGreaterThan(0)
  })
  it('sweets slide around what stands in their way', () => {
    const b = boardOf(['1 2 3 4', '3 B 4 2', '2 | 1 3', '4 3 2 1'])
    act(b, { do: 'fire', cell: at(1, 2) })
    expect(b.cells.slice(0, 28).every((p, cell) => p || !b.plan.floor[cell])).toBe(true)
  })
})

const goal = (what: Goal['what'], count: number, kind = -1): Goal => ({ what, kind, count })
const doneBy = <D extends Step['do']>(steps: Step[] | null, what: D) => steps?.find((s): s is Extract<Step, { do: D }> => s.do === what)
const cellOf = (b: Board, what: string) => b.cells.findIndex((p) => p?.what === what)

describe('the bee', () => {
  const SQUARE = ['2 3 4 3 4', '1 4 1 2 3', '1 1 3 4 2', '3 2 4 B 4']
  const plan = { bees: true, goals: [goal('box', 1)] }
  it('flies where it was shown, however many moves are left', () => {
    for (let moves = 1; moves <= 30; moves++) {
      const b = boardOf(['B 3 4 3 B', '1 4 E 2 3', 'B 1 3 4 B'], { bees: true, goals: [goal('box', 4)] })
      b.moves = moves
      const from = at(2, 1)
      const to = beeTarget(b, from)
      expect(firstBoom(act(b, { do: 'fire', cell: from }))!.blasts, `${moves} moves`).toMatchObject([{ what: 'bee', cell: from, to }])
    }
  })
  it('comes from four in a square, but not in the levels from before', () => {
    expect(madeBy(act(boardOf(SQUARE, plan), swap(2, 1, 1, 1)))).toEqual(['bee'])
    expect(act(boardOf(SQUARE), swap(2, 1, 1, 1))).toEqual([{ do: 'back', a: at(2, 1), b: at(1, 1) }])
  })
  it('a longer line wins over the square', () => {
    expect(madeBy(act(boardOf(['2 1 1 3 4', '1 1 2 1 3', '3 4 1 2 4'], { bees: true }), swap(2, 2, 2, 1)))).toEqual(['pin-col'])
  })
  it('flies where it was said to, and that is where the goal needs it', () => {
    const b = boardOf(['2 3 4 3 2', '3 E 1 2 3', '1 2 3 4 1', '3 1 4 B 2'], plan)
    const from = at(1, 1)
    const to = beeTarget(b, from)
    expect(to).toBe(at(3, 3))
    const steps = act(b, { do: 'fire', cell: from })
    expect(firstBoom(steps)!.blasts).toMatchObject([{ what: 'bee', cell: from, to }])
    expect(isWon(b)).toBe(true)
  })
  it('two of them make three, each with a place of its own; another special one is carried along', () => {
    const two = act(boardOf(['2 3 4 3 2', '3 E E 2 3', '1 2 3 4 1', 'B 1 4 B 2'], { bees: true, goals: [goal('box', 2)] }), swap(1, 1, 2, 1))
    expect(new Set(firstBoom(two)!.blasts.map((x) => x.to)).size).toBe(3)
    const pot = firstBoom(act(boardOf(['2 3 4 3 2', '3 E P 2 3', '1 2 3 4 1', '3 1 4 B 2'], plan), swap(1, 1, 2, 1)))!
    expect(pot.blasts).toMatchObject([{ what: 'bee', brings: 'pot', to: at(3, 3) }, { what: 'pot', cell: at(3, 3) }])
  })
  it('flies on when somebody was there before it, but not in the levels that stay as they are', () => {
    const wanted = { bees: true, goals: [goal('box', 2)] }
    const flights = (level: number) => {
      const b = boardOf(['- E 2 3 B', '1 2 3 4 1', '3 4 1 2 3', '1 2 3 4 B2'], { ...wanted, level })
      const { blasts } = firstBoom(act(b, { do: 'fire', cell: at(0, 0) }))!
      return { left: b.cells[at(4, 3)]!.layers, ways: blasts.filter((x) => x.what === 'bee').map((x) => [x.cell, x.to]) }
    }
    const [box, other] = [at(4, 0), at(4, 3)]
    expect(flights(SETTLED + 1)).toEqual({ left: 1, ways: [[at(1, 0), box], [box, other]] })
    expect(flights(SETTLED)).toEqual({ left: 2, ways: [[at(1, 0), box]] })
  })
})

describe('the mouse', () => {
  const plan = { bees: true, goals: [goal('mouse', 1)] }
  it('runs one square after each move and eats the sweet there, and is fat after some', () => {
    const b = boardOf(['1 1 2 1 3', '3 4 1 4 2', '2 3 4 3 4', '4 M 3 2 1'], plan)
    const from = at(1, 3)
    const { runs } = doneBy(act(b, swap(2, 0, 2, 1)), 'run')!
    expect(runs).toHaveLength(1)
    expect(runs[0]).toMatchObject({ from, mouse: { layers: 2 }, eaten: { what: 'sweet' } })
    expect(neighbours(from)).toContain(runs[0]!.to)
    whole(b)
  })
  it('is caught by what bursts beside it, however much it has eaten, and leaves a pot when it was full', () => {
    for (const [size, left] of [[1, []], [4, ['pot']]] as const) {
      const b = boardOf(['1 1 2 4 3', `3 M${size} 1 4 2`, '2 3 4 3 4'], plan)
      const steps = act(b, swap(2, 0, 2, 1))
      expect(madeBy(steps)).toEqual(left)
      expect(isWon(b)).toBe(true)
    }
  })
  it('there is always another one while some are wanted', () => {
    const b = boardOf(['1 1 2 1 3', '3 M 1 4 2', '2 3 4 3 4'], { bees: true, goals: [goal('mouse', 3)] })
    expect(doneBy(act(b, swap(2, 0, 2, 1)), 'come')).toBeDefined()
    expect(cellOf(b, 'mouse')).toBeGreaterThanOrEqual(0)
  })
})

describe('the conveyor', () => {
  const rows = ['1 1 2 1 3', '3 4 1 4 2', '2 3 4 3 4', '4 1 3 2 1']
  const belt = [0, 1, 2, 3, 4].map((x) => at(x, 3))
  it('carries everything one square on after a move, and the last one back to the beginning', () => {
    const b = boardOf(rows, { bees: true, belts: [belt], goals: [goal('box', 1)] })
    const before = belt.map((c) => b.cells[c]!.id)
    const { ways } = doneBy(act(b, swap(2, 0, 2, 1)), 'roll')!
    expect(ways.map((w) => [w.piece.id, w.from, w.to])).toEqual(before.map((id, i) => [id, belt[i], belt[(i + 1) % 5]]))
    whole(b)
  })
  it('stands still when nothing was moved, and for a superpower', () => {
    const b = boardOf(rows, { bees: true, belts: [belt], goals: [goal('box', 1)] })
    expect(doneBy(act(b, swap(0, 0, 0, 1)), 'roll')).toBeUndefined()
    expect(doneBy(act(b, { do: 'spoon', cell: 0 }), 'roll')).toBeUndefined()
  })
})

describe('the pie', () => {
  const plan = { bees: true, fuse: 5, goals: [goal('pie', 2)] }
  it('counts the moves, and burns to coal that has to be cleared away', () => {
    const b = boardOf(['1 1 2 1 3', '3 4 1 4 2', '2 3 4 3 4', '4 I2 3 2 I1'], plan)
    const { pies, burnt } = doneBy(act(b, swap(2, 0, 2, 1)), 'tick')!
    expect(pies.map((p) => p.piece.layers)).toEqual([1])
    expect(burnt).toMatchObject([{ cell: at(4, 3), piece: { what: 'coal', layers: 2 } }])
    // A burnt one is no use, so both are still wanted.
    expect(b.wanted).toEqual([2])
  })
  it('is saved by what bursts beside it, and another one is on its way', () => {
    const b = boardOf(['1 1 2 1 3', '3 I1 1 4 2', '2 3 4 3 4', '4 1 3 2 1'], plan)
    act(b, swap(2, 0, 2, 1))
    expect(b.wanted).toEqual([1])
    expect(b.piesDue + b.cells.filter((p) => p?.what === 'pie').length).toBe(1)
  })
})

describe('the jar with a lid', () => {
  const plan = { bees: true, goals: [goal('jar', 2)] }
  it('opens and shuts in turn, and only gives something while it is open', () => {
    const b = boardOf(['1 1 2 4 3', '3 T 1 4 2', '2 3 4 3 L'], plan)
    const steps = act(b, swap(2, 0, 2, 1))
    expect(b.wanted).toEqual([1])
    expect(doneBy(steps, 'lids')!.jars).toMatchObject([{ cell: at(4, 2), piece: { what: 'jar' } }])
    const shut = boardOf(['1 1 2 4 3', '3 L 1 4 2', '2 3 4 3 4'], plan)
    act(shut, swap(2, 0, 2, 1), true)
    expect(shut.wanted).toEqual([2])
  })
  it('only rattles under a pin while it is shut, and no spoon is wasted on it', () => {
    const b = boardOf(['1 2 3 4', '3 - L 2', '2 1 4 3'], plan)
    expect(act(copyOf(b), { do: 'spoon', cell: at(2, 1) })).toBeNull()
    const hit = firstBoom(act(b, { do: 'fire', cell: at(1, 1) }))!.hits.find((h) => h.cell === at(2, 1))
    expect(hit).toMatchObject({ gone: false, now: { what: 'lid', layers: 1 } })
    expect(b.wanted).toEqual([2])
  })
})

describe('the basket', () => {
  const plan = { bees: true, goals: [goal('basket', 1)] }
  it('takes its own sweet from beside it, and no other', () => {
    const own = boardOf(['1 1 2 4 3', '3 Q11 1 4 2', '2 3 4 3 4'], plan)
    const { hits } = firstBoom(act(own, swap(2, 0, 2, 1)))!
    expect(isWon(own)).toBe(true)
    // The sweet above it goes in, those that lie further away do not.
    expect(hits.filter((h) => h.into === at(1, 1)).map((h) => h.cell)).toEqual([at(1, 0)])
    const other = boardOf(['1 1 2 4 3', '3 Q21 1 4 2', '2 3 4 3 4'], plan)
    act(other, swap(2, 0, 2, 1), true)
    expect(other.wanted).toEqual([1])
  })
  it('is not hurt by a blast, but takes what the blast sets free beside it', () => {
    const b = boardOf(['2 3 2 3 4', '3 - Q12 1 4', '4 2 3 2 3'], plan)
    act(b, { do: 'fire', cell: at(1, 1) }, true)
    expect(b.cells[at(2, 1)]).toMatchObject({ what: 'basket', layers: 1 })
  })
})

describe('the fountain', () => {
  const plan = { bees: true, goals: [goal('chocolate', 1), goal('box', 1)] }
  it('runs over when nobody has touched it for long enough, and that has to be cleared away too', () => {
    const b = boardOf(['1 1 2 1 3 4 2', '3 4 1 4 2 3 1', '2 3 4 3 4 1 2', '4 1 3 2 1 2 F1', '1* 2 4 3 2 4 3', '3 4 1 2 3 1 4'], plan)
    const { drops, fountains } = doneBy(act(b, swap(2, 0, 2, 1)), 'pour')!
    expect(drops).toHaveLength(2)
    expect(fountains[0]!.piece.layers).toBe(3)
    expect(b.wanted[0]).toBe(b.chocolate.filter(Boolean).length)
  })
  it('begins anew after a hit, and never goes away', () => {
    const b = boardOf(['1 1 2 4 3', '3 F1 1 4 2', '2 3 4 3 4'], { ...plan, goals: [goal('box', 1)] })
    const pour = doneBy(act(b, swap(2, 0, 2, 1)), 'pour')!
    expect(pour.drops).toEqual([])
    expect(pour.fountains).toMatchObject([{ cell: at(1, 1), piece: { layers: 3 } }])
  })
  it('is not fuller after a superpower, which costs no move', () => {
    const b = boardOf(['1 2 3 4 3', '3 F1 1 4 2', '2 3 4 3 4'], plan)
    act(b, { do: 'spoon', cell: at(1, 1) })
    expect(b.cells[at(1, 1)]!.layers).toBe(3)
  })
})

describe('two holes', () => {
  // The first column goes on in the last one.
  const holes = [[at(0, 3), at(4, 0)]] as const
  const rows = ['1 2 3 4 1', '3 4 1 2 3', '2 1 4 3 2', '4 3 2 1 4']
  it('what falls into the first comes out of the second, in the same order', () => {
    const b = boardOf(rows, { bees: true, holes, goals: [goal('box', 1)] })
    b.cells[at(4, 3)] = { id: 7, what: 'pot', kind: -1, layers: 1 }
    const low = b.cells[at(0, 3)]!.id
    const steps = act(b, { do: 'fire', cell: at(4, 3) }, false)
    const way = doneBy(steps, 'fall')!.ways.find((w) => w.piece.id === low)!
    expect(way.path.some((p) => p.hole && p.cell === at(4, 0))).toBe(true)
    whole(b)
  })
  it('come to rest although what lies above them is blocked', () => {
    const blocked = boardOf(['1 B 3 4 1', 'B 4 1 B B', '2 1 4 3 2', '4 3 2 1 4'], { bees: true, holes: [[at(0, 3), at(3, 0)], [at(4, 3), at(1, 1)]], goals: [goal('box', 9)] })
    blocked.cells[at(2, 3)] = { id: 7, what: 'pin-row', kind: -1, layers: 1 }
    expect(act(blocked, { do: 'fire', cell: at(2, 3) })!.length).toBeLessThan(60)
  })
  it('one that leads to another lets things through both', () => {
    const two = [[at(6, 3), at(3, 0)], [at(3, 3), at(0, 0)]] as const
    const b = boardOf(['1 . . 2 . . 3', '2 . . 3 . . 1', '1 . . 2 . . 4', '4 . . 1 . . 2'], { bees: true, holes: two, goals: [goal('box', 1)] })
    const low = b.cells[at(6, 3)]!.id
    // Both lower columns are nearly empty, so what stood lowest in the last one has a long way.
    for (const x of [0, 3]) for (let y = 0; y < 4; y++) if (x || y < 3) b.cells[at(x, y)] = null
    b.cells[at(0, 3)] = { id: 7, what: 'pin-col', kind: -1, layers: 1 }
    const way = doneBy(act(b, { do: 'fire', cell: at(0, 3) }), 'fall')!.ways.find((w) => w.piece.id === low)!
    expect(way.path.filter((p) => p.hole)).toHaveLength(2)
    expect(b.cells.filter(Boolean)).toHaveLength(12)
    whole(b)
  })
  it('a cake goes through and arrives below the second one', () => {
    const b = boardOf(rows, { bees: true, holes, goals: [goal('cake', 1)] })
    expect([belowOf(b.plan, at(0, 3)), belowOf(b.plan, at(4, 3))]).toEqual([at(4, 0), -1])
    b.cells[at(0, 3)] = { id: 7, what: 'cake', kind: -1, layers: 1 }
    act(b, { do: 'whisk' })
    for (let i = 0; i < 60 && !isWon(b); i++) act(b, movesOf(b)[i % movesOf(b).length]!)
    expect(isWon(b)).toBe(true)
  })
})

describe('the giant biscuit', () => {
  const plan = { bees: true, goals: [goal('giant', 1)] }
  const rows = ['1 1 2 1 3', '4 G1 G2 4 2', '2 G3 G4 3 4', '4 1 3 2 1']
  it('each quarter is eaten from its own side, and it stays until all are', () => {
    const b = boardOf(['1 1 2 1 3', '4 3 1 4 2', '2 G1 G2 3 4', '3 G3 G4 1 2', '4 1 3 2 1'], plan)
    act(b, swap(2, 0, 2, 1), true)
    expect(b.wanted).toEqual([1])
    b.cells[at(0, 2)] = { id: 7, what: 'pin-row', kind: -1, layers: 1 }
    act(b, { do: 'fire', cell: at(0, 2) }, true)
    expect([14, 15, 16, 17, 21, 22, 23].filter((c) => b.cells[c]?.what === 'giant' && !b.cells[c]!.layers)).toEqual([at(1, 2), at(2, 2)])
  })
  it('leaves something special in each of its squares', () => {
    const b = boardOf(rows, plan)
    for (const cell of [at(1, 1), at(2, 1), at(1, 2)]) act(b, { do: 'spoon', cell }, true)
    expect(act(copyOf(b), { do: 'spoon', cell: at(1, 1) })).toBeNull()
    expect(madeBy(act(b, { do: 'spoon', cell: at(2, 2) }, true))).toEqual(['pin-row', 'bee', 'pot', 'pin-col'])
    expect(isWon(b)).toBe(true)
  })
})

describe('the cloud of flour', () => {
  const plan = { bees: true, goals: [goal('cloud', 2)] }
  it('nobody can slide what it hides, and nobody is shown a move there', () => {
    const b = boardOf(['1 1 2~ 4 3', '3 4 1 4 2', '2 3 4 3 4'], plan)
    expect(act(copyOf(b), swap(2, 0, 2, 1))).toBeNull()
    expect(movesOf(b).filter((m) => m.do === 'swap' && [m.a, m.b].includes(at(2, 0)))).toEqual([])
  })
  it('is blown away beside what bursts, and what is left goes one square on', () => {
    const b = boardOf(['1 1 2 4 3', '3 4~ 1 4 2', '2 3 4 3 4', '4 1 3 2 1~'], plan)
    const steps = act(b, swap(2, 0, 2, 1))
    if (b.wanted[0] === 1) expect(doneBy(steps, 'drift')!.ways).toEqual([{ from: at(4, 3), to: at(0, 3) }])
    expect(b.cloud[at(1, 1)] || b.cloud[at(2, 1)]).toBe(false)
  })
})

describe('superpowers', () => {
  const goals = [{ what: 'sweet' as const, kind: 0, count: 90 }]
  it('cost no move', () => {
    for (const action of [{ do: 'spoon', cell: 3 }, { do: 'whisk' }, { do: 'glove', a: 0, b: 27 }] as Action[]) {
      const b = boardOf(QUIET, { goals })
      expect(act(b, action)).not.toBeNull()
      expect(b.moves).toBe(20)
      whole(b)
    }
  })
  it('the glove on two that look the same changes nothing', () => {
    for (const rows of [['1 2 3 1', '2 3 4 2'], ['P 2 3 P', '2 3 4 2'], ['K 2 3 K', '2 3 4 2']]) {
      const b = boardOf(rows, { goals })
      const before = copyOf(b)
      expect(act(b, { do: 'glove', a: 0, b: 3 })).toEqual([{ do: 'back', a: 0, b: 3 }])
      expect(b).toEqual(before)
    }
    expect(act(boardOf(['- 2 3 |', '2 3 4 2'], { goals }), { do: 'glove', a: 0, b: 3 })![0]!.do).toBe('swap')
  })
  it('the magnet takes all of one kind', () => {
    const kinds = firstBoom(act(boardOf(QUIET, { goals }), { do: 'magnet', cell: 0 }))!.hits.map((h) => h.piece!.kind)
    expect([new Set(kinds).size, kinds.length]).toEqual([1, QUIET.join('').split('1').length - 1])
    expect(act(boardOf(['K 2 3', '2 3 4'], { goals }), { do: 'magnet', cell: 0 })).toBeNull()
  })
  it('the timer gives five more, the spoon opens a box, nothing works on a cake', () => {
    const b = boardOf(['1 B 3 4', '3 K 1 2'], { goals })
    act(b, { do: 'timer' })
    expect(b.moves).toBe(25)
    expect(act(b, { do: 'spoon', cell: at(1, 1) })).toBeNull()
    act(b, { do: 'spoon', cell: at(1, 0) })
    expect(b.cells.some((p) => p?.what === 'box')).toBe(false)
  })
})

describe('the sign of a board', () => {
  it('tells every difference that matters, also in what will still fall', () => {
    const b = boardOf(QUIET, { goals: [{ what: 'sweet', kind: 0, count: 9 }] })
    expect(signOf(copyOf(b))).toBe(signOf(b))
    const others = [{ moves: 19 }, { wanted: [8] }, { chance: b.chance + 1 }, { falling: b.falling.map((n) => n + 1) }, { cells: b.cells.toReversed() }]
    for (const other of others) expect(signOf({ ...copyOf(b), ...other })).not.toBe(signOf(b))
  })
})

describe('the end', () => {
  it('what the kitchen takes away to help counts, so the goal can still be reached', () => {
    const b = boardOf(['B B B', 'B B B'], { goals: [{ what: 'box', kind: -1, count: 6 }] })
    b.cells[0] = { ...b.cells[0]!, layers: 2 }
    act(b, { do: 'spoon', cell: 0 })
    expect(movesOf(b).length).toBeGreaterThan(0)
    expect(b.wanted).toEqual([b.cells.filter((p) => p?.what === 'box').length])
  })
  it('a board on which nothing is possible mixes itself', () => {
    const b = boardOf(QUIET, { kinds: [0, 1, 2, 3, 4, 5], goals: [{ what: 'sweet', kind: 0, count: 9999 }] })
    expect(movesOf(b)).toEqual([])
    act(b, { do: 'whisk' })
    for (let i = 0; i < 60; i++) {
      const [move] = movesOf(b)
      expect(move).toBeDefined()
      act(b, move!)
      whole(b)
    }
  })
  it('the moves that are left become a firework that comes to an end', () => {
    const b = boardOf(QUIET)
    b.moves = 7
    const steps = finale(b)
    const [turn] = steps
    expect(turn!.do === 'turn' && turn!.pieces.length).toBe(7)
    expect(b.moves).toBe(0)
    whole(b)
  })
  it('one star for the goal, more for moves that are left', () => {
    expect([0, 2, 3, 5, 6, 20].map(starsFor)).toEqual([1, 1, 2, 2, 3, 3])
  })
})
