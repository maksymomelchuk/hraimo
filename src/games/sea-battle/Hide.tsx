import { type CSSProperties, type KeyboardEvent, type PointerEvent, useEffect, useRef, useState } from 'react'
import { Touch, isPalm } from '../../shell/resting'
import { BoatPicture } from './pictures'
import { nearestPlace, takenBy, turned } from './rules'
import { T } from './texts'
import type { SeaRound } from './useRound'

/** Less than this, in squares, is still a tap. */
const TAP = 0.3
/** A finger next to a boat means this boat. */
const REACH = 1.05
const ARROWS: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

interface Drag {
  /** The finger that holds the boat. Others that touch the sea meanwhile change nothing, unless it only rests. */
  touch: Touch
  index: number
  /** From the first square of the boat to the finger, in squares. */
  grip: readonly [number, number]
  from: readonly [number, number]
  /** Where the first square of the boat is now, not rounded. */
  x: number
  y: number
  moved: boolean
}

/** The own sea before the game: every boat can be dragged and turned, and always lies in an allowed place. */
export function HideBoats({ round }: { round: SeaRound }) {
  const { size, boats } = round
  const grid = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  /** A boat without room to turn shakes its head and shows where the others are. */
  const [stuck, setStuck] = useState<{ index: number; times: number } | null>(null)
  useEffect(() => {
    if (!stuck) return
    const timer = setTimeout(() => setStuck(null), 1100)
    return () => clearTimeout(timer)
  }, [stuck])

  const squareAt = (event: PointerEvent) => {
    const box = grid.current!.getBoundingClientRect()
    return [((event.clientX - box.left) / box.width) * size - 0.5, ((event.clientY - box.top) / box.height) * size - 0.5] as const
  }
  const put = (index: number, boat: (typeof boats)[number]) => round.setBoats(boats.map((b, i) => (i === index ? boat : b)))
  const turn = (index: number) => {
    const boat = turned(size, boats, index)
    if (boat === boats[index]) setStuck((s) => ({ index, times: (s?.times ?? 0) + 1 }))
    else put(index, boat)
  }

  const down = (event: PointerEvent) => {
    if ((drag && !drag.touch.givesWay(event)) || event.button !== 0 || isPalm(event) || round.tooSoon()) return
    const [x, y] = squareAt(event)
    const far = boats.map(({ at, length, down }) => {
      const [left, top] = [at % size, Math.floor(at / size)]
      return Math.hypot(x - Math.min(Math.max(x, left), left + (down ? 0 : length - 1)), y - Math.min(Math.max(y, top), top + (down ? length - 1 : 0)))
    })
    const index = far.indexOf(Math.min(...far))
    if (far[index]! > REACH || (target && index === drag!.index)) return
    if (target) put(drag!.index, target)
    const { at } = boats[index]!
    grid.current!.setPointerCapture(event.pointerId)
    setStuck(null)
    setDrag({ touch: new Touch(event), index, grip: [x - (at % size), y - Math.floor(at / size)], from: [x, y], x: at % size, y: Math.floor(at / size), moved: false })
  }
  const move = (event: PointerEvent) => {
    if (drag?.touch.id !== event.pointerId) return
    drag.touch.moves(event)
    const [x, y] = squareAt(event)
    const moved = drag.moved || Math.hypot(x - drag.from[0], y - drag.from[1]) > TAP
    if (!moved) return
    const { length, down } = boats[drag.index]!
    const within = (v: number, most: number) => Math.min(Math.max(v, -0.4), most + 0.4)
    setDrag({ ...drag, moved, x: within(x - drag.grip[0], size - (down ? 1 : length)), y: within(y - drag.grip[1], size - (down ? length : 1)) })
  }
  const target = drag?.moved ? nearestPlace(size, boats, drag.index, drag.x, drag.y) : null
  const up = (event: PointerEvent) => {
    if (drag?.touch.id !== event.pointerId) return
    if (target) put(drag.index, target)
    else if (!drag.touch.hasRested(event)) turn(drag.index)
    setDrag(null)
  }
  const keys = (index: number) => (event: KeyboardEvent) => {
    const step = ARROWS[event.key]
    if (!step) return
    event.preventDefault()
    const { at } = boats[index]!
    const next = nearestPlace(size, boats, index, (at % size) + step[0], Math.floor(at / size) + step[1])
    if (next.at !== at) put(index, next)
  }

  const busy = target ? drag!.index : stuck?.index
  const taken = busy === undefined ? null : takenBy(size, boats.filter((_, i) => i !== busy))
  return (
    <div className="sb-grid sb-hide" ref={grid} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(event) => drag?.touch.id === event.pointerId && setDrag(null)}>
      {Array.from({ length: size * size }, (_, cell) => (
        <i key={cell} className="sb-cell" data-taken={taken?.has(cell) || undefined} />
      ))}
      {target && <i className="sb-target" style={{ '--x': target.at % size, '--y': Math.floor(target.at / size), '--w': target.down ? 1 : target.length, '--h': target.down ? target.length : 1 }} />}
      {boats.map((boat, index) => {
        const held = drag?.index === index && drag.moved
        const place: CSSProperties = { '--x': held ? drag.x : boat.at % size, '--y': held ? drag.y : Math.floor(boat.at / size) }
        return (
          <button
            type="button"
            key={index}
            className="sb-boat"
            data-held={held || undefined}
            data-down={boat.down || undefined}
            style={place}
            aria-label={T.boat(boat.length, boat.down, T.square((boat.at % size) + 1, Math.floor(boat.at / size) + 1))}
            onKeyDown={keys(index)}
            // A finger or a mouse is served above; this is Enter.
            onClick={(event) => event.detail === 0 && turn(index)}
          >
            <span key={stuck?.index === index ? stuck.times : 0} className={stuck?.index === index ? 'sb-stuck' : ''}>
              <BoatPicture boat={boat} />
            </span>
          </button>
        )
      })}
    </div>
  )
}
