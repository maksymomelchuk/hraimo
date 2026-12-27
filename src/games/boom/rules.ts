import { seedOf, shuffled, numbers, step } from './random.ts'
import { BAKES, THINGS, WARM, type Special, type What, isPin } from './things.ts'

/*
 * The rules, without any picture. An action changes a board and tells in steps what has happened;
 * the board on the screen plays these steps one after the other.
 */

/** Seven across: then a square is a finger wide even on the smallest phone. */
export const W = 7
export const H = 8
export const CELLS = W * H
export const cellAt = (x: number, y: number) => y * W + x
export const xOf = (cell: number) => cell % W
export const yOf = (cell: number) => Math.floor(cell / W)

/** Never changed, only replaced: so copying a board is cheap. */
export interface Piece {
  /** Stays the same wherever it goes, so that the board can follow it. */
  readonly id: number
  readonly what: What
  /** Which sweet it is; -1 for everything else. */
  readonly kind: number
  /** How many hits are left. */
  readonly layers: number
}

/** `net` and `chocolate` are not pieces: they belong to a square. */
export type Wanted = 'sweet' | 'chocolate' | 'net' | 'cake' | 'box' | 'jam' | 'oven'
export interface Goal {
  what: Wanted
  /** Which sweet. */
  kind: number
  count: number
}

/** A level as it is before the first move. */
export interface Plan {
  level: number
  /** The sweets that fall. */
  kinds: readonly number[]
  floor: readonly boolean[]
  /** What lies there from the start; sweets fill the rest. */
  things: readonly { cell: number; what: What; layers: number }[]
  /** Layers of chocolate on each square. */
  chocolate: readonly number[]
  net: readonly boolean[]
  goals: readonly Goal[]
  /** Cakes that come later from above, one for each that has arrived. */
  cakes: number
  moves: number
}

export interface Board {
  plan: Plan
  cells: (Piece | null)[]
  chocolate: number[]
  net: boolean[]
  /** What is still missing, in the order of `plan.goals`. */
  wanted: number[]
  moves: number
  /** Each column has a row of sweets of its own, and there is one more for everything else. */
  falling: number[]
  chance: number
  nextId: number
  cakesDue: number
}

/** Something was hit. `at` counts in milliseconds from the start of the step. */
export interface Hit {
  cell: number
  at: number
  /** What was there. Null: only the chocolate below. */
  piece: Piece | null
  /** It is gone now. Else it has lost a layer. */
  gone: boolean
  /** Which goal it counts for. */
  goal?: number
  /** It does not burst but goes there: into the special sweet that it becomes, or into the doughnut. */
  into?: number
  chocolate?: { left: number; goal?: number }
  net?: { goal?: number }
}
/** A special sweet that goes off. */
export interface Blast {
  what: Special | 'cross' | 'wide-cross' | 'big-pot' | 'everything'
  cell: number
  at: number
  /** What a doughnut collects. */
  kind?: number
}
export interface Way {
  piece: Piece
  /** It was not on the board before. */
  fresh: boolean
  /** Square by square, and at which beat it is there. A fresh one has -1 as its first square. */
  path: { cell: number; beat: number }[]
}
export type Step =
  | { do: 'swap'; a: number; b: number }
  /** Nothing came of it. */
  | { do: 'back'; a: number; b: number }
  | { do: 'boom'; chain: number; hits: Hit[]; blasts: Blast[]; made: { cell: number; piece: Piece }[] }
  | { do: 'fall'; ways: Way[] }
  | { do: 'arrive'; cakes: { cell: number; piece: Piece; goal?: number }[] }
  /** Sweets become something else: in the oven, for a pair with a doughnut, with the moves that are left, under the jam. */
  | { do: 'turn'; why: 'oven' | 'ring' | 'moves' | 'jam'; from: number[]; pieces: { cell: number; piece: Piece }[] }
  | { do: 'mix'; ways: { piece: Piece; cell: number }[] }
  | { do: 'moves'; count: number }

export type Action =
  | { do: 'swap'; a: number; b: number }
  /** A special sweet goes off where it lies. */
  | { do: 'fire'; cell: number }
  /** Superpowers: a hit, any two change places, all are mixed, more moves. */
  | { do: 'spoon'; cell: number }
  | { do: 'glove'; a: number; b: number }
  | { do: 'whisk' }
  | { do: 'timer' }

export const TIMER_GIVES = 5

const chanceOf = (b: Board) => {
  const [value, next] = step(b.chance)
  b.chance = next
  return value
}
const pieceOf = (b: Board, what: What, kind = -1, layers = 1): Piece => ({ id: b.nextId++, what, kind, layers })

const isLoose = (b: Board, cell: number) => {
  const piece = b.cells[cell]
  return !!piece && !!THINGS[piece.what].loose && !b.net[cell]
}
const kindAt = (b: Board, cell: number) => b.cells[cell]?.kind ?? -1
export const isWon = (b: Board) => b.wanted.every((n) => n <= 0)

export const copyOf = (b: Board): Board => ({ ...b, cells: b.cells.slice(), chocolate: b.chocolate.slice(), net: b.net.slice(), wanted: b.wanted.slice(), falling: b.falling.slice() })

/** One number for all that matters on a board, and for what will fall. */
export const signOf = ({ plan, cells, chocolate, net, wanted, moves, falling, chance, cakesDue }: Board) =>
  seedOf(...[...JSON.stringify([plan.goals, plan.floor, plan.kinds, cells.map((p) => p && [p.what, p.kind, p.layers]), chocolate, net, wanted, moves, falling, chance, cakesDue])].map((c) => c.charCodeAt(0)))

/** Do three or more of the same lie in a line through this square? */
function isInLine(b: Board, cell: number): boolean {
  const kind = kindAt(b, cell)
  if (kind < 0) return false
  const [x, y] = [xOf(cell), yOf(cell)]
  let across = 1
  for (let i = x - 1; i >= 0 && kindAt(b, cellAt(i, y)) === kind; i--) across++
  for (let i = x + 1; i < W && kindAt(b, cellAt(i, y)) === kind; i++) across++
  if (across >= 3) return true
  let down = 1
  for (let i = y - 1; i >= 0 && kindAt(b, cellAt(x, i)) === kind; i--) down++
  for (let i = y + 1; i < H && kindAt(b, cellAt(x, i)) === kind; i++) down++
  return down >= 3
}

interface Group {
  cells: number[]
  kind: number
  longest: number
  /** Where a line across and one down meet. */
  corner: number
  across: boolean
  middle: number
}
/** All lines of three and more. Lines of one kind that touch in a square belong together. */
export function groupsOf(b: Board): Group[] {
  const groups: Group[] = []
  const owner = new Map<number, Group>()
  const line = (cells: number[], across: boolean) => {
    const met = new Set(cells.flatMap((c) => owner.get(c) ?? []))
    const group: Group = { cells: [], kind: kindAt(b, cells[0]!), longest: cells.length, corner: cells.find((c) => owner.has(c)) ?? -1, across, middle: cells[cells.length >> 1]! }
    for (const other of met) {
      groups.splice(groups.indexOf(other), 1)
      group.cells.push(...other.cells)
      if (other.corner >= 0) group.corner = other.corner
      if (other.longest > group.longest) Object.assign(group, { longest: other.longest, across: other.across, middle: other.middle })
    }
    for (const c of cells) if (!group.cells.includes(c)) group.cells.push(c)
    for (const c of group.cells) owner.set(c, group)
    groups.push(group)
  }
  for (const across of [true, false]) {
    const [rows, length] = across ? [H, W] : [W, H]
    for (let row = 0; row < rows; row++) {
      let run: number[] = []
      for (let i = 0; i <= length; i++) {
        const cell = i === length ? -1 : across ? cellAt(i, row) : cellAt(row, i)
        const kind = cell < 0 ? -1 : kindAt(b, cell)
        if (run.length && kind === kindAt(b, run[0]!)) {
          run.push(cell)
          continue
        }
        if (run.length >= 3) line(run, across)
        run = kind < 0 ? [] : [cell]
      }
    }
  }
  return groups
}

/** The squares a blast reaches, and how long it takes to get there. */
export function reachOf(what: Blast['what'], cell: number): { cell: number; after: number }[] {
  const [cx, cy] = [xOf(cell), yOf(cell)]
  const reached: { cell: number; after: number }[] = []
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const [dx, dy] = [Math.abs(x - cx), Math.abs(y - cy)]
      const far = dx * dx + dy * dy
      const [row, col] = [dy === 0, dx === 0]
      if (what === 'pin-row' ? row : what === 'pin-col' ? col : what === 'cross' ? row || col : what === 'wide-cross' ? dy <= 1 || dx <= 1 : what === 'pot' ? far <= 4 : what === 'big-pot' ? far <= 10 : what === 'everything')
        reached.push({ cell: cellAt(x, y), after: what === 'pot' || what === 'big-pot' ? 40 * (dx + dy) : what === 'everything' ? 55 * Math.max(dx, dy) : 42 * Math.max(dx, dy) })
    }
  }
  return reached
}

/** The sweet there is most of; a doughnut that is hit by others collects it. */
function commonest(b: Board): number {
  const count = new Map<number, number>()
  // What a goal still asks for counts a little more, so nobody is disappointed.
  const wanted = new Set(b.plan.goals.flatMap((g, i) => (g.what === 'sweet' && b.wanted[i]! > 0 ? g.kind : [])))
  for (const piece of b.cells) if (piece && piece.kind >= 0) count.set(piece.kind, (count.get(piece.kind) ?? (wanted.has(piece.kind) ? 2.5 : 0)) + 1)
  let best = -1
  for (const [kind, n] of count) if (best < 0 || n > count.get(best)! || (n === count.get(best)! && kind < best)) best = kind
  return best
}

const goalFor = (b: Board, what: Wanted, kind = -1): number | undefined => {
  const i = b.plan.goals.findIndex((g, i) => g.what === what && g.kind === kind && b.wanted[i]! > 0)
  if (i < 0) return undefined
  b.wanted[i]!--
  return i
}

interface Turn {
  steps: Step[]
  chain: number
  /** Jam was hit in this move, so it stays where it is. */
  jamHit: boolean
  /** Ovens that are done. */
  baked: number[]
}

/** How long a special sweet that was hit takes a breath before it goes off itself. */
const BREATH_MS = 110
/** Sweets run into a doughnut one after the other. */
const NEXT_MS = 38
/** Something big gathers its strength first, and everybody holds their breath. */
export const GATHERS_MS: Partial<Record<Blast['what'], number>> = { cross: 230, 'wide-cross': 270, 'big-pot': 300, everything: 480 }

interface Causes {
  groups?: readonly Group[]
  /** `kind` tells a doughnut what to collect. */
  strikes?: readonly { cell: number; at: number; kind?: number }[]
  blasts?: readonly Blast[]
  /** The two squares that changed places, the one the finger went to first. */
  moved?: readonly number[]
}
/** Everything that bursts at the same time: lines, blasts, and what these set off. */
function boom(b: Board, turn: Turn, { groups = [], strikes = [], blasts: first = [], moved = [] }: Causes) {
  const hits: Hit[] = []
  const blasts: Blast[] = []
  const made: { cell: number; piece: Piece }[] = []
  const struck = new Set<number>()
  const queue: { at: number; run: () => void }[] = []
  const later = (at: number, run: () => void) => {
    let i = queue.length
    while (i > 0 && queue[i - 1]!.at > at) i--
    queue.splice(i, 0, { at, run })
  }

  const under = (cell: number): Pick<Hit, 'chocolate' | 'net'> => {
    const more: Pick<Hit, 'chocolate' | 'net'> = {}
    if (b.net[cell]) {
      b.net[cell] = false
      more.net = { goal: goalFor(b, 'net') }
    }
    if (b.chocolate[cell]! > 0) {
      const left = --b.chocolate[cell]!
      more.chocolate = { left, goal: left ? undefined : goalFor(b, 'chocolate') }
    }
    return more
  }

  const strike = (cell: number, at: number, into?: number, kind?: number) => {
    if (!b.plan.floor[cell] || struck.has(cell)) return
    const piece = b.cells[cell] ?? null
    const thing = piece && THINGS[piece.what]
    if (thing?.sinks) return
    struck.add(cell)
    if (!piece || !thing) {
      const more = under(cell)
      if (more.chocolate) hits.push({ cell, at, piece, gone: false, ...more })
      return
    }
    if (thing.feels) {
      if (piece.what === 'jam') turn.jamHit = true
      const layers = piece.layers - 1
      if (thing.works) {
        b.cells[cell] = { ...piece, layers: layers || WARM }
        if (!layers) turn.baked.push(cell)
        hits.push({ cell, at, piece, gone: false, goal: layers ? undefined : goalFor(b, piece.what as Wanted) })
        return
      }
      b.cells[cell] = layers ? { ...piece, layers } : null
      hits.push({ cell, at, piece, gone: !layers, goal: layers ? undefined : goalFor(b, piece.what as Wanted), ...(layers ? {} : under(cell)) })
      return
    }
    b.cells[cell] = null
    hits.push({ cell, at, piece, gone: true, goal: piece.kind >= 0 ? goalFor(b, 'sweet', piece.kind) : undefined, into, ...under(cell) })
    if (thing.special) blast({ what: piece.what as Special, cell, at: at + BREATH_MS, kind })
  }
  const nearby = (cell: number, at: number) => {
    const [x, y] = [xOf(cell), yOf(cell)]
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const) {
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
      const next = cellAt(nx, ny)
      const piece = b.cells[next]
      if (piece && THINGS[piece.what].feels) strike(next, at)
    }
  }
  const blast = (one: Blast) =>
    later(one.at, () => {
      if (one.what !== 'ring') {
        blasts.push(one)
        for (const { cell, after } of reachOf(one.what, one.cell)) later(one.at + after, () => strike(cell, one.at + after))
        return
      }
      const kind = one.kind ?? commonest(b)
      // Everything else has gone off before it.
      if (kind < 0) return
      blasts.push({ ...one, kind })
      let i = 0
      b.cells.forEach((piece, cell) => {
        if (!piece || piece.kind !== kind || struck.has(cell)) return
        const at = one.at + 120 + i++ * NEXT_MS
        strike(cell, at, one.cell)
        nearby(cell, at)
      })
    })

  for (const group of groups) {
    const what: Special | null = group.longest >= 5 ? 'ring' : group.corner >= 0 ? 'pot' : group.longest === 4 ? (group.across ? 'pin-row' : 'pin-col') : null
    let place = -1
    if (what) {
      place = moved.find((c) => group.cells.includes(c)) ?? (what === 'pot' ? group.corner : group.middle)
      const [to, from] = moved
      // The pin rolls the way the finger has slid.
      const slid = to !== undefined && from !== undefined && (place === to || place === from) && neighbours(to).includes(from)
      const way: Special = !isPin(what) || !slid ? what : yOf(to) === yOf(from) ? 'pin-row' : 'pin-col'
      made.push({ cell: place, piece: pieceOf(b, way) })
    }
    for (const cell of group.cells) strike(cell, 0, what ? place : undefined)
    for (const cell of group.cells) later(60, () => nearby(cell, 60))
  }
  for (const { cell, at, kind } of strikes) later(at, () => strike(cell, at, undefined, kind))
  for (const one of first) blast(one)
  while (queue.length) queue.shift()!.run()
  for (const { cell, piece } of made) b.cells[cell] = piece
  turn.chain++
  turn.steps.push({ do: 'boom', chain: turn.chain, hits, blasts, made })
}

/** From this link of a chain on, what falls no longer makes new lines by itself: so every board comes to rest. */
const LONGEST_CHAIN = 24

const nextIn = (b: Board, column: number): Piece => {
  const [value, next] = step(b.falling[column]!)
  b.falling[column] = next
  if (b.cakesDue > 0 && value < 0.34) {
    b.cakesDue--
    return pieceOf(b, 'cake')
  }
  return pieceOf(b, 'sweet', b.plan.kinds[Math.floor(step(next)[0] * b.plan.kinds.length)]!)
}

/** Down until nothing moves any more. Everything goes one square with each beat, so nothing ever overtakes or overlaps. */
function fall(b: Board, turn: Turn) {
  const { floor } = b.plan
  const ways = new Map<number, Way>()
  /** The next square up in the same column; holes are passed. */
  const above = (cell: number) => {
    for (let c = cell - W; c >= 0; c -= W) if (floor[c]) return c
    return -1
  }
  const isFed = (cell: number) => {
    for (let c = cell; c >= 0; c = above(c)) if (b.cells[c] && !isLoose(b, c)) return false
    return true
  }
  const settled = (cell: number) => {
    for (let c = cell + W; c < CELLS; c += W) if (floor[c]) return b.cells[c] !== null
    return true
  }
  for (let beat = 1; ; beat++) {
    const arrived = new Set<number>()
    const go = (from: number, to: number) => {
      const piece = b.cells[from]!
      b.cells[from] = null
      b.cells[to] = piece
      arrived.add(to)
      const way = ways.get(piece.id) ?? { piece, fresh: false, path: [{ cell: from, beat: beat - 1 }] }
      const last = way.path.at(-1)!
      if (last.beat < beat - 1) way.path.push({ cell: last.cell, beat: beat - 1 })
      way.path.push({ cell: to, beat })
      ways.set(piece.id, way)
    }
    for (let cell = CELLS - 1; cell >= 0; cell--) {
      if (!floor[cell] || b.cells[cell]) continue
      const from = above(cell)
      if (from < 0) {
        const piece = nextIn(b, xOf(cell))
        b.cells[cell] = piece
        arrived.add(cell)
        ways.set(piece.id, { piece, fresh: true, path: [{ cell: -1, beat: beat - 1 }, { cell, beat }] })
        continue
      }
      if (b.cells[from]) {
        if (isLoose(b, from)) {
          if (!arrived.has(from)) go(from, cell)
          continue
        }
      } else if (isFed(from)) continue
      // Something stands in the way above: they come from the side.
      for (const side of (yOf(cell) + beat) % 2 ? [-1, 1] : [1, -1]) {
        const x = xOf(cell) + side
        const slope = cell - W + side
        if (x < 0 || x >= W || slope < 0 || !floor[slope] || arrived.has(slope) || !isLoose(b, slope) || !settled(slope)) continue
        go(slope, cell)
        break
      }
    }
    if (!arrived.size) break
  }
  if (turn.chain >= LONGEST_CHAIN) calm(b, ways)
  if (ways.size) turn.steps.push({ do: 'fall', ways: [...ways.values()] })
}

/** Fresh sweets that would make a line become others, before anybody has seen them. */
function calm(b: Board, ways: Map<number, Way>) {
  b.cells.forEach((piece, cell) => {
    if (!piece || piece.kind < 0) return
    const way = ways.get(piece.id)
    if (!way?.fresh) return
    for (const kind of b.plan.kinds) {
      if (!isInLine(b, cell)) break
      b.cells[cell] = way.piece = { ...piece, kind }
    }
  })
}

/** Cakes that have reached the last square of their column. */
function arrive(b: Board, turn: Turn): boolean {
  const cakes: { cell: number; piece: Piece; goal?: number }[] = []
  b.cells.forEach((piece, cell) => {
    if (!piece || !THINGS[piece.what].sinks) return
    for (let c = cell + W; c < CELLS; c += W) if (b.plan.floor[c]) return
    b.cells[cell] = null
    cakes.push({ cell, piece, goal: goalFor(b, 'cake') })
  })
  if (!cakes.length) return false
  const lying = b.cells.filter((p) => p?.what === 'cake').length
  const missing = b.plan.goals.reduce((sum, g, i) => sum + (g.what === 'cake' ? b.wanted[i]! : 0), 0)
  b.cakesDue = Math.min(b.cakesDue + cakes.length, Math.max(0, missing - lying))
  turn.steps.push({ do: 'arrive', cakes })
  return true
}

const pickOne = (b: Board, cells: readonly number[]) => cells[Math.floor(chanceOf(b) * cells.length)]!
const looseSweets = (b: Board) => b.cells.flatMap((piece, cell) => (piece?.what === 'sweet' && !b.net[cell] ? cell : []))

function bake(b: Board, turn: Turn) {
  const from = turn.baked.splice(0)
  const places = shuffled(looseSweets(b), () => chanceOf(b)).slice(0, BAKES * from.length)
  const pieces = places.map((cell, i) => {
    const what: Special = chanceOf(b) < 0.3 ? 'pot' : i % 2 ? 'pin-col' : 'pin-row'
    return { cell, piece: (b.cells[cell] = pieceOf(b, what)) }
  })
  turn.steps.push({ do: 'turn', why: 'oven', from, pieces })
}

/** Falls and bursts until the board lies still. */
function settle(b: Board, turn: Turn, onlyFirst = false) {
  if (onlyFirst) return
  for (;;) {
    fall(b, turn)
    if (arrive(b, turn)) continue
    const groups = groupsOf(b)
    if (groups.length) boom(b, turn, { groups })
    else if (turn.baked.length) bake(b, turn)
    else return
  }
}

/** There is never more jam than this on a board. */
const MOST_JAM = 14
function spread(b: Board, turn: Turn) {
  if (turn.jamHit || b.cells.filter((p) => p?.what === 'jam').length >= MOST_JAM) return
  const ways: [from: number, to: number][] = []
  b.cells.forEach((piece, cell) => {
    if (!piece || !THINGS[piece.what].spreads) return
    for (const next of neighbours(cell)) if (b.cells[next]?.what === 'sweet' && !b.net[next]) ways.push([cell, next])
  })
  if (!ways.length) return
  const [from, to] = ways[Math.floor(chanceOf(b) * ways.length)]!
  const piece = (b.cells[to] = pieceOf(b, 'jam'))
  b.plan.goals.forEach((g, i) => g.what === 'jam' && b.wanted[i]!++)
  turn.steps.push({ do: 'turn', why: 'jam', from: [from], pieces: [{ cell: to, piece }] })
}

export function neighbours(cell: number): number[] {
  const [x, y] = [xOf(cell), yOf(cell)]
  return [x > 0 ? cell - 1 : -1, x < W - 1 ? cell + 1 : -1, y > 0 ? cell - W : -1, y < H - 1 ? cell + W : -1].filter((c) => c >= 0)
}

const exchange = (b: Board, one: number, two: number) => void ([b.cells[one], b.cells[two]] = [b.cells[two]!, b.cells[one]!])
/** Nobody could see that these two have changed places. */
const areAlike = (one: Piece, two: Piece) => one.what === two.what && one.kind === two.kind
const isSpecial = (piece: Piece | null | undefined) => !!piece && !!THINGS[piece.what].special

/** May these two change places, and does something come of it? */
export function works(b: Board, a: number, z: number): boolean {
  if (!isLoose(b, a) || !isLoose(b, z) || !neighbours(a).includes(z)) return false
  const [one, two] = [b.cells[a]!, b.cells[z]!]
  if (isSpecial(one) || isSpecial(two)) return true
  if (one.kind === two.kind) return false
  exchange(b, a, z)
  const works = isInLine(b, a) || isInLine(b, z)
  exchange(b, a, z)
  return works
}

/** Everything somebody could do now. */
export function movesOf(b: Board): Action[] {
  const moves: Action[] = []
  for (let cell = 0; cell < CELLS; cell++) {
    if (!isLoose(b, cell)) continue
    if (isSpecial(b.cells[cell])) moves.push({ do: 'fire', cell })
    if (xOf(cell) < W - 1 && works(b, cell, cell + 1)) moves.push({ do: 'swap', a: cell, b: cell + 1 })
    if (cell + W < CELLS && works(b, cell, cell + W)) moves.push({ do: 'swap', a: cell, b: cell + W })
  }
  return moves
}
const hasMove = (b: Board) => b.cells.some((_, cell) => isLoose(b, cell) && (isSpecial(b.cells[cell]) || (xOf(cell) < W - 1 && works(b, cell, cell + 1)) || (cell + W < CELLS && works(b, cell, cell + W))))

/** All loose sweets change places until there is a move and no line. */
function mix(b: Board, turn: Turn) {
  const places = looseSweets(b)
  const before = places.map((cell) => b.cells[cell]!)
  const lies = () => !places.some((cell) => isInLine(b, cell)) && hasMove(b)
  for (let i = 0; i < 400; i++) {
    let order = shuffled(before, () => chanceOf(b))
    // Too few of a kind to go on with: some become others.
    if (i > 60) order = order.map((piece) => (chanceOf(b) < 0.4 ? { ...piece, kind: b.plan.kinds[Math.floor(chanceOf(b) * b.plan.kinds.length)]! } : piece))
    places.forEach((cell, k) => (b.cells[cell] = order[k]!))
    if (lies()) break
  }
  // Nowhere three in a row to be had, for example between boxes: then help comes from the kitchen.
  if (!lies()) {
    const stuck = b.cells.flatMap((piece, cell) => (piece && !THINGS[piece.what].sinks && !THINGS[piece.what].works ? cell : []))
    const cell = pickOne(b, places.length ? places : stuck)
    // What it takes the place of counts as collected, or the goal could never be reached.
    const { what } = b.cells[cell]!
    if (what === 'jam' || what === 'box') goalFor(b, what)
    if (b.net[cell]) goalFor(b, 'net')
    b.net[cell] = false
    b.cells[cell] = pieceOf(b, 'pot')
    if (!places.includes(cell)) places.push(cell)
  }
  turn.steps.push({ do: 'mix', ways: places.map((cell) => ({ piece: b.cells[cell]!, cell })) })
  settle(b, turn)
}

/** What two special sweets do together. They are gone from the board already. */
function pair(b: Board, turn: Turn, one: What, two: What, cell: number): Causes {
  const both = [one, two]
  if (one === 'ring' && two === 'ring') return { blasts: [{ what: 'everything', cell, at: GATHERS_MS.everything! }] }
  if (both.includes('ring')) {
    const other = one === 'ring' ? two : one
    const kind = commonest(b)
    const places = b.cells.flatMap((piece, c) => (piece?.kind === kind && !b.net[c] ? c : []))
    const pieces = places.map((c, i) => {
      // They count as collected: what they turn into bursts anyway.
      goalFor(b, 'sweet', kind)
      return { cell: c, piece: (b.cells[c] = pieceOf(b, isPin(other) ? (i % 2 ? 'pin-col' : 'pin-row') : other)) }
    })
    turn.steps.push({ do: 'turn', why: 'ring', from: [cell], pieces })
    return { strikes: pieces.map((p, i) => ({ cell: p.cell, at: i * 90 })) }
  }
  if (one === 'pot' && two === 'pot') return { blasts: [{ what: 'big-pot', cell, at: GATHERS_MS['big-pot']! }] }
  const what = both.includes('pot') ? 'wide-cross' : 'cross'
  return { blasts: [{ what, cell, at: GATHERS_MS[what]! }] }
}

/** Does it, tells what has happened, and leaves the board at rest. Null: that cannot be done. `onlyFirst` stops before anything falls. */
export function act(b: Board, action: Action, onlyFirst = false): Step[] | null {
  const turn: Turn = { steps: [], chain: 0, jamHit: false, baked: [] }
  const { steps } = turn
  switch (action.do) {
    case 'swap': {
      const { a, b: z } = action
      if (!isLoose(b, a) || !isLoose(b, z) || !neighbours(a).includes(z)) return null
      if (!works(b, a, z)) return [{ do: 'back', a, b: z }]
      b.moves--
      const [one, two] = [b.cells[a]!, b.cells[z]!]
      exchange(b, a, z)
      steps.push({ do: 'swap', a, b: z })
      if (isSpecial(one) && isSpecial(two)) {
        b.cells[a] = b.cells[z] = null
        boom(b, turn, pair(b, turn, one.what, two.what, z))
        const last = steps.at(-1)
        if (last?.do === 'boom') last.hits.unshift({ cell: z, at: 0, piece: one, gone: true, into: z }, { cell: a, at: 0, piece: two, gone: true, into: z })
      } else if (isSpecial(one) || isSpecial(two)) {
        const [place, other] = isSpecial(one) ? [z, two] : [a, one]
        boom(b, turn, { groups: groupsOf(b), strikes: [{ cell: place, at: 0, kind: other.kind >= 0 ? other.kind : undefined }], moved: [z, a] })
      } else boom(b, turn, { groups: groupsOf(b), moved: [z, a] })
      break
    }
    case 'fire':
      if (!isLoose(b, action.cell) || !isSpecial(b.cells[action.cell])) return null
      b.moves--
      boom(b, turn, { strikes: [{ cell: action.cell, at: 0 }] })
      break
    case 'spoon': {
      const piece = b.cells[action.cell]
      if (!piece || THINGS[piece.what].sinks) return null
      boom(b, turn, { strikes: [{ cell: action.cell, at: 0 }] })
      break
    }
    case 'glove': {
      const { a, b: z } = action
      if (a === z || !isLoose(b, a) || !isLoose(b, z)) return null
      if (areAlike(b.cells[a]!, b.cells[z]!)) return [{ do: 'back', a, b: z }]
      exchange(b, a, z)
      steps.push({ do: 'swap', a, b: z })
      const groups = groupsOf(b)
      if (groups.length) boom(b, turn, { groups, moved: [z, a] })
      break
    }
    case 'whisk':
      if (looseSweets(b).length < 4) return null
      mix(b, turn)
      break
    case 'timer':
      b.moves += TIMER_GIVES
      return [{ do: 'moves', count: TIMER_GIVES }]
  }
  settle(b, turn, onlyFirst)
  if (onlyFirst) return steps
  if (!isWon(b)) {
    if (action.do === 'swap' || action.do === 'fire') spread(b, turn)
    if (!hasMove(b)) mix(b, turn)
  }
  return steps
}

/** At most so many of the moves that are left become special sweets. */
const FIREWORKS = 10
/** The goal is reached: the moves that are left turn into special sweets, and all of them go off. */
export function finale(b: Board): Step[] {
  const turn: Turn = { steps: [], chain: 0, jamHit: true, baked: [] }
  const places = shuffled(looseSweets(b), () => chanceOf(b)).slice(0, Math.min(b.moves, FIREWORKS))
  b.moves = 0
  if (places.length) {
    const pieces = places.map((cell, i) => ({ cell, piece: (b.cells[cell] = pieceOf(b, i % 3 === 2 ? 'pot' : i % 3 ? 'pin-col' : 'pin-row')) }))
    turn.steps.push({ do: 'turn', why: 'moves', from: [], pieces })
  }
  // What falls down during the fireworks may be special too, but it has to come to an end.
  for (let round = 0; round < 5; round++) {
    const ready = b.cells.flatMap((piece, cell) => (isSpecial(piece) ? cell : []))
    if (!ready.length) break
    boom(b, turn, { strikes: ready.map((cell, i) => ({ cell, at: i * 130 })) })
    settle(b, turn)
  }
  return turn.steps
}
/** How many stars the moves that are left are worth. */
const STAR_MOVES = [0, 3, 6]
export const starsFor = (left: number) => STAR_MOVES.filter((n) => left >= n).length

/** So many moves there are at least at the beginning. */
export const FIRST_MOVES = 4
const MOST_DEALS = 500

/** The board of a level. The same number gives the same start; what falls depends on the try too. */
export function begin(plan: Plan, attempt = 0): Board {
  const random = numbers(seedOf(plan.level, 1))
  const b: Board = {
    plan,
    cells: Array<Piece | null>(CELLS).fill(null),
    chocolate: [...plan.chocolate],
    net: [...plan.net],
    wanted: plan.goals.map((g) => g.count),
    moves: plan.moves,
    falling: Array.from({ length: W }, (_, x) => seedOf(plan.level, attempt, x + 10)),
    chance: seedOf(plan.level, attempt, 99),
    nextId: 1,
    cakesDue: 0,
  }
  for (const { cell, what, layers } of plan.things) b.cells[cell] = pieceOf(b, what, -1, layers)
  const free = plan.floor.flatMap((there, cell) => (there && !b.cells[cell] ? cell : []))
  for (let deal = 1; ; deal++) {
    for (const cell of free) b.cells[cell] = null
    for (const cell of free) {
      do b.cells[cell] = { id: 0, what: 'sweet', kind: plan.kinds[Math.floor(random() * plan.kinds.length)]!, layers: 1 }
      while (isInLine(b, cell))
    }
    // More than one, so that nobody has to look for long at the beginning. On some trays there is no room for that; make-levels.ts leaves them out.
    if (movesOf(b).length >= (deal < MOST_DEALS ? FIRST_MOVES : 0)) break
  }
  for (const cell of free) b.cells[cell] = { ...b.cells[cell]!, id: b.nextId++ }
  return b
}
