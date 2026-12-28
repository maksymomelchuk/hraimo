import { CLOUD, COLOURS, CHOCOLATE, NET, SWEETS, pictureOf } from './pictures.ts'
import { type Blast, type Board, CELLS, FLIES_MS, GATHERS_MS, type Hit, type Piece, type Step, W, neighbours, xOf, yOf } from './rules.ts'
import { THINGS, WARM, type What, isPin } from './things.ts'

/*
 * Plays what has happened. Each sweet is one picture that is only ever moved by `transform` and `opacity`: then the browser
 * moves them by itself, however busy the page is. Nothing is measured while they move.
 */

/** The part of the board that is used, so that a small tray gets large sweets. */
export interface Frame {
  left: number
  top: number
  cols: number
  rows: number
}
export function frameOf(floor: readonly boolean[]): Frame {
  const cells = floor.flatMap((there, cell) => (there ? cell : []))
  const [xs, ys] = [cells.map(xOf), cells.map(yOf)]
  const [left, top] = [Math.min(...xs), Math.min(...ys)]
  return { left, top, cols: Math.max(...xs) - left + 1, rows: Math.max(...ys) - top + 1 }
}

export interface Hooks {
  /** A step begins. */
  onStep?: (step: Step, pace: number) => void
  /** Something has arrived at a goal. */
  onGoal?: (goal: number) => void
  /** One more of the moves that are left has become something special: so many of all of them. */
  onSpent?: (count: number, of: number) => void
  /** Where a goal is on the screen, from the upper left corner of the board, in pixels. */
  spotOf?: (goal: number) => { x: number; y: number } | null
}

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** When something that falls is at which square: slowly at first, then faster and faster. */
export const beatMs = (beat: number) => (beat <= 0 ? 0 : 34 + 66 * beat ** 0.78)
const LANDS_MS = 150
const SWAP_MS = 165
const BURST_MS = 230
const FLIGHT_MS = 520
/** These are more than one picture. */
const PUT_TOGETHER: ReadonlySet<What> = new Set(['pie', 'basket', 'giant'])
/** The pause in which everybody sees what is about to happen. */
const REST_MS = 55

/** How long something that is hit stays before it is gone: a doughnut until the last sweet has jumped into it. */
export function staysFor(hit: Hit, hits: readonly Hit[], blasts: readonly Blast[]): number {
  const strong = blasts.find((b) => b.cell === hit.into && b.what in GATHERS_MS)
  if (strong && hit.into === hit.cell) return strong.at
  if (hit.piece?.what !== 'ring') return 0
  // Nothing jumps into one that goes off when no sweet is left.
  return Math.max(hit.at, ...hits.map((h) => (h.into === hit.cell ? h.at : 0))) - hit.at + 330
}

export class Stage {
  private readonly pieces = new Map<number, HTMLElement>()
  private readonly chocolate: (HTMLElement | null)[] = Array(CELLS).fill(null)
  private readonly nets: (HTMLElement | null)[] = Array(CELLS).fill(null)
  private clouds: (HTMLElement | null)[] = Array(CELLS).fill(null)
  private readonly lamps = new Map<number, HTMLElement>()
  /** What lies where on the screen now: a finger means what it sees, not what the rules know already. */
  private seen: (number | null)[] = Array(CELLS).fill(null)
  private readonly timers = new Set<number>()
  /** What is still on its way to each goal. */
  private readonly underway = new Map<number, number>()
  private size = 0
  private gone = false
  private readonly observer: ResizeObserver
  /** Below 1 everything goes faster. */
  pace = 1

  constructor(
    private readonly host: HTMLElement,
    private readonly frame: Frame,
    private readonly hooks: Hooks = {},
  ) {
    this.size = host.clientWidth / frame.cols
    this.observer = new ResizeObserver(() => void (this.size = host.clientWidth / frame.cols))
    this.observer.observe(host)
  }

  end() {
    this.gone = true
    this.observer.disconnect()
    for (const timer of this.timers) clearTimeout(timer)
    this.host.replaceChildren()
  }

  idAt = (cell: number) => this.seen[cell] ?? null
  cellOf = (id: number) => this.seen.indexOf(id)
  underwayTo = (goal: number) => this.underway.get(goal) ?? 0

  private at(cell: number, more = '') {
    return `translate(${(xOf(cell) - this.frame.left) * 100}%, ${(yOf(cell) - this.frame.top) * 100}%) ${more}`
  }
  private later(ms: number, run: () => void) {
    const timer = window.setTimeout(() => {
      this.timers.delete(timer)
      if (!this.gone) run()
    }, ms * this.pace)
    this.timers.add(timer)
  }
  private wait(ms: number) {
    return new Promise<void>((done) => this.later(ms, done))
  }
  private make(className: string, src?: string) {
    const el = document.createElement(src ? 'img' : 'i')
    el.className = className
    if (src) {
      const img = el as HTMLImageElement
      img.src = src
      img.alt = ''
      img.draggable = false
    }
    return el
  }
  /**
   * Places are parts of a square, so that a sweet at rest stays right when the window changes. While it moves they are
   * pixels: Chromium leaves a movement to the graphics chip only if it does not depend on the size of anything.
   */
  private inPixels(frames: Keyframe[]) {
    const pixels = (_: string, part: string) => `${(Number(part) * this.size) / 100}px`
    return frames.map((frame) => (typeof frame.transform === 'string' ? { ...frame, transform: frame.transform.replace(/(-?[\d.]+(?:e-?\d+)?)%/g, pixels) } : frame))
  }
  private move(el: Element, frames: Keyframe[], ms: number, delay = 0) {
    return el.animate(this.inPixels(frames), { duration: ms * this.pace, delay: delay * this.pace, fill: 'backwards' })
  }
  /** Something that shows itself once and is gone. */
  private flash(el: Element, frames: Keyframe[], ms: number, delay = 0) {
    if (!el.isConnected) {
      // Not to be seen before its turn.
      ;(el as HTMLElement).style.opacity = '0'
      this.host.append(el)
    }
    const show = el.animate(this.inPixels(frames), { duration: ms * this.pace, delay: delay * this.pace, fill: 'forwards' })
    show.onfinish = show.oncancel = () => el.remove()
  }
  private drop(id: number) {
    this.pieces.get(id)?.remove()
    this.pieces.delete(id)
  }
  /** How a piece looks now. A pie also says how many moves it has left, a basket what it takes and how many of them. */
  private paint(el: HTMLElement, piece: Piece) {
    const picture = pictureOf(piece)
    const img = el instanceof HTMLImageElement ? el : (el.firstChild as HTMLImageElement)
    if (!img.src.endsWith(picture)) img.src = picture
    // A jar is called something else when it is shut.
    el.dataset.what = piece.what
    if (piece.what === 'pie' || piece.what === 'basket') el.lastChild!.textContent = `${piece.layers}`
  }
  private add(piece: Piece, cell: number) {
    const together = PUT_TOGETHER.has(piece.what)
    const el = together ? this.make('b-piece') : this.make('b-piece', pictureOf(piece))
    if (together) {
      el.append(this.make('', pictureOf(piece)))
      if (piece.likes !== undefined) el.append(this.make('', SWEETS[piece.likes]))
      if (piece.part !== undefined) el.dataset.part = `${piece.part}`
      else el.append(document.createElement('b'))
      this.paint(el, piece)
    }
    el.dataset.what = piece.what
    el.dataset.id = `${piece.id}`
    el.style.transform = this.at(cell)
    this.pieces.set(piece.id, el)
    this.host.append(el)
    return el
  }

  /** Everything as the rules know it, at rest. Repairs whatever a sleeping phone may have left behind. */
  lay(b: Board) {
    const there = new Set<number>()
    b.cells.forEach((piece, cell) => {
      this.seen[cell] = piece?.id ?? null
      if (piece) {
        there.add(piece.id)
        const el = this.pieces.get(piece.id) ?? this.add(piece, cell)
        this.paint(el, piece)
        el.style.transform = this.at(cell)
      }
      if (piece?.what === 'oven') this.warm(cell, WARM - piece.layers)
      this.cover(this.chocolate, cell, b.chocolate[cell] ? CHOCOLATE[b.chocolate[cell]! - 1]! : null, 'b-chocolate')
      this.cover(this.nets, cell, b.net[cell] ? NET : null, 'b-net')
      this.cover(this.clouds, cell, b.cloud[cell] ? CLOUD : null, 'b-cloud')
    })
    for (const id of [...this.pieces.keys()]) if (!there.has(id)) this.drop(id)
  }
  private cover(list: (HTMLElement | null)[], cell: number, src: string | null, className: string) {
    const old = list[cell]
    if (!src) {
      old?.remove()
      list[cell] = null
    } else if (!old) {
      // The flour is larger than its square, and only a frame of the right size can be moved by squares.
      const el = (list[cell] = list === this.clouds ? this.make(className) : this.make(className, src))
      if (list === this.clouds) el.append(this.make('', src))
      el.style.transform = this.at(cell)
      this.host.append(el)
    } else if (old instanceof HTMLImageElement && !old.src.endsWith(src)) old.src = src
  }
  private warm(cell: number, on: number) {
    let el = this.lamps.get(cell)
    if (!el) {
      el = this.make('b-lamps')
      el.append(...Array.from({ length: WARM }, () => document.createElement('b')))
      el.style.transform = this.at(cell)
      this.lamps.set(cell, el)
      this.host.append(el)
    }
    el.dataset.on = `${on}`
  }

  /** One step after the other; `after` is the board as it is in the end. */
  async play(steps: readonly Step[], after: Board) {
    if (calm()) {
      for (const step of steps) this.hooks.onStep?.(step, 1)
      this.lay(after)
      return this.wait(steps.length > 1 ? 350 : 60)
    }
    for (const step of steps) {
      if (this.gone) return
      this.hooks.onStep?.(step, this.pace)
      await this.wait(this.show(step))
    }
    // What still flies to a goal is not in anybody's way.
    if (!this.gone) this.lay(after)
  }

  /** Starts a step and says how long it takes until the next one may begin. */
  private show(step: Step): number {
    switch (step.do) {
      case 'swap':
        return this.swap(step.a, step.b)
      case 'back': {
        const [a, b] = [this.seen[step.a], this.seen[step.b]].map((id) => (id == null ? undefined : this.pieces.get(id)))
        const [one, two] = [this.at(step.a), this.at(step.b)]
        if (a) this.move(a, [{ transform: one }, { transform: `${two} scale(1.06)`, offset: 0.42 }, { transform: `${two} scale(1.06)`, offset: 0.5 }, { transform: one }], 340)
        if (b) this.move(b, [{ transform: two }, { transform: `${one} scale(0.94)`, offset: 0.42 }, { transform: `${one} scale(0.94)`, offset: 0.5 }, { transform: two }], 340)
        return 340
      }
      case 'boom':
        return this.boom(step)
      case 'fall':
        return this.fall(step)
      case 'arrive':
        for (const { cell, piece, goal } of step.cakes) this.fly(piece, cell, goal, 0, true)
        for (const { cell } of step.cakes) this.seen[cell] = null
        return 300
      case 'turn':
        return this.turn(step)
      case 'mix': {
        const middle = `translate(${(this.frame.cols - 1) * 50}%, ${(this.frame.rows - 1) * 50}%)`
        const ways = step.ways.map(({ piece, cell }) => ({ piece, cell, from: this.cellOf(piece.id) }))
        // Sweets that became others in the mixing are not the ones from before.
        const kept = new Set(ways.map((w) => w.piece.id))
        for (const { cell } of ways) {
          const id = this.seen[cell]
          if (id != null && !kept.has(id)) this.drop(id)
        }
        ways.forEach(({ piece, cell, from }, i) => {
          const el = this.pieces.get(piece.id) ?? this.add(piece, cell)
          this.paint(el, piece)
          el.style.transform = this.at(cell)
          this.seen[cell] = piece.id
          this.move(el, [{ transform: this.at(from < 0 ? cell : from), easing: 'ease-in' }, { transform: `${middle} rotate(${i % 2 ? 160 : -160}deg) scale(0.7)`, offset: 0.48, easing: 'ease-out' }, { transform: this.at(cell) }], 620, (i % 7) * 9)
        })
        return 720
      }
      case 'moves':
        return 60
      case 'run':
        for (const { from, to, mouse, eaten } of step.runs) {
          const el = this.pieces.get(mouse.id)
          const sweet = this.pieces.get(eaten.id)
          this.pieces.delete(eaten.id)
          if (sweet) this.flash(sweet, [{ transform: this.at(to), opacity: 1 }, { transform: this.at(to, 'scale(0.9)'), opacity: 1, offset: 0.5 }, { transform: this.at(to, 'scale(0.1)'), opacity: 0 }], 300)
          this.seen[from] = null
          this.seen[to] = mouse.id
          if (!el) continue
          el.style.transform = this.at(to)
          // It looks up, runs, and chews.
          this.move(el, [{ transform: this.at(from) }, { transform: this.at(from, 'scale(0.92, 1.12)'), offset: 0.2 }, { transform: this.at(to, 'scale(1.12, 0.92)'), offset: 0.62 }, { transform: this.at(to, 'scale(0.95, 1.06)'), offset: 0.8 }, { transform: this.at(to) }], 380)
          this.later(260, () => this.paint(el, mouse))
        }
        return 380
      case 'come': {
        const old = this.seen[step.cell]
        if (old != null) this.drop(old)
        this.seen[step.cell] = step.piece.id
        this.move(this.add(step.piece, step.cell), [{ transform: this.at(step.cell, 'translateY(30%) scale(0.2)') }, { transform: this.at(step.cell, 'translateY(-8%) scale(1.2)'), offset: 0.6 }, { transform: this.at(step.cell) }], 320)
        return 330
      }
      case 'roll':
        return this.roll(step)
      case 'lids':
        for (const { cell, piece } of step.jars) {
          const el = this.pieces.get(piece.id)
          if (!el) continue
          this.move(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.1, 0.86)'), offset: 0.4 }, { transform: this.at(cell, 'scale(0.94, 1.1)'), offset: 0.7 }, { transform: this.at(cell) }], 260)
          this.later(105, () => this.paint(el, piece))
        }
        return 270
      case 'pour': {
        for (const { cell, piece } of step.fountains) {
          const el = this.pieces.get(piece.id)
          if (!el) continue
          this.later(step.drops.length ? 160 : 0, () => this.paint(el, piece))
          if (step.drops.some((d) => d.from === cell)) this.move(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.18, 0.86)'), offset: 0.35 }, { transform: this.at(cell, 'scale(0.92, 1.12)'), offset: 0.7 }, { transform: this.at(cell) }], 320)
        }
        for (const { from, cell } of step.drops) {
          const way = (part: number, scale: number) => `translate(${(xOf(from) - this.frame.left + (xOf(cell) - xOf(from)) * part) * 100}%, ${(yOf(from) - this.frame.top + (yOf(cell) - yOf(from)) * part - 0.9 * Math.sin(Math.PI * part)) * 100}%) scale(${scale})`
          this.flash(this.make('b-drop'), [0, 0.25, 0.5, 0.75, 1].map((part) => ({ transform: way(part, 0.32 + 0.1 * part), opacity: 1 })), 330, 90)
          this.later(410, () => {
            this.cover(this.chocolate, cell, CHOCOLATE[0]!, 'b-chocolate')
            this.move(this.chocolate[cell]!, [{ transform: this.at(cell, 'scale(0.3)') }, { transform: this.at(cell, 'scale(1.1)'), offset: 0.6 }, { transform: this.at(cell) }], 220)
          })
        }
        return step.drops.length ? 640 : 40
      }
      case 'drift': {
        const before = this.clouds
        this.clouds = Array(CELLS).fill(null)
        for (const { from, to } of step.ways) {
          const el = (this.clouds[to] = before[from] ?? null)
          if (!el) continue
          el.style.transform = this.at(to)
          if (xOf(to) > xOf(from)) this.move(el, [{ transform: this.at(from), easing: 'ease-in-out' }, { transform: this.at(to) }], 420)
          else this.move(el, [{ transform: this.at(from), opacity: 1 }, { transform: this.at(from, 'translateX(60%)'), opacity: 0, offset: 0.45 }, { transform: this.at(to, 'translateX(-60%)'), opacity: 0, offset: 0.55 }, { transform: this.at(to), opacity: 1 }], 420)
        }
        return 430
      }
      case 'tick': {
        for (const { cell, piece } of step.pies) {
          const el = this.pieces.get(piece.id)
          if (!el) continue
          this.paint(el, piece)
          // The last moves are not to be overlooked.
          if (piece.layers <= 2) this.move(el, [0, -6, 5, -4, 2, 0].map((turn) => ({ transform: this.at(cell, `rotate(${turn}deg)`) })), 320)
        }
        for (const { cell, piece } of step.burnt) {
          const old = this.seen[cell]
          if (old != null) this.drop(old)
          this.seen[cell] = piece.id
          this.move(this.add(piece, cell), [{ transform: this.at(cell, 'scale(1.3)') }, { transform: this.at(cell, 'scale(0.86)'), offset: 0.45 }, { transform: this.at(cell) }], 340)
          this.crumbs(cell, '#4a3b38', 0)
        }
        return step.burnt.length ? 380 : 40
      }
    }
  }

  private swap(a: number, b: number) {
    const [one, two] = [this.seen[a], this.seen[b]]
    for (const [id, from, to, scale] of [[one, a, b, 1.1], [two, b, a, 0.9]] as const) {
      const el = id == null ? undefined : this.pieces.get(id)
      if (!el) continue
      el.style.transform = this.at(to)
      this.move(el, [{ transform: this.at(from) }, { transform: `translate(${((xOf(from) + xOf(to)) / 2 - this.frame.left) * 100}%, ${((yOf(from) + yOf(to)) / 2 - this.frame.top) * 100}%) scale(${scale})` }, { transform: this.at(to) }], SWAP_MS)
    }
    ;[this.seen[a], this.seen[b]] = [two ?? null, one ?? null]
    return SWAP_MS + 10
  }

  private boom({ hits, blasts, made }: Extract<Step, { do: 'boom' }>) {
    let last = 0
    for (const hit of hits) {
      this.hit(hit, staysFor(hit, hits, blasts))
      last = Math.max(last, hit.at)
    }
    for (const blast of blasts) {
      this.blast(blast)
      last = Math.max(last, blast.at)
    }
    for (const { cell, piece } of made) {
      const el = this.add(piece, cell)
      this.seen[cell] = piece.id
      this.move(el, [{ transform: this.at(cell, 'scale(0)'), opacity: 0 }, { transform: this.at(cell, 'scale(1.32) rotate(8deg)'), opacity: 1, offset: 0.55 }, { transform: this.at(cell) }], 330, 130)
    }
    // Something big is given its moment.
    const big = blasts.some((b) => b.what !== 'pin-row' && b.what !== 'pin-col')
    return last + (made.length ? 330 : big ? 270 : 185)
  }

  private hit({ cell, at, piece, gone, goal, into, chocolate, net, cloud, now }: Hit, stays: number) {
    if (cloud) {
      this.later(at, () => {
        const el = this.clouds[cell]
        this.clouds[cell] = null
        if (el) this.flash(el, [{ transform: this.at(cell), opacity: 1 }, { transform: this.at(cell, 'translateY(-14%) scale(1.5)'), opacity: 0 }], 340)
        this.crumbs(cell, '#fffaf0', 0)
        if (cloud.goal !== undefined) this.hooks.onGoal?.(cloud.goal)
      })
    }
    if (chocolate) {
      this.later(at + 40, () => {
        const el = this.chocolate[cell]
        if (!chocolate.left) {
          this.chocolate[cell] = null
          if (el) this.flash(el, [{ transform: this.at(cell), opacity: 1 }, { transform: this.at(cell, 'scale(1.12) rotate(5deg)'), opacity: 0.9, offset: 0.3 }, { transform: this.at(cell, 'translateY(40%) scale(0.5) rotate(-14deg)'), opacity: 0 }], 330)
          this.crumbs(cell, '#7a3d22', 0)
        } else if (el) {
          ;(el as HTMLImageElement).src = CHOCOLATE[chocolate.left - 1]!
          this.move(el, [{ transform: this.at(cell, 'scale(1.1)') }, { transform: this.at(cell) }], 220)
        }
        if (chocolate.goal !== undefined) this.hooks.onGoal?.(chocolate.goal)
      })
    }
    if (net) {
      this.later(at, () => {
        const el = this.nets[cell]
        this.nets[cell] = null
        if (el) this.flash(el, [{ transform: this.at(cell), opacity: 1 }, { transform: this.at(cell, 'scale(1.4)'), opacity: 0 }], 260)
        this.crumbs(cell, '#e08a1c', 0)
        if (net.goal !== undefined) this.hooks.onGoal?.(net.goal)
      })
    }
    if (!piece) return
    if (!gone) {
      const { layers } = piece
      this.later(at, () => {
        const el = this.pieces.get(piece.id)
        if (!el) return
        if (piece.what === 'oven') this.warm(cell, layers > 1 ? WARM - layers + 1 : WARM)
        else this.paint(el, now ?? { ...piece, layers: layers - 1 })
        if (piece.what === 'giant') this.crumbs(cell, '#c98237', 0)
        this.move(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.12, 0.9) rotate(-4deg)') }, { transform: this.at(cell, 'scale(0.96, 1.06) rotate(3deg)') }, { transform: this.at(cell) }], 260)
        if (goal !== undefined) this.hooks.onGoal?.(goal)
      })
      return
    }
    if (this.seen[cell] === piece.id) this.seen[cell] = null
    const el = this.pieces.get(piece.id)
    if (!el) return
    if (into === cell && THINGS[piece.what].special) {
      // Two special ones have met: it swells and trembles until it cannot be held any longer.
      this.pieces.delete(piece.id)
      const trembles = Array.from({ length: 9 }, (_, i) => ({ transform: this.at(cell, `scale(${1.1 + i * 0.09}) rotate(${i % 2 ? 9 : -9}deg)`), opacity: 1 }))
      this.flash(el, [{ transform: this.at(cell), opacity: 1 }, ...trembles, { transform: this.at(cell, 'scale(2.4)'), opacity: 0 }], stays + 70, at)
      return
    }
    if (into !== undefined && into !== cell) {
      this.pieces.delete(piece.id)
      const far = Math.max(Math.abs(xOf(cell) - xOf(into)), Math.abs(yOf(cell) - yOf(into)))
      // To a goal it goes from there on: the number still changes.
      this.flash(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.18)'), offset: 0.25, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' }, { transform: this.at(into, 'scale(0.45)'), opacity: 1, offset: 0.94 }, { transform: this.at(into, 'scale(0.3)'), opacity: 0 }], 170 + far * 26, at)
      if (goal !== undefined) this.later(at + 200, () => this.hooks.onGoal?.(goal))
      return
    }
    if (piece.what === 'ring') {
      this.pieces.delete(piece.id)
      this.flash(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.5) rotate(200deg)'), offset: 0.3 }, { transform: this.at(cell, 'scale(1.7) rotate(520deg)'), opacity: 1, offset: 0.85 }, { transform: this.at(cell, 'scale(2.6) rotate(600deg)'), opacity: 0 }], stays, at)
      return
    }
    if (goal !== undefined && piece.what !== 'jam') return this.fly(piece, cell, goal, at)
    this.pieces.delete(piece.id)
    if (goal !== undefined) this.later(at + 60, () => this.hooks.onGoal?.(goal))
    if (isPin(piece.what) || piece.what === 'pot' || piece.what === 'bee') {
      // It takes a breath first, see BREATH_MS in rules.ts.
      this.flash(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.35)'), opacity: 1, offset: 0.7 }, { transform: this.at(cell, 'scale(1.5)'), opacity: 0 }], 150, at)
      return
    }
    this.flash(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.2)'), opacity: 1, offset: 0.35 }, { transform: this.at(cell, 'scale(0.2)'), opacity: 0 }], BURST_MS, at)
    this.crumbs(cell, piece.kind >= 0 ? COLOURS[piece.kind]! : piece.what === 'jam' ? '#c2185b' : '#d9a066', at + 50)
  }

  /** To its goal: a small jump towards the player, then up in a curve. */
  private fly(piece: Piece, cell: number, goal: number | undefined, at: number, large = false) {
    const el = this.pieces.get(piece.id)
    if (!el) return
    this.pieces.delete(piece.id)
    const spot = goal === undefined ? null : this.hooks.spotOf?.(goal)
    if (goal !== undefined) {
      this.underway.set(goal, this.underwayTo(goal) + 1)
      this.later(at + (spot ? FLIGHT_MS - 40 : 60), () => {
        this.underway.set(goal, this.underwayTo(goal) - 1)
        this.hooks.onGoal?.(goal)
      })
    }
    if (!spot) return this.flash(el, [{ transform: this.at(cell) }, { transform: this.at(cell, 'scale(1.25)'), opacity: 1, offset: 0.4 }, { transform: this.at(cell, 'scale(0.2)'), opacity: 0 }], BURST_MS, at)
    el.classList.add('b-flies')
    const [x, y] = [(xOf(cell) - this.frame.left) * this.size, (yOf(cell) - this.frame.top) * this.size]
    const [tx, ty] = [spot.x - this.size / 2, spot.y - this.size / 2]
    const way = (px: number, py: number, scale: number) => `translate(${px}px, ${py}px) scale(${scale})`
    this.flash(
      el,
      [
        { transform: way(x, y, 1), opacity: 1 },
        { transform: way(x, y - this.size * 0.12, large ? 1.7 : 1.28), offset: large ? 0.34 : 0.22, easing: 'cubic-bezier(0.45, 0, 0.8, 0.5)' },
        { transform: way(x + (tx - x) * 0.45, y + (ty - y) * 0.6, large ? 1.2 : 0.95), offset: 0.7 },
        { transform: way(tx, ty, 0.5), opacity: 1, offset: 0.97 },
        { transform: way(tx, ty, 0.3), opacity: 0 },
      ],
      large ? FLIGHT_MS * 1.35 : FLIGHT_MS,
      at,
    )
  }

  private crumbs(cell: number, colour: string, at: number) {
    const el = this.make('b-crumbs')
    el.style.color = colour
    this.flash(el, [{ transform: this.at(cell, 'scale(0.35)'), opacity: 1 }, { opacity: 1, offset: 0.45 }, { transform: this.at(cell, 'scale(1.45) rotate(24deg)'), opacity: 0 }], 320, at)
  }

  private blast({ what, cell, at, to, brings }: Blast) {
    if (what === 'bee') {
      const [dx, dy] = [xOf(to!) - xOf(cell), yOf(to!) - yOf(cell)]
      const lean = dx < 0 ? -14 : 14
      // Up and round in a bow, so that everybody can follow it.
      const way = (part: number, scale: number) => `translate(${(xOf(cell) - this.frame.left + dx * part) * 100}%, ${(yOf(cell) - this.frame.top + dy * part - 1.1 * Math.sin(Math.PI * part)) * 100}%) scale(${scale}) rotate(${part < 1 ? lean : 0}deg)`
      const frames = [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1].map((part, i) => ({ transform: way(part, [1, 1.35, 1.5, 1.5, 1.45, 1.3, 1][i]!), opacity: 1 }))
      for (const picture of [...(brings ? [brings] : []), 'bee' as const]) {
        const el = this.make('b-piece', pictureOf({ what: picture, kind: -1, layers: 1 }))
        el.classList.add('b-flies')
        this.flash(el, picture === 'bee' ? frames : frames.map((f) => ({ ...f, transform: `${f.transform} translateY(42%) scale(0.75)` })), FLIES_MS, at)
      }
      return
    }
    const roll = (across: boolean, thick = 1) => {
      const streak = this.make('b-streak')
      const turn = across ? '' : 'rotate(90deg)'
      this.flash(streak, [{ transform: this.at(cell, `${turn} scale(0.2, ${thick * 0.9})`), opacity: 0.95 }, { transform: this.at(cell, `${turn} scale(13, ${thick})`), opacity: 0.85, offset: 0.6 }, { transform: this.at(cell, `${turn} scale(13, 0.1)`), opacity: 0 }], 420, at)
      for (const side of [-1, 1]) {
        const pin = this.make('b-pin', pictureOf({ what: across ? 'pin-row' : 'pin-col', kind: -1, layers: 1 }))
        const far = W * 100 * side
        this.flash(pin, [{ transform: this.at(cell, `scale(${thick > 1 ? 2.2 : 1.1})`), opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: `translate(${(xOf(cell) - this.frame.left) * 100 + (across ? far : 0)}%, ${(yOf(cell) - this.frame.top) * 100 + (across ? 0 : far)}%) scale(${thick > 1 ? 2.2 : 1.1})`, opacity: 0 }], 42 * W + 40, at)
      }
    }
    const gathers = GATHERS_MS[what]
    if (gathers) {
      this.flash(this.make('b-dusk'), [{ opacity: 0 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], gathers + 260, at - gathers)
      this.flash(this.make('b-spark'), [{ transform: this.at(cell, 'scale(4.5)'), opacity: 0 }, { transform: this.at(cell, 'scale(1.6)'), opacity: 1, offset: 0.8 }, { transform: this.at(cell, 'scale(3.4)'), opacity: 0 }], gathers + 90, at - gathers)
    }
    const splash = (wide: number, ms = 420) => {
      for (const [className, delay] of [['b-splash', 0], ['b-wave', 60]] as const)
        this.flash(this.make(className), [{ transform: this.at(cell, 'scale(0.4)'), opacity: 1 }, { transform: this.at(cell, `scale(${wide * 0.8})`), opacity: 0.9, offset: 0.45 }, { transform: this.at(cell, `scale(${wide})`), opacity: 0 }], ms, at + delay)
    }
    if (what === 'pin-row' || what === 'pin-col') return roll(what === 'pin-row')
    if (what === 'ring') return
    if (what === 'cross' || what === 'wide-cross') {
      roll(true, what === 'cross' ? 1 : 3)
      roll(false, what === 'cross' ? 1 : 3)
      return this.shake(at, what === 'cross' ? 0.05 : 0.1)
    }
    splash(what === 'pot' ? 4.6 : what === 'big-pot' ? 7.6 : 17, what === 'everything' ? 760 : 420)
    this.shake(at, what === 'pot' ? 0.05 : 0.12)
    if (what !== 'everything') this.later(at + 30, () => this.push(cell, what === 'pot' ? 1 : 2))
  }
  /** Whatever lies next to a boom is pushed aside a little. */
  private push(from: number, far: number) {
    this.seen.forEach((id, cell) => {
      const [dx, dy] = [xOf(cell) - xOf(from), yOf(cell) - yOf(from)]
      if (id == null || Math.max(Math.abs(dx), Math.abs(dy)) !== far + 1) return
      const much = 15 / Math.hypot(dx, dy)
      const el = this.pieces.get(id)
      if (el) this.move(el, [{ transform: this.at(cell) }, { transform: this.at(cell, `translate(${dx * much}%, ${dy * much}%)`), offset: 0.3 }, { transform: this.at(cell) }], 190)
    })
  }
  /** The whole tray feels something big. */
  private shake(at: number, much: number) {
    const far = this.size * much
    this.move(this.host.parentElement!, [0, -1, 0.8, -0.5, 0.3, 0].map((x, i) => ({ transform: `translate(${x * far}px, ${(i % 2 ? 0.7 : -0.5) * x * far}px)` })), 300, at)
  }

  private fall({ ways }: Extract<Step, { do: 'fall' }>) {
    let longest = 0
    for (const { path } of ways) longest = Math.max(longest, path.at(-1)!.beat)
    const total = beatMs(longest) + LANDS_MS
    for (const { path, piece } of ways) if (path[0]!.cell >= 0 && this.seen[path[0]!.cell] === piece.id) this.seen[path[0]!.cell] = null
    for (const { piece, fresh, path } of ways) {
      const end = path.at(-1)!
      const el = this.pieces.get(piece.id) ?? this.add(piece, end.cell)
      el.style.transform = this.at(end.cell)
      this.seen[end.cell] = piece.id
      const first = path[1]!
      const frames = path.flatMap(({ cell, beat, hole }, i): Keyframe[] => {
        const frame = { transform: cell < 0 ? this.at(first.cell, 'translateY(-100%)') : this.at(cell), opacity: fresh && !i ? 0 : 1, offset: beatMs(beat) / total }
        if (!hole) return [frame]
        // Down into one hole, and up out of the other.
        const offset = (beatMs(beat) + beatMs(beat - 1)) / 2 / total
        return [{ transform: this.at(path[i - 1]!.cell, 'translateY(46%) scale(0.5, 0.1)'), opacity: 1, offset }, { transform: this.at(cell, 'translateY(-46%) scale(0.5, 0.1)'), opacity: 1, offset }, frame]
      })
      // Until its turn comes it stays where it is. Without this the browser would let it glide there from where it ends.
      if (frames[0]!.offset) frames.unshift({ ...frames[0]!, offset: 0 })
      const lands = beatMs(end.beat)
      frames.push({ transform: this.at(end.cell, 'translateY(4%) scale(1.09, 0.89)'), offset: (lands + LANDS_MS * 0.36) / total }, { transform: this.at(end.cell, 'translateY(-2%) scale(0.98, 1.03)'), offset: (lands + LANDS_MS * 0.7) / total }, { transform: this.at(end.cell), offset: Math.min(1, (lands + LANDS_MS) / total) })
      this.move(el, frames, total)
    }
    return beatMs(longest) + REST_MS + 40
  }

  /** What lies on a conveyor goes one square on; at the end of a row it goes out and comes in again at the beginning. */
  private roll({ ways }: Extract<Step, { do: 'roll' }>) {
    const ms = 300
    for (const { piece, from } of ways) if (this.seen[from] === piece.id) this.seen[from] = null
    for (const { piece, from, to } of ways) {
      this.seen[to] = piece.id
      const el = this.pieces.get(piece.id)
      if (!el) continue
      el.style.transform = this.at(to)
      if (neighbours(from).includes(to)) this.move(el, [{ transform: this.at(from), easing: 'ease-in-out' }, { transform: this.at(to) }], ms)
      else {
        const aside = Math.sign(xOf(from) - xOf(to)) * 60
        this.move(el, [{ transform: this.at(from), opacity: 1 }, { transform: this.at(from, `translateX(${aside}%)`), opacity: 0, offset: 0.45 }, { transform: this.at(to, `translateX(${-aside}%)`), opacity: 0, offset: 0.55 }, { transform: this.at(to), opacity: 1 }], ms)
      }
    }
    for (const arrow of this.host.parentElement!.parentElement!.querySelectorAll('.b-belts i')) arrow.animate([{ transform: 'none' }, { transform: 'translateX(50%)' }], { duration: ms * this.pace, easing: 'ease-in-out' })
    return ms + 20
  }

  private turn({ why, from, pieces }: Extract<Step, { do: 'turn' }>) {
    const every = why === 'moves' ? 90 : 45
    pieces.forEach(({ cell, piece }, i) => {
      const at = i * every
      const start = from[i % Math.max(1, from.length)]
      if (why !== 'jam') {
        const spark = this.make('b-spark')
        const begin = start === undefined ? `translate(${(this.frame.cols - 1) * 50}%, -160%)` : this.at(start)
        if (why === 'moves') this.later(at, () => this.hooks.onSpent?.(i + 1, pieces.length))
        this.flash(spark, [{ transform: `${begin} scale(0.5)`, opacity: 1 }, { transform: this.at(cell, 'scale(1)'), opacity: 1, offset: 0.85 }, { transform: this.at(cell, 'scale(2)'), opacity: 0 }], 330, at)
      }
      this.later(at + (why === 'jam' ? 0 : 270), () => {
        const old = this.seen[cell]
        if (old != null) this.drop(old)
        this.seen[cell] = piece.id
        const el = this.add(piece, cell)
        const grow = why === 'jam' && start !== undefined ? this.at(start, 'scale(0.6)') : this.at(cell, 'scale(0.2) rotate(-90deg)')
        this.move(el, [{ transform: grow }, { transform: this.at(cell, 'scale(1.25)'), offset: 0.6 }, { transform: this.at(cell) }], 260)
      })
    })
    for (const cell of from) if (why === 'oven') this.later(200, () => this.warm(cell, 0))
    return pieces.length * every + (why === 'jam' ? 280 : 560)
  }

  /** One possible move wiggles gently. */
  nudge(a: number, b: number) {
    if (calm()) return
    for (const [cell, to] of a === b ? [[a, a] as const] : [[a, b] as const, [b, a] as const]) {
      const el = this.pieces.get(this.seen[cell] ?? -1)
      const lean = `translate(${(xOf(to) - xOf(cell)) * 13}%, ${(yOf(to) - yOf(cell)) * 13}%) scale(1.07)`
      el?.animate(this.inPixels([{ transform: this.at(cell) }, { transform: this.at(cell, lean) }, { transform: this.at(cell) }, { transform: this.at(cell, lean) }, { transform: this.at(cell) }]), { duration: 1100, easing: 'ease-in-out' })
    }
  }
  /** "Not possible." */
  refuse(cell: number) {
    const el = this.pieces.get(this.seen[cell] ?? -1)
    if (el && !calm()) this.move(el, [0, -7, 6, -4, 2, 0].map((x) => ({ transform: this.at(cell, `translateX(${x}%)`) })), 300)
  }
}
