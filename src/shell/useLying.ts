import { useSyncExternalStore } from 'react'

/** The same as in turn-phone.css. */
const lying = matchMedia('(orientation: landscape) and (max-height: 480px) and (pointer: coarse)')
const listen = (changed: () => void) => {
  lying.addEventListener('change', changed)
  return () => lying.removeEventListener('change', changed)
}

/** The phone lies on its side, and "turn the phone" hides the game. */
export const useLying = () => useSyncExternalStore(listen, () => lying.matches)
