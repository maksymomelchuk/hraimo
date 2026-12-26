import { recall, remember } from '../../shell/memory'
import { LEVELS } from './levels.ts'

const KEY = 'jars'

/** One more than there are levels: then the last one is solved too. */
const within = (level: number) => Math.min(Math.max(Math.trunc(level) || 1, 1), LEVELS + 1)
const stored = () => within(Number(recall(KEY)))

/** For phones that refuse to remember: then it lasts as long as the app is open. */
let furthest = stored()

/** The furthest level that may be opened. */
export const reached = () => Math.min(furthest, LEVELS)
export const isBehind = (level: number) => level < furthest

export function reach(level: number) {
  // Another window may have got further meanwhile.
  const there = stored()
  furthest = Math.max(furthest, there, within(level))
  if (furthest > there) remember(KEY, `${furthest}`)
}
