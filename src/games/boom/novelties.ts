import { type Board, CELLS, type Piece, type Plan, W, begin, cellAt } from './rules.ts'
import { type Tool, toolsAt } from './tools.ts'
import { FROM } from './recipes.ts'
import type { What } from './things.ts'

/*
 * What is new, and from which level on. Each one is shown before that level, or before the first one in which somebody
 * meets it who had got further when it was invented, by a small tray that plays by itself:
 * the letters say what lies there, the moves what somebody does.
 *   1 to 6: a sweet. - and |: a rolling pin. P: a pot. O: a doughnut. K: a cake. B: a box. J: jam. V: an oven.
 *   E: a bee. M: a mouse. I: a pie, and the moves until it burns.
 *   T: an open jar. L: a shut one. Q: a basket, and which sweet it takes. F: a fountain, and the moves until it runs over.
 *   G: one of the four quarters of a giant biscuit, and which one; with a 0 behind it, it is eaten already.
 *   After a letter: * lies on chocolate, # is held by caramel, ~ is hidden by flour.
 */
export interface Novelty {
  level: number
  /** Its picture and its name: a thing, a superpower, or what one does. */
  id: 'slide' | 'pin' | 'pot' | 'ring' | 'chocolate' | 'box' | 'cake' | 'pairs' | 'net' | 'jam' | 'oven' | 'bee' | 'mouse' | 'belt' | 'pie' | 'jar' | 'basket' | 'fountain' | 'holes' | 'giant' | 'cloud' | Tool
  tray: readonly string[]
  /** From one square to another, as column and row; the same square twice is a tap. */
  moves: readonly (readonly [x: number, y: number, x2: number, y2: number])[]
  /** The row that is a conveyor. */
  belt?: number
  /** From the first square something falls into the second. */
  holes?: readonly (readonly [x: number, y: number, x2: number, y2: number])[]
}

export const NOVELTIES: readonly Novelty[] = [
  { level: 1, id: 'slide', tray: ['3 1 2 4', '1 3 1 2', '2 4 3 1'], moves: [[1, 0, 1, 1]] },
  { level: 3, id: 'pin', tray: ['3 4 1 2 3', '1 1 3 1 4', '2 4 2 3 2'], moves: [[2, 0, 2, 1], [2, 1, 2, 1]] },
  { level: 6, id: 'pot', tray: ['4 3 1 2 4', '3 1 2 3 1', '1 4 1 1 3', '2 3 1 4 2'], moves: [[1, 1, 1, 2], [1, 2, 1, 2]] },
  { level: 9, id: 'chocolate', tray: ['3 2 1 4', '1*1*3*2', '2 4 3 4'], moves: [[2, 0, 2, 1]] },
  { level: 12, id: 'spoon', tray: ['2 3 4 2', '1 1 4 1', '3 2 1 3'], moves: [[2, 1, 2, 1]] },
  { level: 15, id: 'ring', tray: ['2 3 1 3 2', '1 1 4 1 1', '3 2 3 1 4', '2 1 4 2 3'], moves: [[2, 0, 2, 1], [2, 1, 2, 2]] },
  { level: 17, id: 'box', tray: ['2 3 1 4', '1 1 2 3', '3 B B 2'], moves: [[2, 0, 2, 1]] },
  { level: 21, id: 'whisk', tray: ['1 2 3 4', '3 4 1 2', '2 1 4 3'], moves: [[0, 0, 0, 0]] },
  { level: 25, id: 'cake', tray: ['3 K 2 4', '2 3 4 1', '1 2 1 1', '4 1 3 2'], moves: [[1, 3, 1, 2]] },
  { level: 29, id: 'pairs', tray: ['3 2 4 3 2', '2 4 3 1 4', '4 - P 2 3', '3 1 4 3 1', '1 3 2 4 2'], moves: [[1, 2, 2, 2]] },
  { level: 33, id: 'net', tray: ['3 2 1 4', '1#1#3 2', '2 4 3 4'], moves: [[2, 0, 2, 1]] },
  { level: 37, id: 'glove', tray: ['1 1 4 3', '3 2 3 2', '2 4 2 1'], moves: [[2, 0, 3, 2]] },
  { level: 41, id: 'jam', tray: ['2 3 1 4', '1 1 2 3', '3 J J 2'], moves: [[2, 0, 2, 1]] },
  { level: 49, id: 'oven', tray: ['2 3 1 4 2', '1 1 4 3 4', '4 V 3 2 3', '3 2 4 1 2'], moves: [[2, 0, 2, 1]] },
  { level: 53, id: 'timer', tray: ['1 2 3 4', '3 4 1 2', '2 1 4 3'], moves: [[0, 0, 0, 0]] },
  { level: FROM.bee, id: 'bee', tray: ['2 3 4 3', '1 4 1 2', '1 1 3 4', '3 2 4 B'], moves: [[2, 1, 1, 1], [1, 2, 1, 2]] },
  { level: FROM.mouse, id: 'mouse', tray: ['2 4 2 4 4', '3 2 1 1 3', '2 3 2 M 4', '2 4 2 4 1'], moves: [[1, 0, 1, 1], [1, 2, 1, 3]] },
  { level: FROM.belt, id: 'belt', tray: ['2 4 1 4 3', '1 3 2 4 1', '4 4 3 3 2', '3 2 3 1 2'], moves: [[1, 1, 1, 2], [2, 1, 3, 1]], belt: 2 },
  { level: FROM.pie, id: 'pie', tray: ['4 1 3 2 4', '4 1 3 2 I3', 'I1 3 1 1 2', '4 1 1 3 2'], moves: [[1, 1, 2, 1], [3, 2, 4, 2]] },
  { level: FROM.jar, id: 'jar', tray: ['3 4 3 3 2', '2 T 1 4 2', '2 4 4 L 1', '3 2 1 2 2'], moves: [[0, 0, 1, 0], [2, 2, 2, 3]] },
  { level: FROM.basket, id: 'basket', tray: ['1 4 4 1 1', '4 1 2 2 4', '2 1 Q12 1 4', '1 3 1 1 3'], moves: [[0, 0, 1, 0], [0, 3, 1, 3]] },
  { level: 173, id: 'magnet', tray: ['2 3 1 4 2', '3 1 4 2 3', '4 2 3 1 4', '1 3 2 4 1'], moves: [[1, 1, 1, 1]] },
  { level: FROM.fountain, id: 'fountain', tray: ['3 1 3 4 4', '1 2 4 1 3', '1 1 F1 2 1', '3 2 2 3 1'], moves: [[3, 1, 4, 1], [3, 0, 3, 1]] },
  { level: FROM.holes, id: 'holes', tray: ['4 3 1 4 2', '1 2 2 3 3', '4 4 1 4 2', '1 3 4 3 2'], moves: [[4, 0, 4, 1], [1, 3, 2, 3]], holes: [[0, 3, 4, 0]] },
  { level: FROM.giant, id: 'giant', tray: ['2 3 1 2 2', '1 G1 G20 4 1', '2 G30 G4 1 1', '2 4 1 4 4'], moves: [[1, 3, 2, 3], [0, 0, 0, 1]] },
  { level: FROM.cloud, id: 'cloud', tray: ['1 3 2 3 2', '2 4~ 1~ 3 2', '1 1 2 1~ 1', '3 4 4 2 4'], moves: [[3, 3, 4, 3], [1, 2, 1, 3]] },
]

/** Does somebody meet it in this level? What one does, and a superpower, are always there once they have been introduced. */
function isMet({ id, level }: Novelty, plan: Plan, furthest: number): boolean {
  if (id === 'chocolate') return plan.chocolate.some(Boolean)
  if (id === 'net') return plan.net.some(Boolean)
  if (id === 'belt') return !!plan.belts
  if (id === 'bee') return !!plan.bees
  if (id === 'holes') return !!plan.holes
  if (id === 'cloud') return !!plan.cloud
  if (id === 'jar') return plan.goals.some(({ what }) => what === id)
  if (id === 'mouse' || id === 'pie' || id === 'box' || id === 'cake' || id === 'jam' || id === 'oven' || id === 'basket' || id === 'fountain' || id === 'giant') return plan.things.some(({ what }) => what === id)
  return level <= furthest || toolsAt(furthest).some((t) => t.id === id)
}
/** What has to be shown before this level. `seen`: since the app is open, `known`: ever on this phone. */
export const newIn = (plan: Plan, furthest: number, seen: ReadonlySet<string>, known: (id: Novelty['id']) => boolean) =>
  NOVELTIES.filter((n) => !seen.has(n.id) && (n.level === plan.level || (!known(n.id) && isMet(n, plan, furthest))))

/** What the letters stand for. */
export const LETTERS: Record<string, What> = { '-': 'pin-row', '|': 'pin-col', P: 'pot', O: 'ring', K: 'cake', B: 'box', J: 'jam', V: 'oven', M: 'mouse', I: 'pie', E: 'bee', T: 'jar', L: 'lid', Q: 'basket', F: 'fountain', G: 'giant' }
/** What a sign of a tray stands for. The number behind a letter means something else for each. */
export function pieceFrom(sign: string, id: number): Piece {
  const what = LETTERS[sign[0]!]
  const number = Number(sign[1]) || 0
  if (!what) return { id, what: 'sweet', kind: Number(sign[0]) - 1, layers: 1 }
  if (what === 'basket') return { id, what, kind: -1, layers: Number(sign[2]) || 2, likes: number - 1 }
  if (what === 'giant') return { id, what, kind: -1, layers: sign[2] === '0' ? 0 : 1, part: number - 1 }
  return { id, what, kind: -1, layers: number || 1 }
}

/** The tray of a novelty as a board: it plays by the same rules as every other one. */
export function boardOf({ tray, level, belt, holes }: Pick<Novelty, 'tray' | 'level' | 'belt' | 'holes'>): Board {
  const squares = Array.from({ length: CELLS }, (_, cell) => cell)
  const signs = squares.map((cell) => tray[Math.floor(cell / W)]?.replace(/([*#~])(?=\S)/g, '$1 ').replace(/ +/g, ' ').split(' ')[cell % W] ?? '')
  const plan: Plan = { level, kinds: [0, 1, 2, 3], floor: signs.map(Boolean), things: [], chocolate: signs.map((s) => (s.includes('*') ? 1 : 0)), net: signs.map((s) => s.includes('#')), goals: [], cakes: 0, moves: 99, ...(level >= FROM.bee && { bees: true, fuse: 3, goals: [{ what: 'box' as const, kind: -1, count: 9 }] }), ...(belt !== undefined && { belts: [squares.filter((cell) => Math.floor(cell / W) === belt && signs[cell])] }), ...(holes && { holes: holes.map(([x, y, x2, y2]) => [cellAt(x, y), cellAt(x2, y2)] as const) }), ...(tray.join().includes('~') && { cloud: signs.map((s) => s.includes('~')) }) }
  // Only a place to start from: nothing of what it deals stays.
  const board = begin({ ...plan, floor: squares.map(() => true), net: squares.map(() => false), belts: undefined, holes: undefined, cloud: undefined })
  board.plan = plan
  board.net = [...plan.net]
  board.cloud = [...(plan.cloud ?? [])]
  board.cells = signs.map((sign, i) => (sign ? pieceFrom(sign, 1000 + i) : null))
  return board
}
