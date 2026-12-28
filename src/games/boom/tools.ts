import type { Action } from './rules.ts'

/*
 * The superpowers. A new one is one entry here, what it does in `act` of rules.ts, and its picture. Nobody needs them for a level:
 * the players of players.ts do without.
 */
export type Tool = 'spoon' | 'whisk' | 'glove' | 'timer' | 'magnet'

export const TOOLS: readonly { id: Tool; from: number; aims: 0 | 1 | 2; does: (cells: readonly number[]) => Action }[] = [
  { id: 'spoon', from: 12, aims: 1, does: ([cell]) => ({ do: 'spoon', cell: cell! }) },
  { id: 'whisk', from: 21, aims: 0, does: () => ({ do: 'whisk' }) },
  { id: 'glove', from: 37, aims: 2, does: ([a, b]) => ({ do: 'glove', a: a!, b: b! }) },
  { id: 'timer', from: 53, aims: 0, does: () => ({ do: 'timer' }) },
  { id: 'magnet', from: 173, aims: 1, does: ([cell]) => ({ do: 'magnet', cell: cell! }) },
]
export const toolsAt = (level: number) => TOOLS.filter((t) => t.from <= level)

/** So many of each fit into the drawer. */
export const MOST = 3
/** So many lie there when it is new. */
export const FIRST_ONES = 2

export type Stock = Partial<Record<Tool, number>>
/** Every level that is solved brings one, an old one too: whoever has none left has one again after a few minutes. */
export function reward(stock: Stock, furthest: number): Tool | null {
  const some = toolsAt(furthest).filter((t) => (stock[t.id] ?? 0) < MOST)
  return some.reduce<Tool | null>((least, t) => (least === null || (stock[t.id] ?? 0) < (stock[least] ?? 0) ? t.id : least), null)
}
