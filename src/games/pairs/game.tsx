import { useLayoutEffect, useRef } from 'react'
import { Hero } from '../../kitchen/Hero'
import { StarIcon } from '../../shell/icons'
import { byName } from '../../shell/Sprite'
import { T as APP, heroName } from '../../texts'
import { type BoardProps, type ScoreProps, defineGame } from '../game'
import ring from '../tic-tac-toe/img/o.webp'
import './pairs.css'
import { SIZES, type Size } from './rules'
import { T } from './texts'
import { type PairsRound, useRound } from './useRound'

const PICTURES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
/** In the order of T.sweets. */
const SWEETS = ['cupcake', 'icecream', 'lollipop', 'pretzel', 'star', 'heart', 'cake', 'cherries', 'candy', 'popsicle', 'moon', 'cup', 'house', 'fish'].map((name) => PICTURES[name]!).concat(ring)
const MARKS = ['X', 'O'] as const

/** How many cards: the little table shows it to those who do not read numbers yet. */
const SizeChoice = ({ value, choose }: { value: Size; choose: (size: Size) => void }) => (
  <div className="o-modes p-sizes" role="group" aria-label={T.sizes}>
    {SIZES.map((size) => (
      <button type="button" key={size} aria-pressed={value === size} aria-label={T.size(size)} onClick={() => choose(size)}>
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
const Score = ({ round, heroes, score, mood, ended }: ScoreProps<PairsRound>) => {
  const winsShown = score.X + score.O > 0
  return (
    <div className="o-score p-score" role="group" aria-label={APP.score}>
      {MARKS.map((mark) => (
        <span key={mark} data-mark={mark} data-on={['turn', 'win'].includes(mood(mark)) || undefined}>
          {ended && <Hero hero={heroes[mark]} mood="turn" />}
          <i className="spoken">{T.found(heroName(heroes[mark]), round.found[mark], score[mark])}</i>
          <b key={round.found[mark]} aria-hidden>
            {round.found[mark]}
          </b>
          {winsShown && (
            <small aria-hidden>
              <StarIcon />
              {score[mark]}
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

/** Carries a found sweet from its card to the hero who has found it. */
function useFlight({ owner }: PairsRound) {
  const board = useRef<HTMLDivElement>(null)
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

const Board = ({ round, frame }: BoardProps<PairsRound>) => {
  const { cards, owner, open, pair, tapCard } = round
  return (
    <div {...frame} ref={useFlight(round)} className="p-board" data-size={cards.length} data-miss={(open.length === 2 && !pair) || undefined}>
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

export default defineGame<PairsRound, Size>({
  modes: ['two', 'bot'],
  useRound,
  Board,
  Score,
  setting: { first: 12, Choice: SizeChoice },
  endShowsMs: 1500,
  pictures: SWEETS.concat(Object.values(PICTURES)),
})
