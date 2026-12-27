import type { Mark } from '../../shell/types'

/** How many sweets lie on a plate. */
export const COUNTS = [6, 8, 10] as const
export type Count = (typeof COUNTS)[number]
export type Random = () => number

/** A sweet on a plate. All lengths are parts of the radius on which sweets may lie, measured from its middle. */
export interface Lying {
  kind: number
  x: number
  y: number
  /** Radius of the circle that holds the whole drawing. No two circles touch. */
  r: number
  /** In degrees. */
  turn: number
}
export type Plate = readonly Lying[]
export interface Deal {
  plates: Readonly<Record<Mark, Plate>>
  /** The one sweet that lies on both. */
  common: number
}

/**
 * The smallest and the largest circle. The smallest one is the same for every number of sweets: on the smallest phone
 * it is just wide enough for the finger of a child, see `layout.mjs`.
 */
const RADII: Record<Count, readonly [number, number]> = { 6: [0.22, 0.45], 8: [0.21, 0.37], 10: [0.2, 0.31] }
/** Air between two circles, and between a circle and the rim. */
export const GAP = 0.015

const shuffled = <T>(list: readonly T[], random: Random): T[] => {
  const all = [...list]
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[all[i], all[j]] = [all[j]!, all[i]!]
  }
  return all
}

/** Hands out all sweets before one comes again, so everything is seen equally often. */
export class Deck {
  private left: number[] = []
  private last = -1
  private readonly kinds: number
  private readonly random: Random
  constructor(kinds: number, random: Random = Math.random) {
    this.kinds = kinds
    this.random = random
  }

  /** `count` different ones. */
  private take(count: number): number[] {
    const taken: number[] = []
    /** They were already on these plates, before the deck was shuffled anew. */
    const later: number[] = []
    while (taken.length < count) {
      if (!this.left.length) this.left = shuffled(Array.from({ length: this.kinds }, (_, i) => i), this.random)
      const next = this.left.pop()!
      ;(taken.includes(next) ? later : taken).push(next)
    }
    this.left.push(...later)
    return taken
  }

  deal(count: Count): Deal {
    const kinds = shuffled(this.take(count * 2 - 1), this.random)
    // Never the same twice in a row.
    if (kinds[0] === this.last) kinds.push(kinds.shift()!)
    const [common, ...others] = kinds as [number, ...number[]]
    this.last = common
    // As large as every other one, equally often, but not equally large on both plates.
    const rank = Math.floor(this.random() * count)
    const step = 1 + Math.floor(this.random() * (count - 1))
    const plate = (from: number, rank: number) => {
      const mine = others.slice(from, from + count - 1)
      mine.splice(rank, 0, common)
      return lay(mine, count, this.random)
    }
    return { common, plates: { X: plate(0, rank), O: plate(count - 1, (rank + step) % count) } }
  }
}

/** Finds a place for every sweet. The first kinds become the largest. */
function lay(kinds: readonly number[], count: Count, random: Random): Plate {
  const [small, large] = RADII[count]
  for (;;) {
    const circles = kinds.map((kind, i) => {
      const r = large * (small / large) ** ((i + (i && i < count - 1 ? (random() - 0.5) * 0.8 : 0)) / (count - 1))
      const [angle, far] = [random() * 2 * Math.PI, Math.sqrt(random()) * (1 - r)]
      return { kind, x: Math.cos(angle) * far, y: Math.sin(angle) * far, r, turn: Math.floor(random() * 360) }
    })
    if (pushApart(circles)) return shuffled(circles, random)
  }
}

/** Thrown on the plate at random, they push each other away until nobody touches anybody. */
function pushApart(circles: Lying[]): boolean {
  for (let round = 0; round < 100; round++) {
    let still = true
    for (let i = 0; i < circles.length; i++) {
      const a = circles[i]!
      for (let k = i + 1; k < circles.length; k++) {
        const b = circles[k]!
        const [dx, dy] = [b.x - a.x, b.y - a.y]
        const far = Math.hypot(dx, dy) || 1e-6
        const missing = a.r + b.r + GAP - far
        if (missing <= 0) continue
        still = false
        const push = (missing * 0.5 + 0.0005) / far
        a.x -= dx * push
        a.y -= dy * push
        b.x += dx * push
        b.y += dy * push
      }
      const far = Math.hypot(a.x, a.y)
      const most = 1 - GAP - a.r
      if (far > most) {
        a.x *= (most - 0.0002) / far
        a.y *= (most - 0.0002) / far
        if (far > most + 1e-9) still = false
      }
    }
    if (still) return true
  }
  return false
}

export const onPlate = (plate: Plate, kind: number): Lying => plate.find((s) => s.kind === kind)!
