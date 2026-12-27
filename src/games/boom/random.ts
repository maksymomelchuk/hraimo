/** Whole numbers only, so every browser counts the same: the same start gives the same row of numbers everywhere. */
export type Random = () => number

const scatter = (n: number) => {
  let x = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
  return (x ^ (x >>> 16)) >>> 0
}
/** One start number out of several. */
export const seedOf = (...parts: number[]) => parts.reduce((seed, part) => scatter((Math.imul(seed, 31) + part + 0x9e3779b9) | 0), 0x2f6e2b1)

/** The next number of a row, and from where it goes on. Kept as a plain number, so a board can be copied with it. */
export function step(at: number): [value: number, next: number] {
  const next = (at + 0x6d2b79f5) | 0
  let t = Math.imul(next ^ (next >>> 15), 1 | next)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, next]
}
export function numbers(seed: number): Random {
  let at = seed
  return () => {
    const [value, next] = step(at)
    at = next
    return value
  }
}
export function shuffled<T>(list: readonly T[], random: Random): T[] {
  const all = [...list]
  for (let i = all.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1))
    ;[all[i], all[k]] = [all[k]!, all[i]!]
  }
  return all
}
