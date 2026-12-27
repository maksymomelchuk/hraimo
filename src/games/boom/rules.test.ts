import { describe, expect, it } from 'vitest'
import { LETTERS } from './novelties.ts'
import { type Action, type Board, CELLS, type Plan, type Step, W, act, begin, cellAt, copyOf, finale, groupsOf, isWon, movesOf, signOf, starsFor } from './rules.ts'
import { staysFor } from './stage.ts'

/** A board from words, one for each row: 1 to 6 are sweets, the letters those of novelties.ts, a dot is a hole; * chocolate, # caramel. What is missing below is no floor. */
function boardOf(rows: string[], more: Partial<Plan> = {}): Board {
  const signs = Array.from({ length: CELLS }, (_, cell) => rows[Math.floor(cell / W)]?.split(' ').filter(Boolean)[cell % W] ?? '.')
  const plan: Plan = { level: 1, kinds: [0, 1, 2, 3], floor: signs.map((s) => s[0] !== '.'), things: [], chocolate: signs.map((s) => (s.includes('*') ? 1 : 0)), net: signs.map((s) => s.includes('#')), goals: [], cakes: 0, moves: 20, ...more }
  const open = { ...plan, floor: signs.map(() => true), net: signs.map(() => false) }
  const b = begin(open)
  b.plan = plan
  b.net = [...plan.net]
  b.wanted = plan.goals.map((g) => g.count)
  b.cells = signs.map((sign, i) => (sign[0] === '.' ? null : { id: 1000 + i, what: LETTERS[sign[0]!] ?? 'sweet', kind: LETTERS[sign[0]!] ? -1 : Number(sign[0]) - 1, layers: sign[0] === 'V' ? 3 : 1 }))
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
