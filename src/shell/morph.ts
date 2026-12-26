import { flushSync } from 'react-dom'

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Lets the shared parts of two screens grow into each other. Older phones simply get the new screen. */
export function morph(update: () => void) {
  if (!('startViewTransition' in document) || calm()) return update()
  const { ready, finished } = document.startViewTransition(() => flushSync(update))
  // A second change may cut the first one short; that is fine.
  ready.catch(() => {})
  finished.catch(() => {})
}
