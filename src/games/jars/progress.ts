import { recall, remember } from '../../shell/memory'

const KEY = 'jars'

const stored = () => {
  const level = Number(recall(KEY))
  return Number.isSafeInteger(level) && level > 0 ? level : 1
}

/** For phones that refuse to remember: then it lasts as long as the app is open. */
let furthest = stored()

/** The furthest level that may be opened. All before it are solved. */
export const reached = () => furthest

export function reach(level: number) {
  // Another window may have got further meanwhile.
  const there = stored()
  furthest = Math.max(furthest, there, level)
  if (furthest > there) remember(KEY, `${furthest}`)
}
