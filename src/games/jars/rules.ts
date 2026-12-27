/** Four sweets fit into the first jars; later ones are higher. */
export const ROOM = 4

/** From the bottom to the top. Every sweet has a number of its own, so that the board can follow it on its way. */
export interface Sweet {
  id: number
  kind: number
  /** So many there are of its kind, and so many fit into a jar. */
  of: number
  /** Kinds that have a jar of their own on this shelf: nothing else goes in there. These jars stand last. */
  own?: readonly number[]
}
export type Jar = readonly Sweet[]
export type Jars = readonly Jar[]
export interface Move {
  from: number
  to: number
}

export const isDone = (jar: Jar) => jar.length === jar[0]?.of && jar.every((s) => s.kind === jar[0]!.kind)
export const isSolved = (jars: Jars) => jars.every((jar) => !jar.length || isDone(jar))

/** A finished jar has its lid on. */
export const canTake = (jars: Jars, from: number) => jars[from]!.length > 0 && !isDone(jars[from]!)

/** The only kind that may go into this jar, if there is a tag on it. */
export function onlyFor(jars: Jars, jar: number): number | undefined {
  const own = jars.find((j) => j.length)?.[0]!.own ?? []
  return own[jar - jars.length + own.length]
}

export function canMove(jars: Jars, { from, to }: Move): boolean {
  if (from === to || !canTake(jars, from) || (onlyFor(jars, to) ?? jars[from]!.at(-1)!.kind) !== jars[from]!.at(-1)!.kind) return false
  const target = jars[to]!
  return !target.length || (target.length < target[0]!.of && target.at(-1)!.kind === jars[from]!.at(-1)!.kind)
}

/** How many equal sweets lie on top of each other: they rise together. */
export function groupOf(jar: Jar): number {
  const other = jar.findLastIndex((s) => s.kind !== jar.at(-1)!.kind)
  return jar.length - 1 - other
}
/** So many of them fit into the other jar; the rest stays. */
export const goAlong = (jars: Jars, { from, to }: Move) => Math.min(groupOf(jars[from]!), jars[from]![0]!.of - jars[to]!.length)

/** The one on top goes first. */
export function move(jars: Jars, way: Move): Jars {
  const count = goAlong(jars, way)
  const { from, to } = way
  return jars.map((jar, i) => (i === from ? jar.slice(0, -count) : i === to ? [...jar, ...jars[from]!.slice(-count).reverse()] : jar))
}

/** Always the same numbers for the same start. */
export function numbers(seed: number): () => number {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function shuffled<A>(list: readonly A[], next: () => number): A[] {
  const all = [...list]
  for (let i = all.length - 1; i > 0; i--) {
    const k = Math.floor(next() * (i + 1))
    ;[all[i], all[k]] = [all[k]!, all[i]!]
  }
  return all
}

/** `kinds` full jars with everything mixed, `empty` empty ones, and one more for each of the first `own` kinds alone. None is finished from the start. */
export function deal(kinds: readonly number[], empty: number, seed: number, room = ROOM, own = 0): Jars {
  const next = numbers(seed)
  for (;;) {
    const sweets = shuffled(kinds.flatMap((kind) => Array<number>(room).fill(kind)), next).map((kind, id): Sweet => ({ id, kind, of: room, ...(own && { own: kinds.slice(0, own) }) }))
    const jars = [...kinds.map((_, i) => sweets.slice(i * room, (i + 1) * room)), ...Array.from({ length: empty + own }, () => [])]
    if (!jars.some(isDone)) return jars
  }
}
