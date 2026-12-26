import type { Level } from './bot'
import { type Mark, other } from './ticTacToe'

/** How many cards lie on the table. */
export const SIZES = [12, 20, 30] as const
export type Size = (typeof SIZES)[number]
/** Different pictures there are; the largest size needs all of them. */
export const PICTURES = 15

export interface Pairs {
  /** The picture under every card. */
  readonly cards: readonly number[]
  /** Who has taken the card away. */
  readonly owner: readonly (Mark | null)[]
  /** Cards that lie open now, at most two. */
  readonly open: readonly number[]
  readonly turn: Mark
  /** Pairs the player has found one after the other in this turn. */
  readonly run: number
  /** Every card that was ever opened, in this order. */
  readonly shown: readonly number[]
}
export type PairsResult = { kind: 'win'; winner: Mark } | { kind: 'draw' }

function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1))
    ;[out[i], out[k]] = [out[k]!, out[i]!]
  }
  return out
}

export function deal(size: Size, starter: Mark, random: () => number = Math.random): Pairs {
  const pictures = shuffled(Array.from({ length: PICTURES }, (_, i) => i), random).slice(0, size / 2)
  return { cards: shuffled([...pictures, ...pictures], random), owner: Array(size).fill(null), open: [], turn: starter, run: 0, shown: [] }
}

/** The same object comes back when the card cannot be opened. */
export function openCard(game: Pairs, card: number): Pairs {
  if (game.open.length === 2 || game.open.includes(card) || game.owner[card] !== null) return game
  return { ...game, open: [...game.open, card], shown: [...game.shown, card] }
}

export const isPair = ({ cards, open }: Pairs): boolean => open.length === 2 && cards[open[0]!] === cards[open[1]!]

/** After two cards: a pair goes to the player, who goes again; otherwise both close and the other one goes. */
export function settle(game: Pairs): Pairs {
  if (game.open.length < 2) return game
  if (!isPair(game)) return { ...game, open: [], turn: other(game.turn), run: 0 }
  return { ...game, open: [], run: game.run + 1, owner: game.owner.map((o, i) => (game.open.includes(i) ? game.turn : o)) }
}

export const pairsOf = (game: Pairs, mark: Mark): number => game.owner.filter((o) => o === mark).length / 2

export function pairsResult(game: Pairs): PairsResult | null {
  if (game.owner.includes(null)) return null
  const [x, o] = [pairsOf(game, 'X'), pairsOf(game, 'O')]
  return x === o ? { kind: 'draw' } : { kind: 'win', winner: x > o ? 'X' : 'O' }
}

/** What anybody at the table has seen. The robot gets this and nothing else, so it cannot peek. */
export interface Seen {
  readonly size: number
  readonly gone: readonly number[]
  readonly open: readonly number[]
  /** Every opened card with its picture, the latest last. */
  readonly shown: readonly { card: number; picture: number }[]
}
export const seenBy = (game: Pairs): Seen => ({
  size: game.cards.length,
  gone: game.owner.flatMap((o, i) => (o ? [i] : [])),
  open: game.open,
  shown: game.shown.map((card) => ({ card, picture: game.cards[card]! })),
})

/**
 * How many of the cards that were opened last the robot still remembers. Seven are already nearly
 * as good as all of them, so medium has to stay well below that.
 */
const REMEMBERS: Record<Level, (size: number) => number> = {
  easy: () => 2,
  medium: (size) => 2 + Math.round(size / 10),
  hard: () => Infinity,
}

/** The next card the robot opens, and whether it knows what lies there with its twin. Must not be called when two cards are open or all are gone. */
export function robotMove(level: Level, seen: Seen, random: () => number = Math.random): { card: number; sure: boolean } {
  const pick = (cards: readonly number[]) => cards[Math.floor(random() * cards.length)]!
  const memory = new Map<number, number>()
  for (const { card, picture } of [...seen.shown].reverse()) {
    if (memory.size >= REMEMBERS[level](seen.size)) break
    if (!seen.gone.includes(card) && !memory.has(card)) memory.set(card, picture)
  }
  const closed = Array.from({ length: seen.size }, (_, i) => i).filter((i) => !seen.gone.includes(i) && !seen.open.includes(i))
  const unknown = closed.filter((i) => !memory.has(i))
  const [first] = seen.open
  // The card in front of it is always known, however little the robot remembers.
  const wanted = first === undefined ? undefined : seen.shown.findLast((s) => s.card === first)!.picture
  const known = closed.filter((i) => {
    if (!memory.has(i)) return false
    if (wanted !== undefined) return memory.get(i) === wanted
    return closed.some((k) => k !== i && memory.get(k) === memory.get(i))
  })
  if (known.length > 0) return { card: pick(known), sure: true }
  return { card: pick(unknown.length > 0 ? unknown : closed), sure: false }
}
