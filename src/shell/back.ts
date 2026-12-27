import { useEffect, useRef } from 'react'

/**
 * Chrome skips every page of the history that was added without a touch since the last "back": whoever presses it twice
 * would leave the app with the second one. So there are enough of them from the start, and each touch fills them up again.
 */
const SPARE = 20

/** How many entries lie between here and the shelf. After a reload they are still there. */
const depth = () => (typeof history.state === 'number' ? history.state : 0)

function fillUp(to: number) {
  try {
    for (let next = depth() + 1; next <= to; next++) history.pushState(next, '')
  } catch {
    // Safari allows only so many in a short time. The next touch goes on.
  }
}

/** The phone's own "back" calls `onBack` for as long as we are away from the shelf. On the shelf it leaves the app. */
export function useBack(away: boolean, onBack: () => void) {
  const now = useRef({ away, onBack })
  now.current = { away, onBack }
  /** The app itself has asked to go back to the shelf. The browser takes its time, and the next game may be open by then. */
  const returning = useRef(false)

  useEffect(() => {
    if (!away) goHome()
    else if (!returning.current) fillUp(SPARE)

    function goHome() {
      if (now.current.away || !depth()) return
      returning.current = true
      history.go(-depth())
    }
    const onPop = () => {
      const own = returning.current && !depth()
      if (own) returning.current = false
      if (!now.current.away) {
        // Somebody pressed "back" while the app was on its way to the shelf. That way may still end well by itself.
        if (depth()) setTimeout(goHome, 300)
        return
      }
      if (own) return fillUp(SPARE)
      if (!depth()) fillUp(1)
      now.current.onBack()
    }
    const onTouch = () => {
      if (now.current.away && !returning.current && navigator.userActivation?.isActive !== false) fillUp(SPARE)
    }
    window.addEventListener('popstate', onPop)
    const touches = ['pointerup', 'click', 'keydown'] as const
    for (const touch of touches) window.addEventListener(touch, onTouch, true)
    return () => {
      window.removeEventListener('popstate', onPop)
      for (const touch of touches) window.removeEventListener(touch, onTouch, true)
    }
  }, [away])
}
