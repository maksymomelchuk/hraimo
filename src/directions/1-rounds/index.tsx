import '@fontsource-variable/unbounded/wght.css'
import type { CSSProperties } from 'react'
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
import { Hero, Icon, NextGame, Piece, Robot } from './art'
import './style.css'

const Top = ({ app, title }: { app: App; title?: string }) => (
  <header className="r-top">
    {app.screen === 'home' ? (
      <h1>{T.appName}</h1>
    ) : (
      <button type="button" className="r-round" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
        {app.screen === 'game' ? <HomeIcon /> : <BackIcon />}
      </button>
    )}
    {title && <h1>{title}</h1>}
    {app.screen === 'game' && !app.ended && (
      <p className="r-tally" aria-label={T.score}>
        {app.score.X}
        <i>:</i>
        {app.score.O}
      </p>
    )}
    <SoundButton app={app} className="r-round" />
  </header>
)

const Home = ({ app }: { app: App }) => (
  <div className="r-field r-home">
    <button type="button" className="r-ball r-ready" onClick={app.openGame}>
      <span className="r-pit" aria-hidden>
        <Piece mark="X" />
        <Piece mark="O" />
        <Piece mark="O" />
        <Piece mark="X" />
      </span>
      <strong>{T.games['tic-tac-toe']}</strong>
      <span className="r-go">
        <PlayIcon />
      </span>
    </button>
    {COMING_SOON.map((game) => (
      <div key={game} className={`r-ball r-soon r-soon-${game}`}>
        <NextGame game={game} />
        <b>{T.games[game]}</b>
        <span>{T.soon}</span>
      </div>
    ))}
  </div>
)

const ChooseMode = ({ app }: { app: App }) => (
  <div className="r-field r-mode">
    <button type="button" className="r-ball r-two" onClick={() => app.chooseMode('two')}>
      <span className="r-pair">
        <Hero hero={app.heroes.X} mood="turn" />
        <Hero hero={app.heroes.O === 'bot' ? (app.heroes.X === 1 ? 2 : 1) : app.heroes.O} mood="turn" />
      </span>
      <strong>{T.two}</strong>
    </button>
    <button type="button" className="r-ball r-bot" onClick={() => app.chooseMode('bot')}>
      <span className="r-pair">
        <Hero hero={app.heroes.X} mood="turn" />
        <Hero hero="bot" mood="turn" />
      </span>
      <strong>{T.bot}</strong>
    </button>
  </div>
)

const ChooseLevel = ({ app }: { app: App }) => (
  <div className="r-field r-level">
    {LEVELS.map((level, i) => (
      <button type="button" key={level} className={`r-ball r-${level}`} onClick={() => app.chooseLevel(level)}>
        <svg viewBox="-4 -8 108 112" aria-hidden>
          <Robot mood="turn" level={level} />
        </svg>
        <strong>{T.levels[level]}</strong>
        <span className="r-dots" aria-hidden>
          {LEVELS.map((l, n) => (
            <i key={l} data-on={n <= i || undefined} />
          ))}
        </span>
      </button>
    ))}
  </div>
)

const Chooser = ({ app, mark }: { app: App; mark: Mark }) => {
  const name = heroName('rounds', app.heroes[mark])
  return (
    <div className={`r-chooser r-side-${mark}`}>
      <Piece mark={mark} />
      <button type="button" className="r-chosen" onClick={() => app.turnHero(mark, 1)} aria-label={`${name}. ${T.otherHero}`}>
        <Hero key={app.heroes[mark]} hero={app.heroes[mark]} mood="turn" />
      </button>
      <strong>{name}</strong>
      <div className="r-arrows">
        <button type="button" className="r-round" onClick={() => app.turnHero(mark, -1)} aria-label={T.previousHero}>
          <BackIcon />
        </button>
        <button type="button" className="r-round" onClick={() => app.turnHero(mark, 1)} aria-label={T.otherHero}>
          <NextIcon />
        </button>
      </div>
    </div>
  )
}

const ChooseHeroes = ({ app }: { app: App }) => (
  <div className="r-field r-heroes">
    {app.mode === 'two' ? (
      <div className="r-duo">
        <Chooser app={app} mark="X" />
        <Chooser app={app} mark="O" />
      </div>
    ) : (
      <div className="r-crowd">
        {HEROES.map((h) => (
          <button type="button" key={h} aria-pressed={app.heroes.X === h} onClick={() => app.chooseHero('X', h)}>
            <Hero hero={h} mood={app.heroes.X === h ? 'turn' : 'wait'} />
            {heroName('rounds', h)}
          </button>
        ))}
      </div>
    )}
    <button type="button" className="r-main" onClick={app.startGame}>
      <PlayIcon />
      {T.play}
    </button>
  </div>
)

const Player = ({ app, mark }: { app: App; mark: Mark }) => {
  // Eyes go to the last move; the two heroes sit at the two bottom corners.
  const { last } = app
  const col = last === null ? 1 : last % 3
  const row = last === null ? 1 : Math.floor(last / 3)
  const look = { '--look-x': (col - (mark === 'X' ? 0.3 : 1.7)) * 0.75, '--look-y': row * 0.25 - 1 } as CSSProperties
  return (
    <div className={`r-player r-side-${mark}`} data-mood={app.mood(mark)} style={look}>
      <span className="r-sun" />
      <Hero hero={app.heroes[mark]} mood={app.mood(mark)} />
      <span className="r-badge">
        <Piece mark={mark} />
      </span>
    </div>
  )
}

const Game = ({ app }: { app: App }) => (
  <div className="r-game">
    <div className="r-board" role="group" aria-label={T.board} data-over={app.line ? '' : undefined}>
      {app.board.map((mark, i) => (
        <button key={i} className="r-cell" {...cellProps(app, i)}>
          {mark && (
            <span key={takenKey(app, i)} className={takenKey(app, i) ? 'r-no' : 'r-drop'}>
              <Piece mark={mark} />
            </span>
          )}
        </button>
      ))}
    </div>
    <Player app={app} mark="X" />
    <Player app={app} mark="O" />
    <p className="r-spoken" aria-live="polite">
      {!app.result && T.turn(heroName('rounds', app.heroes[app.turn]))}
    </p>
  </div>
)

const End = ({ app }: { app: App }) => {
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  const both = app.outcome !== 'win'
  return (
    <div className={`r-end r-end-${app.outcome}`} data-winner={winner ?? 'none'}>
      <span className="r-flood" />
      <div className="r-field">
        <div className="r-stars">
          {winner && (
            <svg viewBox="-50 -50 100 100" className="r-rays" aria-hidden>
              {Array.from({ length: 12 }, (_, i) => (
                <path key={i} d="M0-34V-46" transform={`rotate(${i * 30})`} />
              ))}
            </svg>
          )}
          {both ? (
            <>
              <Hero hero={app.heroes.X} mood="draw" />
              <Hero hero={app.heroes.O} mood="draw" />
            </>
          ) : (
            <Hero hero={app.heroes[winner!]} mood="win" />
          )}
        </div>
        <h2 role="status">{T[app.outcome!]}</h2>
        <p className="r-score" aria-label={T.score}>
          <Hero hero={app.heroes.X} mood="turn" />
          <b>{app.score.X}</b>
          <i>:</i>
          <b>{app.score.O}</b>
          <Hero hero={app.heroes.O} mood="turn" />
        </p>
        <button type="button" className="r-main" onClick={app.again}>
          <AgainIcon />
          {T.again}
        </button>
      </div>
    </div>
  )
}

const Rounds = ({ app }: { app: App }) => {
  const title = { home: undefined, mode: T.who, level: T.bot, heroes: app.mode === 'two' ? T.chooseHeroes : T.chooseHero, game: undefined }[app.screen]
  return (
    <div className="rounds" data-screen={app.screen}>
      {app.screen === 'home' && <Home app={app} />}
      {app.screen === 'mode' && <ChooseMode app={app} />}
      {app.screen === 'level' && <ChooseLevel app={app} />}
      {app.screen === 'heroes' && <ChooseHeroes app={app} />}
      {app.screen === 'game' && !app.ended && <Game app={app} />}
      {app.screen === 'game' && app.ended && <End app={app} />}
      <Top app={app} title={title} />
      <LeaveDialog app={app} prefix="r" art={<Hero hero={app.heroes.X} mood="turn" />} />
    </div>
  )
}

export const rounds: Direction = {
  id: 'rounds',
  Component: Rounds,
  Icon,
  sounds: {
    tap: [{ f: 420, to: 560, len: 0.1 }],
    X: [{ f: 300, to: 620, len: 0.16, vol: 0.7 }],
    O: [{ f: 520, to: 260, len: 0.18, vol: 0.7 }],
    taken: [{ f: 200, to: 170, len: 0.14 }, { f: 200, to: 170, at: 0.13, len: 0.14 }],
    win: [523, 659, 784, 1047].map((f, i) => ({ f, to: f * 1.02, at: i * 0.13, len: 0.28 })),
    draw: [{ f: 440, len: 0.2 }, { f: 550, at: 0.18, len: 0.2 }, { f: 440, at: 0.36, len: 0.3 }],
    lose: [{ f: 440, to: 392, len: 0.25 }, { f: 494, to: 523, at: 0.26, len: 0.35 }],
  },
}
