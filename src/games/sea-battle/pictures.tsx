import type { Boat } from './rules'

/** In the picture with all boats: column and row of the first square, lying and standing. */
const PLACES: Record<number, readonly [across: readonly [number, number], down: readonly [number, number]]> = {
  4: [[0, 0], [3, 0]],
  3: [[0, 1], [2, 1]],
  2: [[0, 2], [1, 2]],
  1: [[3, 1], [3, 1]],
}

export const BoatPicture = ({ boat: { length, down } }: { boat: Boat }) => {
  const [c, r] = PLACES[length]![down ? 1 : 0]
  return <i className="sb-hull" data-down={(down && length > 1) || undefined} style={{ '--c': c, '--r': r, '--w': down ? 1 : length, '--h': down ? length : 1 }} />
}

/** A square cut out of the picture with all boats: a biscuit is some piece of a boat, nobody knows yet of which. */
export const Bit = ({ what }: { what: 'biscuit' | 'cherry' }) => <i className="sb-bit" data-what={what} />
