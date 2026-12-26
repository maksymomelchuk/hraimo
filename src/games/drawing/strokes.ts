import { type Colour, type Stroke, THICK, THIN } from './icing'

/*
 * How a prepared picture is written down: strokes with a space between them, each one a letter for
 * the colour (large: a thick line), a sign for the kind and numbers on the square of 100 by 100.
 *   ~ a smooth line through the points    @ the same, closed
 *   - straight lines                      = the same, closed
 *   o a ring: middle, half width, half height     * the same, filled
 *   . drops, one for each point
 */
const LETTERS: Record<string, Colour> = { w: 'white', y: 'yellow', p: 'pink', r: 'red', g: 'green', b: 'blue', c: 'chocolate' }
/** Distance between two points of a curve. */
const STEP = 2.2

type Point = readonly [number, number]

/** A curve through all points, as evenly pressed as by a calm hand. */
function curve(through: readonly Point[], closed: boolean): Point[] {
  const n = through.length
  const at = (i: number) => (closed ? through[(i + n) % n]! : through[Math.max(0, Math.min(n - 1, i))]!)
  const out: Point[] = [through[0]!]
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    const parts = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / STEP))
    for (let k = 1; k <= parts; k++) {
      const t = k / parts
      const one = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3)
      out.push([one(0), one(1)])
    }
  }
  return out
}

function ring(x: number, y: number, w: number, h: number, from = -Math.PI / 2): Point[] {
  const parts = Math.max(8, Math.ceil((Math.PI * (w + h)) / STEP))
  return Array.from({ length: parts + 1 }, (_, i) => {
    const a = from + (i / parts) * 2 * Math.PI
    return [x + Math.cos(a) * w, y + Math.sin(a) * h]
  })
}

/** Rings inside each other, down to the middle. */
function filled(x: number, y: number, w: number, h: number, r: number): Point[] {
  const rounds = Math.max(1, Math.ceil(Math.min(w, h) / (r * 1.3)))
  return Array.from({ length: rounds }, (_, i) => ring(x, y, w * (1 - i / rounds), h * (1 - i / rounds))).flat().concat([[x, y]])
}

const made = new Map<string, readonly Stroke[]>()

export function strokesOf(picture: string): readonly Stroke[] {
  const known = made.get(picture)
  if (known) return known
  const strokes = picture.trim().split(/\s+/).flatMap((word): Stroke[] => {
    const letter = word[0]!
    const colour = LETTERS[letter.toLowerCase()]
    const r = letter === letter.toLowerCase() ? THIN : THICK
    const kind = word[1]!
    const numbers = word.slice(2).split(',').map(Number)
    if (!colour || !'~@-=o*.'.includes(kind) || numbers.some(Number.isNaN) || numbers.length % 2) throw new Error(`not a stroke: ${word}`)
    const points: Point[] = []
    for (let i = 0; i < numbers.length; i += 2) points.push([numbers[i]!, numbers[i + 1]!])
    const line = (way: readonly Point[]): Stroke => ({ colour, points: way.flatMap(([x, y]) => [x, y, r]) })
    if (kind === '.') return points.map((p) => ({ colour, points: [...p, r * 1.15] }))
    if (kind === 'o' || kind === '*') {
      if (points.length !== 2) throw new Error(`not a ring: ${word}`)
      const [[x, y], [w, h]] = points as [Point, Point]
      return [line(kind === 'o' ? ring(x, y, w, h) : filled(x, y, w, h, r))]
    }
    if (kind === '~' || kind === '@') return [line(curve(points, kind === '@'))]
    return [line(kind === '=' ? [...points, points[0]!] : points)]
  })
  made.set(picture, strokes)
  return strokes
}

export const lengthOf = ({ points }: Stroke): number => {
  let sum = 0
  for (let i = 3; i < points.length; i += 3) sum += Math.hypot(points[i]! - points[i - 3]!, points[i + 1]! - points[i - 2]!)
  return sum
}
