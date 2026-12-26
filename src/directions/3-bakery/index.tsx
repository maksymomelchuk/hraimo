import '@fontsource-variable/nunito/wght.css'
import '@fontsource/yeseva-one/400.css'
import { LEVELS } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import { COMING_SOON } from '../../games'
import { LeaveDialog } from '../../shell/LeaveDialog'
import { SoundButton } from '../../shell/SoundButton'
import { cellProps, takenKey } from '../../shell/cell'
import { AgainIcon, BackIcon, HomeIcon, NextIcon, PlayIcon } from '../../shell/icons'
import { type Direction, HEROES, type HeroId } from '../../shell/types'
import type { App } from '../../shell/useApp'
import { T, heroName } from '../../texts'
import { Awning, Cake, Cup, Hero, Icon, NextGame, Piece, Robot, Shades } from './art'
import './style.css'

const Top = ({ app }: { app: App }) => {
  const title = { home: T.appName, mode: T.who, level: T.bot, heroes: app.mode === 'two' ? T.chooseHeroes : T.chooseHero, game: null }[app.screen]
  return (
    <header className="b-top">
      <Awning />
      {app.screen !== 'home' && (
        <button type="button" className="b-knob" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
          {app.screen === 'game' ? <HomeIcon /> : <BackIcon />}
        </button>
      )}
      {title && <h1 className="b-sign">{title}</h1>}
      <SoundButton app={app} className="b-knob b-sound" />
    </header>
  )
}

const SHOWCASE: (Mark | null)[] = ['X', null, 'O', 'O', 'X', 'X', null, 'O', null]

const Home = ({ app }: { app: App }) => (
  <div className="b-field">
    <button type="button" className="b-ready" onClick={app.openGame}>
      <span className="b-tray" aria-hidden>
        {SHOWCASE.map((mark, i) => (
          <i key={i}>
            <Cup />
            {mark && <Piece mark={mark} />}
          </i>
        ))}
      </span>
      <strong>{T.games['tic-tac-toe']}</strong>
      <span className="b-go">
        <PlayIcon />
      </span>
    </button>
    <i className="b-plank b-plank-1" />
    {COMING_SOON.map((game) => (
      <div key={game} className={`b-soon b-soon-${game}`}>
        <span className="b-tag">{T.soon}</span>
        <span className="b-dome">
          <NextGame game={game} />
        </span>
        <b>{T.games[game]}</b>
      </div>
    ))}
    <i className="b-plank b-plank-2" />
  </div>
)

const Niche = ({ heroes, name, onClick }: { heroes: HeroId[]; name: string; onClick: () => void }) => (
  <button type="button" className="b-niche" onClick={onClick}>
    <span className="b-window">
      {heroes.map((h) => (
        <Hero key={h} hero={h} mood="turn" />
      ))}
    </span>
    <i className="b-plank" />
    <strong>{name}</strong>
  </button>
)

const ChooseMode = ({ app }: { app: App }) => {
  const friend = app.heroes.O === 'bot' ? (app.heroes.X === 1 ? 0 : 1) : app.heroes.O
  return (
    <div className="b-field b-mode">
      <Niche heroes={[app.heroes.X, friend]} name={T.two} onClick={() => app.chooseMode('two')} />
      <Niche heroes={[app.heroes.X, 'bot']} name={T.bot} onClick={() => app.chooseMode('bot')} />
    </div>
  )
}

const ChooseLevel = ({ app }: { app: App }) => (
  <div className="b-field b-level">
    {LEVELS.map((level, i) => (
      <button type="button" key={level} className="b-shelf" onClick={() => app.chooseLevel(level)}>
        <span className="b-goods">
          <svg viewBox="-6 -14 112 112" className="b-toaster" aria-hidden>
            <Robot mood="turn" level={level} />
          </svg>
          <Cake tiers={i + 1} />
        </span>
        <i className="b-plank" />
        <strong>{T.levels[level]}</strong>
      </button>
    ))}
  </div>
)

const Chooser = ({ app, mark }: { app: App; mark: Mark }) => {
  const name = heroName('bakery', app.heroes[mark])
  return (
    <div className="b-chooser">
      <span className="b-window">
        <Piece mark={mark} />
        <button type="button" className="b-chosen" onClick={() => app.turnHero(mark, 1)} aria-label={`${name}. ${T.otherHero}`}>
          <Hero key={app.heroes[mark]} hero={app.heroes[mark]} mood="turn" />
        </button>
      </span>
      <i className="b-plank" />
      <strong>{name}</strong>
      <div className="b-arrows">
        <button type="button" className="b-knob" onClick={() => app.turnHero(mark, -1)} aria-label={T.previousHero}>
          <BackIcon />
        </button>
        <button type="button" className="b-knob" onClick={() => app.turnHero(mark, 1)} aria-label={T.otherHero}>
          <NextIcon />
        </button>
      </div>
    </div>
  )
}

const ChooseHeroes = ({ app }: { app: App }) => (
  <div className="b-field b-heroes">
    {app.mode === 'two' ? (
      <div className="b-duo">
        <Chooser app={app} mark="X" />
        <Chooser app={app} mark="O" />
      </div>
    ) : (
      <div className="b-crowd">
        {[HEROES.slice(0, 3), HEROES.slice(3)].map((row, r) => (
          <div key={r} className="b-row">
            {row.map((h) => (
              <button type="button" key={h} aria-pressed={app.heroes.X === h} onClick={() => app.chooseHero('X', h)}>
                <Hero hero={h} mood={app.heroes.X === h ? 'turn' : 'wait'} />
                <span>{heroName('bakery', h)}</span>
              </button>
            ))}
            <i className="b-plank" />
          </div>
        ))}
      </div>
    )}
    <button type="button" className="b-main" onClick={app.startGame}>
      <PlayIcon />
      {T.play}
    </button>
  </div>
)

const Player = ({ app, mark }: { app: App; mark: Mark }) => (
  <div className={`b-player b-side-${mark}`} data-mood={app.mood(mark)}>
    <span className="b-lift">
      <span className="b-glow" />
      <Hero hero={app.heroes[mark]} mood={app.mood(mark)} />
      <i className="b-plate" />
      <i className="b-stem" />
    </span>
    <span className="b-price">
      <Piece mark={mark} />
      {app.score[mark]}
    </span>
  </div>
)

const Game = ({ app }: { app: App }) => (
  <div className="b-game">
    <div className="b-board" role="group" aria-label={T.board} data-over={app.line ? '' : undefined}>
      {app.board.map((mark, i) => (
        <button key={i} className="b-cell" {...cellProps(app, i)}>
          <Cup />
          {mark && (
            <span key={takenKey(app, i)} className={takenKey(app, i) ? 'b-no' : 'b-drop'}>
              <Piece mark={mark} />
            </span>
          )}
        </button>
      ))}
    </div>
    <div className="b-counter">
      <Player app={app} mark="X" />
      <Player app={app} mark="O" />
    </div>
    <p className="b-spoken" aria-live="polite">
      {!app.result && T.turn(heroName('bakery', app.heroes[app.turn]))}
    </p>
  </div>
)

const End = ({ app }: { app: App }) => {
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  return (
    <div className="b-end">
      <div className="b-sprinkles" aria-hidden>
        {Array.from({ length: 26 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 41) % 100}%`, animationDelay: `${-((i * 0.61) % 4)}s`, animationDuration: `${3 + (i % 5) * 0.5}s` }} />
        ))}
      </div>
      <div className="b-field">
        <h2 role="status">{T[app.outcome!]}</h2>
        <div className="b-party">
          <span className="b-top-of-cake">
            {app.outcome === 'win' ? (
              <Hero hero={app.heroes[winner!]} mood="win" />
            ) : (
              <>
                <Hero hero={app.heroes.X} mood="draw" />
                <Hero hero={app.heroes.O} mood="draw" />
              </>
            )}
          </span>
          <span className="b-tier b-tier-3" />
          <span className="b-tier b-tier-2">
            <span className="b-result" role="group" aria-label={T.score}>
              <Hero hero={app.heroes.X} mood="turn" />
              {app.score.X} : {app.score.O}
              <Hero hero={app.heroes.O} mood="turn" />
            </span>
          </span>
          <span className="b-tier b-tier-1" />
          <i className="b-plate" />
        </div>
        <button type="button" className="b-main" onClick={app.again}>
          <AgainIcon />
          {T.again}
        </button>
      </div>
    </div>
  )
}

const Bakery = ({ app }: { app: App }) => (
  <div className="bakery" data-screen={app.screen}>
    <Shades />
    {app.screen === 'home' && <Home app={app} />}
    {app.screen === 'mode' && <ChooseMode app={app} />}
    {app.screen === 'level' && <ChooseLevel app={app} />}
    {app.screen === 'heroes' && <ChooseHeroes app={app} />}
    {app.screen === 'game' && (app.ended ? <End app={app} /> : <Game app={app} />)}
    <Top app={app} />
    <LeaveDialog app={app} prefix="b" art={<Hero hero={app.heroes.X} mood="turn" />} />
  </div>
)

export const bakery: Direction = {
  id: 'bakery',
  Component: Bakery,
  Icon,
  // A small bell and soft bites.
  sounds: {
    tap: [{ f: 1050, len: 0.09, wave: 'triangle', vol: 0.35 }],
    X: [{ f: 440, to: 330, len: 0.09, wave: 'triangle' }, { f: 880, at: 0.07, len: 0.16, wave: 'triangle', vol: 0.4 }],
    O: [{ f: 330, to: 440, len: 0.09, wave: 'triangle' }, { f: 660, at: 0.07, len: 0.18, wave: 'triangle', vol: 0.4 }],
    taken: [{ f: 180, len: 0.08, wave: 'triangle' }, { f: 160, at: 0.1, len: 0.1, wave: 'triangle' }],
    win: [784, 988, 1175, 988, 1568].map((f, i) => ({ f, at: i * 0.11, len: 0.3, wave: 'triangle' as const, vol: 0.45 })),
    draw: [{ f: 659, len: 0.2, wave: 'triangle' }, { f: 784, at: 0.18, len: 0.3, wave: 'triangle' }],
    lose: [{ f: 659, len: 0.2, wave: 'triangle' }, { f: 523, at: 0.18, len: 0.2, wave: 'triangle' }, { f: 587, at: 0.38, len: 0.34, wave: 'triangle' }],
  },
}
