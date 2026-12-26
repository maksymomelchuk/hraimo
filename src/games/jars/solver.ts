import { type Jars, type Move, ROOM } from './rules.ts'

/*
 * Finds the way with the fewest moves (A*). A jar is a number: one digit for each sweet, the lowest
 * digit at the top, so a jar with nothing in it is 0. Where a jar stands makes no difference, so the
 * jars of a position are sorted, and positions that look alike are looked at once.
 */
const BASE = 16

interface Known {
  size: number
  top: number
  /** How many equal ones lie on top. */
  group: number
  /** How many groups there are in the jar. */
  groups: number
  bottom: number
}
const known = new Map<number, Known>()
function look(jar: number): Known {
  let k = known.get(jar)
  if (!k) {
    const list: number[] = []
    for (let rest = jar; rest; rest = Math.floor(rest / BASE)) list.push(rest % BASE)
    const other = list.findIndex((x) => x !== list[0])
    k = {
      size: list.length,
      top: list[0] ?? 0,
      group: other < 0 ? list.length : other,
      groups: list.filter((x, i) => x !== list[i - 1]).length,
      bottom: list.at(-1) ?? 0,
    }
    known.set(jar, k)
  }
  return k
}

/**
 * At least so many moves are still needed, and 0 only at the end: every group has to go, except one
 * for each kind that already lies at the bottom of a jar. No move can make this smaller by more than 1.
 */
function atLeast(jars: readonly number[]): number {
  let groups = 0
  let bottoms = 0
  for (const jar of jars) {
    if (!jar) continue
    const k = look(jar)
    groups += k.groups
    bottoms |= 1 << k.bottom
  }
  for (; bottoms; bottoms &= bottoms - 1) groups--
  return groups
}

/** All moves that lead on. */
function steps(jars: readonly number[], visit: (from: number, to: number, count: number) => void) {
  for (let from = 0; from < jars.length; from++) {
    const a = look(jars[from]!)
    const pure = a.groups === 1
    if (!a.size || (pure && a.size === ROOM) || jars[from] === jars[from - 1]) continue
    let emptySeen = false
    for (let to = 0; to < jars.length; to++) {
      if (from === to) continue
      const b = look(jars[to]!)
      if (!b.size) {
        // From one empty place to another changes nothing.
        if (emptySeen || pure) continue
        emptySeen = true
      } else if (b.size === ROOM || b.top !== a.top) continue
      visit(from, to, Math.min(a.group, ROOM - b.size))
    }
  }
}

function after(jars: readonly number[], from: number, to: number, count: number): number[] {
  const next = [...jars]
  const kind = look(jars[from]!).top
  for (let i = 0; i < count; i++) {
    next[from] = Math.floor(next[from]! / BASE)
    next[to] = next[to]! * BASE + kind
  }
  return next.sort((a, b) => a - b)
}

const toNumbers = (jars: Jars) => jars.map((jar) => jar.reduce((n, sweet) => n * BASE + sweet.kind + 1, 0)).sort((a, b) => a - b)

/** `moves` is the fewest there can be; without one there is no way, or it was not found within the limit. */
export type Answer = { kind: 'way'; moves: number; first: Move | null } | { kind: 'none' } | { kind: 'unknown' }

interface Position {
  jars: number[]
  cost: number
  before: Position | null
}

export function solve(jars: Jars, limit = 60_000): Answer {
  const start: Position = { jars: toNumbers(jars), cost: 0, before: null }
  const cheapest = new Map<string, number>([[start.jars.join(), 0]])
  /** By the length of the way that is at least needed. Within it the deepest first. */
  const open: Position[][] = []
  const add = (p: Position) => (open[p.cost + atLeast(p.jars)] ??= []).push(p)
  add(start)
  let seen = 0
  for (let total = 0; total < open.length; total++) {
    const list = open[total]
    while (list?.length) {
      const p = list.pop()!
      if (cheapest.get(p.jars.join())! < p.cost) continue
      if (atLeast(p.jars) === 0) return { kind: 'way', moves: p.cost, first: firstMove(jars, p) }
      if (++seen > limit) return { kind: 'unknown' }
      steps(p.jars, (from, to, count) => {
        const next = after(p.jars, from, to, count)
        const key = next.join()
        const cost = p.cost + 1
        if ((cheapest.get(key) ?? Infinity) <= cost) return
        cheapest.set(key, cost)
        add({ jars: next, cost, before: p })
      })
    }
  }
  return { kind: 'none' }
}

/** The solver sorts its jars, so the move is looked for among the real ones. */
function firstMove(jars: Jars, end: Position): Move | null {
  let p = end
  if (!p.before) return null
  while (p.before!.before) p = p.before!
  const wanted = p.jars.join()
  const real = jars.map((jar) => jar.reduce((n, sweet) => n * BASE + sweet.kind + 1, 0))
  let found: Move | null = null
  let fewest = Infinity
  steps(real, (from, to, count) => {
    // Three to one looks the same in the end as one to three, but that is not how anybody would do it.
    if (count >= fewest || after(real, from, to, count).join() !== wanted) return
    found = { from, to }
    fewest = count
  })
  return found
}

/** How many different positions are still ahead without the end being among them. */
const ROUND_AND_ROUND = 6

/** Nothing leads on any more: no sweet can move, or only to and fro between a few positions. */
export function isStuck(jars: Jars): boolean {
  const start = toNumbers(jars)
  const seen = new Set([start.join()])
  const list = [start]
  for (let i = 0; i < list.length; i++) {
    const now = list[i]!
    if (atLeast(now) === 0) return false
    steps(now, (from, to, count) => {
      const next = after(now, from, to, count)
      const key = next.join()
      if (seen.has(key)) return
      seen.add(key)
      list.push(next)
    })
    if (seen.size > ROUND_AND_ROUND) return false
  }
  return true
}
