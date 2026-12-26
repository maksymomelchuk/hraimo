import '@fontsource-variable/shantell-sans/wght.css'
import { LEVELS } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import { COMING_SOON } from '../../games'
import { LeaveDialog } from '../../shell/LeaveDialog'
import { SoundButton } from '../../shell/SoundButton'
import { cellProps, takenKey } from '../../shell/cell'
import { AgainIcon, BackIcon, HomeIcon, NextIcon, PlayIcon } from '../../shell/icons'
import { type Direction, HEROES } from '../../shell/types'
import type { App } from '../../shell/useApp'
import { T, heroName } from '../../texts'
import { Arrow, Hero, Icon, MarkerGrid, NextGame, Piece, Ring, Rosette, Star } from './art'
import './style.css'

/** Every letter on its own piece of paper. */
const Letters = ({ text }: { text: string }) => (
  <span className="s-letters" role="img" aria-label={text}>
    {[...text].map((letter, i) => (
      <i key={i} aria-hidden>
        {letter}
      </i>
    ))}
  </span>
)

const Top = ({ app }: { app: App }) => {
  const title = { home: '', mode: T.who, level: T.bot, heroes: app.mode === 'two' ? T.chooseHeroes : T.chooseHero, game: '' }[app.screen]
  return (
    <header className="s-top">
      {app.screen === 'home' ? (
        <h1>
          <Letters text={T.appName} />
        </h1>
      ) : (
        <button type="button" className="s-tab" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
          {app.screen === 'game' ? <HomeIcon /> : <BackIcon />}
        </button>
      )}
      {title && <h1 className="s-scrap">{title}</h1>}
      <SoundButton app={app} className="s-tab" />
    </header>
  )
}

const Home = ({ app }: { app: App }) => (
  <>
    <div className="s-page" />
    <div className="s-field s-home">
      <button type="button" className="s-ready" onClick={app.openGame}>
        <i className="s-tape" />
        <span className="s-duo-art" aria-hidden>
          <Piece mark="X" />
          <Piece mark="O" />
        </span>
        <strong>{T.games['tic-tac-toe']}</strong>
        <span className="s-go">
          <PlayIcon />
        </span>
      </button>
      {COMING_SOON.map((game) => (
        <div key={game} className={`s-slot s-slot-${game}`}>
          <NextGame game={game} />
          <b>{T.games[game]}</b>
          <span className="s-soon">{T.soon}</span>
        </div>
      ))}
    </div>
  </>
)

const ChooseMode = ({ app }: { app: App }) => {
  const friend = app.heroes.O === 'bot' ? (app.heroes.X === 1 ? 0 : 1) : app.heroes.O
  return (
    <div className="s-field s-mode">
      <button type="button" className="s-card s-card-two" onClick={() => app.chooseMode('two')}>
        <i className="s-tape" />
        <span className="s-pair">
          <Hero hero={app.heroes.X} mood="turn" />
          <Hero hero={friend} mood="turn" />
        </span>
        <strong>{T.two}</strong>
      </button>
      <button type="button" className="s-card s-card-bot" onClick={() => app.chooseMode('bot')}>
        <i className="s-tape" />
        <span className="s-pair">
          <Hero hero={app.heroes.X} mood="turn" />
          <Hero hero="bot" mood="turn" />
        </span>
        <strong>{T.bot}</strong>
      </button>
    </div>
  )
}

const ChooseLevel = ({ app }: { app: App }) => (
  <div className="s-field s-level">
    {LEVELS.map((level, i) => (
      <button type="button" key={level} className={`s-strip s-strip-${level}`} onClick={() => app.chooseLevel(level)}>
        <Hero hero="bot" mood="turn" level={level} />
        <span>
          <strong>{T.levels[level]}</strong>
          <span className="s-stars" aria-hidden>
            {LEVELS.slice(0, i + 1).map((l) => (
              <Star key={l} />
            ))}
          </span>
        </span>
      </button>
    ))}
  </div>
)

const Chooser = ({ app, mark }: { app: App; mark: Mark }) => {
  const name = heroName('stickers', app.heroes[mark])
  return (
    <div className={`s-chooser s-side-${mark}`}>
      <i className="s-tape" />
      <Piece mark={mark} />
      <button type="button" className="s-chosen" onClick={() => app.turnHero(mark, 1)} aria-label={`${name}. ${T.otherHero}`}>
        <Hero key={app.heroes[mark]} hero={app.heroes[mark]} mood="turn" />
      </button>
      <strong>{name}</strong>
      <div className="s-arrows">
        <button type="button" className="s-tab" onClick={() => app.turnHero(mark, -1)} aria-label={T.previousHero}>
          <BackIcon />
        </button>
        <button type="button" className="s-tab" onClick={() => app.turnHero(mark, 1)} aria-label={T.otherHero}>
          <NextIcon />
        </button>
      </div>
    </div>
  )
}

const ChooseHeroes = ({ app }: { app: App }) => (
  <div className="s-field s-heroes">
    {app.mode === 'two' ? (
      <div className="s-duo">
        <Chooser app={app} mark="X" />
        <Chooser app={app} mark="O" />
      </div>
    ) : (
      <div className="s-sheet">
        {HEROES.map((h) => (
          <button type="button" key={h} aria-pressed={app.heroes.X === h} onClick={() => app.chooseHero('X', h)}>
            {app.heroes.X === h && <Ring />}
            <Hero hero={h} mood={app.heroes.X === h ? 'turn' : 'wait'} />
            {heroName('stickers', h)}
          </button>
        ))}
      </div>
    )}
    <button type="button" className="s-main" onClick={app.startGame}>
      <PlayIcon />
      {T.play}
    </button>
  </div>
)

const Player = ({ app, mark }: { app: App; mark: Mark }) => (
  <div className={`s-player s-side-${mark}`} data-mood={app.mood(mark)}>
    <Hero hero={app.heroes[mark]} mood={app.mood(mark)} />
    <span className="s-count">
      <Piece mark={mark} />
      {app.score[mark]}
    </span>
  </div>
)

const Game = ({ app }: { app: App }) => (
  <div className="s-game">
    <div className="s-players">
      <Player app={app} mark="X" />
      <span className="s-spinner" data-to={app.result ? undefined : app.turn}>
        <Arrow />
      </span>
      <Player app={app} mark="O" />
    </div>
    <div className="s-paper">
      <i className="s-tape" />
      <i className="s-tape" />
      <MarkerGrid />
      <div className="s-board" role="group" aria-label={T.board} data-over={app.line ? '' : undefined}>
        {app.board.map((mark, i) => (
          <button key={i} className="s-cell" {...cellProps(app, i)}>
            {mark && (
              <span key={takenKey(app, i)} className={takenKey(app, i) ? 's-no' : 's-stick'}>
                <Piece mark={mark} />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
    <p className="s-spoken" aria-live="polite">
      {!app.result && T.turn(heroName('stickers', app.heroes[app.turn]))}
    </p>
  </div>
)

const End = ({ app }: { app: App }) => {
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  return (
    <div className="s-end">
      <div className="s-beams" />
      {app.outcome === 'win' && (
        <div className="s-confetti" aria-hidden>
          {Array.from({ length: 22 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 43) % 100}%`, animationDelay: `${-((i * 0.53) % 4)}s`, animationDuration: `${3.4 + (i % 4) * 0.6}s` }} />
          ))}
        </div>
      )}
      <div className="s-field">
        <h2 role="status">
          <Letters text={T[app.outcome!]} />
        </h2>
        {app.outcome === 'win' ? (
          <div className="s-award">
            <Rosette />
            <Hero hero={app.heroes[winner!]} mood="win" />
          </div>
        ) : (
          <div className="s-award s-together">
            <i className="s-photo" />
            <Hero hero={app.heroes.X} mood="draw" />
            <Hero hero={app.heroes.O} mood="draw" />
          </div>
        )}
        <p className="s-result" aria-label={T.score}>
          <Hero hero={app.heroes.X} mood="turn" />
          <b>{app.score.X}</b>
          <i>:</i>
          <b>{app.score.O}</b>
          <Hero hero={app.heroes.O} mood="turn" />
        </p>
        <button type="button" className="s-main" onClick={app.again}>
          <AgainIcon />
          {T.again}
        </button>
      </div>
    </div>
  )
}

const Stickers = ({ app }: { app: App }) => (
  <div className="stickers" data-screen={app.screen}>
    {app.screen === 'home' && <Home app={app} />}
    {app.screen === 'mode' && <ChooseMode app={app} />}
    {app.screen === 'level' && <ChooseLevel app={app} />}
    {app.screen === 'heroes' && <ChooseHeroes app={app} />}
    {app.screen === 'game' && (app.ended ? <End app={app} /> : <Game app={app} />)}
    <Top app={app} />
    <LeaveDialog app={app} prefix="s" art={<Hero hero={app.heroes.X} mood="turn" />} />
  </div>
)

/** Paper tap: a very short falling tone; tunes are like a toy xylophone. */
const tap = (f: number, at = 0) => ({ f, to: f * 0.5, at, len: 0.06, wave: 'triangle' as const, vol: 0.8 })
const xylo = (f: number, at: number) => [
  { f, at, len: 0.3, vol: 0.45 },
  { f: f * 4, at, len: 0.07, vol: 0.12 },
]

export const stickers: Direction = {
  id: 'stickers',
  Component: Stickers,
  Icon,
  sounds: {
    tap: [tap(420)],
    X: [tap(300), ...xylo(784, 0.05)],
    O: [tap(300), ...xylo(587, 0.05)],
    taken: [tap(180), tap(180, 0.12)],
    win: [523, 659, 784, 659, 784, 1047].flatMap((f, i) => xylo(f, i * 0.12)),
    draw: [523, 659, 523].flatMap((f, i) => xylo(f, i * 0.16)),
    lose: [659, 523, 587].flatMap((f, i) => xylo(f, i * 0.18)),
  },
}
