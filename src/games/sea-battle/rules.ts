import { type Mark, other } from '../../shell/types'

/** Squares on one side of the sea. */
export const SIZES = [6, 8, 10] as const
export type Size = (typeof SIZES)[number]
/** The boats of every sea, long ones first. */
export const FLEETS: Record<Size, readonly number[]> = {
  6: [3, 2, 1, 1],
  8: [4, 3, 2, 2, 1, 1],
  10: [4, 3, 3, 2, 2, 2, 1, 1, 1, 1],
}

/** The first square is the left or the upper end. */
export interface Boat {
  readonly at: number
  readonly length: number
  readonly down: boolean
}
export interface Sea {
  readonly size: Size
  readonly boats: readonly Boat[]
  /** Squares the other player has looked at, in this order. */
  readonly looked: readonly number[]
}
export interface Battle {
  /** The sea of X holds the boats of X. */
  readonly seas: Readonly<Record<Mark, Sea>>
  /** Who is looking for boats now. */
  readonly turn: Mark
}

/** What everybody knows about a square: `near` lies beside a found boat, so it is empty. */
export type Known = 'hit' | 'miss' | 'near' | 'found' | null

export const cellsOf = (size: Size, { at, length, down }: Boat): number[] => Array.from({ length }, (_, i) => at + i * (down ? size : 1))

/** Lists that never change are made once. */
function once<T>(make: (size: Size, n: number) => T) {
  const made = new Map<number, T>()
  return (size: Size, n: number): T => {
    const key = size * 1000 + n
    if (!made.has(key)) made.set(key, make(size, n))
    return made.get(key)!
  }
}

/** The square itself and those that touch it, at the corners too. */
export const around = once((size, cell): readonly number[] => {
  const [x, y] = [cell % size, Math.floor(cell / size)]
  const out: number[] = []
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) if (x + dx >= 0 && x + dx < size && y + dy >= 0 && y + dy < size) out.push(cell + dy * size + dx)
  return out
})

const inside = (size: Size, { at, length, down }: Boat) => (down ? Math.floor(at / size) : at % size) + length <= size

/** Every place on the sea, without looking at other boats. */
const places = (size: Size, length: number, down: boolean): Boat[] =>
  Array.from({ length: size * size }, (_, at) => ({ at, length, down })).filter((boat) => inside(size, boat))
/** All of them, across and down. */
export const allPlaces = once((size, length): readonly Boat[] => (length === 1 ? places(size, 1, false) : [...places(size, length, false), ...places(size, length, true)]))

/** Boats never touch, so the squares around the others are taken as well. */
export const takenBy = (size: Size, boats: readonly Boat[]): Set<number> => new Set(boats.flatMap((boat) => cellsOf(size, boat)).flatMap((cell) => around(size, cell)))
export const fits = (size: Size, boat: Boat, others: readonly Boat[]): boolean => {
  const taken = takenBy(size, others)
  return inside(size, boat) && cellsOf(size, boat).every((cell) => !taken.has(cell))
}

/** Hides the whole fleet by chance. */
export function hide(size: Size, random: () => number = Math.random): Boat[] {
  for (;;) {
    const boats: Boat[] = []
    for (const length of FLEETS[size]) {
      const taken = takenBy(size, boats)
      const free = allPlaces(size, length).filter((boat) => !cellsOf(size, boat).some((cell) => taken.has(cell)))
      if (free.length === 0) break
      boats.push(free[Math.floor(random() * free.length)]!)
    }
    if (boats.length === FLEETS[size].length) return boats
  }
}

/** The allowed place nearest to where the finger holds the boat; x and y are its first square, not rounded. */
export function nearestPlace(size: Size, boats: readonly Boat[], index: number, x: number, y: number): Boat {
  const boat = boats[index]!
  const others = boats.filter((_, i) => i !== index)
  const far = ({ at }: Boat) => (at % size - x) ** 2 + (Math.floor(at / size) - y) ** 2
  return places(size, boat.length, boat.down)
    .filter((place) => fits(size, place, others))
    .reduce((best, place) => (far(place) < far(best) ? place : best), boat)
}

/** How far a boat may jump to find room when it is turned. */
const TURN_REACH = 2
/** Turns a boat round its middle, or as near to that as there is room. The same boat comes back when there is none. */
export function turned(size: Size, boats: readonly Boat[], index: number): Boat {
  const boat = boats[index]!
  if (boat.length === 1) return boat
  const half = Math.floor((boat.length - 1) / 2)
  const [x, y] = [(boat.at % size) + (boat.down ? -half : half), Math.floor(boat.at / size) + (boat.down ? half : -half)]
  const others = boats.filter((_, i) => i !== index)
  const far = ({ at }: Boat) => Math.max(Math.abs((at % size) - x), Math.abs(Math.floor(at / size) - y))
  const free = places(size, boat.length, !boat.down).filter((place) => far(place) <= TURN_REACH && fits(size, place, others))
  return free.length === 0 ? boat : free.reduce((best, place) => (far(place) < far(best) ? place : best))
}

export const newBattle = (size: Size, boats: Record<Mark, readonly Boat[]>, turn: Mark): Battle => ({
  seas: { X: { size, boats: boats.X, looked: [] }, O: { size, boats: boats.O, looked: [] } },
  turn,
})

export const isFound = (sea: Sea, boat: Boat): boolean => cellsOf(sea.size, boat).every((cell) => sea.looked.includes(cell))

/** The sea as everybody may see it. */
export function known(sea: Sea): Known[] {
  const out: Known[] = Array(sea.size ** 2).fill(null)
  const found = sea.boats.filter((boat) => isFound(sea, boat))
  for (const cell of takenBy(sea.size, found)) out[cell] = 'near'
  const afloat = new Set(sea.boats.flatMap((boat) => cellsOf(sea.size, boat)))
  for (const cell of sea.looked) out[cell] = afloat.has(cell) ? 'hit' : 'miss'
  for (const boat of found) for (const cell of cellsOf(sea.size, boat)) out[cell] = 'found'
  return out
}

/** The same battle comes back when there is nothing to look for in this square. */
export function look(battle: Battle, cell: number): Battle {
  const owner = other(battle.turn)
  const sea = battle.seas[owner]
  if (winnerOf(battle) || known(sea)[cell] !== null) return battle
  const seas = { ...battle.seas, [owner]: { ...sea, looked: [...sea.looked, cell] } }
  const hit = known(seas[owner])[cell] !== 'miss'
  return { seas, turn: hit ? battle.turn : owner }
}

const allFound = (sea: Sea) => sea.boats.every((boat) => isFound(sea, boat))
export const winnerOf = ({ seas }: Battle): Mark | null => (allFound(seas.O) ? 'X' : allFound(seas.X) ? 'O' : null)
