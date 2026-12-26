import '@fontsource-variable/geologica/wght.css'
import { LEVELS } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import { COMING_SOON } from '../../games'
import { LeaveDialog } from '../../shell/LeaveDialog'
import { SoundButton } from '../../shell/SoundButton'
import { RenderedHero, byName } from '../../shell/Sprite'
import { cellProps, takenKey } from '../../shell/cell'
import { AgainIcon, BackIcon, HomeIcon, PlayIcon } from '../../shell/icons'
import { type Direction, HEROES, type HeroId, type Mood } from '../../shell/types'
import type { App } from '../../shell/useApp'
import { T, heroName } from '../../texts'
import type { Level } from '../../engine/bot'
import './style.css'

const PICTURES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
const NAMES = ['cherry', 'cake', 'macaron', 'jelly', 'tartlet']
const name = (hero: HeroId) => heroName('tiny', hero)

const Hero = (p: { hero: HeroId; mood: Mood; level?: Level }) => <RenderedHero pictures={PICTURES} names={NAMES} {...p} />
const Piece = ({ mark }: { mark: Mark }) => <img className="t-piece" src={PICTURES[mark.toLowerCase()]} alt="" draggable={false} />

const Top = ({ app }: { app: App }) => (
  <header className="t-top">
    {app.screen === 'home' ? (
      <h1>{T.appName}</h1>
    ) : (
      <button type="button" className="t-knob" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
        {app.screen === 'game' ? <HomeIcon /> : <BackIcon />}
      </button>
    )}
    <SoundButton app={app} className="t-knob" />
  </header>
)

const Home = ({ app }: { app: App }) => (
  <div className="t-page t-home">
    <button type="button" className="t-open" onClick={app.openGame}>
      <i className="t-sun" />
      <span className="t-still" aria-hidden>
        <Piece mark="O" />
        <Piece mark="X" />
      </span>
      <strong>{T.games['tic-tac-toe']}</strong>
      <span className="t-go">
        <PlayIcon />
      </span>
    </button>
    <div className="t-soon">
      {COMING_SOON.map((game) => (
        <div key={game}>
          <img src={PICTURES[game === 'pairs' ? 'pairs' : 'boat']} alt="" />
          <span>
            <b>{T.games[game]}</b>
            <small>{T.soon}</small>
          </span>
        </div>
      ))}
    </div>
  </div>
)

const Setup = ({ app }: { app: App }) => (
  <div className="t-page t-setup" data-mode={app.mode}>
    <div className="t-modes" role="group" aria-label={T.players}>
      {(['two', 'bot'] as const).map((mode) => (
        <button type="button" key={mode} aria-pressed={app.mode === mode} onClick={() => app.switchMode(mode)}>
          <span>
            <Hero hero={app.heroes.X} mood="turn" />
            <Hero hero={mode === 'bot' ? 'bot' : app.heroes.O !== 'bot' ? app.heroes.O : app.heroes.X === 1 ? 0 : 1} mood="turn" />
          </span>
          {T[mode]}
        </button>
      ))}
    </div>
    <p className="t-ask" key={app.mode + app.picking}>
      {app.mode === 'two' ? (
        <>
          <Piece mark={app.picking} />
          {T.picks}
        </>
      ) : (
        T.chooseHero
      )}
    </p>
    <div className="t-table" role="group" aria-label={app.mode === 'two' ? T.chooseHeroes : T.chooseHero}>
      {HEROES.map((h) => {
        const owner = app.heroes.X === h ? 'X' : app.heroes.O === h ? 'O' : undefined
        return (
          <button type="button" key={h} data-owner={owner} aria-pressed={!!owner} aria-label={T.chosenBy(name(h), owner && T.marks[owner])} onClick={() => app.pickHero(h)}>
            <Hero hero={h} mood="turn" />
            {owner && <Piece mark={owner} />}
            <b>{name(h)}</b>
          </button>
        )
      })}
    </div>
    {app.mode === 'two' ? (
      <button type="button" className="t-main" onClick={app.startGame}>
        <PlayIcon />
        {T.play}
      </button>
    ) : (
      <div className="t-levels">
        {LEVELS.map((level, i) => (
          <button type="button" key={level} onClick={() => app.startLevel(level)}>
            <Hero hero="bot" mood="turn" level={level} />
            {T.levels[level]}
            <span aria-hidden>
              {LEVELS.map((l, k) => (
                <i key={l} data-on={k <= i || undefined} />
              ))}
            </span>
          </button>
        ))}
      </div>
    )}
  </div>
)

const Score = ({ app }: { app: App }) => (
  <div className="t-score" role="group" aria-label={T.score}>
    <b key={`x${app.score.X}`}>{app.score.X}</b>
    <i />
    <b key={`o${app.score.O}`}>{app.score.O}</b>
  </div>
)

const Game = ({ app }: { app: App }) => {
  const now = app.result?.kind === 'win' ? app.result.winner : app.turn
  return (
    <div className="t-page t-game">
      <div className="t-players" data-now={app.result?.kind === 'draw' ? undefined : now}>
        <i className="t-sun" />
        {(['X', 'O'] as const).map((mark) => (
          <div key={mark} className="t-player" data-mark={mark} data-mood={app.mood(mark)}>
            <Hero hero={app.heroes[mark]} mood={app.mood(mark)} />
            <Piece mark={mark} />
          </div>
        ))}
        <Score app={app} />
      </div>
      <div className="t-board" role="group" aria-label={T.board}>
        <svg viewBox="0 0 300 300" aria-hidden>
          <path d="M100 12v276M200 12v276M12 100h276M12 200h276" />
        </svg>
        {app.board.map((mark, i) => (
          <button key={i} {...cellProps(app, i)}>
            {mark && (
              <span key={takenKey(app, i)} className={takenKey(app, i) ? 't-no' : 't-drop'} style={{ '--n': app.line?.indexOf(i) }}>
                <Piece mark={mark} />
              </span>
            )}
          </button>
        ))}
        {app.line && (
          <svg viewBox="0 0 300 300" className="t-ribbon" aria-hidden>
            <Ribbon line={app.line} />
          </svg>
        )}
      </div>
      <p className="spoken" aria-live="polite">
        {!app.result && T.turn(name(app.heroes[app.turn]))}
      </p>
    </div>
  )
}

/** One stroke of raspberry sauce through the winning three. */
const Ribbon = ({ line }: { line: readonly number[] }) => {
  const at = (cell: number) => [50 + (cell % 3) * 100, 50 + Math.floor(cell / 3) * 100] as const
  const [ax, ay] = at(line[0]!)
  const [bx, by] = at(line[2]!)
  const dx = Math.sign(bx - ax) * 38
  const dy = Math.sign(by - ay) * 38
  return <path pathLength="1" d={`M${ax - dx} ${ay - dy}L${bx + dx} ${by + dy}`} />
}

const End = ({ app }: { app: App }) => {
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  return (
    <div className="t-page t-end">
      <i className="t-sun" />
      <h2 role="status">{T[app.outcome!]}</h2>
      <div className="t-stage-heroes" data-pair={!winner || undefined}>
        {(['X', 'O'] as const)
          .filter((mark) => !winner || mark === winner)
          .map((mark) => (
            <span key={mark} data-mark={mark}>
              <Hero hero={app.heroes[mark]} mood="win" />
            </span>
          ))}
        <img className="t-stand" src={PICTURES.stand} alt="" />
      </div>
      <div className="t-final">
        <Piece mark="X" />
        <Score app={app} />
        <Piece mark="O" />
      </div>
      <button type="button" className="t-main" onClick={app.again}>
        <AgainIcon />
        {T.again}
      </button>
    </div>
  )
}

const Tiny = ({ app }: { app: App }) => (
  <div className="kit t-root" data-screen={app.screen}>
    {app.screen === 'home' ? <Home app={app} /> : app.screen !== 'game' ? <Setup app={app} /> : app.ended ? <End app={app} /> : <Game app={app} />}
    <Top app={app} />
    <LeaveDialog app={app} prefix="t" art={<Hero hero={app.heroes.X} mood="turn" />} />
  </div>
)

const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <rect width="100" height="100" fill="#fff6f4" />
    <circle cx="50" cy="50" r="45" fill="#ffd9e2" />
    <image href={PICTURES.o} x="12" y="12" width="76" height="76" />
  </svg>
)

export const tiny: Direction = {
  id: 'tiny',
  letter: 'Б',
  short: true,
  morphs: true,
  Component: Tiny,
  Icon,
  // Porcelain and a small spoon.
  sounds: {
    tap: [{ f: 1320, len: 0.12, vol: 0.3 }],
    X: [{ f: 988, len: 0.3, vol: 0.4 }, { f: 1976, len: 0.14, vol: 0.12 }],
    O: [{ f: 1319, len: 0.34, vol: 0.4 }, { f: 2637, len: 0.14, vol: 0.12 }],
    taken: [{ f: 392, len: 0.12, vol: 0.4 }, { f: 370, at: 0.11, len: 0.14, vol: 0.4 }],
    win: [784, 988, 1175, 1568].map((f, i) => ({ f, at: i * 0.12, len: 0.5, vol: 0.38 })),
    draw: [{ f: 988, len: 0.35, vol: 0.4 }, { f: 1175, at: 0.17, len: 0.45, vol: 0.4 }],
    lose: [{ f: 988, len: 0.3, vol: 0.4 }, { f: 784, at: 0.17, len: 0.3, vol: 0.4 }, { f: 880, at: 0.36, len: 0.5, vol: 0.4 }],
  },
}
