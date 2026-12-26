import { type Colour, type Icing, Nozzle } from './icing'

/** What lies on the gingerbread. It lives here and not in React, so a line costs nobody but the icing anything. */
export class Drawing {
  /** There as soon as the gingerbread knows its size. */
  icing: Icing | null = null
  /** The gingerbread sets these two. The first ends the line that is just being drawn, the second brings the icing to the screen. */
  rest = () => {}
  show = () => {}
  private listeners = new Set<() => void>()
  private count = 0

  get canUndo() {
    return !!this.icing?.canUndo
  }
  get isEmpty() {
    return this.icing?.isEmpty ?? true
  }

  /** False when there is nothing to take back or away. */
  step(what: 'undo' | 'clear'): boolean {
    this.rest()
    if (what === 'undo' ? !this.canUndo : this.isEmpty) return false
    this.icing![what]()
    this.changed()
    return true
  }

  changed() {
    this.show()
    this.count++
    for (const listener of this.listeners) listener()
  }

  /** For useSyncExternalStore. */
  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => void this.listeners.delete(listener)
  }
  readonly version = () => this.count
}

/** Icing keeps its distance from the pearls: a line that wants to leave the gingerbread runs along its edge. */
export const EDGE = 2

/** One line by a finger or a mouse. */
export class Hand {
  private readonly nozzle: Nozzle
  private readonly r: number
  /** How wide the line is now, as a part of `r`: quick lines get a little thinner, as with a real bag. */
  private press = 1.12
  private last: { x: number; y: number; at: number }

  constructor(icing: Icing, colour: Colour, r: number, x: number, y: number, at: number) {
    this.nozzle = new Nozzle(icing)
    this.r = r
    ;[x, y] = this.inside(x, y)
    this.last = { x, y, at }
    this.nozzle.down(colour, x, y, r * this.press)
  }

  to(x: number, y: number, at: number, least = 0.55) {
    ;[x, y] = this.inside(x, y)
    const { last } = this
    const way = Math.hypot(x - last.x, y - last.y)
    // A finger trembles; so little cannot be seen under it.
    if (way < least) return
    const speed = way / Math.max(1, at - last.at)
    const wanted = 1.1 - Math.min(0.22, speed * 0.9)
    this.press += (wanted - this.press) * Math.min(0.5, way / 8)
    const r = this.r * this.press
    this.nozzle.to(x, y, r)
    this.last = { x, y, at }
  }

  up() {
    this.nozzle.up()
  }

  private inside(x: number, y: number): [number, number] {
    const least = this.r * 1.15 + EDGE
    const keep = (v: number) => Math.max(least, Math.min(100 - least, v))
    return [keep(x), keep(y)]
  }
}
