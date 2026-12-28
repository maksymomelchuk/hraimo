import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { BackIcon } from '../../shell/icons'
import { pictureOfBaked } from './baked.ts'
import { reached } from './progress.ts'
import { T } from './texts'
import { IN_WINDOW, SEASONS, bakedAt, bakedBy, untilNext, windowOf } from './window.ts'

/** One baked thing on its plate; of the next one only a shadow, and of those behind it only the plate. */
export const OnPlate = ({ place, waits }: { place: number; waits?: 'next' | 'later' }) => {
  const { what, plate } = bakedAt(place)
  return (
    <span className="b-plate" data-plate={plate} data-waits={waits}>
      {waits !== 'later' && <img src={pictureOfBaked(what)} alt="" draggable={false} />}
    </span>
  )
}

/** A finger that went this far to the side wanted the next window, and not the thing it lay on. */
const SWIPE_PX = 40

/** The shop window: everything that was baked stands there for good. Nothing is asked for and nothing gets lost. */
export const ShopWindow = ({ close }: { close: () => void }) => {
  const furthest = reached()
  const count = bakedBy(furthest)
  // The next empty place belongs to it too.
  const newest = windowOf(count)
  const [at, setAt] = useState(count ? windowOf(count - 1) : 0)
  const [touched, setTouched] = useState<number | null>(null)
  const back = useRef<HTMLButtonElement>(null)
  const finger = useRef<{ x: number; swiped: boolean }>({ x: 0, swiped: false })
  useEffect(() => {
    // Whoever opened it gets the keyboard back.
    const opener = document.activeElement as HTMLElement | null
    back.current?.focus({ preventScroll: true })
    return () => {
      // WebKit only notices that `inert` is gone when it is asked for a style.
      if (opener) void getComputedStyle(opener).visibility
      opener?.focus({ preventScroll: true })
    }
  }, [])
  const turn = (to: number) => {
    if (to < 0 || to > newest) return
    setTouched(null)
    setAt(to)
    // The arrow that was pressed may be gone now.
    if (!to || to === newest) back.current?.focus({ preventScroll: true })
  }
  const lift = ({ clientX }: PointerEvent) => {
    const way = clientX - finger.current.x
    // A click without a finger, from the keyboard or a screen reader, always counts.
    finger.current.swiped = Math.abs(way) > SWIPE_PX
    if (finger.current.swiped) turn(at - Math.sign(way))
  }
  const title = newest ? T.windowOf(at + 1) : T.window
  const first = at * IN_WINDOW
  return (
    <div className="b-window" role="dialog" aria-modal aria-label={T.window} data-season={SEASONS[at % SEASONS.length]} onKeyDown={(e) => e.key === 'Escape' && close()} onPointerDown={(e) => (finger.current = { x: e.clientX, swiped: false })} onPointerUp={lift}>
      <header>
        <button type="button" className="o-knob" onClick={close} aria-label={T.closeWindow} ref={back}>
          <BackIcon />
        </button>
        <h2 aria-live="polite">{title}</h2>
      </header>
      <div className="b-shop">
        <i className="b-awning" aria-hidden />
        <ul key={at}>
          {Array.from({ length: IN_WINDOW }, (_, i) => first + i).map((place) =>
            place < count ? (
              <li key={place}>
                <button type="button" aria-label={T.baked[bakedAt(place).what]} data-touched={touched === place || undefined} onClick={(e) => (e.detail && finger.current.swiped) || setTouched(place)}>
                  <OnPlate key={touched === place ? 'touched' : 'still'} place={place} />
                </button>
              </li>
            ) : (
              <li key={place} aria-hidden>
                <OnPlate place={place} waits={place === count ? 'next' : 'later'} />
              </li>
            ),
          )}
        </ul>
      </div>
      <footer>
        <button type="button" className="b-turn" aria-label={T.windowBefore} disabled={!at} onClick={() => turn(at - 1)}>
          <BackIcon />
        </button>
        <p aria-live="polite">{touched === null ? T.untilNext(untilNext(furthest)) : T.baked[bakedAt(touched).what]}</p>
        <button type="button" className="b-turn" data-later aria-label={T.windowAfter} disabled={at >= newest} onClick={() => turn(at + 1)}>
          <BackIcon />
        </button>
      </footer>
    </div>
  )
}
