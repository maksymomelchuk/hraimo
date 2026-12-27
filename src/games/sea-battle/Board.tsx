import { type KeyboardEvent, type PointerEvent, memo, useEffect, useRef, useState } from 'react'
import { Hero } from '../../kitchen/Hero'
import { AgainIcon, PlayIcon } from '../../shell/icons'
import { Touch, isPalm } from '../../shell/resting'
import { T as APP, heroName } from '../../texts'
import type { BoardProps } from '../game'
import { HideBoats } from './Hide'
import { Bit, BoatPicture } from './pictures'
import { type Known, cellsOf, isFound, known } from './rules'
import { T } from './texts'
import type { SeaRound } from './useRound'

/** Squares smaller than a finger are aimed at first and looked at with a second tap. */
const FINGER_PX = 44
/** A second tap inside the frame means the aimed square, even if it is a little beside. In squares, and at least half a finger. */
const SAME = 0.7
/** Whoever has looked twice in this way needs no words for it any more. */
let learned = 0

interface SquareProps {
  cell: number
  size: number
  state: Known
  /** A whole boat is drawn over this square. */
  boat: boolean
  last: boolean
  open: boolean
  tap: (cell: number, event: { detail: number }) => void
}

/** Looked at and empty: a hole in the jelly. The ring says that a cherry fell in here. */
const Square = memo(({ cell, size, state, boat, last, open, tap }: SquareProps) => (
  <button
    type="button"
    className="sb-cell"
    data-square={cell}
    data-known={state ?? undefined}
    data-last={last || undefined}
    aria-disabled={state !== null || !open || undefined}
    aria-label={[T.square((cell % size) + 1, Math.floor(cell / size) + 1), state ? T.known[state] : boat ? T.ownBoat : T.unknown].join(', ')}
    onClick={(event) => tap(cell, event)}
  >
    {state === 'miss' && last && (
      <span className="sb-sinks">
        <Bit what="cherry" />
      </span>
    )}
    {(state === 'hit' || state === 'found') && (
      <>
        {!boat && <Bit what="biscuit" />}
        <span className="sb-mark">
          <Bit what="cherry" />
        </span>
      </>
    )}
  </button>
))

/** The sea of the other player, or the own one while the robot looks at it. */
function Seek({ round }: { round: SeaRound }) {
  const { owner, last, open, size, robotAims } = round
  const water = round.battle.seas[owner]
  const now = known(water)
  const boats = water.boats.filter((boat) => round.mayShow(owner) || isFound(water, boat))
  const drawn = new Set(boats.flatMap((boat) => cellsOf(size, boat)))
  const grid = useRef<HTMLDivElement>(null)
  const [aimed, setAim] = useState<number | null>(null)
  const aim = robotAims ?? (open ? aimed : null)
  /** The finger that is aiming. Others count only after it, or once it only rests; `sure` as long as it stays on the square that was aimed at before. */
  const [finger, setFinger] = useState<{ touch: Touch; sure: boolean } | null>(null)
  /** The tap was served by the finger, the click after it is not another one. */
  const served = useRef(false)

  const look = (cell: number) => {
    setAim(null)
    round.lookAt(cell)
  }
  const latest = useRef(look)
  latest.current = look
  const [tap] = useState(() => (cell: number, event: { detail: number }) => {
    if (!served.current || event.detail === 0) latest.current(cell)
  })

  const at = (event: PointerEvent) => {
    const box = grid.current!.getBoundingClientRect()
    return [((event.clientX - box.left) / box.width) * size - 0.5, ((event.clientY - box.top) / box.height) * size - 0.5] as const
  }
  const unknown = (event: PointerEvent) => {
    const [x, y] = at(event).map(Math.round) as [number, number]
    const cell = y * size + x
    return x >= 0 && y >= 0 && x < size && y < size && now[cell] === null ? cell : null
  }
  const isAim = ([x, y]: readonly [number, number]) => {
    const near = Math.max(SAME, FINGER_PX / 2 / (grid.current!.clientWidth / size))
    return aim !== null && Math.max(Math.abs(x - (aim % size)), Math.abs(y - Math.floor(aim / size))) <= near
  }
  const down = (event: PointerEvent) => {
    if (finger && !finger.touch.givesWay(event)) return
    served.current = event.pointerType !== 'mouse' && grid.current!.clientWidth / size < FINGER_PX
    if (!served.current || !open || isPalm(event)) return
    const sure = isAim(at(event))
    grid.current!.setPointerCapture(event.pointerId)
    setFinger({ touch: new Touch(event), sure })
    if (!sure) setAim(unknown(event))
  }
  const move = (event: PointerEvent) => {
    if (finger?.touch.id !== event.pointerId) return
    finger.touch.moves(event)
    if (finger.sure) {
      if (isAim(at(event))) return
      setFinger({ ...finger, sure: false })
    }
    const cell = unknown(event)
    if (cell !== null && cell !== aim) setAim(cell)
  }
  const up = (event: PointerEvent) => {
    if (finger?.touch.id !== event.pointerId) return
    setFinger(null)
    if (!finger.sure || aim === null || finger.touch.hasRested(event)) return
    learned++
    look(aim)
  }
  const keys = (event: KeyboardEvent) => {
    const from = Number((event.target as HTMLElement).dataset.square)
    const [x, y] = [from % size, Math.floor(from / size)]
    const to = { ArrowLeft: x > 0 && from - 1, ArrowRight: x < size - 1 && from + 1, ArrowUp: y > 0 && from - size, ArrowDown: y < size - 1 && from + size }[event.key]
    if (to === undefined) return
    event.preventDefault()
    if (to !== false) grid.current!.querySelector<HTMLElement>(`[data-square="${to}"]`)!.focus()
  }

  return (
    <div className="sb-grid" ref={grid} data-aimed onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(event) => finger?.touch.id === event.pointerId && setFinger(null)} onKeyDown={keys}>
      {boats.map((boat) => {
        const found = isFound(water, boat)
        return (
          <span key={`${owner}${boat.at}`} className="sb-boat" data-found={found || undefined} data-now={(found && last !== null && cellsOf(size, boat).includes(last)) || undefined} style={{ '--x': boat.at % size, '--y': Math.floor(boat.at / size) }}>
            <BoatPicture boat={boat} />
          </span>
        )
      })}
      {now.map((state, cell) => (
        <Square key={cell} cell={cell} size={size} state={state} boat={drawn.has(cell)} last={cell === last} open={open} tap={tap} />
      ))}
      {aim !== null && (
        <div className="sb-aim" style={{ '--x': aim % size, '--y': Math.floor(aim / size) }} data-pressed={!!finger || undefined} aria-hidden>
          <i className="sb-line" />
          <i className="sb-line sb-line-down" />
          <i className="sb-spot" />
          <span className="sb-pointer">
            <Bit what="cherry" />
          </span>
          {robotAims === null && !finger && learned < 2 && <b data-below={aim < 3 * size || undefined}>{T.tapAgain}</b>}
        </div>
      )}
    </div>
  )
}

/** Everything that lies on the table during a round, except the heroes and what is between them. */
export const Board = ({ round, table, frame }: BoardProps<SeaRound>) => {
  const { phase, on, owner, sign, covered } = round
  const { heroes } = table
  const hiding = phase === 'hide'
  const sea = useRef<HTMLDivElement>(null)
  // The button that began the search is gone, and the keyboard has to go on somewhere.
  useEffect(() => {
    if (!hiding && document.activeElement === document.body) sea.current!.focus({ preventScroll: true })
  }, [hiding])
  return (
    <>
      {hiding ? (
        <div className="sb-task" data-mark={on}>
          <b>{T.hideBoats}</b>
          <span>{T.howToHide}</span>
        </div>
      ) : (
        <p className="sb-flag" data-owner={owner} data-away={frame['data-away']}>
          <Hero hero={heroes[owner]} mood="turn" />
          {T.sea(heroes[owner])}
        </p>
      )}
      <div {...frame} ref={sea} className="sb-sea" aria-label={T.sea(heroes[owner])} data-phase={phase} data-owner={owner} data-turn={on} style={{ '--n': round.size }}>
        {/* Nothing of a covered sea is on the page at all. */}
        {!hiding ? <Seek round={round} /> : covered ? null : <HideBoats round={round} />}
        {sign && (
          <div className="sb-turn" aria-hidden>
            <Hero hero={heroes[on]} mood="turn" />
            <b>{APP.turn(heroName(heroes[on]))}</b>
            {sign === 'first' && <span>{T.onTheTable}</span>}
          </div>
        )}
      </div>
      {hiding && (
        <div className="sb-tools" data-mark={on}>
          <button type="button" className="sb-shuffle" onClick={round.shuffle}>
            <AgainIcon />
            {T.shuffle}
          </button>
          <button type="button" className="o-main" onClick={round.ready}>
            <PlayIcon />
            {T.ready}
          </button>
        </div>
      )}
    </>
  )
}
