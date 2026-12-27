import { useEffect, useLayoutEffect, useRef } from 'react'

/** The slowest double tap that phones and computers themselves take for one. */
const SERIES_MS = 500
/** About as wide as a fingertip. */
const SAME_PLACE_PX = 60
/** Whoever still taps after this time has seen the new screen, and would otherwise tap in vain for ever. */
const HELD_AT_MOST_MS = 1000

interface Tap {
  at: number
  x: number
  y: number
  /** When the finger came down, if that is not now. */
  from?: number
}
/** The last tap, and the screen on which its series began. `held` is there while the taps of the series do not count. */
export interface Series extends Tap {
  screen: string
  held?: { on: string; since: number }
}

/** A click belongs to the series if its finger came down in time, however late it was lifted: boards that answer to the pointer did not hear of it either. */
export function follow(last: Series | undefined, { from, ...tap }: Tap, screen: string): Series {
  const began = from ?? tap.at
  const goesOn = last && Math.abs(began - last.at) < SERIES_MS && Math.hypot(tap.x - last.x, tap.y - last.y) < SAME_PLACE_PX
  if (!goesOn || last.screen === screen) return { ...tap, screen }
  const held = last.held?.on === screen ? last.held : { on: screen, since: began }
  return tap.at - held.since < HELD_AT_MOST_MS ? { ...tap, screen: last.screen, held } : { ...tap, screen }
}

/**
 * Children tap twice. If the first tap changes the screen, the others would press whatever comes to
 * lie under the finger there. So quick taps on one place count only on the screen on which the first
 * of them was made, until they have been held for a while. A tap on another place counts at once,
 * however quick it is.
 *
 * Boards that answer to the pointer do not wait for the click, so the finger does not come down there
 * either. A board that tells a second tap from a quick line itself says so with `data-knows-double-taps`.
 *
 * Only the clock of the taps is asked: a page that is stuck handles them late, and after a phone has
 * slept that clock may differ from the others.
 */
export function useDoubleTapsHeld(screen: string) {
  const now = useRef(screen)
  useLayoutEffect(() => void (now.current = screen), [screen])
  useEffect(() => {
    let last: Series | undefined
    let from: number | undefined
    const next = (e: MouseEvent) => follow(last, { at: e.timeStamp, x: e.clientX, y: e.clientY, from }, now.current)
    const onDown = (e: PointerEvent) => {
      from = e.timeStamp
      if (next(e).held && !(e.target as Element).closest('[data-knows-double-taps]')) e.stopPropagation()
    }
    const onClick = (e: MouseEvent) => {
      // By the keyboard, or by a screen reader.
      if (!e.detail) return
      last = next(e)
      if (!last.held) return
      e.stopPropagation()
      e.preventDefault()
    }
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('click', onClick, true)
    }
  }, [])
}
