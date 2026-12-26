/*
 * Icing, drawn pixel by pixel. A line is a tube: every pixel remembers where on the tube it lies
 * (from the middle to the rim), and a small picture of a shiny drop says how that place looks. So a
 * new piece of the line costs only the pixels around it, however much is drawn already, and it
 * looks the same in every browser. Where a line crosses itself, the later part lies on top.
 */

export const COLOURS = ['white', 'yellow', 'pink', 'red', 'green', 'blue', 'chocolate'] as const
export type Colour = (typeof COLOURS)[number]
/** The same as in tools/pastry/models.glsl, as they come out of the oven. */
const PAINT: Record<Colour, readonly [number, number, number]> = {
  white: [252, 236, 220],
  yellow: [255, 209, 48],
  pink: [255, 118, 168],
  red: [214, 24, 48],
  green: [92, 172, 62],
  blue: [48, 150, 228],
  chocolate: [84, 34, 26],
}

/** All pictures are drawn on a square of 100 by 100. */
export const FIELD = 100
/** Half the width of a line. */
export const THIN = 1.55
export const THICK = 3.1

export interface Stroke {
  readonly colour: Colour
  /** x, y and half the width, one after the other. */
  readonly points: readonly number[]
}

/** Side of the drop that every place of a tube takes its colour from. */
const DROP = 96
const drops = new Map<Colour, Uint8Array>()

/** A shiny half ball in the light of the kitchen, which comes from the upper left. */
function dropOf(colour: Colour): Uint8Array {
  const known = drops.get(colour)
  if (known) return known
  const [r, g, b] = PAINT[colour]
  const dark = colour === 'chocolate'
  const out = new Uint8Array(DROP * DROP * 3)
  const mix = (from: number, to: number, k: number) => from + (to - from) * k
  for (let y = 0; y < DROP; y++) {
    for (let x = 0; x < DROP; x++) {
      let nx = ((x + 0.5) / DROP) * 2 - 1
      let ny = ((y + 0.5) / DROP) * 2 - 1
      const d = Math.hypot(nx, ny)
      if (d > 0.999) ((nx *= 0.999 / d), (ny *= 0.999 / d))
      const nz = Math.sqrt(1 - Math.min(0.998, nx * nx + ny * ny))
      const light = -0.42 * nx - 0.6 * ny + 0.68 * nz
      // Icing is soft: light goes in and comes out, so the dark side is a deeper colour and not black.
      const shade = Math.max(0, Math.min(1, light * 0.62 + 0.42))
      const low = 0.64 + 0.36 * shade
      const rim = Math.pow(1 - nz, 3) * 0.2
      const gloss = Math.pow(Math.max(0, -0.2 * nx - 0.34 * ny + 0.919 * nz), 34)
      const wide = Math.pow(Math.max(0, -0.36 * nx - 0.58 * ny + 0.73 * nz), 9) * (dark ? 0.12 : 0.16)
      const lit = Math.min(1, gloss * (dark ? 0.55 : 0.85) + wide)
      const at = (y * DROP + x) * 3
      const base = [r * low * (1 - rim), g * (low * 0.94 + 0.06 * shade) * (1 - rim), b * low * (1 - rim)]
      for (let c = 0; c < 3; c++) out[at + c] = Math.round(mix(base[c]!, 255, lit))
    }
  }
  drops.set(colour, out)
  return out
}

/** The shadow falls down and a little to the right; both and its softness are parts of half the width. */
const SHADOW = { x: 0.22, y: 0.5, soft: 1.75, dark: 0.5 }
const SHADOW_COLOUR = [74, 22, 8] as const
/** Farther back than this along the line (in halves of its width) the line lies on top of itself. */
const OVER = 3.6
const NOTHING = 9
/** What one step back has to put back is kept in squares of this side. */
const TILE = 64
/**
 * So much is kept for steps back at most, so that a drawing never fills the memory of a phone. It is
 * enough for hundreds of lines; of scribbles over the whole gingerbread for more than fifty on a phone.
 */
const KEPT_BYTES = 96_000_000

interface Patch {
  tiles: Map<number, Uint8ClampedArray>
  /** Nothing was on the gingerbread before. */
  wasEmpty: boolean
}

export class Icing {
  readonly side: number
  private readonly most: number
  /** What is to be seen now. */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>
  /** The same without the line that is being drawn. */
  private readonly under: Uint8ClampedArray
  private readonly near: Float32Array
  private readonly place: Uint16Array
  private readonly shadow: Uint8Array
  private readonly along: Float32Array
  private readonly tiles: number
  private drop: Uint8Array = dropOf('white')
  private patch: Patch | null = null
  private way = 0
  private patches: Patch[] = []
  private kept = 0
  /** Nothing is on the gingerbread. */
  isEmpty = true
  /** Nothing has ever been on it. */
  isUntouched = true
  /** What has changed since the last `changed()`: left, top, right, bottom. */
  private box: [number, number, number, number] | null = null

  constructor(side: number, most = KEPT_BYTES) {
    const n = side * side
    this.side = side
    this.most = most
    this.pixels = new Uint8ClampedArray(n * 4)
    this.under = new Uint8ClampedArray(n * 4)
    this.near = new Float32Array(n).fill(NOTHING)
    this.place = new Uint16Array(n)
    this.shadow = new Uint8Array(n)
    this.along = new Float32Array(n)
    this.tiles = Math.ceil(side / TILE)
  }

  begin(colour: Colour) {
    this.drop = dropOf(colour)
    this.open()
    this.isEmpty = this.isUntouched = false
    this.way = 0
  }

  /** Presses out a straight piece of line, from a to b in units of the field. */
  piece(ax: number, ay: number, ar: number, bx: number, by: number, br: number) {
    const scale = this.side / FIELD
    const length = Math.hypot(bx - ax, by - ay)
    // Short pieces have small boxes around them, so fewer pixels are looked at in vain.
    const parts = Math.max(1, Math.ceil(length / (Math.min(ar, br) * 2)))
    for (let i = 0; i < parts; i++) {
      const [s, t] = [i / parts, (i + 1) / parts]
      this.capsule((ax + (bx - ax) * s) * scale, (ay + (by - ay) * s) * scale, (ax + (bx - ax) * t) * scale, (ay + (by - ay) * t) * scale, (ar + (br - ar) * t) * scale)
    }
  }

  private capsule(ax: number, ay: number, bx: number, by: number, r: number) {
    const { side, near, place, shadow, along, under, pixels, drop } = this
    const reach = r * SHADOW.soft
    const [sx, sy] = [r * SHADOW.x, r * SHADOW.y]
    const left = Math.max(0, Math.floor(Math.min(ax, bx) - reach + Math.min(0, sx)) - 1)
    const right = Math.min(side - 1, Math.ceil(Math.max(ax, bx) + reach + sx) + 1)
    const top = Math.max(0, Math.floor(Math.min(ay, by) - r) - 1)
    const bottom = Math.min(side - 1, Math.ceil(Math.max(ay, by) + reach + sy) + 1)
    if (right < left || bottom < top) return
    this.keep(left, top, right, bottom)
    this.grow(left, top, right, bottom)

    const [dx, dy] = [bx - ax, by - ay]
    const long = dx * dx + dy * dy
    this.way += Math.sqrt(long) / r
    const way = this.way
    const edge = (1 + 0.6 / r) * (1 + 0.6 / r)
    const soft2 = SHADOW.soft * SHADOW.soft
    const over = 1 / (r * r)
    const half = DROP / 2

    for (let y = top; y <= bottom; y++) {
      for (let x = left, i = y * side + left; x <= right; x++, i++) {
        const px = x + 0.5 - ax
        const py = y + 0.5 - ay
        let k = long > 0 ? (px * dx + py * dy) / long : 0
        k = k < 0 ? 0 : k > 1 ? 1 : k
        const ox = px - k * dx
        const oy = py - k * dy
        const d2 = (ox * ox + oy * oy) * over

        const qx = px - sx
        const qy = py - sy
        let j = long > 0 ? (qx * dx + qy * dy) / long : 0
        j = j < 0 ? 0 : j > 1 ? 1 : j
        const e2 = ((qx - j * dx) ** 2 + (qy - j * dy) ** 2) * over
        let dark = 0
        if (e2 < soft2) {
          const f = 1 - e2 / soft2
          dark = (f * f * (3 - 2 * f) * 255) | 0
        }

        const covers = d2 < edge
        if (!covers && dark === 0) continue
        if (near[i]! < NOTHING || shadow[i]! > 0) {
          if (way - along[i]! > OVER) {
            under.set(pixels.subarray(i * 4, i * 4 + 4), i * 4)
            near[i] = NOTHING
            shadow[i] = 0
          }
        }
        let fresh = false
        if (covers && d2 < near[i]!) {
          near[i] = d2
          const f = d2 > 0.98 ? Math.sqrt(0.98 / d2) / r : 1 / r
          place[i] = (((oy * f + 1) * half) | 0) * DROP + (((ox * f + 1) * half) | 0)
          fresh = true
        }
        if (dark > shadow[i]!) {
          shadow[i] = dark
          fresh = true
        }
        if (!fresh) continue
        along[i] = way

        const at = i * 4
        const cover = near[i]! < NOTHING ? Math.max(0, Math.min(1, (1 - Math.sqrt(near[i]!)) * r + 0.5)) : 0
        // First the shadow over what lies below, then the icing over both.
        const a0 = under[at + 3]! / 255
        const s = (shadow[i]! / 255) * SHADOW.dark
        const a1 = s + a0 * (1 - s)
        const a = cover + a1 * (1 - cover)
        const from = place[i]! * 3
        for (let c = 0; c < 3; c++) {
          const below = SHADOW_COLOUR[c]! * s + under[at + c]! * a0 * (1 - s)
          pixels[at + c] = (cover ? drop[from + c]! * cover : 0) / a + (below * (1 - cover)) / a
        }
        pixels[at + 3] = a * 255
      }
    }
  }

  /** The line is finished and belongs to the picture. */
  end() {
    const { patch } = this
    if (!patch) return
    for (const tile of patch.tiles.keys())
      this.rows(tile, (from, to) => {
        this.under.set(this.pixels.subarray(from * 4, to * 4), from * 4)
        this.near.fill(NOTHING, from, to)
        this.shadow.fill(0, from, to)
      })
    this.remember(patch)
    this.patch = null
  }

  /** An empty gingerbread. It can be taken back like a line. */
  clear() {
    const patch = this.open()
    this.keep(0, 0, this.side - 1, this.side - 1)
    this.remember(patch)
    this.patch = null
    this.isEmpty = true
    this.pixels.fill(0)
    this.under.fill(0)
    this.grow(0, 0, this.side - 1, this.side - 1)
  }

  get canUndo() {
    return this.patches.length > 0
  }

  /** Puts back what was there before the last line. */
  undo() {
    const patch = this.patches.pop()
    if (!patch) return
    this.isEmpty = patch.wasEmpty
    for (const [tile, saved] of patch.tiles) {
      let at = 0
      this.rows(tile, (from, to) => {
        const row = saved.subarray(at, (at += (to - from) * 4))
        this.under.set(row, from * 4)
        this.pixels.set(row, from * 4)
      })
      this.grow(...this.tileBox(tile))
      this.kept -= saved.length
    }
  }

  /** What has to be brought to the screen, as x, y, width and height. */
  changed(): [number, number, number, number] | null {
    const { box } = this
    this.box = null
    return box && [box[0], box[1], box[2] - box[0] + 1, box[3] - box[1] + 1]
  }

  private open(): Patch {
    return (this.patch = { tiles: new Map(), wasEmpty: this.isEmpty })
  }

  private grow(left: number, top: number, right: number, bottom: number) {
    const { box } = this
    this.box = box ? [Math.min(box[0], left), Math.min(box[1], top), Math.max(box[2], right), Math.max(box[3], bottom)] : [left, top, right, bottom]
  }

  private tileBox(tile: number): [number, number, number, number] {
    const [x, y] = [(tile % this.tiles) * TILE, Math.floor(tile / this.tiles) * TILE]
    return [x, y, Math.min(this.side, x + TILE) - 1, Math.min(this.side, y + TILE) - 1]
  }

  private rows(tile: number, each: (from: number, to: number) => void) {
    const [left, top, right, bottom] = this.tileBox(tile)
    for (let y = top; y <= bottom; y++) each(y * this.side + left, y * this.side + right + 1)
  }

  /** Saves the squares this box touches, before anything in them changes. */
  private keep(left: number, top: number, right: number, bottom: number) {
    const { tiles } = this.patch!
    for (let y = Math.floor(top / TILE); y <= Math.floor(bottom / TILE); y++) {
      for (let x = Math.floor(left / TILE); x <= Math.floor(right / TILE); x++) {
        const tile = y * this.tiles + x
        if (tiles.has(tile)) continue
        const [l, t, r, b] = this.tileBox(tile)
        const saved = new Uint8ClampedArray((r - l + 1) * (b - t + 1) * 4)
        let at = 0
        this.rows(tile, (from, to) => {
          saved.set(this.under.subarray(from * 4, to * 4), at)
          at += (to - from) * 4
        })
        tiles.set(tile, saved)
      }
    }
  }

  private remember(patch: Patch) {
    this.patches.push(patch)
    for (const saved of patch.tiles.values()) this.kept += saved.length
    while (this.kept > this.most && this.patches.length > 1) for (const saved of this.patches.shift()!.tiles.values()) this.kept -= saved.length
  }
}

/**
 * Leads a smooth line through points that come one after the other. It always reaches the newest
 * point at once, so the icing never hangs behind the finger.
 */
export class Nozzle {
  private x = 0
  private y = 0
  private r = 0
  /** Where the line is heading. */
  private hx = 0
  private hy = 0

  private readonly icing: Icing

  constructor(icing: Icing) {
    this.icing = icing
  }

  down(colour: Colour, x: number, y: number, r: number) {
    this.icing.begin(colour)
    ;[this.x, this.y, this.r, this.hx, this.hy] = [x, y, r, 0, 0]
    this.icing.piece(x, y, r, x, y, r)
  }

  to(x: number, y: number, r: number) {
    const [dx, dy] = [x - this.x, y - this.y]
    const length = Math.hypot(dx, dy)
    if (length === 0) return
    const [cx, cy] = [dx / length, dy / length]
    const known = this.hx !== 0 || this.hy !== 0
    const turn = this.hx * cx + this.hy * cy
    // A sharp corner stays a corner.
    const bends = known && turn > 0.3 && turn < 0.9995
    let [ex, ey] = [cx, cy]
    if (bends) {
      ;[ex, ey] = [1.5 * cx - 0.5 * this.hx, 1.5 * cy - 0.5 * this.hy]
      const l = Math.hypot(ex, ey)
      ;[ex, ey] = [ex / l, ey / l]
      const parts = Math.min(24, Math.max(2, Math.ceil(length / Math.max(1.2, r * 0.65))))
      let [px, py, pr] = [this.x, this.y, this.r]
      for (let i = 1; i <= parts; i++) {
        const t = i / parts
        const [a, b, c] = [t * (1 - t) * (1 - t) * length, t * t * (3 - 2 * t), t * t * (t - 1) * length]
        const nx = this.x + this.hx * a + dx * b + ex * c
        const ny = this.y + this.hy * a + dy * b + ey * c
        const nr = this.r + (r - this.r) * t
        this.icing.piece(px, py, pr, nx, ny, nr)
        ;[px, py, pr] = [nx, ny, nr]
      }
    } else this.icing.piece(this.x, this.y, this.r, x, y, r)
    ;[this.x, this.y, this.r, this.hx, this.hy] = [x, y, r, ex, ey]
  }

  up() {
    this.icing.end()
  }
}

export function squeeze(icing: Icing, { colour, points }: Stroke, wider = 1) {
  const nozzle = new Nozzle(icing)
  nozzle.down(colour, points[0]!, points[1]!, points[2]! * wider)
  for (let i = 3; i < points.length; i += 3) nozzle.to(points[i]!, points[i + 1]!, points[i + 2]! * wider)
  nozzle.up()
}
