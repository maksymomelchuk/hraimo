import { type Jars, type Move, onlyFor } from './rules.ts'

/*
 * Finds a way to the end. A jar is a number: one digit for each sweet, the lowest digit at the top, so a jar with
 * nothing in it is 0. Where a jar stands makes no difference, so the jars of a position are sorted, and positions that
 * look alike are looked at once. A jar for one kind alone has that kind in front of its seven digits.
 */
const BASE = 16
const TAG = BASE ** 7

interface Known {
  /** One letter for each kind of filling: positions are compared very often. */
  letter: string
  size: number
  top: number
  /** How many equal ones lie on top. */
  group: number
  /** How many groups there are in the jar. */
  groups: number
  bottom: number
  /** The kind this jar is for, or 0 when everything may go in. */
  only: number
}
const known = new Map<number, Known>()
/** There are not more letters than 65,536. */
const MANY = 50_000
function look(jar: number): Known {
  let k = known.get(jar)
  if (!k) {
    const list: number[] = []
    for (let rest = jar % TAG; rest; rest = Math.floor(rest / BASE)) list.push(rest % BASE)
    const other = list.findIndex((x) => x !== list[0])
    k = {
      letter: String.fromCharCode(known.size),
      size: list.length,
      top: list[0] ?? 0,
      group: other < 0 ? list.length : other,
      groups: list.filter((x, i) => x !== list[i - 1]).length,
      bottom: list.at(-1) ?? 0,
      only: Math.floor(jar / TAG),
    }
    known.set(jar, k)
  }
  return k
}

type Position = readonly number[]
type Step = readonly [from: number, to: number, count: number]

const numbersOf = (jars: Jars) => jars.map((jar, i) => jar.reduce((n, sweet) => n * BASE + sweet.kind + 1, 0) + ((onlyFor(jars, i) ?? -1) + 1) * TAG)
const sorted = (jars: number[]): Position => jars.sort((a, b) => a - b)
/** Good for one search: the letters may be given anew before the next one. */
const nameOf = (jars: Position) => jars.reduce((name, jar) => name + look(jar).letter, '')
const begin = (jars: Jars): Position => {
  if (known.size > MANY) known.clear()
  return sorted(numbersOf(jars))
}
/** As many of each kind as fit into a jar. */
const roomIn = (jars: Jars) => jars.find((jar) => jar.length)?.[0]!.of ?? 0

/**
 * At least so many moves are still needed, and 0 only at the end: every group has to go, except one
 * for each kind that already lies at the bottom of a jar. No move can make this smaller by more than 1.
 */
function atLeast(jars: Position): number {
  let groups = 0
  let bottoms = 0
  for (const jar of jars) {
    const k = look(jar)
    if (!k.size) continue
    groups += k.groups
    bottoms |= 1 << k.bottom
  }
  for (; bottoms; bottoms &= bottoms - 1) groups--
  return groups
}

/** All moves that change something. */
function steps(jars: Position, room: number): Step[] {
  const all: Step[] = []
  for (let from = 0; from < jars.length; from++) {
    const a = look(jars[from]!)
    const pure = a.groups === 1
    if (!a.size || a.group === room || jars[from] === jars[from - 1]) continue
    let emptySeen = false
    for (let to = 0; to < jars.length; to++) {
      if (from === to) continue
      const b = look(jars[to]!)
      if (b.only && b.only !== a.top) continue
      if (!b.size) {
        // From one empty place to another changes nothing, unless it is the place for it.
        if (!b.only && (emptySeen || pure)) continue
        emptySeen ||= !b.only
      } else if (b.size === room || b.top !== a.top) continue
      all.push([from, to, Math.min(a.group, room - b.size)])
    }
  }
  return all
}

/**
 * Two moves never spoil anything, so nothing else has to be tried beside them: one that empties a jar onto its like, and
 * one that finishes a jar. They may make the way longer. A jar that everything may go into is worth more than one with a
 * tag, so it must not be used up for a kind that has its own.
 */
function stepsWorthTrying(jars: Position, room: number): readonly Step[] {
  const all = steps(jars, room)
  const own = jars.map((jar) => look(jar).only).filter(Boolean)
  const harmless = all.find(([from, to, count]) => {
    const [a, b] = [look(jars[from]!), look(jars[to]!)]
    if (own.includes(a.top) && !b.only) return false
    return b.size && count === a.group && (a.groups === 1 || (b.groups === 1 && b.size + count === room))
  })
  return harmless ? [harmless] : all
}

function after(jars: Position, [from, to, count]: Step): Position {
  const next = [...jars]
  const kind = look(jars[from]!).top
  for (let i = 0; i < count; i++) {
    const [a, b] = [next[from]!, next[to]!]
    next[from] = a - (a % TAG) + Math.floor((a % TAG) / BASE)
    next[to] = b - (b % TAG) + (b % TAG) * BASE + kind
  }
  return sorted(next)
}

interface Stop {
  jars: Position
  name: string
  cost: number
  before: Stop | null
}

/** The way with the fewest moves (A*), 'none', or null when it takes longer than `limit`. */
function shortest(start: Position, room: number, limit: number): Stop | 'none' | null {
  const first: Stop = { jars: start, name: nameOf(start), cost: 0, before: null }
  const cheapest = new Map<string, number>([[first.name, 0]])
  /** By the length of the way that is at least needed. Within it the deepest first. */
  const open: Stop[][] = []
  const add = (p: Stop) => (open[p.cost + atLeast(p.jars)] ??= []).push(p)
  add(first)
  let seen = 0
  for (let total = 0; total < open.length; total++) {
    const list = open[total]
    while (list?.length) {
      const p = list.pop()!
      if (cheapest.get(p.name)! < p.cost) continue
      if (p.cost === total) return p
      if (++seen > limit) return null
      const cost = p.cost + 1
      for (const step of steps(p.jars, room)) {
        const jars = after(p.jars, step)
        const name = nameOf(jars)
        if ((cheapest.get(name) ?? Infinity) <= cost) continue
        cheapest.set(name, cost)
        add({ jars, name, cost, before: p })
      }
    }
  }
  return 'none'
}

/** The lower, the tidier: few groups, jars that are empty or hold only one kind. */
function untidy(jars: Position): number {
  let bad = 2 * atLeast(jars)
  for (const jar of jars) {
    const { groups } = look(jar)
    bad -= groups === 0 ? 3 : groups === 1 ? 1 : 0
  }
  return bad
}

/** Some way: always the tidiest next position first. Much quicker for many jars, and just as certain when there is none. */
function some(start: Position, room: number, limit: number): Stop | 'none' | null {
  const seen = new Set<string>()
  const open: Stop[] = [{ jars: start, name: nameOf(start), cost: 0, before: null }]
  while (open.length) {
    const p = open.pop()!
    if (seen.has(p.name)) continue
    if (atLeast(p.jars) === 0) return p
    if (seen.size >= limit) return null
    seen.add(p.name)
    open.push(
      ...stepsWorthTrying(p.jars, room)
        .map((step) => {
          const jars = after(p.jars, step)
          return { bad: untidy(jars) + (p.jars[step[1]] ? 0 : 1), stop: { jars, name: nameOf(jars), cost: p.cost + 1, before: p } }
        })
        .sort((a, b) => b.bad - a.bad)
        .map(({ stop }) => stop),
    )
  }
  return 'none'
}

/** `moves` is the length of the way, `fewest` says whether there is no shorter one. Without a way there is certainly none. */
export type Answer = { kind: 'way'; moves: number; fewest: boolean; first: Move | null } | { kind: 'none' }

interface Way {
  next: string
  fewest: boolean
}
/**
 * All positions on ways that were found, and what comes after each. Whoever follows the hints stays on one way to its
 * end: a new search from every position could lead round in circles, because its way need not be the shortest.
 */
const ways = new Map<string, Way>()

function wayTo(end: Stop): Position[] {
  const way: Position[] = []
  for (let p: Stop | null = end; p; p = p.before) way.push(p.jars)
  return way.reverse()
}

/** Wherever one move leads to a later position of the way, what is between them is left out. */
function withoutDetours(way: readonly Position[], room: number): Position[] {
  const places = new Map(way.map((jars, i) => [jars.join(), i]))
  const short = [way[0]!]
  for (let i = 0; i < way.length - 1; ) {
    i = Math.max(i + 1, ...steps(way[i]!, room).map((step) => places.get(after(way[i]!, step).join()) ?? 0))
    short.push(way[i]!)
  }
  return short
}

/** So many positions are looked at for the shortest way. An old phone takes about a tenth of a second for them. */
const PATIENCE = 3000

export function solve(jars: Jars, patience = PATIENCE): Answer {
  const room = roomIn(jars)
  const start = begin(jars)
  if (atLeast(start) === 0) return { kind: 'way', moves: 0, fewest: true, first: null }
  const here = start.join()
  // Nearer to the end the shortest way is found more easily: whoever is on a longer one is led over to it.
  if (!ways.get(here)?.fewest) {
    const best = shortest(start, room, patience)
    if (best === 'none') return { kind: 'none' }
    if (best) {
      const way = wayTo(best).map((jars) => jars.join())
      way.slice(0, -1).forEach((position, i) => ways.set(position, { next: way[i + 1]!, fewest: true }))
    } else if (!ways.has(here)) {
      const end = some(start, room, Infinity)
      if (end === 'none' || !end) return { kind: 'none' }
      const way = withoutDetours(wayTo(end), room).map((jars) => jars.join())
      // Where it meets a way that is known, it goes on along that one.
      const met = way.findIndex((position) => ways.has(position))
      const last = met < 0 ? way.length - 1 : met
      for (let i = 0; i < last; i++) ways.set(way[i]!, { next: way[i + 1]!, fewest: false })
    }
  }
  const { next, fewest } = ways.get(here)!
  // Counted anew each time: its end may have become shorter since it was found.
  let moves = 0
  for (let at: string | undefined = here; (at = ways.get(at)?.next); ) moves++
  return { kind: 'way', moves, fewest, first: moveTo(jars, next, room) }
}

/** The solver sorts its jars, so the move is looked for among the real ones. */
function moveTo(jars: Jars, wanted: string, room: number): Move | null {
  const real = numbersOf(jars)
  let found: Move | null = null
  let fewest = Infinity
  for (const step of steps(real, room)) {
    const [from, to, count] = step
    // Three to one looks the same in the end as one to three, but that is not how anybody would do it.
    if (count >= fewest || after(real, step).join() !== wanted) continue
    found = { from, to }
    fewest = count
  }
  return found
}

/** For choosing levels: how long a way has to be at least, or null when none is found within `limit` positions. */
export function lengthOf(jars: Jars, limit: number): number | null {
  const start = begin(jars)
  const end = some(start, roomIn(jars), limit)
  return end && end !== 'none' ? atLeast(start) : null
}

/** For choosing levels: what is certain after `limit` positions, or null. */
export function outlook(jars: Jars, limit: number): 'way' | 'none' | null {
  const end = some(begin(jars), roomIn(jars), limit)
  return end && (end === 'none' ? 'none' : 'way')
}

/** How many different positions are still ahead without the end being among them. */
const ROUND_AND_ROUND = 6

/** Nothing leads on any more: no sweet can move, or only to and fro between a few positions. */
export function isStuck(jars: Jars): boolean {
  const room = roomIn(jars)
  const start = begin(jars)
  const seen = new Set([nameOf(start)])
  const list = [start]
  for (const now of list) {
    if (atLeast(now) === 0) return false
    for (const step of steps(now, room)) {
      const next = after(now, step)
      const name = nameOf(next)
      if (seen.has(name)) continue
      seen.add(name)
      list.push(next)
    }
    if (seen.size > ROUND_AND_ROUND) return false
  }
  return true
}
