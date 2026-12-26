/** A finger moves a little even when it only taps. */
const SAME_PLACE_PX = 12
/** Frames. With more of them a double tap would press what is only sliding in. */
const LOOKS = 2

/**
 * In the frame in which a movement ends, WebKit still looks for the moved buttons where they came
 * from, and a tap goes past them to the background. So a tap that has met nothing is asked about
 * again a moment later, when everything is where it is seen.
 */
export function catchLostTaps(stage: HTMLElement) {
  let from: PointerEvent | null = null
  const onDown = (e: PointerEvent) => void (from = e)
  const onClick = (e: MouseEvent) => {
    if ((e.target as Element).closest('button')) return
    if (!from || Math.hypot(e.clientX - from.clientX, e.clientY - from.clientY) > SAME_PLACE_PX) return
    let looks = LOOKS
    const look = () => {
      const button = document.elementFromPoint(e.clientX, e.clientY)?.closest('button')
      if (button) button.click()
      else if (--looks) requestAnimationFrame(look)
    }
    requestAnimationFrame(look)
  }
  stage.addEventListener('pointerdown', onDown, true)
  stage.addEventListener('click', onClick)
  return () => {
    stage.removeEventListener('pointerdown', onDown, true)
    stage.removeEventListener('click', onClick)
  }
}
