/*
 * What make-levels.ts has chosen, in pieces of a thousand levels. The first piece is always there; the others are fetched when
 * somebody comes near them. A new piece is one more line in MORE, and the earlier ones stay as they are.
 */
import { MOVES } from './moves/1.ts'

export const PIECE = 1000
const MORE: readonly (() => Promise<{ MOVES: string }>)[] = [() => import('./moves/2.ts'), () => import('./moves/3.ts'), () => import('./moves/4.ts'), () => import('./moves/5.ts'), () => import('./moves/6.ts'), () => import('./moves/7.ts'), () => import('./moves/8.ts'), () => import('./moves/9.ts'), () => import('./moves/10.ts')]
export const MEASURED = PIECE * (1 + MORE.length)

const here: (string | undefined)[] = [MOVES]

/** Everything up to this level, and a good part of what comes next. */
export async function bring(level: number) {
  const last = Math.min(MORE.length, Math.floor((level + PIECE / 2) / PIECE))
  await Promise.all(
    Array.from({ length: last }, async (_, i) => {
      here[i + 1] ??= (await MORE[i]!()).MOVES
    }),
  )
}

/** Has the piece come that this level needs? Behind the list that is the last one. */
export const isHere = (level: number) => here[Math.min(Math.floor((level - 1) / PIECE), MORE.length)] !== undefined

/** Moves and, where a first idea was no good, the number of the next one: two signs for each level. */
export function listedAt(level: number) {
  const [piece, at] = [here[Math.floor((level - 1) / PIECE)], ((level - 1) % PIECE) * 2]
  return { moves: parseInt(piece![at]!, 36) + 5, salt: parseInt(piece![at + 1]!, 36) }
}
