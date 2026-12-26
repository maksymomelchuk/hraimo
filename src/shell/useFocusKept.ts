import { useEffect, useRef } from 'react'

const isLost = (e: Element | null) => !e || e === document.body || !e.isConnected || !!e.closest('[inert]')

/**
 * Buttons that leave the screen take the focus with them, and whoever plays with the keyboard would
 * start at the top again. After every change of the screen it goes to where the game goes on.
 */
export function useFocusKept(place: string, screen: string, card: boolean) {
  const first = useRef(true)
  const before = useRef<Element | null>(null)
  // While rendering, because the card takes the focus as soon as it is there.
  if (!card) before.current = null
  else before.current ??= document.activeElement
  const returnTo = useRef<Element | null>(null)

  useEffect(() => {
    if (card) {
      returnTo.current = before.current
      return
    }
    // Nobody has touched anything yet.
    if (first.current) {
      first.current = false
      return
    }
    const back = returnTo.current
    returnTo.current = null
    if (!isLost(document.activeElement)) return
    const target = (isLost(back) ? document.querySelector(place) : back) as HTMLElement | null
    // While the styles of another game are loading, WebKit does not notice that `inert` is gone, and refuses. Asking for a style makes it look.
    if (target) void getComputedStyle(target).visibility
    target?.focus({ preventScroll: true })
  }, [place, screen, card])
}
