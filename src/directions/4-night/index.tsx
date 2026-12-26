import '@fontsource-variable/handjet/wght.css'
import type { CSSProperties } from 'react'
import { LEVELS } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import { COMING_SOON } from '../../games'
import { LeaveDialog } from '../../shell/LeaveDialog'
import { SoundButton } from '../../shell/SoundButton'
import { cellProps, takenKey } from '../../shell/cell'
import { type Direction, HEROES } from '../../shell/types'
import type { App } from '../../shell/useApp'
import { T, heroName } from '../../texts'
import { Hero, Icon, NextGame, NightIcon, Piece, Robot, Score, Stars } from './art'
import { PixelDisc } from './pixels'
import './style.css'

const Top = ({ app }: { app: App }) => {
  const title = { home: T.appName, mode: T.who, level: T.bot, heroes: app.mode === 'two' ? T.chooseHeroes : T.chooseHero, game: '' }[app.screen]
  return (
    <header className="n-top">
      {app.screen !== 'home' && (
        <button type="button" className="n-key" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
          <NightIcon name={app.screen === 'game' ? 'home' : 'back'} />
        </button>
      )}
      <h1>{title}</h1>
      <SoundButton app={app} className="n-key" icon={<NightIcon name={app.sound.on ? 'loud' : 'mute'} />} />
    </header>
  )
}

const SHOWCASE: (Mark | null)[] = ['O', null, 'X', null, 'X', 'O', 'X', 'O', null]

const Home = ({ app }: { app: App }) => (
  <>
    <PixelDisc size={28} className="n-moon" />
    <div className="n-street" />
    <div className="n-field">
      <button type="button" className="n-house" onClick={app.openGame}>
        <i className="n-roof" />
        <strong>{T.games['tic-tac-toe']}</strong>
        <span className="n-windows" aria-hidden>
          {SHOWCASE.map((mark, i) => (
            <i key={i} data-lit={mark ?? undefined}>
              {mark && <Piece mark={mark} />}
            </i>
          ))}
        </span>
        <span className="n-door">
          <NightIcon name="play" />
        </span>
      </button>
      {COMING_SOON.map((game) => (
        <div key={game} className={`n-asleep n-asleep-${game}`}>
          <i className="n-roof" />
          <NightIcon name="sleep" className="n-zzz" />
          <span className="n-dark-window">
            <NextGame game={game} />
          </span>
          <b>{T.games[game]}</b>
          <span>{T.soon}</span>
        </div>
      ))}
    </div>
  </>
)

const ChooseMode = ({ app }: { app: App }) => {
  const friend = app.heroes.O === 'bot' ? (app.heroes.X === 1 ? 0 : 1) : app.heroes.O
  return (
    <div className="n-field n-mode">
      <button type="button" className="n-big-window" onClick={() => app.chooseMode('two')}>
        <span className="n-room">
          <Hero hero={app.heroes.X} mood="turn" />
          <Hero hero={friend} mood="turn" />
        </span>
        <strong>{T.two}</strong>
      </button>
      <button type="button" className="n-big-window n-bot-room" onClick={() => app.chooseMode('bot')}>
        <span className="n-room">
          <Hero hero={app.heroes.X} mood="turn" />
          <Hero hero="bot" mood="turn" />
        </span>
        <strong>{T.bot}</strong>
      </button>
    </div>
  )
}

/** Three floors: the higher, the harder. */
const ChooseLevel = ({ app }: { app: App }) => (
  <div className="n-field n-tower">
    <i className="n-roof" />
    {[...LEVELS].reverse().map((level) => (
      <button type="button" key={level} className={`n-floor n-${level}`} onClick={() => app.chooseLevel(level)}>
        <span className="n-room">
          <Robot level={level} />
        </span>
        <span className="n-floor-name">
          <strong>{T.levels[level]}</strong>
          <span className="n-power" aria-hidden>
            {LEVELS.map((l, n) => (
              <i key={l} data-on={n <= LEVELS.indexOf(level) || undefined} />
            ))}
          </span>
        </span>
      </button>
    ))}
  </div>
)

const Chooser = ({ app, mark }: { app: App; mark: Mark }) => {
  const name = heroName('night', app.heroes[mark])
  return (
    <div className={`n-chooser n-side-${mark}`}>
      <Piece mark={mark} />
      <button type="button" className="n-room" onClick={() => app.turnHero(mark, 1)} aria-label={`${name}. ${T.otherHero}`}>
        <Hero key={app.heroes[mark]} hero={app.heroes[mark]} mood="turn" />
      </button>
      <strong>{name}</strong>
      <div className="n-arrows">
        <button type="button" className="n-key" onClick={() => app.turnHero(mark, -1)} aria-label={T.previousHero}>
          <NightIcon name="back" />
        </button>
        <button type="button" className="n-key" onClick={() => app.turnHero(mark, 1)} aria-label={T.otherHero}>
          <NightIcon name="next" />
        </button>
      </div>
    </div>
  )
}

const ChooseHeroes = ({ app }: { app: App }) => (
  <div className="n-field n-heroes">
    {app.mode === 'two' ? (
      <div className="n-duo">
        <Chooser app={app} mark="X" />
        <Chooser app={app} mark="O" />
      </div>
    ) : (
      <div className="n-crowd">
        {HEROES.map((h) => (
          <button type="button" key={h} aria-pressed={app.heroes.X === h} onClick={() => app.chooseHero('X', h)}>
            <span className="n-room">
              <Hero hero={h} mood={app.heroes.X === h ? 'turn' : 'wait'} />
            </span>
            {heroName('night', h)}
          </button>
        ))}
      </div>
    )}
    <button type="button" className="n-main" onClick={app.startGame}>
      <NightIcon name="play" />
      {T.play}
    </button>
  </div>
)

const Player = ({ app, mark }: { app: App; mark: Mark }) => (
  <div className={`n-player n-side-${mark}`} data-mood={app.mood(mark)}>
    <NightIcon name="arrow" className="n-pointer" />
    <span className="n-room">
      <Hero hero={app.heroes[mark]} mood={app.mood(mark)} />
      <NightIcon name="sleep" className="n-zzz" />
    </span>
    <span className="n-plate">
      <Piece mark={mark} />
      <Score value={app.score[mark]} />
    </span>
  </div>
)

const Game = ({ app }: { app: App }) => (
  <div className="n-game">
    <PixelDisc size={28} className="n-game-moon" />
    <div className="n-attic">
      <i className="n-roof" />
      <Player app={app} mark="X" />
      <Player app={app} mark="O" />
    </div>
    <div className="n-wall">
      <div className="n-board" role="group" aria-label={T.board} data-over={app.line ? '' : undefined}>
        {app.board.map((mark, i) => (
          <button key={i} className="n-cell" {...cellProps(app, i)}>
            {mark && (
              <span key={takenKey(app, i)} className={takenKey(app, i) ? 'n-no' : 'n-pop'}>
                <Piece mark={mark} />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
    <p className="n-spoken" aria-live="polite">
      {!app.result && T.turn(heroName('night', app.heroes[app.turn]))}
    </p>
  </div>
)

const BURSTS = [
  { x: 16, y: 24, c: '#c8f53c', d: 0 },
  { x: 84, y: 18, c: '#ff4fa0', d: 0.5 },
  { x: 90, y: 46, c: '#ffe066', d: 0.9 },
  { x: 9, y: 50, c: '#ffa3d1', d: 1.3 },
]

const End = ({ app }: { app: App }) => {
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  return (
    <div className="n-end">
      {app.outcome === 'win' &&
        BURSTS.map(({ x, y, c, d }) => (
          <span key={x} className="n-burst" style={{ left: `${x}%`, top: `${y}%`, '--c': c, animationDelay: `${d}s` } as CSSProperties} />
        ))}
      <div className="n-field">
        <h2 role="status">{T[app.outcome!]}</h2>
        <div className="n-scene">
          <PixelDisc size={36} className="n-full-moon" />
          <span className="n-on-roof">
            {app.outcome === 'win' ? (
              <Hero hero={app.heroes[winner!]} mood="win" />
            ) : (
              <>
                <Hero hero={app.heroes.X} mood="draw" />
                <Hero hero={app.heroes.O} mood="draw" />
              </>
            )}
          </span>
        </div>
        <div className="n-ridge">
          <p className="n-result" aria-label={T.score}>
            <Hero hero={app.heroes.X} mood="turn" />
            <Score value={app.score.X} />
            <i>:</i>
            <Score value={app.score.O} />
            <Hero hero={app.heroes.O} mood="turn" />
          </p>
          <button type="button" className="n-main" onClick={app.again}>
            <NightIcon name="again" />
            {T.again}
          </button>
        </div>
      </div>
    </div>
  )
}

const Night = ({ app }: { app: App }) => (
  <div className="night" data-screen={app.screen}>
    <Stars />
    {app.screen === 'home' && <Home app={app} />}
    {app.screen === 'mode' && <ChooseMode app={app} />}
    {app.screen === 'level' && <ChooseLevel app={app} />}
    {app.screen === 'heroes' && <ChooseHeroes app={app} />}
    {app.screen === 'game' && (app.ended ? <End app={app} /> : <Game app={app} />)}
    <Top app={app} />
    <LeaveDialog app={app} prefix="n" art={<Hero hero={app.heroes.X} mood="turn" />} play={<NightIcon name="play" />} home={<NightIcon name="home" />} />
  </div>
)

const chip = (f: number, at: number, len: number, vol = 0.16) => ({ f, at, len, vol, wave: 'square' as const })

export const night: Direction = {
  id: 'night',
  Component: Night,
  Icon,
  // An old game console, but quiet.
  sounds: {
    tap: [chip(660, 0, 0.05)],
    X: [chip(523, 0, 0.06), chip(784, 0.06, 0.09)],
    O: [chip(784, 0, 0.06), chip(523, 0.06, 0.09)],
    taken: [chip(196, 0, 0.07), chip(196, 0.1, 0.07)],
    win: [523, 659, 784, 1047, 784, 1047, 1319].map((f, i) => chip(f, i * 0.09, i === 6 ? 0.3 : 0.1)),
    draw: [chip(523, 0, 0.1), chip(587, 0.1, 0.1), chip(523, 0.2, 0.2)],
    lose: [chip(523, 0, 0.12), chip(440, 0.13, 0.12), chip(494, 0.26, 0.24)],
  },
}
