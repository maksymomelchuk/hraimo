import { useEffect, useRef } from 'react'

/**
 * Chrome skips every page of the history that was added without a touch since the last "back": whoever presses it twice
 * would leave the app with the second one. So there are enough of them from the start, and each touch fills them up again.
 */
const SPARE = 10
/**
 * Safari allows 100 new entries in ten seconds, older ones in thirty. The spare ones stop earlier, so that the one entry
 * without which "back" would leave a running game can always be made.
 */
const SPARE_ONES = { atMost: 80, ms: 30_000 }

/** How many entries lie between here and the shelf. After a reload they are still there. */
const depth = () => (typeof history.state === 'number' ? history.state : 0)

/** When the last entries were made. */
let made: number[] = []

function fillUp(to: number) {
  const now = performance.now()
  made = made.filter((at) => now - at < SPARE_ONES.ms)
  try {
    for (let next = depth() + 1; next <= to && (next === 1 || made.length < SPARE_ONES.atMost); next++) {
      history.pushState(next, '')
      made.push(now)
    }
  } catch {
    // The browser refuses more of them for now. The next touch goes on.
  }
}

/** The phone's own "back" calls `onBack` for as long as we are away from the shelf. On the shelf it leaves the app. */
export function useBack(away: boolean, onBack: () => void) {
  const now = useRef({ away, onBack })
  now.current = { away, onBack }
  /** The app itself has asked to go back to the shelf. The browser takes its time, and the next game may be open by then. */
  const returning = useRef(false)

  useEffect(() => {
    // Asked twice, it would come twice, and the second time would close the game opened in between.
    if (!returning.current) {
      if (away) fillUp(SPARE)
      else goHome()
    }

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
