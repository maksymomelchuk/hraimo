import { useLayoutEffect, useRef, useState } from 'react'
import { GAMES } from '../games'
import type { Entry } from '../games/game'
import { BackIcon } from '../shell/icons'
import type { App } from '../shell/useApp'
import { useSize } from '../shell/useSize'
import { T } from '../texts'
import { FOOT, arrange } from './arrange'
import './shelves.css'

const READY = GAMES.filter((entry) => entry.load)
const SOON = GAMES.filter((entry) => !entry.load)

const Toy = ({ app, entry }: { app: App; entry: Entry }) => {
  const { id, name, toy } = entry
  return (
    <button type="button" className="s-toy" data-toy={id} data-coming={app.coming === id || undefined} style={{ '--foot': toy.foot }} onClick={() => app.openGame(entry)}>
      <span className="s-picture">{toy.Large ? <toy.Large /> : <img src={toy.picture} alt="" />}</span>
      <strong>{name}</strong>
    </button>
  )
}

/** The games that are not ready: small, all together, one sign for all of them. */
const Soon = () => (
  <div className="s-row s-soon" role="img" aria-label={T.comingSoon(SOON.map((entry) => entry.name))}>
    <i className="s-plank" />
    {SOON.map(({ id, toy }) => (
      <img key={id} src={toy.picture} alt="" fetchPriority="low" style={{ '--foot': toy.foot }} />
    ))}
    <p aria-hidden>{T.soon}</p>
  </div>
)

/** Every game stands on a shelf, all of them the same size. What does not fit is further down. */
export const Shelves = ({ app }: { app: App }) => {
  const [room, size] = useSize()
  // Drawn before it is measured, or the toys would be fetched after everything else in the kitchen.
  const plan = arrange(READY.length, SOON.length, size?.width ?? innerWidth, size?.height ?? innerHeight)
  const scroller = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<'start' | 'middle' | 'end'>('start')
  const look = () => {
    const { scrollTop, scrollHeight, clientHeight } = scroller.current!
    setAt(scrollTop + clientHeight > scrollHeight - 12 ? 'end' : scrollTop > 4 ? 'middle' : 'start')
  }
  useLayoutEffect(look, [size])

  // A toy that moves to another shelf is a new button there, and the keyboard would lose its place.
  // Read while rendering, because afterwards the old button is gone.
  const focused = (document.activeElement as HTMLElement | null)?.dataset.toy
  useLayoutEffect(() => {
    if (focused && document.activeElement === document.body) scroller.current!.querySelector<HTMLElement>(`[data-toy="${focused}"]`)?.focus()
  })

  const goOn = () => {
    const { clientHeight } = scroller.current!
    scroller.current!.scrollBy({
      top: at === 'end' ? -scroller.current!.scrollTop : plan.row * Math.max(1, Math.floor(clientHeight / plan.row)),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }

  let next = 0
  return (
    <div
      className="s-room"
      ref={room}
      data-scrolls={plan.scrolls || undefined}
      data-at={at}
      style={{ '--toy': `${plan.toy}px`, '--place': `${plan.place}px`, '--row': `${plan.row}px`, '--soon': `${plan.soonToy}px`, '--soon-row': `${plan.soonRow}px`, '--foot-height': `${FOOT}px` }}
    >
      <div className="s-scroller" ref={scroller} onScroll={look}>
        {plan.rows.map((count, i) => (
          <div className="s-row" key={i}>
            <i className="s-plank" />
            {READY.slice(next, (next += count)).map((entry) => (
              <Toy key={entry.id} app={app} entry={entry} />
            ))}
          </div>
        ))}
        {SOON.length > 0 && <Soon />}
      </div>
      {plan.scrolls && (
        <div className="s-foot">
          <button type="button" className="o-knob" onClick={goOn} aria-label={at === 'end' ? T.toTop : T.more}>
            <BackIcon />
          </button>
        </div>
      )}
    </div>
  )
}
