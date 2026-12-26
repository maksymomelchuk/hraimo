import { useLayoutEffect } from 'react'
import { Hero } from '../../kitchen/Hero'
import { byName } from '../../shell/Sprite'
import { StarIcon } from '../../shell/icons'
import { type Mark, other } from '../../shell/types'
import { T as APP, heroName } from '../../texts'
import { type BoardProps, type ScoreProps, defineGame } from '../game'
import { Piece } from '../tic-tac-toe/Tray'
import { T as SWEETS } from '../tic-tac-toe/texts'
import { SIDES, type Side, type Squares, lineAt, linesOf, squaresOf } from './rules'
import './squares.css'
import { T } from './texts'
import { useFinger } from './useFinger'
import { type SquaresRound, lineName, useRound } from './useRound'

const PICTURES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
/** Each player draws with an icing of their own: a striped twist, or a row of drops. */
const ICING: Record<Mark, string> = { X: 'twist', O: 'drops' }
const MARKS = ['X', 'O'] as const

const Picture = ({ name, className }: { name: string; className: string }) => <img className={className} src={PICTURES[name]} alt="" draggable={false} />
const Icing = ({ mark, lies }: { mark: Mark; lies: boolean }) => <Picture className="q-icing" name={`${ICING[mark]}-${lies ? 'lies' : 'stands'}`} />

/** The little squares show the size to those who do not read numbers yet. */
const SideChoice = ({ value, choose }: { value: Side; choose: (side: Side) => void }) => (
  <div className="o-modes q-sides" role="group" aria-label={T.sizes}>
    {SIDES.map((side) => (
      <button type="button" key={side} aria-pressed={value === side} aria-label={T.size(side)} onClick={() => choose(side)}>
        <span style={{ '--side': side }} aria-hidden>
          {Array.from({ length: side * side }, (_, i) => (
            <i key={i} />
          ))}
        </span>
        {side}×{side}
      </button>
    ))}
  </div>
)

/** Says who draws now, and says it louder when the same player goes again. */
const Turn = ({ round: { turn, run, robots } }: { round: SquaresRound }) => (
  <p className="q-turn" key={`${turn}${run.length}`} data-mark={turn} data-again={run.length > 0 || undefined} aria-hidden>
    <Icing mark={turn} lies />
    {run.length === 0 ? T.draws : robots ? T.drawsAgain : T.goAgain}
  </p>
)

/** The large number counts the squares of this round, the star the rounds won before. */
const Score = ({ round, heroes, score, mood, ended }: ScoreProps<SquaresRound>) => {
  const winsShown = score.X + score.O > 0
  return (
    <>
      <div className="o-score q-score" data-wins={winsShown || undefined} role="group" aria-label={APP.score}>
        {MARKS.map((mark) => (
          <span key={mark} data-mark={mark} data-on={['turn', 'win'].includes(mood(mark)) || undefined}>
            {ended ? <Hero hero={heroes[mark]} mood="turn" /> : <Piece mark={mark} />}
            <i className="spoken">{T.owned(heroName(heroes[mark]), round.owned[mark], score[mark])}</i>
            <b key={round.owned[mark]} aria-hidden>
              {round.owned[mark]}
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
      {!round.result && <Turn round={round} />}
    </>
  )
}

const CRUMBS = Array.from({ length: 10 }, (_, i) => i)
const SPRINKLES = Array.from({ length: 26 }, (_, i) => i)
/** From this many squares in one turn on the number of them jumps out of the board. */
const RUN_IS_GREAT = 3
/** And from this many on it is a feast. */
const RUN_IS_A_FEAST = 5

/** How far the number of the run moves aside, in squares, so that it stays on the screen near the edge. Two digits are wider. */
const aside = (column: number, side: Side, run: number) => {
  const room = run > 9 ? 1.2 : 0.8
  return Math.min(Math.max(column, room), side - 1 - room) - column
}

/**
 * The heroes stand outside the board. A selector with `:has()` could reach them from here, but then
 * every new line makes the browser style the whole kitchen again.
 */
function useFaces({ turn, run, result }: SquaresRound) {
  const glad = run.length > 0 && !result
  const great = glad && run.length >= RUN_IS_GREAT
  useLayoutEffect(() => {
    if (!glad) return
    const heroOf = (mark: Mark) => document.querySelector<HTMLElement>(`[data-spot="play-${mark}"]`)
    const faces = [[heroOf(turn), 'glad'], [great ? heroOf(other(turn)) : null, 'shocked']] as const
    for (const [hero, face] of faces) hero?.setAttribute('data-feels', face)
    return () => faces.forEach(([hero]) => hero?.removeAttribute('data-feels'))
  }, [turn, glad, great])
}

const at = (x: number, y: number) => ({ '--x': x, '--y': y })

/** Whether a line is free, and how many squares it would close. */
const stateOf = ({ side, lines }: Squares, line: number) =>
  lines[line] ? T.drawn : T.free[squaresOf(side, line).filter((square) => linesOf(side, square).every((l) => l === line || lines[l])).length]

const Board = ({ round, table, frame }: BoardProps<SquaresRound>) => {
  const { side, lines, owner, turn, last, run, result, mayDraw, drawLine } = round
  const { grid, shown, unclear, handlers } = useFinger(round, table.paused)
  const newest = run.at(-1)
  const winner = result?.kind === 'win' ? result.winner : null
  const ends = shown === null ? null : lineAt(side, shown)
  const feast = run.length >= RUN_IS_A_FEAST
  useFaces(round)
  return (
    <div {...frame} className="q-board" data-side={side} style={{ '--side': side }} {...handlers}>
      <div className="q-grid" ref={grid} data-over={!!result || undefined}>
        {owner.map((mark, i) => {
          const x = i % side
          const y = Math.floor(i / side)
          const step = run.indexOf(i)
          return (
            <div
              key={i}
              className="q-square"
              data-owner={mark ?? undefined}
              data-dances={step >= 0 && feast ? (run.length % 2 ? 'odd' : 'even') : undefined}
              data-run={(step >= 0 && !result) || undefined}
              data-cheers={(mark && mark === winner) || undefined}
              style={{ ...at(x, y), '--step': step, '--n': x + y }}
            >
              <Picture className="q-tile" name="tile" />
              {mark && <Piece mark={mark} />}
            </div>
          )
        })}
        {lines.map((mark, i) => {
          const { x, y, lies } = lineAt(side, i)
          return (
            <button
              type="button"
              key={i}
              className="q-line"
              data-line-no={i}
              data-lies={lies}
              data-mark={mark ?? undefined}
              data-last={i === last || undefined}
              data-shown={i === shown || undefined}
              aria-disabled={!!mark || undefined}
              aria-label={`${lineName(side, i)}, ${stateOf(round, i)}`}
              style={at(x, y)}
              // Fingers are answered by the board. A click without one comes from the keyboard or a screen reader.
              onClick={(e) => e.detail === 0 && !mark && mayDraw() && drawLine(i)}
            >
              {mark || i === shown ? <Icing mark={mark ?? turn} lies={lies} /> : <i key={unclear} data-nods={unclear > 0 || undefined} />}
            </button>
          )
        })}
        {Array.from({ length: (side + 1) ** 2 }, (_, i) => {
          const x = i % (side + 1)
          const y = Math.floor(i / (side + 1))
          const lit = ends && ((x === ends.x && y === ends.y) || (x === ends.x + Number(ends.lies) && y === ends.y + Number(!ends.lies)))
          return <img key={i} className="q-pearl" src={PICTURES.pearl} alt="" draggable={false} data-lit={lit || undefined} style={at(x, y)} />
        })}
        {feast && (
          <div className="q-rain" aria-hidden>
            {SPRINKLES.map((n) => (
              <i key={n} style={{ '--n': n, '--lap': Math.floor((n * 37 + 11) / 100), '--late': (n * 7) % 13 }} />
            ))}
          </div>
        )}
        {newest !== undefined && (
          <div key={run.length} className="q-burst" aria-hidden style={{ ...at(newest % side, Math.floor(newest / side)), '--much': Math.min(run.length, 6) }}>
            {CRUMBS.map((n) => (
              <i key={n} style={{ '--n': n }} />
            ))}
            {run.length >= RUN_IS_GREAT && <strong style={{ '--aside': aside(newest % side, side, run.length) }}>+{run.length}</strong>}
          </div>
        )}
      </div>
    </div>
  )
}

export default defineGame<SquaresRound, Side>({
  modes: ['two', 'bot'],
  useRound,
  Board,
  Score,
  setting: { first: 3, Choice: SideChoice },
  badge: { Show: Piece, names: SWEETS.marks },
  endShowsMs: 2600,
  pictures: Object.values(PICTURES),
})
