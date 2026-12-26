/** The row of three buttons at the bottom of an Android phone or tablet. */
const ROW = 48
/** The clock bar takes at least 24 and the row 48. When the screen is not even this much higher than the app, the row lies on the app. */
const ROOM_FOR_BOTH = 40

/**
 * Is the bottom of the app under Android's own buttons? Some phones give an installed app the
 * height below them too and don't say so: 100dvh, innerHeight and the safe area all look fine.
 * Only the size of the screen shows it.
 */
function isUnderButtons(stage: HTMLElement) {
  const told = parseFloat(getComputedStyle(stage).getPropertyValue('--inset-bottom')) > 0
  return !told && matchMedia('(display-mode: standalone)').matches && screen.height - innerHeight < ROOM_FOR_BOTH
}

/** Keeps the bottom of the stage in sight. iPhones, iPads and computers are left alone. */
export function keepAboveButtonRow(stage: HTMLElement) {
  if (!/Android/.test(navigator.userAgent)) return
  const measure = () => {
    // In case 100dvh promises more than there is. A stage that is too high could also be scrolled by a tap.
    stage.style.maxHeight = `${innerHeight}px`
    stage.style.setProperty('--covered', isUnderButtons(stage) ? `${ROW}px` : '0px')
  }
  measure()
  window.addEventListener('resize', measure)
  return () => window.removeEventListener('resize', measure)
}
