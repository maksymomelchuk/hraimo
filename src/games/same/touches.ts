import { Touch, isPalm } from '../../shell/resting'
import type { Mark } from '../../shell/types'

/*
 * Two people touch at once. A right sweet counts in the moment the finger comes down. A wrong one counts only when the
 * finger is lifted: a thumb that stays on the plate has not guessed.
 */

/** A tap is shorter than this. Shorter than on other boards: here everybody hurries. */
export const TAP_MS = 700
/** So close beside the right sweet still counts. Beside a wrong one nothing happens. */
export const NEAR_PX = 8
/** Two touches need not be told in the order in which they were made. For about one picture of the screen the later one waits for an earlier one. */
export const WAITS_MS = 20

export interface Circle {
  kind: number
  x: number
  y: number
  r: number
}

/** What lies under a finger. Null when it is only the plate. */
export function under(circles: readonly Circle[], common: number, x: number, y: number): number | null {
  const beside = (c: Circle) => Math.hypot(c.x - x, c.y - y) - c.r
  const hit = circles.find((c) => beside(c) <= 0) ?? circles.find((c) => c.kind === common && beside(c) <= NEAR_PX)
  return hit?.kind ?? null
}

type Finger = Pick<PointerEvent, 'pointerId' | 'pointerType' | 'clientX' | 'clientY' | 'timeStamp' | 'width' | 'height'>
export type Verdict = 'right' | 'wrong' | null

/** The fingers on one plate, until it gets new sweets. Each plate has its own, so that nobody can disturb the other. */
export class Fingers {
  /** Those on a wrong sweet, of which nobody knows yet whether they tap or rest. */
  private readonly open = new Map<number, Touch>()
  /** Lifting one that rested is forgiven once. Otherwise pressing slowly would find every sweet without looking. */
  private forgiven = false

  /** While a wrong finger is undecided, no other one can win: a whole hand on the plate finds nothing. */
  down(finger: Finger, isRight: boolean): Verdict {
    if (isPalm(finger)) return null
    if (isRight) return [...this.open.values()].every((touch) => touch.isStill(finger, TAP_MS)) ? 'right' : null
    const touch = new Touch(finger)
    if (!touch.mayRest) return 'wrong'
    this.open.set(touch.id, touch)
    return null
  }

  up(finger: Pick<Finger, 'pointerId' | 'timeStamp'>): Verdict {
    const touch = this.open.get(finger.pointerId)
    this.open.delete(finger.pointerId)
    if (!touch) return null
    if (this.forgiven || !touch.isStill(finger, TAP_MS)) return 'wrong'
    this.forgiven = true
    return null
  }

  /** The phone has taken the finger away for a gesture of its own. */
  forget(finger: Pick<Finger, 'pointerId'>) {
    this.open.delete(finger.pointerId)
  }
  clear() {
    this.open.clear()
    this.forgiven = false
  }
}

export type Found = Readonly<Partial<Record<Mark, number>>>
/** By the time of the touch, whatever was told first. In the very same moment both have found it. */
export function firstOf({ X, O }: Found): readonly Mark[] {
  if (X === undefined) return O === undefined ? [] : ['O']
  if (O === undefined) return ['X']
  return X === O ? ['X', 'O'] : X < O ? ['X'] : ['O']
}
