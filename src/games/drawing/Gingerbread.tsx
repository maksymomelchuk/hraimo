import { useEffect, useLayoutEffect, useRef } from 'react'
import { type Drawing, Hand } from './drawing'
import { type Colour, FIELD, Icing, Nozzle, squeeze } from './icing'
import type { Picture } from './pictures'
import { lengthOf, strokesOf } from './strokes'
import { T } from './texts'

/** More pixels than this would cost an old phone time and show nothing new: icing is soft. */
const PIXELS = { perPoint: 2, atMost: 1200 }
/** A finger touches with less than this; the palm of a hand with more. */
const PALM_PX = 75
/** The second tap of a double tap comes within this time and this near. */
const DOUBLE = { ms: 500, px: 60 }
/** From here on it is a line and not a tap. */
const LINE_PX = 8

/** The robot's hand: so far in a second, on a field of 100, and a rest between two lines. */
const ROBOT = { speed: 50, rest: 0.24, starts: 0.7 }
/** Once it is guessed the robot finishes quickly, so that everybody sees the whole picture. */
const HURRY = 10

export interface Tool {
  colour: Colour
  r: number
}

interface Props {
  drawing: Drawing
  /** The bag in the hand; null when nobody may draw. */
  tool: Tool | null
  onDraw?: () => void
  /** On its way to the stand its size changes in every moment, and nothing has to be drawn anew. */
  finished: boolean
  robot?: { picture: Picture; paused: boolean; hurry: boolean; drawn: (part: number) => void }
  bags: Record<Colour, string>
  gingerbread: string
}

export function Gingerbread({ drawing, tool, onDraw, finished, robot, bags, gingerbread }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const bag = useRef<HTMLImageElement>(null)
  const now = useRef({ tool, onDraw, robot, finished })
  now.current = { tool, onDraw, robot, finished }
  /** The last tap on a button, and the one that has put the bag into the hand. */
  const tapped = useRef({ at: -Infinity, x: 0, y: 0 })
  const opened = useRef(tapped.current)

  useLayoutEffect(() => {
    const el = canvas.current!
    const context = el.getContext('2d')!
    const paint = (icing: Icing, box: [number, number, number, number]) => context.putImageData(new ImageData(icing.pixels, icing.side), 0, 0, ...box)
    drawing.show = () => {
      const { icing } = drawing
      const box = icing?.changed()
      if (icing && box) paint(icing, box)
    }
    // Only an empty gingerbread follows the size of the screen. Later the browser makes the picture larger or smaller: to
    // press out hundreds of lines again would stop an old phone for seconds.
    const fit = () => {
      const side = Math.min(PIXELS.atMost, Math.round(el.clientWidth * Math.min(PIXELS.perPoint, devicePixelRatio * 1.25)))
      if (!side || side === drawing.icing?.side || drawing.icing?.isUntouched === false || now.current.finished) return
      drawing.icing = new Icing(side)
      el.width = el.height = side
    }
    fit()
    const watch = new ResizeObserver(fit)
    watch.observe(el)
    const awayOrBack = () => {
      const { icing } = drawing
      if (document.hidden) drawing.rest()
      // Meanwhile the phone may have thrown away what the canvas shows.
      else if (icing) paint(icing, [0, 0, icing.side, icing.side])
    }
    document.addEventListener('visibilitychange', awayOrBack)
    return () => {
      watch.disconnect()
      document.removeEventListener('visibilitychange', awayOrBack)
    }
  }, [drawing])

  useEffect(() => {
    const el = canvas.current!
    let hand: Hand | null = null
    let finger = -1
    /** Perhaps only the second tap on the button that was here. */
    let doubtful: PointerEvent | null = null
    const place = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      return [((e.clientX - r.left) / r.width) * FIELD, ((e.clientY - r.top) / r.height) * FIELD, e.timeStamp] as const
    }
    const up = () => {
      doubtful = null
      if (!hand) return
      hand.up()
      hand = null
      finger = -1
      drawing.changed()
    }
    drawing.rest = up
    const begin = (e: PointerEvent) => {
      const { tool, onDraw } = now.current
      if (!tool || !drawing.icing) return
      hand = new Hand(drawing.icing, tool.colour, tool.r, ...place(e))
      drawing.show()
      onDraw?.()
    }
    const onDown = (e: PointerEvent) => {
      // No other finger is there, so the phone has kept to itself how the last line ended.
      if (e.isPrimary) up()
      // The first finger draws. A second one, or the palm, changes nothing.
      if (!now.current.tool || hand || doubtful || e.button > 0 || Math.max(e.width, e.height) > PALM_PX) return
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        // The finger is gone already: it leaves a drop.
      }
      finger = e.pointerId
      const { at, x, y } = opened.current
      if (e.timeStamp - at < DOUBLE.ms && Math.hypot(e.clientX - x, e.clientY - y) < DOUBLE.px) {
        opened.current = { at: e.timeStamp, x, y }
        doubtful = e
      } else begin(e)
    }
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== finger) return
      if (doubtful && Math.hypot(e.clientX - doubtful.clientX, e.clientY - doubtful.clientY) > LINE_PX) {
        begin(doubtful)
        doubtful = null
      }
      if (!hand) return
      const all = e.getCoalescedEvents?.() ?? []
      for (const one of all.length ? all : [e]) hand.to(...place(one))
      drawing.show()
    }
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== finger) return
      if (e.type === 'pointerup') hand?.to(...place(e), 0.1)
      up()
    }
    const onClick = (e: MouseEvent) => void (tapped.current = { at: e.timeStamp, x: e.clientX, y: e.clientY })
    // Safari goes back a page when a finger comes from the edge, unless its touch is refused.
    const refuse = (e: Event) => {
      if (e.cancelable && !(e.target as Element).closest?.('button')) e.preventDefault()
    }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.addEventListener(end, onUp)
    for (const touch of ['touchstart', 'touchmove'] as const) document.addEventListener(touch, refuse, { passive: false })
    el.addEventListener('contextmenu', refuse)
    window.addEventListener('click', onClick, true)
    return () => {
      up()
      drawing.rest = () => {}
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) el.removeEventListener(end, onUp)
      for (const touch of ['touchstart', 'touchmove'] as const) document.removeEventListener(touch, refuse)
      el.removeEventListener('contextmenu', refuse)
      window.removeEventListener('click', onClick, true)
    }
  }, [drawing])

  // Time is up, or the question before leaving is open.
  const draws = !!tool
  useEffect(() => {
    if (draws) opened.current = tapped.current
    else drawing.rest()
  }, [draws, drawing])

  const picture = robot?.picture
  useEffect(() => {
    if (!picture) return
    const strokes = strokesOf(picture.strokes)
    const all = strokes.reduce((sum, s) => sum + lengthOf(s), 0)
    let [line, point, done, wait] = [0, 0, 0, ROBOT.starts]
    let nozzle: Nozzle | null = null
    let last = performance.now()
    let [x, y] = [70, 20]

    let frame = requestAnimationFrame(function step(time) {
      const { robot } = now.current
      const seconds = Math.min(0.1, Math.max(0, time - last) / 1000)
      last = time
      if (line >= strokes.length) return
      frame = requestAnimationFrame(step)
      if (!robot || robot.paused || !drawing.icing) return
      let rest = seconds * (robot.hurry ? HURRY : 1)
      while (rest > 0 && line < strokes.length) {
        const { colour, points } = strokes[line]!
        if (!nozzle) {
          // To the beginning of the next line, the bag in the air.
          const [ax, ay] = [points[0]!, points[1]!]
          if (wait > rest) {
            const k = rest / wait
            ;[x, y] = [x + (ax - x) * k, y + (ay - y) * k]
            wait -= rest
            break
          }
          rest -= wait
          ;[x, y] = [ax, ay]
          nozzle = new Nozzle(drawing.icing)
          nozzle.down(colour, x, y, points[2]!)
          point = 0
          continue
        }
        if ((point + 1) * 3 >= points.length) {
          nozzle.up()
          nozzle = null
          line++
          wait = ROBOT.rest
          continue
        }
        const i = (point + 1) * 3
        const [nx, ny] = [points[i]!, points[i + 1]!]
        const way = Math.hypot(nx - x, ny - y)
        const can = rest * ROBOT.speed
        const from = Math.hypot(nx - points[i - 3]!, ny - points[i - 2]!)
        if (from > 6 && way > can) {
          // A long straight line grows evenly and not in jumps.
          ;[x, y] = [x + ((nx - x) * can) / way, y + ((ny - y) * can) / way]
          nozzle.to(x, y, points[i + 2]!)
          break
        }
        nozzle.to(nx, ny, points[i + 2]!)
        ;[x, y] = [nx, ny]
        point++
        done += from
        rest -= way / ROBOT.speed
      }
      drawing.show()
      const el = bag.current!
      el.style.left = `${x}%`
      el.style.top = `${y}%`
      const next = strokes[line]
      if (next && el.dataset.colour !== next.colour) {
        el.dataset.colour = next.colour
        el.src = bags[next.colour]
      }
      el.toggleAttribute('data-lifted', !nozzle)
      el.toggleAttribute('data-done', line >= strokes.length)
      robot.drawn(line >= strokes.length ? 1 : Math.min(0.99, done / all))
    })
    return () => cancelAnimationFrame(frame)
  }, [picture, drawing, bags])

  return (
    <div className="d-gingerbread">
      <img src={gingerbread} alt="" draggable={false} />
      <div className="d-field">
        <canvas ref={canvas} role="img" aria-label={T.gingerbread} data-draws={draws || undefined} data-knows-double-taps />
        {robot && <img ref={bag} className="d-hand" src={bags.white} alt="" draggable={false} data-lifted />}
      </div>
    </div>
  )
}

/** A small finished picture on a word or an answer. */
export function Small({ picture, side = 240 }: { picture: Picture; side?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const icing = new Icing(side)
    for (const stroke of strokesOf(picture.strokes)) squeeze(icing, stroke, 1.25)
    canvas.current!.getContext('2d')!.putImageData(new ImageData(icing.pixels, side, side), 0, 0)
  }, [picture, side])
  return <canvas ref={canvas} className="d-small" width={side} height={side} aria-hidden />
}
