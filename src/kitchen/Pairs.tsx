import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { SIZES } from '../engine/pairs'
import type { Mark } from '../engine/ticTacToe'
import { byName } from '../shell/Sprite'
import { StarIcon } from '../shell/icons'
import type { App } from '../shell/useApp'
import { T, heroName } from '../texts'
import ring from './img/o.webp'

const PICTURES = byName(import.meta.glob<string>('./img/pairs/*.webp', { eager: true, import: 'default' }))
/** In the order of T.sweets. */
const SWEETS = ['cupcake', 'icecream', 'lollipop', 'pretzel', 'star', 'heart', 'cake', 'cherries', 'candy', 'popsicle', 'moon', 'cup', 'house', 'fish'].map((name) => PICTURES[name]!).concat(ring)
const MARKS = ['X', 'O'] as const

let loaded = false
/** Brings the pictures while the players choose their heroes, so no card ever opens empty. */
export function loadCards() {
  if (loaded) return
  loaded = true
  for (const url of Object.values(PICTURES)) new Image().src = url
}

/** First and second player, for the time of choosing. */
export const PlayerBadge = ({ mark }: { mark: Mark }) => (
  <span className="p-badge" data-mark={mark}>
    {mark === 'X' ? 1 : 2}
  </span>
)

/** How many cards: the little table shows it to those who do not read numbers yet. */
export const SizeChoice = ({ app }: { app: App }) => (
  <div className="o-modes p-sizes" role="group" aria-label={T.sizes}>
    {SIZES.map((size) => (
      <button type="button" key={size} aria-pressed={app.size === size} aria-label={T.size(size)} onClick={() => app.setSize(size)}>
        <span data-size={size} aria-hidden>
          {Array.from({ length: size }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        {size}
      </button>
    ))}
  </div>
)

/** The large number counts the pairs of this round, the star the rounds won before. */
export const PairsScore = ({ app, face }: { app: App; face: (mark: Mark) => ReactNode }) => {
  const winsShown = app.score.X + app.score.O > 0
  return (
    <div className="o-score p-score" role="group" aria-label={T.score}>
      {MARKS.map((mark) => (
        <span key={mark} data-mark={mark} data-on={['turn', 'win'].includes(app.mood(mark)) || undefined}>
          {app.ended && face(mark)}
          <i className="spoken">{T.found(heroName(app.heroes[mark]), app.pairs.found[mark], app.score[mark])}</i>
          <b key={app.pairs.found[mark]} aria-hidden>
            {app.pairs.found[mark]}
          </b>
          {winsShown && (
            <small aria-hidden>
              <StarIcon />
              {app.score[mark]}
            </small>
          )}
        </span>
      ))}
    </div>
  )
}

const Sweet = ({ picture }: { picture: number }) => <img className="p-sweet" src={SWEETS[picture]} alt="" draggable={false} />
const Part = ({ name }: { name: string }) => <img className={`p-${name}`} src={PICTURES[name]} alt="" draggable={false} />
const SIDES = ['top', 'right', 'bottom', 'left']

/** Two cards in words, as they open, for those who cannot see them. Null when only the turn is of interest. */
export const pairsNews = ({ pairs: { open, cards, robots, pair } }: App) => {
  const last = open.at(-1)
  if (last === undefined) return null
  return [robots && T.robot, `${T.card(last + 1)}, ${T.sweets[cards[last]!]}`, open.length === 2 && (pair ? T.same : T.different)].filter(Boolean).join('. ')
}

/** Carries a found sweet from its card to the hero who has found it. */
function useFlight(app: App) {
  const board = useRef<HTMLDivElement>(null)
  const { owner } = app.pairs
  const before = useRef(owner)
  useLayoutEffect(() => {
    const fresh = owner.flatMap((mark, i) => (mark && !before.current[i] ? [{ mark, i }] : []))
    before.current = owner
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    fresh.forEach(({ mark, i }, n) => {
      const sweet = board.current?.querySelector(`[data-card="${i}"] .p-sweet`)
      const hero = board.current?.closest('.o-root')?.querySelector(`[data-spot="play-${mark}"]`)
      if (!sweet || !hero) return
      const [from, to] = [sweet.getBoundingClientRect(), hero.getBoundingClientRect()]
      const x = to.left + to.width / 2 - from.left - from.width / 2
      const y = to.top + to.height * 0.55 - from.top - from.height / 2
      sweet.animate(
        [
          { transform: 'none', opacity: 1, easing: 'ease-out' },
          { transform: `translate(${x * 0.08}px, ${y * 0.08 - from.height * 0.25}px) scale(1.2)`, opacity: 1, offset: 0.28, easing: 'ease-in' },
          { transform: `translate(${x}px, ${y}px) scale(0.45)`, opacity: 1, offset: 0.94 },
          { transform: `translate(${x}px, ${y}px) scale(0.2)`, opacity: 0 },
        ],
        { duration: 720, delay: n * 90, fill: 'backwards' },
      )
    })
  }, [owner])
  return board
}

export const PairsBoard = ({ app }: { app: App }) => {
  const { cards, owner, open, pair, tapCard } = app.pairs
  return (
    <div ref={useFlight(app)} className="p-board" role="group" aria-label={T.board} data-size={cards.length} data-away={app.ended || undefined} data-miss={(open.length === 2 && !pair) || undefined} inert={app.ended}>
      {cards.map((picture, i) => {
        const isOpen = open.includes(i)
        const state = owner[i] ? T.gone : isOpen ? T.sweets[picture] : T.closed
        return (
          <button
            type="button"
            key={i}
            className="p-card"
            data-card={i}
            data-open={isOpen || undefined}
            data-gone={owner[i] ?? undefined}
            data-pair={(isOpen && pair) || undefined}
            aria-disabled={!!owner[i] || undefined}
            aria-label={`${T.card(i + 1)}, ${state}`}
            onClick={() => tapCard(i)}
          >
            <Part name="sheet" />
            <Sweet picture={picture} />
            {SIDES.map((side) => (
              <i key={side} className="p-flap" data-side={side} />
            ))}
            <Part name="seal" />
          </button>
        )
      })}
    </div>
  )
}
