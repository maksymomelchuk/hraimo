import { useEffect, useLayoutEffect, useRef } from 'react'

/** The slowest double tap that phones and computers themselves take for one. */
const SERIES_MS = 500
/** About as wide as a fingertip. */
const SAME_PLACE_PX = 60
/** Whoever still taps after this time has seen the new screen, and would otherwise tap in vain for ever. */
const SCREEN_IS_NEW_MS = 1000

/**
 * Children tap twice. If the first tap changes the screen, the others would press whatever comes to
 * lie under the finger there. So quick taps on one place count only on the screen on which the first
 * of them was made, until the new one has been there for a while. A tap on another place counts at
 * once, however quick it is.
 */
export function useDoubleTapsHeld(screen: string) {
  const now = useRef({ screen, since: -Infinity })
  useLayoutEffect(() => {
    if (now.current.screen !== screen) now.current = { screen, since: performance.now() }
  }, [screen])
  useEffect(() => {
    let last = { at: -Infinity, x: 0, y: 0, screen: '' }
    const onClick = (e: MouseEvent) => {
      // By the keyboard, or by a screen reader.
      if (!e.detail) return
      const goesOn = e.timeStamp - last.at < SERIES_MS && Math.hypot(e.clientX - last.x, e.clientY - last.y) < SAME_PLACE_PX
      const { screen, since } = now.current
      // Not `timeStamp`: after a phone has slept that clock may differ from this one.
      const isNew = performance.now() - since < SCREEN_IS_NEW_MS
      last = { at: e.timeStamp, x: e.clientX, y: e.clientY, screen: goesOn && isNew ? last.screen : screen }
      if (last.screen === screen) return
      e.stopPropagation()
      e.preventDefault()
    }
    window.addEventListener('click', onClick, true)
    return () => window.removeEventListener('click', onClick, true)
  }, [])
}
