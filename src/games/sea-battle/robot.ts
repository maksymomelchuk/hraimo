import type { Level } from '../../shell/types'
import { FLEETS, type Known, type Sea, type Size, allPlaces, around, cellsOf, isFound, known } from './rules'

/** Everything a person looking at this sea knows. The robot gets this and nothing else, so it cannot peek. */
export interface Seen {
  readonly size: Size
  readonly known: readonly Known[]
  /** Lengths of the boats that are still hidden. */
  readonly left: readonly number[]
}
export const seenOf = (sea: Sea): Seen => {
  const left = [...FLEETS[sea.size]]
  for (const boat of sea.boats) if (isFound(sea, boat)) left.splice(left.indexOf(boat.length), 1)
  return { size: sea.size, known: known(sea), left }
}

/** Squares beside a hit: the rest of the boat is behind one of them. */
function besideHits({ size, known }: Seen): number[] {
  const beside = (a: number, b: number) => around(size, a).includes(b) && (a % size === b % size || Math.floor(a / size) === Math.floor(b / size))
  return known.flatMap((k, cell) => (k === null && known.some((other, hit) => other === 'hit' && beside(cell, hit)) ? [cell] : []))
}

/** In how many ways the hidden boats could lie over every square, counted boat by boat. */
function chances({ size, known, left }: Seen): number[] {
  const out: number[] = Array(size * size).fill(0)
  const hits = known.flatMap((k, i) => (k === 'hit' ? [i] : []))
  const closed = (cell: number) => known[cell] === 'miss' || known[cell] === 'near' || known[cell] === 'found'
  // Around every hit the boat has to go through it, or it would lie against another one.
  const nearHits = new Set(hits.flatMap((hit) => around(size, hit)))
  for (const length of left)
    for (const boat of allPlaces(size, length)) {
      const cells = cellsOf(size, boat)
      if (cells.some(closed)) continue
      if (hits.length > 0 && !(cells.some((cell) => nearHits.has(cell)) && hits.every((hit) => cells.includes(hit)))) continue
      for (const cell of cells) if (known[cell] === null) out[cell]!++
    }
  return out
}

/** Where the robot looks next. Must not be called when every boat has been found. */
export function robotLook(level: Level, seen: Seen, random: () => number = Math.random): number {
  const pick = (cells: readonly number[]) => cells[Math.floor(random() * cells.length)]!
  const open = seen.known.flatMap((k, i) => (k === null ? [i] : []))
  if (level === 'easy') return pick(open)
  if (level === 'medium') {
    const beside = besideHits(seen)
    return pick(beside.length > 0 ? beside : open)
  }
  const count = chances(seen)
  const best = Math.max(...count)
  return pick(best > 0 ? count.flatMap((n, i) => (n === best ? [i] : [])) : open)
}
