import { type CSSProperties, type MouseEvent, type PointerEvent as Pointer, useEffect, useLayoutEffect, useRef } from 'react'
import { Hero } from '../../kitchen/Hero'
import { StarIcon } from '../../shell/icons'
import type { Mark } from '../../shell/types'
import { T as APP, heroName } from '../../texts'
import { type BoardProps, type ScoreProps, defineGame } from '../game'
import { COUNTS, type Count, type Lying } from './deal'
import creamPicture from './img/cream.webp'
import lidPicture from './img/lid.webp'
import platePicture from './img/plate.webp'
import { GOAL } from './rules'
import './same.css'
import { SWEETS } from './sweets'
import { T } from './texts'
import { Fingers, under } from './touches'
import { type SameRound, useRound } from './useRound'

const MARKS = ['X', 'O'] as const
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** How many sweets lie on a plate: a little plate shows it to those who do not read numbers yet. */
const CountChoice = ({ value, choose }: { value: Count; choose: (count: Count) => void }) => (
  <div className="o-modes m-counts" role="group" aria-label={T.counts}>
    {COUNTS.map((count) => (
      <button type="button" key={count} aria-pressed={value === count} aria-label={T.count(count)} onClick={() => choose(count)}>
        <span aria-hidden>
          {range(count).map((i) => {
            // One or two in the middle, the others round them.
            const inside = count > 8 ? 3 : count > 6 ? 2 : 1
            const ring = i < inside ? inside : count - inside
            const angle = ((i < inside ? i : i - inside) / ring) * 2 * Math.PI
            const far = i < inside ? (inside > 1 ? 13 : 0) : 32
            return <i key={i} style={{ left: `${50 + Math.sin(angle) * far}%`, top: `${50 - Math.cos(angle) * far}%` }} />
          })}
        </span>
        {count}
      </button>
    ))}
  </div>
)

/** During the game a sign beside each hero, turned to whoever sits there. Its seven dots say how many sweets it takes. */
const Score = ({ round, heroes, score, mood, ended }: ScoreProps<SameRound>) => (
  <div className={ended ? 'o-score m-score' : 'm-signs'} role="group" aria-label={APP.score}>
    {MARKS.map((mark) => (
      <span key={mark} data-mark={mark} data-on={(ended ? mood(mark) === 'win' : round.phase === 'found' && round.finders.includes(mark)) || undefined}>
        {ended && <Hero hero={heroes[mark]} mood="turn" />}
        <i className="spoken">{T.points(heroName(heroes[mark]), round.points[mark], score[mark])}</i>
        <b key={round.points[mark]} aria-hidden>
          {round.points[mark]}
        </b>
        {score.X + score.O > 0 && (
          <small aria-hidden>
            <StarIcon />
            {score[mark]}
          </small>
        )}
        {!ended && (
          <em aria-hidden>
            {range(GOAL).map((i) => (
              <i key={i} data-on={i < round.points[mark] || undefined} />
            ))}
          </em>
        )}
      </span>
    ))}
  </div>
)

/** The drawing fills its circle, however it lies in the picture. */
const Drawing = ({ kind, turn }: { kind: number; turn: number }) => {
  const { picture, circle } = SWEETS[kind]!
  const [x, y, r] = circle
  const style = { width: `${50 / r}%`, left: `${50 - (50 * x) / r}%`, top: `${50 - (50 * y) / r}%`, transformOrigin: `${x * 100}% ${y * 100}%`, '--turn': `${turn}deg` } as CSSProperties
  return <img src={picture} alt="" draggable={false} decoding="sync" style={style} />
}
const placeOf = ({ x, y, r }: Lying) => ({ '--x': x, '--y': y, '--r': r }) as CSSProperties

const Magnifier = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <path d="M78 78 96 96" stroke="#7d2a10" strokeWidth="11" strokeLinecap="round" />
    <circle cx="50" cy="50" r="42" fill="rgb(255 255 255 / 0.22)" stroke="#fff3e2" strokeWidth="10" />
    <circle cx="50" cy="50" r="42" fill="none" stroke="#ffa93a" strokeWidth="6" />
  </svg>
)

/** Everything that touches the plates. */
function useTouches({ phase, number, deal, cream, mayTouch, find, miss }: SameRound, robots: boolean) {
  const board = useRef<HTMLDivElement>(null)
  const fingers = useRef<Record<Mark, Fingers>>({ X: new Fingers(), O: new Fingers() })
  const plateOf = (mark: Mark) => board.current!.querySelector(`[data-plate="${mark}"]`)!
  useEffect(() => MARKS.forEach((mark) => fingers.current[mark].clear()), [phase, number])

  /** Two people are compared by the clock of the events. The robot has the clock of the page, and the other one may go wrong while a phone sleeps. */
  const timeOf = (e: { timeStamp: number }) => {
    const now = performance.now()
    return robots && Math.abs(now - e.timeStamp) >= 1000 ? now : e.timeStamp
  }
  const nod = (el: Element | null | undefined, frames: Keyframe[], duration: number) => !isStill() && el?.animate(frames, { duration })

  const onPointerDown = (e: Pointer) => {
    if (e.button !== 0) return
    const at = { x: e.clientX, y: e.clientY }
    const mark = MARKS.find((m) => {
      const box = plateOf(m).getBoundingClientRect()
      return Math.hypot(at.x - box.left - box.width / 2, at.y - box.top - box.height / 2) <= box.width / 2
    })
    if (!mark) return
    if (robots && mark === 'O') {
      // "Yours is this one."
      if (phase === 'search') nod(plateOf('X'), [{ scale: 1 }, { scale: 1.03 }, { scale: 1 }], 260)
      return
    }
    if (!mayTouch(mark)) return
    const sweets = [...plateOf(mark).querySelectorAll<HTMLElement>('[data-kind]')]
    const circles = sweets.map((el) => {
      const box = el.getBoundingClientRect()
      return { kind: Number(el.dataset.kind), x: box.left + box.width / 2, y: box.top + box.height / 2, r: box.width / 2 }
    })
    const kind = under(circles, deal.common, at.x, at.y)
    if (kind === null) return
    const verdict = fingers.current[mark].down(e.nativeEvent, kind === deal.common)
    if (verdict === 'right') return find(mark, timeOf(e))
    if (kind !== deal.common) nod(sweets.find((el) => Number(el.dataset.kind) === kind)?.firstElementChild, [0, -9, 8, -5, 0].map((a) => ({ rotate: `${a}deg` })), 260)
    if (verdict === 'wrong') miss(mark)
  }

  // On the window: a finger may be lifted anywhere, also when its sweet has gone.
  const latest = useRef(miss)
  latest.current = miss
  useEffect(() => {
    const onUp = (e: PointerEvent) => MARKS.forEach((mark) => fingers.current[mark].up(e) === 'wrong' && latest.current(mark))
    const onCancel = (e: PointerEvent) => MARKS.forEach((mark) => fingers.current[mark].forget(e))
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
    }
  }, [])

  /** By the keyboard, or by a screen reader. A finger was already heard of when it came down. */
  const press = (e: MouseEvent, mark: Mark, kind: number) => {
    if (e.detail) return
    if (kind === deal.common) find(mark, timeOf(e))
    else miss(mark)
  }

  // With the new plates the buttons are new, and under the cream none can be reached. The keyboard stays on its plate.
  const at = useRef<Mark | null>(null)
  const focused = document.activeElement?.closest<HTMLElement>('[data-plate]')
  if (focused) at.current = focused.dataset.plate as Mark
  useLayoutEffect(() => {
    if (phase !== 'search' || !at.current || cream[at.current]) return
    if (document.activeElement === document.body) plateOf(at.current).querySelector('button')?.focus({ preventScroll: true })
    at.current = null
  }, [phase, cream])

  return { board, onPointerDown, press }
}

const Board = ({ round, table, frame }: BoardProps<SameRound>) => {
  const { phase, deal, number, finders, cream, look, nods } = round
  const robots = table.mode === 'bot'
  const { board, onPointerDown, press } = useTouches(round, robots)
  const seen = deal.plates.O.find((s) => s.kind === look)
  return (
    <div
      {...frame}
      ref={board}
      className="m-board"
      data-knows-double-taps
      data-phase={phase}
      data-glad={(phase === 'found' && finders.join('')) || undefined}
      data-creamed={MARKS.filter((mark) => cream[mark]).join('') || undefined}
      onPointerDown={onPointerDown}
    >
      {MARKS.map((mark) => (
        <div key={mark} className="m-plate" data-plate={mark} data-first={(phase === 'found' && finders.includes(mark)) || undefined} role="group" aria-label={T.plate(heroName(table.heroes[mark]))}>
          <img className="m-dish" src={platePicture} alt="" draggable={false} />
          <div className="m-field" key={number} inert={phase !== 'search' || cream[mark] || (robots && mark === 'O')}>
            {deal.plates[mark].map((lying) => (
              <button
                type="button"
                key={lying.kind}
                className="m-sweet"
                data-kind={lying.kind}
                data-right={(phase === 'found' && lying.kind === deal.common) || undefined}
                data-nods={(nods && lying.kind === deal.common) || undefined}
                style={placeOf(lying)}
                aria-label={SWEETS[lying.kind]!.name}
                onClick={(e) => press(e, mark, lying.kind)}
              >
                <span>
                  <Drawing kind={lying.kind} turn={lying.turn} />
                </span>
              </button>
            ))}
            {mark === 'O' && seen && (
              <span className="m-glass" style={placeOf(seen)} data-found={(look === deal.common) || undefined}>
                <Magnifier />
              </span>
            )}
          </div>
          <img className="m-cream" src={creamPicture} alt="" draggable={false} data-on={cream[mark] || undefined} />
          <img className="m-lid" src={lidPicture} alt="" draggable={false} data-on={phase === 'shut' || phase === 'ready' || undefined} />
        </div>
      ))}
    </div>
  )
}

export default defineGame<SameRound, Count>({
  modes: ['two', 'bot'],
  useRound,
  Board,
  Score,
  setting: { first: 6, Choice: CountChoice },
  endShowsMs: 2600,
  pictures: [platePicture, lidPicture, creamPicture, ...SWEETS.map((s) => s.picture)],
})
