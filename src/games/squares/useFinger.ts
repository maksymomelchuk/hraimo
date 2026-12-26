import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { lineUnder } from './touch'
import type { SquaresRound } from './useRound'

/** The same finger once more on the same place: the second half of a double tap, not a new line. */
const DOUBLE_TAP = { ms: 450, far: 0.5 }

/** The finger, or the mouse, on the board. The line that is meant shows itself, and is drawn when the finger is lifted. */
export function useFinger({ side, lines, turn, mayDraw, drawLine, refuse }: SquaresRound, paused: boolean) {
  const grid = useRef<HTMLDivElement>(null)
  const finger = useRef<number | null>(null)
  const drawnAt = useRef({ time: -Infinity, x: 0, y: 0 })
  const [shown, setShown] = useState<number | null>(null)
  /** Counts the touches that meant no line: the free lines nod every time. */
  const [unclear, setUnclear] = useState(0)
  // A quick tap goes down and up before anything is drawn anew, so the state would come too late.
  const meant = useRef<number | null>(null)
  const show = (line: number | null) => {
    meant.current = line
    setShown(line)
  }
  const placeOf = (e: PointerEvent) => {
    const box = grid.current!.getBoundingClientRect()
    return { x: ((e.clientX - box.left) / box.width) * side, y: ((e.clientY - box.top) / box.height) * side }
  }
  const letGo = () => {
    finger.current = null
    show(null)
  }
  useEffect(letGo, [turn, paused])

  return {
    grid,
    shown: shown !== null && lines[shown] === null ? shown : null,
    unclear,
    handlers: {
      onPointerDown: (e: PointerEvent) => {
        if (finger.current !== null || e.button !== 0 || !mayDraw()) return
        const { x, y } = placeOf(e)
        const before = drawnAt.current
        if (Math.abs(e.timeStamp - before.time) < DOUBLE_TAP.ms && Math.hypot(x - before.x, y - before.y) < DOUBLE_TAP.far) return
        finger.current = e.pointerId
        e.currentTarget.setPointerCapture(e.pointerId)
        show(lineUnder(side, lines, x, y))
      },
      onPointerMove: (e: PointerEvent) => {
        const hovers = e.pointerType === 'mouse' && e.buttons === 0
        if (hovers ? !mayDraw() : finger.current !== e.pointerId) return
        const { x, y } = placeOf(e)
        show(lineUnder(side, lines, x, y, meant.current))
      },
      onPointerUp: (e: PointerEvent) => {
        if (finger.current !== e.pointerId) return
        const line = meant.current
        letGo()
        const { x, y } = placeOf(e)
        if (line !== null) {
          drawnAt.current = { time: e.timeStamp, x, y }
          return drawLine(line)
        }
        // Sliding off the board means: no line after all.
        if (Math.min(x, y) < -0.3 || Math.max(x, y) > side + 0.3) return
        setUnclear((n) => n + 1)
        refuse()
      },
      onPointerCancel: (e: PointerEvent) => finger.current === e.pointerId && letGo(),
      onPointerLeave: () => finger.current === null && show(null),
    },
  }
}
