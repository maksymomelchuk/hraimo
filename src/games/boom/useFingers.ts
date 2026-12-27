import { type PointerEvent, useRef } from 'react'
import { MOVED_PX, Touch, isPalm } from '../../shell/resting'

/** From this part of a square on a finger slides, and is not only pressed down. */
const SLIDES = 0.4

interface Finger {
  touch: Touch
  x: number
  y: number
  cell: number
  /** It has done what it came for. */
  done: boolean
}
export interface Answers {
  /** The square under a place on the screen, or -1. */
  cellAt: (x: number, y: number) => number
  tap: (cell: number) => void
  /** Towards a neighbour. */
  slide: (cell: number, dx: number, dy: number) => void
  /** Only while two squares are aimed at that may lie anywhere: from here to there. */
  drag?: (from: number, to: number) => void
}

/**
 * Every finger stands for itself: a thumb that rests on the board, or the hand of a second child, stops nobody.
 * A slide counts as soon as its direction is clear, so nobody has to lift the finger first.
 */
export function useFingers({ cellAt, tap, slide, drag }: Answers) {
  const fingers = useRef(new Map<number, Finger>())
  const size = useRef(44)
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || isPalm(e)) return
      const cell = cellAt(e.clientX, e.clientY)
      if (cell < 0) return
      size.current = (e.target as HTMLElement).offsetWidth || size.current
      e.currentTarget.setPointerCapture(e.pointerId)
      fingers.current.set(e.pointerId, { touch: new Touch(e), x: e.clientX, y: e.clientY, cell, done: false })
    },
    onPointerMove: (e: PointerEvent) => {
      const finger = fingers.current.get(e.pointerId)
      if (!finger || finger.done) return
      if (isPalm(e)) return void (finger.done = true)
      finger.touch.moves(e)
      if (drag) return
      const [dx, dy] = [e.clientX - finger.x, e.clientY - finger.y]
      if (Math.max(Math.abs(dx), Math.abs(dy)) < Math.max(MOVED_PX, size.current * SLIDES)) return
      finger.done = true
      const across = Math.abs(dx) > Math.abs(dy)
      slide(finger.cell, across ? Math.sign(dx) : 0, across ? 0 : Math.sign(dy))
    },
    onPointerUp: (e: PointerEvent) => {
      const finger = fingers.current.get(e.pointerId)
      fingers.current.delete(e.pointerId)
      if (!finger || finger.done || finger.touch.hasRested(e)) return
      const there = cellAt(e.clientX, e.clientY)
      if (drag && there !== finger.cell) return drag(finger.cell, there)
      tap(finger.cell)
    },
    onPointerCancel: (e: PointerEvent) => void fingers.current.delete(e.pointerId),
  }
}
