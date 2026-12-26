import '@fontsource/m-plus-rounded-1c/cyrillic-800.css'
import '@fontsource/m-plus-rounded-1c/latin-800.css'
import { LEVELS, type Level } from '../../engine/bot'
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
import './style.css'

const PICTURES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
const NAMES = ['cupcake', 'strawberry', 'croissant', 'icecream', 'pancakes']
const name = (hero: HeroId) => heroName('box', hero)

const Hero = (p: { hero: HeroId; mood: Mood; level?: Level }) => <RenderedHero pictures={PICTURES} names={NAMES} {...p} />
const Piece = ({ mark }: { mark: Mark }) => <img className="c-piece" src={PICTURES[mark.toLowerCase()]} alt="" draggable={false} />

const Top = ({ app }: { app: App }) => (
  <header className="c-top">
    {app.screen === 'home' ? (
      <h1>{T.appName}</h1>
    ) : (
      <button type="button" className="c-knob" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
        {app.screen === 'game' ? <HomeIcon /> : <BackIcon />}
      </button>
    )}
    {app.screen !== 'home' && app.screen !== 'game' && (
      <p key={app.mode + app.picking}>
        {app.mode === 'two' ? (
          <>
            <Piece mark={app.picking} />
            {T.picks}
          </>
        ) : (
          T.chooseHero
        )}
      </p>
    )}
    <SoundButton app={app} className="c-knob" />
  </header>
)

const SHOWCASE: (Mark | null)[] = ['X', null, 'O', 'O', 'X', null, null, 'O', 'X']

const Home = ({ app }: { app: App }) => (
  <div className="c-page c-home">
    <button type="button" className="c-lid" onClick={app.openGame}>
      <span className="c-tray" aria-hidden>
        <img src={PICTURES.tray} alt="" />
        {SHOWCASE.map((mark, i) => (
          <i key={i}>{mark && <Piece mark={mark} />}</i>
        ))}
      </span>
      <strong>{T.games['tic-tac-toe']}</strong>
    </button>
    <div className="c-soon">
      {COMING_SOON.map((game) => (
        <div key={game}>
          <img src={PICTURES[game === 'pairs' ? 'pairs' : 'boat']} alt="" />
          <b>{T.games[game]}</b>
          <small>{T.soon}</small>
        </div>
      ))}
    </div>
  </div>
)

const Setup = ({ app }: { app: App }) => (
  <div className="c-page c-setup" data-mode={app.mode}>
    <div className="c-modes" role="group" aria-label={T.players}>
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
    <div className="c-case" role="group" aria-label={app.mode === 'two' ? T.chooseHeroes : T.chooseHero}>
      {HEROES.map((h) => {
        const owner = app.heroes.X === h ? 'X' : app.heroes.O === h ? 'O' : undefined
        return (
          <button type="button" key={h} data-owner={owner} aria-pressed={!!owner} aria-label={T.chosenBy(name(h), owner && T.marks[owner])} onClick={() => app.pickHero(h)}>
            <Hero hero={h} mood="turn" />
            {owner && <Piece mark={owner} />}
          </button>
        )
      })}
      {/* The sixth place in the box: asleep until somebody wants to play with it. */}
      <button type="button" className="c-robot" data-owner={app.mode === 'bot' ? 'O' : undefined} aria-pressed={app.mode === 'bot'} aria-label={T.robot} onClick={() => app.switchMode(app.mode === 'bot' ? 'two' : 'bot')}>
        <Hero hero="bot" mood={app.mode === 'bot' ? 'turn' : 'wait'} />
        {app.mode === 'bot' && <Piece mark="O" />}
      </button>
    </div>
    {app.mode === 'two' ? (
      <button type="button" className="c-main" onClick={app.startGame}>
        <PlayIcon />
        {T.play}
      </button>
    ) : (
      <div className="c-levels">
        {LEVELS.map((level, i) => (
          <button type="button" key={level} onClick={() => app.startLevel(level)}>
            <Hero hero="bot" mood="turn" level={level} />
            {T.levels[level]}
            <span className="c-dots" aria-hidden>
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
  <div className="c-score" role="group" aria-label={T.score}>
    {(['X', 'O'] as const).map((mark) => (
      <span key={mark} data-on={['turn', 'win'].includes(app.mood(mark)) || undefined}>
        <Piece mark={mark} />
        <b key={app.score[mark]}>{app.score[mark]}</b>
      </span>
    ))}
  </div>
)

/** The box stays in view until the end; when a round is over it steps back and the result comes out from below. */
const Game = ({ app }: { app: App }) => {
  const moves = app.board.filter(Boolean).length
  const winner = app.result?.kind === 'win' ? app.result.winner : null
  return (
    <div className="c-page c-game" data-ended={app.ended || undefined}>
      <div className="c-table">
        <div
          className="c-tray c-board"
          role="group"
          aria-label={T.board}
          data-beat={moves ? moves % 2 : undefined}
          style={{ '--x': app.last === null ? 0 : (app.last % 3) - 1, '--y': app.last === null ? 0 : Math.floor(app.last / 3) - 1 }}
        >
          <img src={PICTURES.tray} alt="" />
          {app.board.map((mark, i) => (
            <button key={i} {...cellProps(app, i)} disabled={app.ended}>
              {mark && (
                <span key={takenKey(app, i)} className={takenKey(app, i) ? 'c-no' : 'c-drop'} style={{ '--n': app.line?.indexOf(i) }}>
                  <Piece mark={mark} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      {app.ended ? (
        <div className="c-end">
          <h2 role="status">{T[app.outcome!]}</h2>
          <div className="c-podium">
            <div className="c-heroes" data-pair={!winner || undefined}>
              {(['X', 'O'] as const)
                .filter((mark) => !winner || mark === winner)
                .map((mark) => (
                  <span key={mark} data-mark={mark}>
                    <Hero hero={app.heroes[mark]} mood="win" />
                  </span>
                ))}
            </div>
            <Score app={app} />
          </div>
          <button type="button" className="c-main" onClick={app.again}>
            <AgainIcon />
            {T.again}
          </button>
        </div>
      ) : (
        <div className="c-players">
          <div className="c-well" data-mark="X" data-mood={app.mood('X')}>
            <Hero hero={app.heroes.X} mood={app.mood('X')} />
          </div>
          <Score app={app} />
          <div className="c-well" data-mark="O" data-mood={app.mood('O')}>
            <Hero hero={app.heroes.O} mood={app.mood('O')} />
          </div>
        </div>
      )}
      <p className="spoken" aria-live="polite">
        {!app.result && T.turn(name(app.heroes[app.turn]))}
      </p>
    </div>
  )
}

const Box = ({ app }: { app: App }) => (
  <div className="kit c-root" data-screen={app.screen}>
    {app.screen === 'home' ? <Home app={app} /> : app.screen !== 'game' ? <Setup app={app} /> : <Game app={app} />}
    <Top app={app} />
    <LeaveDialog app={app} prefix="c" art={<Hero hero={app.heroes.X} mood="turn" />} />
  </div>
)

const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <defs>
      <linearGradient id="ci-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#ffb0c6" />
        <stop offset="1" stopColor="#f5668f" />
      </linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#ci-bg)" />
    <image href={PICTURES['cupcake-glad']} x="6" y="4" width="88" height="88" />
  </svg>
)

export const box: Direction = {
  id: 'box',
  letter: 'В',
  short: true,
  morphs: true,
  Component: Box,
  Icon,
  // Soft and round, like a finger in dough.
  sounds: {
    tap: [{ f: 340, to: 520, len: 0.08, vol: 0.6 }],
    X: [{ f: 260, to: 130, len: 0.13, vol: 0.9 }, { f: 700, at: 0.03, len: 0.08, vol: 0.25 }],
    O: [{ f: 200, to: 340, len: 0.15, vol: 0.9 }, { f: 900, at: 0.05, len: 0.08, vol: 0.2 }],
    taken: [{ f: 170, to: 120, len: 0.1, vol: 0.8 }, { f: 150, to: 110, at: 0.12, len: 0.1, vol: 0.8 }],
    win: [392, 523, 659, 784, 1047].map((f, i) => ({ f: f * 0.9, to: f, at: i * 0.1, len: 0.28, vol: 0.6 })),
    draw: [{ f: 440, to: 523, len: 0.2, vol: 0.6 }, { f: 523, to: 659, at: 0.2, len: 0.3, vol: 0.6 }],
    lose: [{ f: 523, to: 494, len: 0.2, vol: 0.6 }, { f: 440, to: 415, at: 0.2, len: 0.2, vol: 0.6 }, { f: 494, to: 523, at: 0.42, len: 0.34, vol: 0.6 }],
  },
}
