import type { Level } from '../../shell/types'
import { type Side, lineCount, linesOf, squaresOf } from './rules'

/*
 * The robot sees which lines are drawn, as everybody at the table does, and nothing else: not who
 * drew them, not who is ahead, not what the other player is pointing at. It remembers only its own last line.
 */
export interface Table {
  readonly side: Side
  readonly drawn: readonly boolean[]
}

const pick = <T>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)]!

interface Net {
  side: number
  /** The lines around each square, and the squares beside each line. */
  around: readonly (readonly number[])[]
  beside: readonly (readonly number[])[]
}
const nets = new Map<number, Net>()
function netOf(side: number): Net {
  let net = nets.get(side)
  if (!net) {
    net = {
      side,
      around: Array.from({ length: side * side }, (_, i) => linesOf(side, i)),
      beside: Array.from({ length: lineCount(side) }, (_, i) => squaresOf(side, i)),
    }
    nets.set(side, net)
  }
  return net
}

/** A table to try things on. `left` counts the missing lines of every square. */
interface Trial {
  net: Net
  drawn: boolean[]
  left: number[]
}
const trialOf = ({ side, drawn }: Table): Trial => {
  const net = netOf(side)
  return { net, drawn: [...drawn], left: net.around.map((lines) => lines.filter((l) => !drawn[l]).length) }
}
const copy = (t: Trial): Trial => ({ net: t.net, drawn: [...t.drawn], left: [...t.left] })

/** Draws a line and says how many squares it closes. */
function put(t: Trial, line: number): number {
  let closed = 0
  t.drawn[line] = true
  for (const square of t.net.beside[line]!) if (--t.left[square]! === 0) closed++
  return closed
}
const undo = (t: Trial, line: number) => {
  t.drawn[line] = false
  for (const square of t.net.beside[line]!) t.left[square]!++
}
const freeLines = (t: Trial): number[] => t.drawn.flatMap((d, i) => (d ? [] : [i]))
const closes = (t: Trial, line: number) => t.net.beside[line]!.some((square) => t.left[square] === 1)
/** Gives the other player no square. */
const isSafe = (t: Trial, line: number) => {
  for (const square of t.net.beside[line]!) if (t.left[square]! <= 2) return false
  return true
}
const missingLine = (t: Trial, square: number) => t.net.around[square]!.find((l) => !t.drawn[l])!

/** Takes every square there is and says how many. */
function takeAll(t: Trial): number {
  let taken = 0
  for (let square = 0; square < t.left.length; square++) {
    if (t.left[square] !== 1) continue
    taken += put(t, missingLine(t, square))
    // A neighbour further up may be ready now.
    square = -1
  }
  return taken
}

/** A row of squares that all fall one after the other as soon as somebody draws in it. */
interface Chain {
  squares: number[]
  lines: number[]
  /** It bites its own tail. */
  loop: boolean
}

/** The chains on a table where no safe line is left. A crossing, a square with three missing lines, ends them. */
function chainsOf(t: Trial): Chain[] {
  const seen = new Set<number>()
  const chains: Chain[] = []
  t.left.forEach((left, start) => {
    if (left !== 2 || seen.has(start)) return
    const squares: number[] = [], lines = new Set<number>(), waiting = [start]
    let ends = 0
    seen.add(start)
    while (waiting.length > 0) {
      const square = waiting.pop()!
      squares.push(square)
      for (const line of t.net.around[square]!) {
        if (t.drawn[line]) continue
        lines.add(line)
        const next = t.net.beside[line]!.find((s) => s !== square)
        if (next === undefined || t.left[next] !== 2) ends++
        else if (!seen.has(next)) {
          seen.add(next)
          waiting.push(next)
        }
      }
    }
    chains.push({ squares, lines: [...lines], loop: ends === 0 })
  })
  return chains
}

/** Chains as short text: "1 3 3 5o". Equal ones have the same value, so each has to be worked out once. */
type Kinds = readonly { long: number; loop: boolean }[]
const chainValues = new Map<string, number>()

/**
 * How many squares more than the other one a player gets who has to open one of these chains.
 * Who gets a long chain may take it all and open the next one, or leave the last two (four in a
 * loop) and make the other one open it.
 */
function openingValue(kinds: Kinds): number {
  if (kinds.length === 0) return 0
  const key = kinds.map((k) => k.long + (k.loop ? 'o' : '')).sort().join(' ')
  const known = chainValues.get(key)
  if (known !== undefined) return known
  let best = -Infinity
  const tried = new Set<string>()
  kinds.forEach((k, i) => {
    const name = `${k.long}${k.loop}`
    if (tried.has(name)) return
    tried.add(name)
    const rest = openingValue(kinds.filter((_, n) => n !== i))
    const left = k.loop ? 4 : k.long > 2 ? 2 : Infinity
    best = Math.max(best, -Math.max(k.long + rest, k.long - 2 * left - rest))
  })
  chainValues.set(key, best)
  return best
}
const kindsOf = (chains: readonly Chain[]): Kinds => chains.map((c) => ({ long: c.squares.length, loop: c.loop }))

/** With so few lines left everything can be tried. */
const FEW = 13

/** The best a player to move can get out of the lines that are left: own squares minus those of the other one. */
function bestOf(t: Trial, free: readonly number[], mask: number, known: Map<number, number>): number {
  if (mask === 0) return 0
  const before = known.get(mask)
  if (before !== undefined) return before
  let best = -Infinity
  for (let i = 0; i < free.length; i++) {
    if (!(mask & (1 << i))) continue
    const closed = put(t, free[i]!)
    const rest = bestOf(t, free, mask & ~(1 << i), known)
    undo(t, free[i]!)
    best = Math.max(best, closed > 0 ? closed + rest : -rest)
  }
  known.set(mask, best)
  return best
}

function solved(t: Trial, free: readonly number[], random: () => number): number {
  const known = new Map<number, number>()
  const all = (1 << free.length) - 1
  const rated = free.map((line, i) => {
    const closed = put(t, line)
    const rest = bestOf(t, free, all & ~(1 << i), known)
    undo(t, line)
    return { line, value: closed > 0 ? closed + rest : -rest }
  })
  const best = Math.max(...rated.map((r) => r.value))
  const good = rated.filter((r) => r.value === best).map((r) => r.line)
  // Of equally good lines one that closes a square: giving something away for nothing looks like a mistake.
  const closing = good.filter((line) => closes(t, line))
  return pick(closing.length > 0 ? closing : good, random)
}

/** The smallest gift. In a pair the line between the two: then the other one cannot leave them to us. */
function open(t: Trial, chain: Chain): number {
  const { squares, lines, loop } = chain
  if (squares.length === 2 && !loop) {
    const between = lines.find((l) => t.net.beside[l]!.every((s) => squares.includes(s)) && t.net.beside[l]!.length === 2)
    if (between !== undefined) return between
  }
  return lines.find((l) => t.net.beside[l]!.length === 1) ?? lines[0]!
}

/** Squares that can be taken now, one after the other from one place, with the line that leaves them all to the other player. */
function runFrom(t: Trial, square: number): { squares: number[]; leave: number | null } {
  const squares = [square]
  let line = missingLine(t, square), last = square
  for (;;) {
    const next = t.net.beside[line]!.find((s) => s !== last)
    if (next === undefined || squares.includes(next) || t.left[next]! > 2) break
    squares.push(next)
    if (t.left[next] === 1) break
    line = t.net.around[next]!.find((l) => !t.drawn[l] && l !== line)!
    last = next
  }
  if (squares.length === 2 && t.left[squares[1]!] === 2) return { squares, leave: line }
  // A loop that was opened: the line in the middle leaves two pairs.
  if (squares.length === 4 && t.left[squares[3]!] === 1) return { squares, leave: t.net.around[squares[1]!]!.find((l) => t.net.beside[l]!.includes(squares[2]!))! }
  return { squares, leave: null }
}

const TRIES = 28

/** Plays safe lines at random to the end and looks at the chains that come out: how good is it to have drawn this line? */
function promise(t: Trial, safe: readonly number[], line: number, random: () => number): number {
  const { around, beside } = t.net
  // Squares only fill up, so a line that is not safe now will not become safe later.
  const bag = safe.filter((l) => l !== line)
  let sum = 0
  for (let n = 0; n < TRIES; n++) {
    const now = copy(t)
    put(now, line)
    /** Whose turn it is after our line. */
    let mine = false
    for (let i = bag.length - 1; i >= 0; i--) {
      const k = Math.floor(random() * (i + 1)), next = bag[k]!
      bag[k] = bag[i]!
      bag[i] = next
      if (!isSafe(now, next)) continue
      put(now, next)
      mine = !mine
    }
    // Whoever is to move now has to open a chain.
    const value = openingValue(chainKinds(now, around, beside))
    sum += mine ? value : -value
  }
  return sum / TRIES
}

/** The same as `chainsOf`, but only how long they are: this is asked thousands of times for one line. */
function chainKinds({ drawn, left }: Trial, around: Net['around'], beside: Net['beside']): Kinds {
  const seen = left.map((l) => l !== 2)
  const kinds: { long: number; loop: boolean }[] = []
  for (let start = 0; start < left.length; start++) {
    if (seen[start]) continue
    let long = 0, ends = 0
    const waiting = [start]
    seen[start] = true
    while (waiting.length > 0) {
      const square = waiting.pop()!
      long++
      for (const line of around[square]!) {
        if (drawn[line]) continue
        const both = beside[line]!, next = both.length === 1 ? undefined : both[0] === square ? both[1]! : both[0]!
        if (next === undefined || left[next] !== 2) ends++
        else if (!seen[next]) {
          seen[next] = true
          waiting.push(next)
        }
      }
    }
    kinds.push({ long, loop: ends === 0 })
  }
  return kinds
}

function hard(t: Trial, random: () => number): number {
  const free = freeLines(t)
  if (free.length <= FEW) return solved(t, free, random)

  const ready = t.left.flatMap((left, i) => (left === 1 ? [i] : []))
  const safe = free.filter((line) => isSafe(t, line))
  if (ready.length > 0) {
    const runs = ready.map((square) => ({ square, ...runFrom(t, square) }))
    const plain = runs.find((r) => r.leave === null)
    const others = ready.filter((s) => !runs[0]!.squares.includes(s))
    // While there are safe lines or other squares to take, everything is taken. Then comes the question of the last ones.
    if (plain || safe.length > 0 || others.length > 0) return missingLine(t, (plain ?? runs[0]!).square)
    const { square, squares, leave } = runs[0]!
    const after = copy(t)
    takeAll(after)
    const rest = openingValue(kindsOf(chainsOf(after)))
    return -squares.length - rest > squares.length + rest ? leave! : missingLine(t, square)
  }

  if (safe.length > 0) {
    const rated = safe.map((line) => ({ line, value: promise(t, safe, line, random) }))
    return rated.reduce((a, b) => (b.value > a.value ? b : a)).line
  }

  const chains = chainsOf(t)
  if (chains.length === 0) return smallestGift(t, free, random)
  const kinds = kindsOf(chains)
  const rated = chains.map((chain, i) => {
    const { long, loop } = kinds[i]!
    const rest = openingValue(kinds.filter((_, n) => n !== i))
    const left = loop ? 4 : long > 2 ? 2 : Infinity
    return { chain, value: -Math.max(long + rest, long - 2 * left - rest) }
  })
  return open(t, rated.reduce((a, b) => (b.value > a.value || (b.value === a.value && b.chain.squares.length < a.chain.squares.length) ? b : a)).chain)
}

function smallestGift(t: Trial, free: readonly number[], random: () => number): number {
  const gifts = free.map((line) => {
    const after = copy(t)
    put(after, line)
    return { line, gift: takeAll(after) }
  })
  const least = Math.min(...gifts.map((g) => g.gift))
  return pick(gifts.filter((g) => g.gift === least).map((g) => g.line), random)
}

/** Takes every square it can, and gives away as little as it can. It does not think about what comes after. */
function careful(t: Trial, random: () => number): number {
  const free = freeLines(t)
  const closing = free.filter((line) => closes(t, line))
  if (closing.length > 0) return pick(closing, random)
  const safe = free.filter((line) => isSafe(t, line))
  return safe.length > 0 ? pick(safe, random) : smallestGift(t, free, random)
}

/**
 * How often the medium robot does not see a square, or gives one away too early. On a large field
 * there are more chances for it, so each one is smaller: it slips a few times in a round everywhere.
 */
const OVERLOOKS: Record<Side, number> = { 3: 0.3, 4: 0.2, 5: 0.12 }
const GIVES_AWAY: Record<Side, number> = { 3: 0.15, 4: 0.06, 5: 0.04 }

/** What the robot remembers of its last line. */
export interface Memory {
  /** The squares that could be closed after it. Any other one has just been made possible, and nobody overlooks that. */
  readonly ready: readonly number[]
  /** It has just made a mistake, and pays attention now. */
  readonly slipped: boolean
}
export const NOTHING_YET: Memory = { ready: [], slipped: false }

const readySquares = (t: Trial) => t.left.flatMap((left, square) => (left === 1 ? [square] : []))

/** A mistake as people make it, or null. */
function slip(t: Trial, side: Side, before: Memory, random: () => number): number | null {
  if (before.slipped) return null
  const ready = readySquares(t)
  const others = freeLines(t).filter((line) => !closes(t, line))
  const safe = others.filter((line) => isSafe(t, line))
  if (ready.length > 0) {
    if (others.length === 0 || !ready.every((square) => before.ready.includes(square)) || random() >= OVERLOOKS[side]) return null
    return safe.length > 0 ? pick(safe, random) : smallestGift(t, others, random)
  }
  const gifts = others.filter((line) => !safe.includes(line))
  if (safe.length === 0 || gifts.length === 0 || random() >= GIVES_AWAY[side]) return null
  return smallestGift(t, gifts, random)
}

/** The next line of the robot. Must not be called when all lines are drawn. */
export function robotMove(level: Level, table: Table, before: Memory, random: () => number = Math.random): { line: number; memory: Memory } {
  const t = trialOf(table)
  const slipped = level === 'medium' ? slip(t, table.side, before, random) : null
  const line = slipped ?? (level === 'easy' ? pick(freeLines(t), random) : level === 'medium' ? careful(t, random) : hard(t, random))
  put(t, line)
  return { line, memory: { ready: readySquares(t), slipped: slipped !== null } }
}
