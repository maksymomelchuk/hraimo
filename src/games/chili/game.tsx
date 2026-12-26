import { type CSSProperties, type RefObject, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Hero } from '../../kitchen/Hero'
import { byName } from '../../shell/Sprite'
import { StarIcon } from '../../shell/icons'
import type { HeroId } from '../../shell/types'
import { T as APP, heroName } from '../../texts'
import { type BoardProps, type ScoreProps, defineGame } from '../game'
import './chili.css'
import { CUPCAKES, GOAL, PEPPERS, peppersLeft } from './rules'
import { T } from './texts'
import { type ChiliRound, useRound } from './useRound'

const PICTURES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
const MARKS = ['X', 'O'] as const
const NAMES = ['ginger', 'pampushka', 'croissant', 'cookie', 'waffle']
const nameOf = (hero: HeroId) => (hero === 'bot' ? 'robot' : NAMES[hero]!)
const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const Pic = ({ name, className, style }: { name: string; className?: string; style?: CSSProperties }) => <img className={className} style={style} src={PICTURES[name]} alt="" draggable={false} />

const isStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches
/** From the middle of one thing to the middle of another. */
function way(from: Element, to: Element) {
  const [a, b] = [from.getBoundingClientRect(), to.getBoundingClientRect()]
  return { x: b.left + b.width / 2 - a.left - a.width / 2, y: b.top + b.height / 2 - a.top - a.height / 2, size: b.width / a.width }
}

/** What happens to the hero whose turn it is: the cupcake at the mouth, the crumbs, and the fire. */
function Actor({ round, hero }: { round: ChiliRound; hero: HeroId }) {
  const { moment, turn, bitten, biteMs } = round
  const held = useRef<HTMLSpanElement>(null)
  const biting = moment === 'bite'

  useLayoutEffect(() => {
    const own = held.current
    const cell = own?.closest('.o-root')?.querySelector(`[data-cupcake="${bitten}"]`)
    if (!biting || !own || !cell || isStill()) return
    const { x, y, size } = way(own, cell)
    // The hero may still be growing, so the size of the box on the screen tells how its own pixels are scaled.
    const scale = own.getBoundingClientRect().width / own.offsetWidth
    own.animate(
      [
        { transform: `translate(${x / scale}px, ${y / scale}px) scale(${size * 0.92})`, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
        { transform: `translate(${(x * 0.4) / scale}px, ${(y * 0.4) / scale - own.offsetWidth * 0.5}px) scale(${(size + 1) / 2})`, offset: 0.5, easing: 'cubic-bezier(0.5, 0, 0.6, 1)' },
        { transform: 'none' },
      ],
      { duration: biteMs * 0.4 },
    )
  }, [biting, bitten, biteMs])

  return (
    <span className="c-actor" data-moment={moment} data-name={nameOf(hero)} data-side={turn} style={{ '--bite': `${biteMs}ms` }} aria-hidden>
      {(biting || moment === 'oh') && (
        <span className="c-held" ref={held}>
          <Pic name={biting ? 'cupcake' : 'spicy'} />
        </span>
      )}
      {(moment === 'yum' || moment === 'oh') && (
        <span className="c-crumbs">
          {range(8).map((i) => (
            <i key={i} style={{ '--n': i }} />
          ))}
        </span>
      )}
      <span className="sprite c-hot" data-name={nameOf(hero)}>
        <Pic name={`${nameOf(hero)}-hot`} />
      </span>
      {moment === 'hot' && (
        <>
          <span className="c-fire">
            {range(4).map((i) => (
              <Pic key={i} name="flame" style={{ '--n': i }} />
            ))}
          </span>
          <span className="c-steam">
            {range(6).map((i) => (
              <i key={i} style={{ '--n': i }} />
            ))}
          </span>
        </>
      )}
    </span>
  )
}

/** The jars: what is inside is safe. Ten dots show the way to the end; those of the cherries on the dish only blink. */
const Score = ({ round, heroes, score, mood, ended }: ScoreProps<ChiliRound>) => (
  <div className="o-score c-score" role="group" aria-label={APP.score}>
    {MARKS.map((mark) => {
      const safe = round.jar[mark]
      const mine = round.turn === mark
      return (
        <span key={mark} data-mark={mark} data-on={['turn', 'win'].includes(mood(mark)) || undefined}>
          {ended && <Hero hero={heroes[mark]} mood="turn" />}
          <i className="spoken">{T.jar(heroName(heroes[mark]), safe, score[mark])}</i>
          <i className="c-jar" data-open={(round.moment === 'bank' && mine) || undefined} aria-hidden>
            <Pic name="jar" />
            <Pic name="lid" className="c-lid" />
            <b key={safe}>{safe}</b>
          </i>
          <i className="c-dots" aria-hidden>
            {range(GOAL).map((i) => (
              <i key={i} data-full={i < safe || undefined} data-maybe={(mine && round.moment !== 'hot' && i >= safe && i < safe + round.hands) || undefined} />
            ))}
          </i>
          {score.X + score.O > 0 && (
            <small aria-hidden>
              <StarIcon />
              {score[mark]}
            </small>
          )}
        </span>
      )
    })}
  </div>
)

/** Where the peppers are must stand nowhere in the page: neither in a picture nor in a label or attribute. */
function Tray({ round, hadFocus }: { round: ChiliRound; hadFocus: RefObject<boolean> }) {
  const { eaten, peppers, moment, bitten, aim, tap, tray } = round
  const left = peppersLeft(round)
  const atMouth = moment === 'bite' || moment === 'oh' ? bitten : null
  const own = useRef<HTMLDivElement>(null)
  // The old tray takes the focus of the keyboard with it, so the new one takes it over.
  useLayoutEffect(() => {
    const here = own.current!
    if (hadFocus.current) here.querySelector('button')!.focus({ preventScroll: true })
    return () => {
      hadFocus.current = here.contains(document.activeElement)
    }
  }, [hadFocus])
  return (
    <div className="c-tray" data-tray={tray} ref={own}>
      <p className="c-hidden">
        <i className="spoken">{T.peppersHidden(left)}</i>
        <span aria-hidden>{T.hidden}</span>
        {range(PEPPERS).map((i) => (
          <i key={i} data-found={i >= left || undefined} aria-hidden>
            <Pic name="chili" />
          </i>
        ))}
      </p>
      {range(CUPCAKES).map((i) => {
        const state = !eaten.includes(i) ? 'closed' : peppers.includes(i) ? 'pepper' : 'good'
        // Nothing is left to guess when the tray goes, so everybody may see what nobody has bitten.
        const shown = moment === 'clear' && state === 'closed' && peppers.includes(i) ? 'pepper' : state
        return (
          <button
            type="button"
            key={i}
            className="c-cell"
            data-cupcake={i}
            data-state={state}
            data-gone={atMouth === i || undefined}
            data-fresh={(bitten === i && state !== 'closed') || undefined}
            data-aim={aim === i || undefined}
            aria-disabled={state !== 'closed' || undefined}
            aria-label={`${T.cupcake(i + 1)}, ${T.states[state]}`}
            onClick={() => tap(i)}
          >
            {atMouth !== i && <Pic key={shown} name={{ closed: 'cupcake', good: 'paper', pepper: 'spicy' }[shown]} />}
          </button>
        )
      })}
    </div>
  )
}

/** What has just been won lies open on a dish, and everything can still happen to it. Beside it the way into the jar. */
function Strip({ round, heroes }: { round: ChiliRound; heroes: BoardProps['table']['heroes'] }) {
  const { hands, turn, moment, mayStop, aim, tap, jar, result } = round
  const strip = useRef<HTMLDivElement>(null)
  const before = useRef(hands)

  // A new cherry jumps from the mouth on to the dish.
  useLayoutEffect(() => {
    const more = hands > before.current
    before.current = hands
    const cherry = strip.current?.querySelector('.c-cherries > :last-child')
    const hero = strip.current?.closest('.o-root')?.querySelector(`[data-spot="play-${turn}"]`)
    if (!more || !cherry || !hero || isStill()) return
    const { x, y } = way(cherry, hero)
    cherry.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(0.5)`, opacity: 0 },
        { transform: `translate(${x * 0.9}px, ${y * 1.08}px) scale(1.5)`, opacity: 1, offset: 0.25, easing: 'ease-in' },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 560, delay: 90, fill: 'backwards' },
    )
  }, [hands, turn])

  // «Досить!»: one after the other into the open jar.
  useLayoutEffect(() => {
    const own = strip.current?.closest('.o-root')?.querySelector(`.c-score [data-mark="${turn}"] .c-jar`)
    if (moment !== 'bank' || !own || isStill()) return
    strip.current!.querySelectorAll('.c-cherries > *').forEach((cherry, n) => {
      const { x, y } = way(cherry, own)
      const up = y - own.getBoundingClientRect().height * 0.75
      cherry.animate(
        [
          { transform: 'none', easing: 'cubic-bezier(0.3, 0, 0.5, 1)' },
          { transform: `translate(${x}px, ${up}px) scale(1.15)`, opacity: 1, offset: 0.8, easing: 'ease-in' },
          { transform: `translate(${x}px, ${y}px) scale(0.6)`, opacity: 0 },
        ],
        { duration: 440, delay: n * 90, fill: 'both' },
      )
    })
  }, [moment, turn])

  /** Until somebody has saved the first cherries, the button shows by itself that it is there. */
  const calls = mayStop && aim === null && jar.X + jar.O === 0
  return (
    <div className="c-strip" ref={strip}>
      <div className="c-hands" role="group" aria-label={T.dish(hands)}>
        <Hero hero={heroes[result?.kind === 'win' ? result.winner : turn]} mood="turn" />
        <i className="c-dish">
          <Pic name="dish" />
          <i className="c-cherries">
            {range(hands).map((i) => (
              <i key={i} style={{ '--n': i }}>
                <Pic name="cherry" />
              </i>
            ))}
          </i>
        </i>
        <b key={hands} aria-hidden>
          {hands > 0 ? `+${hands}` : ''}
        </b>
      </div>
      <button type="button" className="o-main c-stop" aria-disabled={!mayStop || undefined} data-aim={aim === 'stop' || undefined} data-calls={calls || undefined} onClick={() => tap('stop')}>
        <i>
          <Pic name="jar" />
          <Pic name="lid" />
        </i>
        {T.stop}
      </button>
    </div>
  )
}

function Board({ round, table: { heroes }, frame }: BoardProps<ChiliRound>) {
  const { moment, turn, hands, tray } = round
  const board = useRef<HTMLDivElement>(null)
  const hadFocus = useRef(false)
  /** The two heroes belong to the kitchen. What happens to them has to move and grow with them, so it is drawn inside. */
  const [places, setPlaces] = useState<Partial<Record<string, Element>>>({})
  useLayoutEffect(() => {
    const root = board.current!.closest('.o-root')!
    setPlaces(Object.fromEntries(MARKS.map((mark) => [mark, root.querySelector(`.o-guest[data-owner="${mark}"]`)!])))
  }, [])
  const place = places[turn]
  const words = moment === 'hot' ? T.hot : moment === 'tray' ? T.newTray : null
  return (
    <div {...frame} ref={board} className="c-board" data-moment={moment}>
      <Tray key={tray} round={round} hadFocus={hadFocus} />
      <Strip round={round} heroes={heroes} />
      {words && (
        <p className="c-shout" aria-hidden>
          {words}
          {moment === 'hot' && hands > 0 && <small>{T.gone}</small>}
        </p>
      )}
      {place && createPortal(<Actor round={round} hero={heroes[turn]!} />, place, turn)}
    </div>
  )
}

export default defineGame({
  modes: ['two', 'bot'],
  useRound,
  Board,
  Score,
  endShowsMs: 1100,
  pictures: Object.values(PICTURES),
})
