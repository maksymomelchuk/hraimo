import '@fontsource-variable/comfortaa/wght.css'
import type { CSSProperties, ReactNode } from 'react'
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
import { Bud, Hero, Icon, NextGame, Pad, Piece, Reeds, Robot } from './art'
import './style.css'

/** Each pad lies at its own angle. */
const TURNS = [0, 70, 200, 130, 20, 250, 300, 160, 95]

const Water = ({ children, className = '' }: { children?: ReactNode; className?: string }) => (
  <div className={`p-water ${className}`}>
    <svg viewBox="0 0 400 24" preserveAspectRatio="none" className="p-shore" aria-hidden>
      <path d="M0 25V12Q50-6 100 10t100 0 100 0 100 2v13z" />
    </svg>
    {children}
  </div>
)

const Ripples = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="p-ripples" aria-hidden>
    <path d="M8 14q6-3 12 0M70 9q8-3 14 0M40 30q5-2 10 0M84 40q5-2 10 0M4 52q6-3 12 0M60 62q7-3 13 0M22 80q6-3 12 0M78 88q6-3 12 0" />
  </svg>
)

const Top = ({ app }: { app: App }) => {
  const title = { home: T.appName, mode: T.who, level: T.bot, heroes: app.mode === 'two' ? T.chooseHeroes : T.chooseHero, game: '' }[app.screen]
  return (
    <header className="p-top">
      {app.screen !== 'home' && (
        <button type="button" className="p-stone" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
          {app.screen === 'game' ? <HomeIcon /> : <BackIcon />}
        </button>
      )}
      <h1>{title}</h1>
      <SoundButton app={app} className="p-stone" />
    </header>
  )
}

const Home = ({ app }: { app: App }) => (
  <>
    <div className="p-hills" aria-hidden>
      <i />
      <i />
      <i />
    </div>
    <Water className="p-home-water">
      <Ripples />
    </Water>
    <div className="p-field p-home">
      <Reeds className="p-reeds-left" />
      <Reeds className="p-reeds-right" />
      {COMING_SOON.map((game, i) => (
        <div key={game} className={`p-soon p-soon-${game}`}>
          <Pad turn={i * 110 + 30} fill="#5bb795" vein="#7cc9ac" />
          <NextGame game={game} />
          <b>{T.games[game]}</b>
          <span>{T.soon}</span>
        </div>
      ))}
      <button type="button" className="p-ready" onClick={app.openGame}>
        <Pad turn={12} />
        <span className="p-ready-art" aria-hidden>
          <Piece mark="O" />
          <Piece mark="X" />
          <Piece mark="O" />
        </span>
        <strong>{T.games['tic-tac-toe']}</strong>
        <span className="p-go">
          <PlayIcon />
        </span>
      </button>
    </div>
  </>
)

const ChooseMode = ({ app }: { app: App }) => {
  const friend = app.heroes.O === 'bot' ? (app.heroes.X === 1 ? 0 : 1) : app.heroes.O
  return (
    <div className="p-mode">
      <button type="button" className="p-half p-half-two" onClick={() => app.chooseMode('two')}>
        <span className="p-raft">
          <Hero hero={app.heroes.X} mood="turn" />
          <Hero hero={friend} mood="turn" />
          <i />
        </span>
        <strong>{T.two}</strong>
      </button>
      <button type="button" className="p-half p-half-bot" onClick={() => app.chooseMode('bot')}>
        <Water>
          <Ripples />
        </Water>
        <span className="p-raft p-swim">
          <Hero hero={app.heroes.X} mood="turn" />
          <Hero hero="bot" mood="turn" />
        </span>
        <strong>{T.bot}</strong>
      </button>
    </div>
  )
}

const ChooseLevel = ({ app }: { app: App }) => (
  <div className="p-level">
    {LEVELS.map((level, i) => (
      <button type="button" key={level} className={`p-depth p-${level}`} onClick={() => app.chooseLevel(level)}>
        <Water>
          <Ripples />
        </Water>
        <svg viewBox="-8 -2 112 96" className="p-sub" aria-hidden>
          <Robot mood="turn" level={level} />
        </svg>
        <span className="p-depth-name">
          <strong>{T.levels[level]}</strong>
          <span aria-hidden>
            {LEVELS.slice(0, i + 1).map((l) => (
              <Bud key={l} open />
            ))}
          </span>
        </span>
      </button>
    ))}
  </div>
)

const Chooser = ({ app, mark }: { app: App; mark: Mark }) => {
  const name = heroName('pond', app.heroes[mark])
  return (
    <div className="p-chooser">
      <span className="p-bubble">
        <Piece mark={mark} />
      </span>
      <button type="button" className="p-chosen" onClick={() => app.turnHero(mark, 1)} aria-label={`${name}. ${T.otherHero}`}>
        <Pad turn={mark === 'X' ? 20 : 130} />
        <Hero key={app.heroes[mark]} hero={app.heroes[mark]} mood="turn" />
      </button>
      <strong>{name}</strong>
      <div className="p-arrows">
        <button type="button" className="p-stone" onClick={() => app.turnHero(mark, -1)} aria-label={T.previousHero}>
          <BackIcon />
        </button>
        <button type="button" className="p-stone" onClick={() => app.turnHero(mark, 1)} aria-label={T.otherHero}>
          <NextIcon />
        </button>
      </div>
    </div>
  )
}

const ChooseHeroes = ({ app }: { app: App }) => (
  <>
    <Water className="p-heroes-water">
      <Ripples />
    </Water>
    <div className="p-field p-heroes">
      {app.mode === 'two' ? (
        <div className="p-duo">
          <Chooser app={app} mark="X" />
          <Chooser app={app} mark="O" />
        </div>
      ) : (
        <div className="p-crowd">
          {HEROES.map((h) => (
            <button type="button" key={h} aria-pressed={app.heroes.X === h} onClick={() => app.chooseHero('X', h)}>
              <Pad turn={TURNS[h]} {...(app.heroes.X === h ? {} : { fill: '#5bb795', vein: '#7cc9ac' })} />
              <Hero hero={h} mood={app.heroes.X === h ? 'turn' : 'wait'} />
              <span>{heroName('pond', h)}</span>
            </button>
          ))}
        </div>
      )}
      <button type="button" className="p-main" onClick={app.startGame}>
        <PlayIcon />
        {T.play}
      </button>
    </div>
  </>
)

const Player = ({ app, mark }: { app: App; mark: Mark }) => (
  <div className={`p-player p-side-${mark}`} data-mood={app.mood(mark)}>
    <span className="p-rings" />
    <Pad turn={mark === 'X' ? 40 : 220} />
    <Hero hero={app.heroes[mark]} mood={app.mood(mark)} />
    <span className="p-mark">
      <Piece mark={mark} />
    </span>
  </div>
)

const Game = ({ app }: { app: App }) => (
  <>
    <Water className="p-game-water">
      <Ripples />
    </Water>
    <div className="p-game">
      <div className="p-bank">
        <Player app={app} mark="X" />
        <div className="p-middle">
          <span className="p-bubble" data-to={app.result ? 'none' : app.turn}>
            <Piece mark={app.turn} />
          </span>
          <p className="p-score" aria-label={T.score}>
            {app.score.X} : {app.score.O}
          </p>
        </div>
        <Player app={app} mark="O" />
      </div>
      <div className="p-board" role="group" aria-label={T.board} data-over={app.line ? '' : undefined}>
        {app.board.map((mark, i) => (
          <button key={i} className="p-cell" {...cellProps(app, i)}>
            <Pad turn={TURNS[i]} />
            {mark && (
              <span key={takenKey(app, i)} className={takenKey(app, i) ? 'p-no' : `p-land-${mark}`}>
                <Piece mark={mark} />
              </span>
            )}
          </button>
        ))}
      </div>
      <p className="p-spoken" aria-live="polite">
        {!app.result && T.turn(heroName('pond', app.heroes[app.turn]))}
      </p>
    </div>
  </>
)

const Lotus = () => (
  <svg viewBox="0 0 200 130" className="p-lotus" aria-hidden>
    {[-72, 72, -50, 50, -26, 26, 0].map((a, i) => (
      <path
        key={a}
        d="M100 128C70 100 72 46 100 14c28 32 30 86 0 114z"
        fill={['#ff7fb2', '#ff7fb2', '#ff95c0', '#ff95c0', '#ffaccf', '#ffaccf', '#ffc6de'][i]}
        style={{ '--a': `${a}deg`, animationDelay: `${0.5 - i * 0.05}s` } as CSSProperties}
      />
    ))}
  </svg>
)

const LotusFront = () => (
  <svg viewBox="0 0 200 60" className="p-lotus-front" aria-hidden>
    <path d="M100 58C60 62 26 44 14 8c36 2 66 18 86 50z" fill="#ffb3d2" />
    <path d="M100 58c40 4 74-14 86-50-36 2-66 18-86 50z" fill="#ffb3d2" />
    <path d="M100 60C74 56 58 38 56 12c22 6 36 22 44 48zM100 60c26-4 42-22 44-48-22 6-36 22-44 48z" fill="#ffd8e8" />
  </svg>
)

const End = ({ app }: { app: App }) => {
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  return (
    <div className="p-end">
      <div className="p-petals" aria-hidden>
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${-(i * 0.73) % 6}s`, animationDuration: `${5 + (i % 4)}s` }} />
        ))}
      </div>
      <Water>
        <Ripples />
      </Water>
      <div className="p-field">
        <h2 role="status">{T[app.outcome!]}</h2>
        <div className="p-throne">
          <Lotus />
          {app.outcome === 'win' ? (
            <Hero hero={app.heroes[winner!]} mood="win" />
          ) : (
            <span className="p-friends">
              <Hero hero={app.heroes.X} mood="draw" />
              <Hero hero={app.heroes.O} mood="draw" />
            </span>
          )}
          <LotusFront />
        </div>
        <p className="p-result" aria-label={T.score}>
          <Hero hero={app.heroes.X} mood="turn" />
          <b>
            {app.score.X} : {app.score.O}
          </b>
          <Hero hero={app.heroes.O} mood="turn" />
        </p>
        <button type="button" className="p-main" onClick={app.again}>
          <AgainIcon />
          {T.again}
        </button>
      </div>
    </div>
  )
}

const Pond = ({ app }: { app: App }) => (
  <div className="pond" data-screen={app.screen}>
    {app.screen === 'home' && <Home app={app} />}
    {app.screen === 'mode' && <ChooseMode app={app} />}
    {app.screen === 'level' && <ChooseLevel app={app} />}
    {app.screen === 'heroes' && <ChooseHeroes app={app} />}
    {app.screen === 'game' && (app.ended ? <End app={app} /> : <Game app={app} />)}
    <Top app={app} />
    <LeaveDialog app={app} prefix="p" art={<Hero hero={app.heroes.X} mood="turn" />} />
  </div>
)

export const pond: Direction = {
  id: 'pond',
  Component: Pond,
  Icon,
  // Water drops: short tones that glide up.
  sounds: {
    tap: [{ f: 500, to: 900, len: 0.08 }],
    X: [{ f: 900, to: 1300, len: 0.07, vol: 0.4 }, { f: 1100, to: 1500, at: 0.08, len: 0.08, vol: 0.4 }],
    O: [{ f: 320, to: 760, len: 0.14, vol: 0.7 }],
    taken: [{ f: 260, to: 200, len: 0.18 }],
    win: [392, 494, 587, 784, 988].map((f, i) => ({ f: f * 0.8, to: f, at: i * 0.12, len: 0.3 })),
    draw: [{ f: 392, to: 494, len: 0.22 }, { f: 494, to: 392, at: 0.24, len: 0.3 }],
    lose: [{ f: 392, to: 330, len: 0.25 }, { f: 392, to: 523, at: 0.28, len: 0.32 }],
  },
}
