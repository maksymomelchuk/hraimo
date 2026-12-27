import type { Level } from '../../shell/types'
import { type Deal, type Random, onPlate } from './deal.ts'

/** How long it usually needs for six sweets of middle size, and how long it looks at each of them. */
export const ROBOT: Record<Level, { finds: number; looks: number; atLeast: number }> = {
  easy: { finds: 13_000, looks: 1150, atLeast: 7000 },
  medium: { finds: 6000, looks: 700, atLeast: 2800 },
  hard: { finds: 2700, looks: 400, atLeast: 1300 },
}
/** Between having found the sweet and touching it. Everybody can see that, and still be faster. */
export const REACHES_MS = 450

/** 1 for six sweets when the right one is of middle size on both plates; more when it is small or lies among many. */
export function hardness({ plates, common }: Deal): number {
  const small = (['X', 'O'] as const).reduce((product, mark) => {
    const plate = plates[mark]
    const middle = plate.reduce((sum, s) => sum + s.r, 0) / plate.length
    return product * (middle / onPlate(plate, common).r)
  }, 1)
  return (plates.O.length / 6) ** 0.7 * Math.sqrt(small)
}

export interface Look {
  kind: number
  /** When it looks there, after the lids were lifted. */
  at: number
}
export interface Search {
  looks: readonly Look[]
  /** When it touches the sweet. */
  takes: number
}

/** It looks from sweet to sweet. The last one it looks at is the right one, and it never knew it before. */
export function search(deal: Deal, level: Level, random: Random = Math.random): Search {
  const { finds, looks, atLeast } = ROBOT[level]
  // Sometimes it is lucky, sometimes it takes long.
  const luck = Math.exp((random() + random() + random() - 1.5) * 0.7)
  const takes = Math.max(atLeast, finds * hardness(deal) * luck)
  const count = Math.max(1, Math.round((takes - REACHES_MS) / looks))
  const others = deal.plates.O.map((s) => s.kind).filter((kind) => kind !== deal.common)
  const path: number[] = []
  let left: number[] = []
  for (let i = 0; i < count - 1; i++) {
    if (!left.length) left = [...others]
    const free = left.filter((kind) => kind !== path.at(-1))
    const next = free[Math.floor(random() * free.length)] ?? left[0]!
    left = left.filter((kind) => kind !== next)
    path.push(next)
  }
  path.push(deal.common)
  const each = (takes - REACHES_MS) / count
  return { looks: path.map((kind, i) => ({ kind, at: i * each })), takes }
}
