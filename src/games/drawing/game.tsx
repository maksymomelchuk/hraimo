import { type FC, type SVGProps, useCallback, useState, useSyncExternalStore } from 'react'
import { Hero } from '../../kitchen/Hero'
import { AgainIcon, HomeIcon, PlayIcon, StarIcon } from '../../shell/icons'
import { byName } from '../../shell/Sprite'
import { other } from '../../shell/types'
import { useLying } from '../../shell/useLying'
import { T as APP, heroName } from '../../texts'
import { type BoardProps, type ScoreProps, type Table, defineGame } from '../game'
import packet from '../pairs/img/packet.webp'
import './drawing.css'
import { Gingerbread, Small, type Tool } from './Gingerbread'
import { COLOURS, type Colour, THICK, THIN } from './icing'
import { PICTURES } from './pictures'
import { LEVEL, STARS, clock } from './rules'
import { BACK, BAG, SQUEEZE } from './sounds'
import { T } from './texts'
import { type DrawingRound, type Pace, type RobotRound, type TwoRound, useRound } from './useRound'

const IMAGES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
const BAGS = Object.fromEntries(COLOURS.map((c) => [c, IMAGES[`bag-${c}`]!])) as Record<Colour, string>
const FLOWER = PICTURES.find((p) => p.word === 'квітка')!

const Icon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props} />
)
const UndoIcon = () => (
  <Icon>
    <path d="M8.5 4 4 8.5 8.5 13M4.5 8.5H14a5.7 5.7 0 0 1 0 11.4H8" />
  </Icon>
)
/** A gingerbread nobody has drawn on. */
const EmptyIcon = () => (
  <Icon>
    <path d="M13 20.5H6A2.5 2.5 0 0 1 3.5 18V6A2.5 2.5 0 0 1 6 3.5H18A2.5 2.5 0 0 1 20.5 6v7M18.5 16.5v6M15.5 19.5h6" />
  </Icon>
)
const EyeIcon = () => (
  <Icon>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="2.2" fill="currentColor" />
  </Icon>
)
const NoEyeIcon = () => (
  <Icon>
    <path d="M3 9.5c2.2 3 5.3 4.7 9 4.7s6.8-1.7 9-4.7M5.5 12.8l-2 2.9M10 14.5l-.6 3.4M14 14.5l.6 3.4M18.5 12.8l2 2.9" />
  </Icon>
)
const YesIcon = () => (
  <Icon strokeWidth="3.6">
    <path d="m4.5 12.5 5 5 10-11" />
  </Icon>
)
const ClockIcon = () => (
  <Icon>
    <circle cx="12" cy="13" r="8" />
    <path d="M12 8.8V13l2.8 2M9.5 2.5h5" />
  </Icon>
)
const CalmIcon = () => (
  <Icon>
    <path d="M4.5 10h11.5v4.5a5 5 0 0 1-5 5H9.5a5 5 0 0 1-5-5zM16 11.2h1.5a2.7 2.7 0 0 1 0 5.4H15.5M8 3.5v2.8M12.5 3.5v2.8" />
  </Icon>
)

/** How long the longest line of a word on its paper is; the longer, the smaller it is written. */
const longest = (word: string) => Math.max(...word.split(' ').map((part) => part.length))

/** Without a clock, with a cup of tea, or with one. The robot has no clock. */
const PaceChoice: FC<{ value: Pace; choose: (pace: Pace) => void }> = ({ value, choose }) => (
  <div className="o-modes d-pace" role="group" aria-label={T.pace}>
    {(['calm', 'clock'] as const).map((pace) => (
      <button type="button" key={pace} aria-pressed={value === pace} onClick={() => choose(pace)}>
        {pace === 'calm' ? <CalmIcon /> : <ClockIcon />}
        {T[pace]}
      </button>
    ))}
  </div>
)

/** Everybody wins together: one sign for both. */
const Score = ({ round, ended }: ScoreProps<DrawingRound>) => {
  const time = round.kind === 'two' && !round.result ? round.seconds : null
  return (
    <div className="o-score d-score" role="group" aria-label={APP.score}>
      <div>
        <StarIcon />
        <i className="spoken">{T.stars(round.stars)}</i>
        <b key={round.stars} aria-hidden>
          {round.stars}
        </b>
      </div>
      {round.kind === 'robot' && !ended && (
        <div className="d-left">
          <i className="spoken">{T.stillToWin(round.left)}</i>
          {Array.from({ length: STARS }, (_, i) => (
            <i key={i} data-gone={i >= round.left || undefined} aria-hidden>
              <StarIcon />
            </i>
          ))}
        </div>
      )}
      {time !== null && (
        <div className="d-clock" data-soon={time <= 10 || undefined}>
          <i className="spoken">{T.timeLeft(clock(time))}</i>
          <b aria-hidden>{clock(time)}</b>
        </div>
      )}
    </div>
  )
}

interface Hands {
  tool: Tool
  take: (tool: Tool) => void
}

const Tools = ({ round, table, tool, take }: Hands & { round: TwoRound; table: Table }) => {
  const { drawing } = round
  useSyncExternalStore(drawing.subscribe, drawing.version)
  const step = (what: 'undo' | 'clear') => {
    if (drawing.step(what)) table.play(BACK)
  }
  return (
    <>
      <div className="d-bags" role="group" aria-label={T.bags}>
        {COLOURS.map((colour) => (
          <button
            type="button"
            key={colour}
            aria-label={T.colours[colour]}
            aria-pressed={tool.colour === colour}
            onClick={() => {
              take({ ...tool, colour })
              table.play(BAG)
            }}
          >
            <img src={BAGS[colour]} alt="" draggable={false} />
          </button>
        ))}
      </div>
      <div className="d-tools">
        {[THIN, THICK].map((r) => (
          <button
            type="button"
            key={r}
            className="d-width"
            aria-label={r === THIN ? T.thin : T.thick}
            aria-pressed={tool.r === r}
            onClick={() => {
              take({ ...tool, r })
              table.play(BAG)
            }}
          >
            <i style={{ '--line': r }} />
          </button>
        ))}
        <button type="button" aria-label={T.undo} aria-disabled={!drawing.canUndo || undefined} onClick={() => step('undo')}>
          <UndoIcon />
        </button>
        <button type="button" aria-label={T.clear} aria-disabled={drawing.isEmpty || undefined} onClick={() => step('clear')}>
          <EmptyIcon />
        </button>
        <button type="button" aria-label={T.look} onClick={round.look}>
          <EyeIcon />
        </button>
      </div>
    </>
  )
}

const Ends = ({ round }: { round: TwoRound }) => (
  <div className="d-ends">
    <button type="button" className="o-main" onClick={() => round.finish(true)}>
      <YesIcon />
      {T.guessed}
    </button>
    <button type="button" className="d-soft" onClick={() => round.finish(false)}>
      {T.giveUp}
    </button>
  </div>
)

const Answers = ({ round, table }: { round: RobotRound; table: Table }) => {
  const { pictures } = LEVEL[table.level]
  return (
    <div className="d-answers" role="group" aria-label={T.answers} data-count={round.answers.length}>
      {round.answers.map((answer) => {
        const wrong = round.wrong.includes(answer.word)
        return (
          <button
            type="button"
            key={answer.word}
            data-word={answer.word}
            data-wrong={wrong || undefined}
            data-right={(round.result && answer.word === round.word) || undefined}
            aria-disabled={wrong || undefined}
            onClick={() => round.guess(answer.word)}
          >
            {pictures && <Small picture={answer} />}
            <span>{answer.word}</span>
          </button>
        )
      })}
    </div>
  )
}

const Board = ({ round, table, frame }: BoardProps<DrawingRound>) => {
  const [tool, take] = useState<Tool>({ colour: 'white', r: THICK })
  const { play } = table
  const paused = useLying() || table.paused
  const begun = round.kind === 'two' ? round.begun : undefined
  const onDraw = useCallback(() => {
    play(SQUEEZE)
    begun?.()
  }, [play, begun])
  const drawing = round.kind === 'two' && round.stage === 'draw' && !round.covered && !round.result
  return (
    <div {...frame} className="d-board" data-kind={round.kind}>
      <div className="d-place">
        <Gingerbread
          drawing={round.drawing}
          tool={drawing && !paused ? tool : null}
          onDraw={onDraw}
          finished={!!frame['data-away']}
          robot={round.kind === 'robot' ? { picture: round.right, paused, hurry: !!round.result, drawn: round.drawn } : undefined}
          bags={BAGS}
          gingerbread={IMAGES.gingerbread!}
        />
        {round.result && round.word && (
          <p className="d-word" style={{ '--letters': T.itIs(round.word).length }}>
            {T.itIs(round.word)}
          </p>
        )}
      </div>
      <div className="d-hands" inert={!!round.result} data-over={(round.kind === 'two' ? !!round.result : frame['data-away']) || undefined}>
        {round.kind === 'robot' ? (
          <Answers round={round} table={table} />
        ) : (
          <>
            {round.stage === 'last' ? <p className="d-last">{T.lastTry}</p> : <Tools round={round} table={table} tool={tool} take={take} />}
            <Ends round={round} />
          </>
        )}
      </div>
    </div>
  )
}

/** The way out, at its usual place. The shell listens to the "back" of the phone, and this is one. */
const Home = () => (
  <button type="button" className="o-knob d-home" aria-label={APP.home} onClick={() => history.back()}>
    <HomeIcon />
  </button>
)

/** Only the drawer looks now. Everything else is hidden, and the word is not even in the page before it is asked for. */
const Cover = ({ round, table }: { round: DrawingRound; table: Table }) => {
  if (round.kind !== 'two') return null
  const { heroes } = table
  const { drawer, stage, peek, word, picture } = round
  const guesser = other(drawer)
  const open = peek === 'open' || (peek === null && stage === 'look')
  return (
    <div className="d-cover" data-open={open || undefined}>
      <Home />
      <div className="d-who" aria-live="polite">
        <span className="d-drawer">
          <Hero hero={heroes[drawer]} mood="turn" />
          <img src={BAGS.pink} alt="" draggable={false} />
        </span>
        <span className="d-guesser">
          <Hero hero={heroes[guesser]} mood="wait" />
          <i>
            <NoEyeIcon />
          </i>
        </span>
        <p className="d-title">{T.draws(heroName(heroes[drawer]))}</p>
        <p className="d-away">{T.looksAway(heroName(heroes[guesser]))}</p>
      </div>
      {open ? (
        <div className="d-paper" key={word}>
          {picture && <Small picture={picture} side={360} />}
          <strong data-alone={!picture || undefined} style={{ '--letters': longest(word ?? '') }}>
            {word}
          </strong>
        </div>
      ) : (
        <div className="d-packets">
          {peek === 'shut' ? (
            <button type="button" onClick={round.openWord}>
              <img src={packet} alt="" draggable={false} />
              <i>
                <EyeIcon />
              </i>
              <span>{T.openWord}</span>
            </button>
          ) : (
            [true, false].map((withPicture) => (
              <button type="button" key={`${withPicture}`} onClick={() => round.choose(withPicture)}>
                <img src={packet} alt="" draggable={false} />
                <i>{withPicture ? <Small picture={FLOWER} side={160} /> : <b aria-hidden>Аа</b>}</i>
                <span>{withPicture ? T.withPicture : T.wordOnly}</span>
              </button>
            ))
          )}
        </div>
      )}
      <div className="d-go">
        {open && (
          <button type="button" className="o-main" onClick={round.begin}>
            <PlayIcon />
            {peek ? T.goOn : T.startDrawing}
          </button>
        )}
        {open && !peek && (
          <button type="button" className="d-soft" onClick={round.otherWord}>
            <AgainIcon />
            {T.otherWord}
          </button>
        )}
        {peek === 'shut' && (
          <button type="button" className="d-soft" onClick={round.begin}>
            {T.goOn}
          </button>
        )}
      </div>
    </div>
  )
}

export default defineGame<DrawingRound, Pace>({
  modes: ['two', 'bot'],
  useRound,
  Board,
  Score,
  Cover,
  setting: { first: 'calm', Choice: PaceChoice },
  endShowsMs: 2600,
  pictures: [...Object.values(IMAGES), packet],
})
