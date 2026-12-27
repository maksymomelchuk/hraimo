import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { AgainIcon, BackIcon, Icon } from '../../shell/icons'
import { type BoardProps, type ScoreProps, defineGame } from '../game'
import candy from '../pairs/img/candy.webp'
import fish from '../pairs/img/fish.webp'
import heart from '../pairs/img/heart.webp'
import moon from '../pairs/img/moon.webp'
import star from '../pairs/img/star.webp'
import ring from '../tic-tac-toe/img/o.webp'
import bear from './img/bear.webp'
import behind from './img/behind.webp'
import behind5 from './img/behind-5.webp'
import behind6 from './img/behind-6.webp'
import behind7 from './img/behind-7.webp'
import glass from './img/glass.webp'
import glass5 from './img/glass-5.webp'
import glass6 from './img/glass-6.webp'
import glass7 from './img/glass-7.webp'
import grapes from './img/grapes.webp'
import mitten from './img/mitten.webp'
import mushroom from './img/mushroom.webp'
import orange from './img/orange.webp'
import petit from './img/petit.webp'
import lidPicture from './img/lid.webp'
import { prepare } from './ahead.ts'
import './jars.css'
import { WAVE } from './endless.ts'
import { LISTED } from './levels.ts'
import { reached } from './progress.ts'
import { type Jars, ROOM, canMove, goAlong, groupOf, isDone, onlyFor } from './rules.ts'
import { T } from './texts'
import { type JarsRound, LANDS_MS, NEXT_MS, lidMs, useRound } from './useRound'

/** In the order of T.sweets. */
const SWEETS = [heart, star, ring, bear, petit, moon, fish, candy, mitten, mushroom, orange, grapes]
/** By how many sweets fit in. */
const GLASS: Record<number, { behind: string; glass: string }> = { 4: { behind, glass }, 5: { behind: behind5, glass: glass5 }, 6: { behind: behind6, glass: glass6 }, 7: { behind: behind7, glass: glass7 } }
const roomIn = (jars: Jars) => jars.flat()[0]!.of

/** Upright the jars stand on two shelves, on wide screens on one; the style sheet takes the numbers it needs. */
const shelfOf = (jars: Jars) => ({ '--per': Math.ceil(jars.length / 2), '--all': jars.length, '--more': roomIn(jars) - ROOM })
function placeOf(jar: number, count: number) {
  const above = Math.ceil(count / 2)
  const line = jar < above ? 0 : 1
  const here = line ? count - above : above
  return { '--line': line, '--at': jar - line * above - (here - 1) / 2, '--at-wide': jar - (count - 1) / 2 }
}

const HintIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8.6 15.4a6.2 6.2 0 1 1 6.8 0c-.6.5-.9 1-.9 1.8h-5c0-.8-.3-1.3-.9-1.8z" fill="#ffd458" />
    <path d="M10 20.6h4" />
  </svg>
)
const UndoIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M8.5 4.5 4 9l4.5 4.5M4.5 9H14a5.5 5.5 0 0 1 0 11h-3.5" />
  </svg>
)

const FarIcon = () => (
  <Icon>
    <path d="m11.5 5-7 7 7 7M19.5 5l-7 7 7 7" />
  </Icon>
)
const EndIcon = () => (
  <Icon>
    <path d="m18 5-7 7 7 7M5.5 5v14" />
  </Icon>
)

/** One wave at a time, each level a little jar: with its lid on it is solved. */
const PER_PAGE = WAVE
/** So many pages at once, for whoever has got further than that. */
const FAR = 10
const pageOf = (level: number) => Math.floor((level - 1) / PER_PAGE)
const LevelChoice = ({ value, choose }: { value: number; choose: (level: number) => void }) => {
  const [page, setPage] = useState(pageOf(value))
  // It stays on the screen while a level is played, and that may lead to the next page.
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setPage(pageOf(value))
  }
  useEffect(() => prepare(value), [value])
  const newest = pageOf(reached())
  const far = newest >= FAR
  // There is always something still to come.
  const last = pageOf(Math.max(reached(), LISTED)) + 1
  const levels = Array.from({ length: PER_PAGE }, (_, i) => page * PER_PAGE + i + 1)
  return (
    <div className="j-levels" role="group" aria-label={T.levels}>
      <button type="button" className="j-turn" aria-label={T.earlier} disabled={!page} onClick={() => setPage(page - 1)}>
        <BackIcon />
      </button>
      {far && (
        <button type="button" className="j-turn j-far" aria-label={T.farBack(FAR * PER_PAGE)} disabled={!page} onClick={() => setPage(Math.max(page - FAR, 0))}>
          <FarIcon />
        </button>
      )}
      {levels.map((n) => {
        const locked = n > reached()
        const solved = n < reached()
        return (
          <button
            type="button"
            key={n}
            className="j-level"
            disabled={locked}
            data-solved={solved || undefined}
            aria-pressed={n === value}
            aria-label={[T.level(n), locked ? T.locked : solved && T.solved].filter(Boolean).join(', ')}
            onClick={() => choose(n)}
          >
            <span style={{ '--digits': `${n}`.length }}>{n}</span>
          </button>
        )
      })}
      <button type="button" className="j-turn" data-later aria-label={T.later} disabled={page >= last} onClick={() => setPage(page + 1)}>
        <BackIcon />
      </button>
      {far && (
        <button type="button" className="j-turn j-far" data-later aria-label={T.newest} disabled={page === newest && value === reached()} onClick={() => (setPage(newest), choose(reached()))}>
          <EndIcon />
        </button>
      )}
    </div>
  )
}

/** The shelves stay from level to level, the jars on them are new. */
const Shelves = ({ round, ended }: ScoreProps<JarsRound>) => (
  <>
    <div className="j-room j-shelves" style={shelfOf(round.jars)} aria-hidden>
      <i style={{ '--line': 0 }} />
      <i style={{ '--line': 1 }} />
    </div>
    <p className={ended ? 'o-score j-sign' : 'j-sign'}>{T.level(round.level)}</p>
  </>
)

type Spot = { x: number; y: number; jar: number; up: boolean; slot: number }

/**
 * Sweets fly, one behind the other: out of the neck, over to the other jar and down into it. Everything lies where it
 * belongs at once, and only looks as if it was still on its way, so quick fingers never wait.
 */
function useFlights({ jars, lifted, event, hint }: JarsRound) {
  const board = useRef<HTMLDivElement>(null)
  const before = useRef(new Map<string, Spot>())
  /** Changes when everything has moved to another place, for example on a tablet that was turned. */
  const [size, setSize] = useState('')
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

  const look = () => {
    const now = new Map<string, Spot>()
    const sweets = [...board.current!.querySelectorAll<HTMLElement>('[data-sweet]')]
    for (const el of sweets) {
      now.set(el.dataset.sweet!, { x: el.offsetLeft, y: el.offsetTop, jar: Number(el.dataset.in), up: el.dataset.up !== undefined, slot: Number(el.dataset.slot) })
    }
    return { now, sweets }
  }

  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => {
      before.current = look().now
      // At once, or the hint would go on for a while from where its jar was.
      flushSync(() => setSize(`${board.current!.clientWidth} ${board.current!.clientHeight}`))
    })
    observer.observe(board.current!)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    const { now, sweets } = look()
    const mouth = (jar: number) => board.current!.querySelector<HTMLElement>(`[data-mouth="${jar}"]`)!.offsetTop
    const old = before.current
    before.current = now
    if (calm()) return
    /** From each jar the highest one goes first. */
    const placeInRow = (id: string, { jar, slot }: Spot) => [...old].filter(([other, s]) => other !== id && s.jar === jar && s.slot > slot && now.get(other)!.jar !== jar).length
    for (const el of sweets) {
      const was = old.get(el.dataset.sweet!)
      const to = now.get(el.dataset.sweet!)!
      if (!was || (was.jar === to.jar && was.up === to.up && was.slot === to.slot)) continue
      // Quick fingers catch it on its way: it goes on from where it is seen.
      const { m41, m42 } = new DOMMatrix(getComputedStyle(el).transform)
      const from = { ...was, x: was.x + m41, y: was.y + m42 }
      el.getAnimations().forEach((a) => a.cancel())
      const { jar } = to
      const at = (x: number, y: number, more = '') => `translate(${x - to.x}px, ${y - to.y}px) ${more}`
      const flat = 'scale(1.1, 0.88)'
      if (jar === from.jar) {
        // Up out of the jar, or back into it.
        const { up } = to
        el.animate(
          up
            ? [{ transform: at(from.x, from.y) }, { transform: at(to.x, to.y - el.offsetHeight * 0.14, 'scale(0.96, 1.06)'), offset: 0.6 }, { transform: 'none' }]
            : [{ transform: at(from.x, from.y), easing: 'ease-in' }, { transform: 'none', offset: 0.5 }, { transform: flat, offset: 0.7 }, { transform: 'none' }],
          { duration: up ? 230 : 260, easing: 'ease-out' },
        )
        continue
      }
      const atMouth = from.up && from.y <= mouth(from.jar) + 1
      const delay = placeInRow(el.dataset.sweet!, from) * NEXT_MS
      const over = mouth(jar)
      const high = Math.min(over, mouth(from.jar)) - (Math.abs(over - mouth(from.jar)) < 2 ? el.offsetHeight * 0.3 : 0)
      const total = LANDS_MS / 0.7
      el.animate(
        [
          { transform: at(from.x, from.y), zIndex: atMouth ? 6 : 2, easing: 'ease-out' },
          ...(atMouth ? [] : [{ transform: at(from.x, mouth(from.jar)), zIndex: 6, offset: 0.2 }]),
          { transform: at((from.x + to.x) / 2, high, 'rotate(6deg)'), zIndex: 6, offset: atMouth ? 0.2 : 0.33, easing: 'ease-in-out' },
          { transform: at(to.x, over), zIndex: 6, offset: 0.43 },
          { transform: at(to.x, over), zIndex: 2, offset: 0.431, easing: 'cubic-bezier(0.5, 0, 0.9, 0.6)' },
          { transform: 'none', offset: 0.7 },
          { transform: flat, offset: 0.8 },
          { transform: 'scale(0.98, 1.03)', offset: 0.91 },
          { transform: 'none' },
        ],
        { duration: total, delay, fill: 'backwards' },
      )
      // The jar feels the weight.
      for (const part of board.current!.querySelectorAll(`[data-part="${jar}"]`))
        part.animate([{ transform: 'none' }, { transform: 'scale(1.015, 0.985)' }, { transform: 'none' }], { duration: 170, delay: delay + LANDS_MS - 10 })
    }
  }, [jars, lifted])

  // "Not here": the whole jar shakes its head.
  useLayoutEffect(() => {
    if (event.what !== 'no' || calm()) return
    const shake = [0, -1, 1, -0.7, 0.5, 0].map((x) => ({ transform: `translateX(${x * 5}%)` }))
    for (const part of board.current!.querySelectorAll(`[data-part="${event.jar}"], [data-in="${event.jar}"]:not([data-up]) > img`)) {
      const wide = part.matches('img[data-part]') ? 0.33 : 1.3
      part.animate(shake.map((k) => ({ transform: k.transform.replace(/-?[\d.]+(?=%)/, (n) => `${Number(n) * wide}`) })), { duration: 360 })
    }
  }, [event])

  // The hint shows the move again and again until somebody does something.
  useLayoutEffect(() => {
    const ghosts = [...board.current!.querySelectorAll<HTMLElement>('.j-ghost')]
    if (!hint || calm()) return
    const [a, b] = [hint.from, hint.to].map((jar) => board.current!.querySelector<HTMLElement>(`[data-mouth="${jar}"]`)!)
    const flights = ghosts.map((ghost, i) => {
      const at = (x: number, y: number) => `translate(${x - ghost.offsetLeft}px, ${y - ghost.offsetTop}px)`
      return ghost.animate(
        [
          { transform: at(a!.offsetLeft, a!.offsetTop), opacity: 0 },
          { transform: at(a!.offsetLeft, a!.offsetTop), opacity: 0.85, offset: 0.15, easing: 'ease-in-out' },
          { transform: at(b!.offsetLeft, b!.offsetTop), opacity: 0.85, offset: 0.5, easing: 'ease-in' },
          { transform: 'none', opacity: 0.85, offset: 0.68 },
          { transform: 'none', opacity: 0.85, offset: 0.86 },
          { transform: 'none', opacity: 0 },
        ],
        { duration: 1900, delay: i * NEXT_MS, fill: 'backwards', iterations: Infinity },
      )
    })
    return () => flights.forEach((flight) => flight.cancel())
  }, [hint, size])
  return board
}

const Board = ({ round, frame }: BoardProps<JarsRound>) => {
  const { jars, lifted, hint, advice, event, canUndo, tapJar, undo, restart, askHint } = round
  const pictures = GLASS[roomIn(jars)]!
  const places = jars.map((_, i) => placeOf(i, jars.length))
  const sweets = jars.flatMap((jar, i) => jar.map((sweet, slot) => ({ ...sweet, jar: i, slot, below: jar.length - 1 - slot, inGroup: slot >= jar.length - groupOf(jar) }))).sort((a, b) => a.id - b.id)
  const ghosts = hint ? jars[hint.from]!.slice(-goAlong(jars, hint)) : []
  // Kept for each jar: somebody may go on elsewhere before the lid has come down.
  const lids = useRef<Record<number, number>>({})
  if (event.what === 'done') lids.current[event.jar] = lidMs(event.count)
  const lidAfter = (jar: number) => ({ '--after': `${lids.current[jar] ?? 0}ms` })
  const feels = event.what === 'no' || advice ? 'puzzled' : event.what === 'done' ? 'glad' : undefined
  const words = (i: number) => {
    const jar = jars[i]!
    const inside = [...jar].reverse().map((s) => T.sweets[s.kind])
    const only = onlyFor(jars, i)
    return [T.jar(i + 1), only !== undefined && T.onlyFor(T.sweets[only]!), !jar.length ? T.empty : isDone(jar) ? `${T.closed}: ${inside[0]}` : T.fromTop(inside.join(', ')), lifted === i && T.up(groupOf(jar))].filter(Boolean).join(', ')
  }

  // Most of the buttons go away then. While rendering, because afterwards the focus is already lost.
  const back = useRef<HTMLButtonElement>(null)
  const helped = useRef(false)
  helped.current = !!document.activeElement?.closest('.j-tools')
  useLayoutEffect(() => {
    if (advice && helped.current) back.current!.focus({ preventScroll: true })
  }, [advice])

  return (
    <div {...frame} ref={useFlights(round)} className="j-board" data-feels={feels}>
      <div className="j-room j-jars" style={shelfOf(jars)}>
        {jars.map((_, i) => (
          <span key={i} className="j-jar" style={places[i]} data-light={(lifted !== null && canMove(jars, { from: lifted, to: i })) || hint?.to === i || undefined}>
            <img src={pictures.behind} alt="" data-part={i} draggable={false} />
          </span>
        ))}
        {jars.map((_, i) => {
          const only = onlyFor(jars, i)
          return (
            only !== undefined && (
              <span key={i} className="j-tag" style={places[i]} data-part={i}>
                <img src={SWEETS[only]} alt="" draggable={false} />
              </span>
            )
          )
        })}
        {jars.map((_, i) => (
          <i key={i} className="j-mouth" style={places[i]} data-mouth={i} />
        ))}
        {sweets.map(({ id, kind, jar, slot, below, inGroup }) => (
          <span
            key={id}
            className="j-sweet"
            data-sweet={id}
            data-in={jar}
            data-slot={slot}
            data-up={lifted === jar && inGroup ? below : undefined}
            data-next={(hint?.from === jar && inGroup) || undefined}
            data-done={isDone(jars[jar]!) || undefined}
            style={{ ...places[jar], ...lidAfter(jar), '--slot': slot, '--below': below, '--tilt': `${((id * 7) % 5) * 4 - 8}deg` }}
          >
            <img src={SWEETS[kind]} alt="" draggable={false} />
          </span>
        ))}
        {ghosts.map(({ id, kind }, i) => (
          <span key={`ghost ${id}`} className="j-sweet j-ghost" data-to={hint!.to} style={{ ...places[hint!.to], '--slot': jars[hint!.to]!.length + i, '--tilt': '0deg' }}>
            <img src={SWEETS[kind]} alt="" />
          </span>
        ))}
        {jars.map((jar, i) => (
          <button type="button" key={i} className="j-jar j-front" style={places[i]} data-jar={i} data-kinds={jar.map((s) => s.kind.toString(36)).join('')} data-only={onlyFor(jars, i)?.toString(36)} data-done={isDone(jar) || undefined} data-lifted={lifted === i || undefined} aria-label={words(i)} onClick={() => tapJar(i)}>
            <img src={pictures.glass} alt="" data-part={i} draggable={false} />
            {isDone(jar) && <img className="j-lid" src={lidPicture} alt="" style={lidAfter(i)} draggable={false} />}
          </button>
        ))}
      </div>

      <div className="j-tools" role="group" aria-label={T.tools} data-advice={advice ?? undefined}>
        {advice && <p>{T[advice]}</p>}
        <button type="button" className="j-back" ref={back} onClick={undo} aria-disabled={!canUndo || undefined}>
          <UndoIcon />
          <span>{T.back}</span>
        </button>
        {!advice && (
          <>
            <button type="button" className="o-knob" onClick={restart} aria-label={T.restart} aria-disabled={!round.touched || undefined}>
              <AgainIcon />
            </button>
            <button type="button" className="o-knob" onClick={askHint} aria-label={T.hint}>
              <HintIcon />
            </button>
          </>
        )}
      </div>
    </div>
  )
}

export default defineGame<JarsRound, number>({
  modes: ['one'],
  scoreIsNothingToLose: true,
  useRound,
  Board,
  Score: Shelves,
  setting: {
    /** Whoever opens the app again goes on where it was left. */
    get first() {
      return reached()
    },
    Choice: LevelChoice,
  },
  endShowsMs: 1300,
  pictures: [...Object.values(GLASS).flatMap((g) => [g.behind, g.glass]), lidPicture, ...SWEETS],
})
