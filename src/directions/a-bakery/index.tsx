import '@fontsource-variable/nunito/wght.css'
import { LEVELS } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import { COMING_SOON } from '../../games'
import { LeaveDialog } from '../../shell/LeaveDialog'
import { SoundButton } from '../../shell/SoundButton'
import { cellProps, takenKey } from '../../shell/cell'
import { AgainIcon, BackIcon, HomeIcon, PlayIcon } from '../../shell/icons'
import { type Direction, HEROES, type HeroId } from '../../shell/types'
import type { App } from '../../shell/useApp'
import { T, heroName } from '../../texts'
import { Cake, Cup, Hero, Icon, NextGame, Piece, Robot, Shades } from './art'
import './style.css'

const name = (hero: HeroId) => heroName('bakery', hero)

const Top = ({ app }: { app: App }) => (
  <header className="a-top" data-home={app.screen === 'home' || undefined}>
    {app.screen !== 'home' && (
      <button type="button" className="a-knob" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
        {app.screen === 'game' ? <HomeIcon /> : <BackIcon />}
      </button>
    )}
    <h1>{app.screen === 'home' || app.screen === 'game' ? T.appName : T.who}</h1>
    <SoundButton app={app} className="a-knob" />
  </header>
)

const SHOWCASE: (Mark | null)[] = ['X', null, 'O', 'O', 'X', null, null, 'O', 'X']

const Home = ({ app }: { app: App }) => (
  <div className="a-page a-home">
    <button type="button" className="a-card" onClick={app.openGame}>
      <span className="a-box" aria-hidden>
        {SHOWCASE.map((mark, i) => (
          <i key={i}>
            <Cup />
            {mark && <Piece mark={mark} />}
          </i>
        ))}
      </span>
      <strong>{T.games['tic-tac-toe']}</strong>
    </button>
    <div className="a-soon">
      {COMING_SOON.map((game) => (
        <div key={game}>
          <NextGame game={game} />
          <b>{T.games[game]}</b>
          <small>{T.soon}</small>
        </div>
      ))}
    </div>
  </div>
)

const Side = ({ app, mark }: { app: App; mark: Mark }) => {
  const hero = app.heroes[mark]
  const inner = (
    <>
      <Hero key={hero} hero={hero} mood="turn" />
      <span className="a-tag">
        <Piece mark={mark} />
        <b>{name(hero)}</b>
      </span>
    </>
  )
  return app.mode === 'two' ? (
    <button type="button" className="a-side" data-mark={mark} aria-pressed={app.picking === mark} aria-label={`${name(hero)}, ${T.marks[mark]}`} onClick={() => app.pickFor(mark)}>
      {inner}
    </button>
  ) : (
    <div className="a-side" data-mark={mark} data-on={mark === 'X' || undefined}>
      {inner}
    </div>
  )
}

const Setup = ({ app }: { app: App }) => {
  const other = app.heroes.O === 'bot' ? (app.heroes.X === 1 ? 0 : 1) : app.heroes.O
  return (
    <div className="a-page a-setup" data-mode={app.mode}>
      <div className="a-modes" role="group" aria-label={T.players}>
        {(['two', 'bot'] as const).map((mode) => (
          <button type="button" key={mode} aria-pressed={app.mode === mode} onClick={() => app.switchMode(mode)}>
            <span>
              <Hero hero={app.heroes.X} mood="turn" />
              <Hero hero={mode === 'two' ? other : 'bot'} mood="turn" />
            </span>
            {T[mode]}
          </button>
        ))}
      </div>
      <div className="a-duel">
        <Side app={app} mark="X" />
        <Side app={app} mark="O" />
      </div>
      <div className="a-shelf" role="group" aria-label={app.mode === 'two' ? T.chooseHeroes : T.chooseHero}>
        {HEROES.map((h) => {
          const owner = app.heroes.X === h ? 'X' : app.heroes.O === h ? 'O' : undefined
          return (
            <button type="button" key={h} data-owner={owner} aria-pressed={!!owner} aria-label={T.chosenBy(name(h), owner && T.marks[owner])} onClick={() => app.pickHero(h)}>
              <Hero hero={h} mood="turn" />
              {owner && <Piece mark={owner} />}
            </button>
          )
        })}
      </div>
      {app.mode === 'two' ? (
        <button type="button" className="a-main" onClick={app.startGame}>
          <PlayIcon />
          {T.play}
        </button>
      ) : (
        <div className="a-levels">
          {LEVELS.map((level, i) => (
            <button type="button" key={level} onClick={() => app.startLevel(level)}>
              <Cake tiers={i + 1} />
              {T.levels[level]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

const Player = ({ app, mark }: { app: App; mark: Mark }) => (
  <div className="a-player" data-mood={app.mood(mark)} data-mark={mark}>
    <Hero hero={app.heroes[mark]} mood={app.mood(mark)} />
  </div>
)

const Score = ({ app }: { app: App }) => (
  <div className="a-score" role="group" aria-label={T.score}>
    {(['X', 'O'] as const).map((mark) => (
      <span key={mark} data-on={app.mood(mark) === 'turn' || app.mood(mark) === 'win' || undefined}>
        <Piece mark={mark} />
        <b key={app.score[mark]}>{app.score[mark]}</b>
      </span>
    ))}
  </div>
)

const Game = ({ app }: { app: App }) => (
  <div className="a-page a-game">
    <div className="a-group">
      <div className="a-players">
        <Player app={app} mark="X" />
        <Score app={app} />
        <Player app={app} mark="O" />
      </div>
      <div className="a-box a-board" role="group" aria-label={T.board}>
        {app.board.map((mark, i) => (
          <button key={i} {...cellProps(app, i)}>
            <Cup />
            {mark && (
              <span key={takenKey(app, i)} className={takenKey(app, i) ? 'a-no' : 'a-drop'} style={{ '--n': app.line?.indexOf(i) }}>
                <Piece mark={mark} />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
    <p className="spoken" aria-live="polite">
      {!app.result && T.turn(name(app.heroes[app.turn]))}
    </p>
  </div>
)

const End = ({ app }: { app: App }) => {
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  return (
    <div className="a-page a-end">
      <div className="a-sprinkles" aria-hidden>
        {Array.from({ length: 22 }, (_, i) => (
          <i key={i} style={{ left: `${(i * 41) % 100}%`, animationDelay: `${-((i * 0.61) % 4)}s`, animationDuration: `${3.4 + (i % 5) * 0.5}s` }} />
        ))}
      </div>
      <h2 role="status">{T[app.outcome!]}</h2>
      <div className="a-party">
        <div className="a-stars">
          {winner ? (
            <span data-mark={winner}>
              <Hero hero={app.heroes[winner]} mood="win" />
            </span>
          ) : (
            (['X', 'O'] as const).map((mark) => (
              <span key={mark} data-mark={mark}>
                <Hero hero={app.heroes[mark]} mood="draw" />
              </span>
            ))
          )}
        </div>
        <i className="a-tier a-tier-3" />
        <div className="a-tier a-tier-2">
          <Score app={app} />
        </div>
        <i className="a-tier a-tier-1" />
        <i className="a-plate" />
      </div>
      <button type="button" className="a-main" onClick={app.again}>
        <AgainIcon />
        {T.again}
      </button>
    </div>
  )
}

const Bakery = ({ app }: { app: App }) => (
  <div className="kit a-root" data-screen={app.screen}>
    <Shades />
    <Top app={app} />
    {app.screen === 'home' ? <Home app={app} /> : app.screen !== 'game' ? <Setup app={app} /> : app.ended ? <End app={app} /> : <Game app={app} />}
    <LeaveDialog
      app={app}
      prefix="a"
      art={
        <svg viewBox="-6 -10 112 108" className="a-hero" aria-hidden>
          <Robot mood="turn" />
        </svg>
      }
    />
  </div>
)

export const bakery: Direction = {
  id: 'bakery',
  letter: 'А',
  short: true,
  morphs: true,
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
