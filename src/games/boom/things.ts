/*
 * What can lie on the board. A new thing is one entry here, its picture in pictures.ts and a line in recipes.ts;
 * the two players of players.ts and the board know it by itself.
 */

export type What = 'sweet' | 'pin-row' | 'pin-col' | 'pot' | 'ring' | 'bee' | 'cake' | 'box' | 'jam' | 'oven' | 'mouse' | 'pie' | 'coal'
export type Special = 'pin-row' | 'pin-col' | 'pot' | 'ring' | 'bee'

export interface Thing {
  /** Falls down, slides past others and can be swapped. */
  loose?: true
  /** Goes off when it is hit, or when somebody slides it. */
  special?: true
  /** Sweets that burst next to it hit it. */
  feels?: true
  /** Nothing can hurt it: it has to reach the bottom of its column. */
  sinks?: true
  /** Hit as often as it has layers, it does something and begins anew. */
  works?: true
  /** Takes the sweet beside it after a move in which none of its kind was hit. */
  spreads?: true
  /** One hit is enough; its layers count something else. */
  once?: true
}

export const THINGS: Record<What, Thing> = {
  sweet: { loose: true },
  'pin-row': { loose: true, special: true },
  'pin-col': { loose: true, special: true },
  pot: { loose: true, special: true },
  ring: { loose: true, special: true },
  bee: { loose: true, special: true },
  cake: { loose: true, sinks: true },
  box: { feels: true },
  jam: { feels: true, spreads: true },
  oven: { feels: true, works: true },
  /** Its layers: 1, and one for each sweet it has eaten. */
  mouse: { feels: true, once: true },
  /** Its layers: the moves until it burns. */
  pie: { loose: true, feels: true, once: true },
  coal: { feels: true },
}
export const isPin = (what: What) => what === 'pin-row' || what === 'pin-col'

/** So often an oven has to be warmed before it bakes. */
export const WARM = 3
/** So many sweets turn into special ones when it does. */
export const BAKES = 2
/** A mouse that has eaten so much leaves a pot behind when it is caught. */
export const FULL = 3
/** So many hits a burnt pie takes. */
export const COAL = 2
