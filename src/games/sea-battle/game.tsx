import { Hero } from '../../kitchen/Hero'
import { PlayIcon, StarIcon } from '../../shell/icons'
import { type Mark, other } from '../../shell/types'
import { T as APP, heroName } from '../../texts'
import { type ScoreProps, type Table, defineGame } from '../game'
import { Board } from './Board'
import blueberry from './img/blueberry.webp'
import tartsUp from './img/tarts-up.webp'
import tarts from './img/tarts.webp'
import { FLEETS, SIZES, type Sea, type Size, isFound, known } from './rules'
import './sea.css'
import { T } from './texts'
import { type SeaRound, useRound } from './useRound'

const MARKS = ['X', 'O'] as const

/** How large the sea is, as a picture for those who do not read numbers yet. */
const SizeChoice = ({ value, choose }: { value: Size; choose: (size: Size) => void }) => (
  <div className="o-modes sb-sizes" role="group" aria-label={T.sizes}>
    {SIZES.map((size) => (
      <button type="button" key={size} aria-pressed={value === size} aria-label={T.size(size)} onClick={() => choose(size)}>
        <svg viewBox={`0 0 ${size} ${size}`} data-size={size} aria-hidden>
          <rect width={size} height={size} rx="0.8" />
          <path d={FLEETS[size].slice(0, size / 2 - 1).map((length, i) => `M${1 + (i % 2)} ${1.2 + i * 2.4}h${length - 0.2}`).join('')} />
        </svg>
        {size}
      </button>
    ))}
  </div>
)

/** A sea as a little map, in the colours of the large one. Boats that are not `shown` are not on the page. */
const Chart = ({ sea, shown, fresh = [] }: { sea: Sea; shown: boolean; fresh?: readonly number[] }) => {
  const { size } = sea
  const middle = (cell: number) => ({ cx: (cell % size) + 0.5, cy: Math.floor(cell / size) + 0.5 })
  const now = known(sea)
  return (
    <svg viewBox={`-0.4 -0.4 ${size + 0.8} ${size + 0.8}`} className="sb-map" aria-hidden>
      <rect className="sb-map-sea" x="-0.4" y="-0.4" width={size + 0.8} height={size + 0.8} rx="1" />
      {now.map((state, cell) => (state === 'miss' || state === 'near') && <rect key={cell} className="sb-map-empty" x={(cell % size) + 0.06} y={Math.floor(cell / size) + 0.06} width="0.88" height="0.88" rx="0.2" />)}
      {sea.boats.map((boat) => {
        const found = isFound(sea, boat)
        if (!shown && !found) return null
        return <rect key={boat.at} className="sb-map-boat" data-found={found || undefined} x={(boat.at % size) + 0.1} y={Math.floor(boat.at / size) + 0.1} width={(boat.down ? 1 : boat.length) - 0.2} height={(boat.down ? boat.length : 1) - 0.2} rx="0.4" />
      })}
      {now.map((state, cell) => (state === 'hit' || state === 'found') && <circle key={cell} className="sb-map-cherry" {...middle(cell)} r="0.3" />)}
      {fresh.map((cell) => (
        <circle key={cell} className="sb-map-new" {...middle(cell)} r="0.62" />
      ))}
    </svg>
  )
}

/** The boats that are still hidden, large ones first; a found one is only an outline with a tick. */
const Fleet = ({ sea }: { sea: Sea }) => {
  const rows = [...new Set(FLEETS[sea.size])].map((length) => {
    const all = sea.boats.filter((boat) => boat.length === length)
    return { length, all: all.length, found: all.filter((boat) => isFound(sea, boat)).length }
  })
  return (
    <span className="sb-fleet" aria-hidden style={{ '--widest': Math.max(4.4, ...rows.map(({ length, all }) => length * all)) }}>
      {rows.map(({ length, all, found }) => (
        <span key={length}>
          {Array.from({ length: all }, (_, i) => (
            <i key={i} style={{ '--w': length }} data-found={i >= all - found || undefined} />
          ))}
        </span>
      ))}
    </span>
  )
}

/**
 * Between the heroes: beside the one who looks lies the own map, beside the other one the boats that
 * are still hidden there. On the end screen both seas, with the boats that nobody has found.
 */
const Score = ({ round, heroes, score, mood, ended }: ScoreProps<SeaRound>) => {
  if (round.phase === 'hide') return null
  const wins = score.X + score.O > 0
  return (
    <div className={ended ? 'sb-ends' : 'sb-panel'} role="group" aria-label={APP.score}>
      {MARKS.map((mark) => {
        const sea = round.battle.seas[mark]
        const left = sea.boats.filter((boat) => !isFound(sea, boat)).length
        return (
          <span key={mark} data-mark={mark} data-on={(ended && mood(mark) === 'win') || undefined}>
            {ended || mark === round.on ? <Chart sea={sea} shown={round.mayShow(mark)} fresh={ended ? [] : round.before} /> : <Fleet sea={sea} />}
            <i className="spoken">{T.left(heroName(heroes[mark]), left, score[mark])}</i>
            {(ended || wins) && (
              <small aria-hidden>
                {ended ? <Hero hero={heroes[mark]} mood="turn" /> : <StarIcon />}
                <b>{score[mark]}</b>
              </small>
            )}
          </span>
        )
      })}
    </div>
  )
}

/** While the phone changes hands. Only a tap on the button or the hero opens the sea. */
const PassPhone = ({ round, table: { heroes } }: { round: SeaRound; table: Table }) => {
  const name = (mark: Mark) => heroName(heroes[mark])
  return (
    <div className="sb-pass" role="dialog" aria-modal="true" aria-label={T.hides(name(round.on))}>
      <h2>{T.hides(name(round.on))}</h2>
      <button type="button" className="o-main" onClick={round.uncover}>
        <PlayIcon />
        {T.itsMe}
      </button>
      <button type="button" className="sb-me" onClick={round.uncover} aria-hidden tabIndex={-1}>
        <Hero hero={heroes[round.on]} mood="turn" />
      </button>
      <div className="sb-you">
        <Hero hero={heroes[other(round.on)]} mood="wait" />
        <p>{T.noPeeking(name(other(round.on)))}</p>
      </div>
    </div>
  )
}

export default defineGame<SeaRound, Size>({
  modes: ['two', 'bot'],
  setting: { first: 6, Choice: SizeChoice },
  useRound,
  Board,
  Score,
  Cover: PassPhone,
  endShowsMs: 2600,
  pictures: [blueberry, tarts, tartsUp],
})
