import { lineAt, lineCount, squaresOf } from './rules'

/*
 * Which line does a finger mean? Everything is measured in squares: a dot lies on every whole number.
 */

/** From a new touch a line further away than this is not meant. */
const REACH = 0.52
/** The only line that is missing around a square answers to the whole square. */
const REACH_OF_LAST = 0.86
/** On a drawn line: that one was meant, so nothing happens. */
const ON_LINE = 0.16
/** Two lines that are nearly as near as each other: nobody can say which is meant, so none is. */
const UNCLEAR = 0.09
/** The line that shows itself stays until another one is nearer by this much. Fingers roll when they are lifted. */
const HOLDS = 0.2
/** So far a finger that slides may leave the line before the line lets go. Sliding off the board draws nothing. */
const LETS_GO = 0.75

export function distanceTo(side: number, line: number, x: number, y: number): number {
  const at = lineAt(side, line)
  const along = at.lies ? x - at.x : y - at.y
  const across = at.lies ? y - at.y : x - at.x
  return Math.hypot(across, along < 0 ? along : Math.max(0, along - 1))
}

/** The free line under a finger, or null. `shown` is the one that shows itself already. */
export function lineUnder(side: number, taken: readonly unknown[], x: number, y: number, shown: number | null = null): number | null {
  const near = Array.from({ length: lineCount(side) }, (_, line) => ({ line, far: distanceTo(side, line, x, y) })).sort((a, b) => a.far - b.far)
  const free = near.filter(({ line }) => !taken[line])
  const [first, second] = free
  if (!first) return null

  if (shown !== null && !taken[shown]) {
    const now = distanceTo(side, shown, x, y)
    if (first.far > now - HOLDS) return now <= LETS_GO ? shown : null
    // A quick finger is far off the board with its next step.
    return first.far <= REACH ? first.line : null
  }

  // The first moment: only what is clearly meant.
  const square = x > 0 && y > 0 && x < side && y < side ? Math.floor(y) * side + Math.floor(x) : -1
  const missing = free.filter(({ line }) => squaresOf(side, line).includes(square))
  if (near[0]!.far < ON_LINE && taken[near[0]!.line] && (!second || first.far > ON_LINE)) return null
  if (missing.length === 1 && missing[0]!.far <= REACH_OF_LAST) return missing[0]!.line
  if (first.far > REACH || (second && second.far - first.far < UNCLEAR)) return null
  return first.line
}
