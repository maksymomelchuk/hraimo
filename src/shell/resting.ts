/*
 * Children hold the phone with a thumb on the board, or lay the palm down. A browser tells only of touches; which of
 * them means something shows in time and movement.
 */

/** A finger touches with less than this; the palm of a hand with more. */
const PALM_PX = 75
/** Fingers roll and tremble: only from here on one has moved. */
export const MOVED_PX = 8
/** Whoever has lain still for this long gives way to the next finger. Before that nobody can take anything away. */
const GIVES_WAY_MS = 1000
/** Nobody aims for this long without moving: what is lifted then has only rested. */
export const RESTS_MS = 2500

type Finger = Pick<PointerEvent, 'pointerId' | 'pointerType' | 'clientX' | 'clientY' | 'timeStamp'>

export const isPalm = ({ width, height }: Pick<PointerEvent, 'width' | 'height'>) => Math.max(width, height) > PALM_PX

/** One finger on the board, and since when it lies still. */
export class Touch {
  readonly id: number
  /** A mouse and a pen are held on purpose. */
  readonly mayRest: boolean
  private x: number
  private y: number
  private since: number

  constructor(e: Finger) {
    this.id = e.pointerId
    this.mayRest = e.pointerType !== 'mouse' && e.pointerType !== 'pen'
    ;[this.x, this.y, this.since] = [e.clientX, e.clientY, e.timeStamp]
  }

  /** To be told of every movement; says whether it was a real one. */
  moves(e: Finger): boolean {
    if (Math.hypot(e.clientX - this.x, e.clientY - this.y) <= MOVED_PX) return false
    ;[this.x, this.y, this.since] = [e.clientX, e.clientY, e.timeStamp]
    return true
  }

  isStill(e: Pick<Finger, 'timeStamp'>, ms: number): boolean {
    // The clock of the events may jump after the phone has slept.
    return this.mayRest && Math.abs(e.timeStamp - this.since) >= ms
  }
  givesWay(e: Pick<Finger, 'timeStamp'>): boolean {
    return this.isStill(e, GIVES_WAY_MS)
  }
  hasRested(e: Pick<Finger, 'timeStamp'>): boolean {
    return this.isStill(e, RESTS_MS)
  }
}
