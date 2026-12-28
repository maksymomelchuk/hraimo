import { WAVE } from './levels.ts'

/** In this order they come out of the oven, and then again on another plate. The pictures have the same names, in baked/. */
export const BAKED = ['cupcake', 'pretzel', 'tart', 'heart', 'eclair', 'macarons', 'snail', 'house', 'muffin', 'star', 'roll', 'birthday', 'pancakes', 'linzer', 'puffs', 'kalach', 'meringue', 'moon', 'slice', 'bundt', 'madeleine', 'paska', 'horn', 'brownie'] as const
export type Baked = (typeof BAKED)[number]
/** How many stand in one window: about a hundred levels. */
export const IN_WINDOW = 12
/** Each time all of them have come, the plate changes. */
export const PLATES = 6
/** The windows have their seasons. */
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const

/** One for every page of the book that is done. `furthest`: the furthest level that may be opened; all before it are solved. */
export const bakedBy = (furthest: number) => Math.floor((furthest - 1) / WAVE)
/** So many levels until the next one. */
export const untilNext = (furthest: number) => WAVE - ((furthest - 1) % WAVE)
export const bakedAt = (place: number) => ({ what: BAKED[place % BAKED.length]!, plate: Math.floor(place / BAKED.length) % PLATES })
export const windowOf = (place: number) => Math.floor(place / IN_WINDOW)
