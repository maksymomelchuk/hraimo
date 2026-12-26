import '@fontsource-variable/rubik/wght.css'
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
const NAMES = ['ginger', 'pampushka', 'croissant', 'cookie', 'waffle']
const name = (hero: HeroId) => heroName('oven', hero)

const Hero = (p: { hero: HeroId; mood: Mood; level?: Level }) => <RenderedHero pictures={PICTURES} names={NAMES} {...p} />
const Piece = ({ mark }: { mark: Mark }) => <img className="o-piece" src={PICTURES[mark.toLowerCase()]} alt="" draggable={false} />

/** Where the camera looks. Nothing below is ever taken away: the camera moves and everybody walks to a new place. */
type View = 'shop' | 'counter' | 'tray' | 'party'
const viewOf = (app: App): View => (app.screen === 'home' ? 'shop' : app.screen !== 'game' ? 'counter' : app.ended ? 'party' : 'tray')

const Top = ({ app }: { app: App }) => (
  <header className="o-top">
    {app.screen !== 'home' && (
      <button type="button" className="o-knob" onClick={app.goBack} aria-label={app.screen === 'game' ? T.home : T.back}>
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
    <SoundButton app={app} className="o-knob" />
  </header>
)

const SHOWCASE: (Mark | null)[] = ['X', null, 'O', 'O', 'X', null, null, 'O', 'X']

const Shop = ({ app, active }: { app: App; active: boolean }) => (
  <div className="o-wall" inert={!active}>
    <h1>{T.appName}</h1>
    <button type="button" className="o-first" onClick={app.openGame}>
      <span className="o-tray" aria-hidden>
        <img src={PICTURES.tray} alt="" />
        {SHOWCASE.map((mark, i) => (
          <i key={i}>{mark && <Piece mark={mark} />}</i>
        ))}
      </span>
      <i className="o-plank" />
      <strong>{T.games['tic-tac-toe']}</strong>
    </button>
    <div className="o-soon">
      {COMING_SOON.map((game) => (
        <div key={game}>
          <img src={PICTURES[game === 'pairs' ? 'pairs' : 'boat']} alt="" />
        </div>
      ))}
      <i className="o-plank" />
      {COMING_SOON.map((game) => (
        <p key={game}>
          <b>{T.games[game]}</b>
          <small>{T.soon}</small>
        </p>
      ))}
    </div>
    <img className="o-oven" src={PICTURES.oven} alt="" />
  </div>
)

/** Place of a hero on the table; the style sheet knows the coordinates. */
const spotOf = (app: App, view: View, hero: HeroId): string => {
  const mark = app.heroes.X === hero ? 'X' : app.heroes.O === hero ? 'O' : null
  if (view === 'shop' || view === 'counter') {
    if (hero === 'bot') return app.mode === 'bot' ? 'robot' : 'away'
    return `row-${hero}${app.mode === 'bot' && hero > 2 ? '-close' : ''}`
  }
  if (!mark) return 'away'
  if (view === 'tray') return `play-${mark}`
  if (app.result?.kind !== 'win') return `both-${mark}`
  return app.result.winner === mark ? 'best' : 'away'
}

const Table = ({ app, view }: { app: App; view: View }) => {
  const choosing = view === 'counter'
  return (
    <div className="o-table">
      <img className="o-stand" src={PICTURES.stand} alt="" />
      <div className="o-guests" role="group" aria-label={app.mode === 'two' ? T.chooseHeroes : T.chooseHero} inert={!choosing}>
        {([...HEROES, 'bot'] as const).map((h) => {
          const owner = app.heroes.X === h ? 'X' : app.heroes.O === h ? 'O' : undefined
          const mood = owner && app.screen === 'game' ? (view === 'party' ? 'win' : app.mood(owner)) : 'turn'
          const art = (
            <>
              <i className="o-shade" />
              <Hero hero={h} mood={mood} />
              {owner && choosing && <Piece mark={owner} />}
            </>
          )
          const shared = { className: 'o-guest', 'data-spot': spotOf(app, view, h), 'data-owner': owner, 'data-mood': mood }
          return h === 'bot' ? (
            <div key={h} {...shared}>
              {art}
            </div>
          ) : (
            <button type="button" key={h} {...shared} aria-pressed={!!owner} aria-label={T.chosenBy(name(h), owner && T.marks[owner])} onClick={() => app.pickHero(h)}>
              {art}
            </button>
          )
        })}
      </div>

      {app.screen === 'game' && (
        <>
          <Score app={app} />
          {/* A new round is a new tray out of the oven. */}
          <div key={`${app.ended}-${app.fresh}`} className="o-tray o-board" role="group" aria-label={T.board} data-away={app.ended || undefined} inert={app.ended}>
            <img src={PICTURES.tray} alt="" />
            {app.board.map((mark, i) => (
              <button key={i} {...cellProps(app, i)}>
                {mark && (
                  <span key={takenKey(app, i)} className={takenKey(app, i) ? 'o-no' : app.last === i ? 'o-put' : ''} style={{ '--n': app.line?.indexOf(i) }}>
                    <Piece mark={mark} />
                    {app.last === i && !takenKey(app, i) && <img className="o-tongs" src={PICTURES.tongs} alt="" />}
                  </span>
                )}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="spoken" aria-live="polite">
        {view === 'tray' && !app.result && T.turn(name(app.heroes[app.turn]))}
      </p>
    </div>
  )
}

const Score = ({ app }: { app: App }) => (
  <div className="o-score" role="group" aria-label={T.score}>
    {(['X', 'O'] as const).map((mark) => (
      <span key={mark} data-on={['turn', 'win'].includes(app.mood(mark)) || undefined}>
        <Piece mark={mark} />
        <b key={app.score[mark]}>{app.score[mark]}</b>
      </span>
    ))}
  </div>
)

const Controls = ({ app, view }: { app: App; view: View }) => (
  <>
    <div className="o-controls" data-shown={view === 'counter' || undefined} inert={view !== 'counter'}>
      <div className="o-modes" role="group" aria-label={T.players}>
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
      {app.mode === 'two' ? (
        <button type="button" className="o-main" onClick={app.startGame}>
          <PlayIcon />
          {T.play}
        </button>
      ) : (
        <div className="o-levels">
          {LEVELS.map((level, i) => (
            <button type="button" key={level} onClick={() => app.startLevel(level)}>
              <Hero hero="bot" mood="turn" level={level} />
              {T.levels[level]}
              <span className="o-dots" aria-hidden>
                {LEVELS.map((l, k) => (
                  <i key={l} data-on={k <= i || undefined} />
                ))}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
    {view === 'party' && (
      <>
        <h2 role="status">{T[app.outcome!]}</h2>
        <div className="o-controls" data-shown>
          <button type="button" className="o-main" onClick={app.again}>
            <AgainIcon />
            {T.again}
          </button>
        </div>
      </>
    )}
  </>
)

const Oven = ({ app }: { app: App }) => {
  const view = viewOf(app)
  return (
    <div className="kit o-root" data-view={view} data-mode={app.mode}>
      <div className="o-tiles" />
      <Shop app={app} active={view === 'shop'} />
      <Table app={app} view={view} />
      <Controls app={app} view={view} />
      <Top app={app} />
      <LeaveDialog app={app} prefix="o" art={<Hero hero={app.heroes.X} mood="turn" />} />
    </div>
  )
}

const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <defs>
      <radialGradient id="oi-bg" cx=".5" cy=".55" r=".75">
        <stop offset="0" stopColor="#ffc266" />
        <stop offset="1" stopColor="#e8586f" />
      </radialGradient>
    </defs>
    <rect width="100" height="100" fill="url(#oi-bg)" />
    <image href={PICTURES['ginger-glad']} x="6" y="7" width="88" height="88" />
  </svg>
)

export const oven: Direction = {
  id: 'oven',
  letter: 'Г',
  short: true,
  Component: Oven,
  Icon,
  // Wood, tin and the bell of the oven.
  sounds: {
    tap: [{ f: 520, to: 390, len: 0.06, wave: 'triangle', vol: 0.6 }],
    X: [{ f: 2100, len: 0.03, wave: 'triangle', vol: 0.2 }, { f: 300, to: 170, at: 0.17, len: 0.11, wave: 'triangle', vol: 0.9 }],
    O: [{ f: 2500, len: 0.03, wave: 'triangle', vol: 0.2 }, { f: 420, to: 240, at: 0.17, len: 0.12, wave: 'triangle', vol: 0.9 }],
    taken: [{ f: 230, len: 0.06, wave: 'triangle', vol: 0.7 }, { f: 210, at: 0.1, len: 0.08, wave: 'triangle', vol: 0.7 }],
    win: [{ f: 1760, len: 0.7, vol: 0.4 }, { f: 2640, len: 0.4, vol: 0.14 }, ...[659, 784, 988, 1319].map((f, i) => ({ f, at: 0.18 + i * 0.11, len: 0.3, wave: 'triangle' as const, vol: 0.45 }))],
    draw: [{ f: 1760, len: 0.6, vol: 0.35 }, { f: 784, at: 0.18, len: 0.3, wave: 'triangle', vol: 0.45 }],
    lose: [{ f: 1760, len: 0.6, vol: 0.35 }, { f: 659, at: 0.18, len: 0.22, wave: 'triangle' }, { f: 587, at: 0.38, len: 0.3, wave: 'triangle' }],
  },
}
