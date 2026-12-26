import { useEffect } from 'react'
import './rubik.css'
import { LEVELS, type Level } from '../engine/bot'
import type { Mark } from '../engine/ticTacToe'
import { COMING_SOON } from '../games'
import { InstallButton, InstallHelp } from '../shell/InstallHelp'
import { LeaveDialog } from '../shell/LeaveDialog'
import { SoundButton } from '../shell/SoundButton'
import { RenderedHero, byName } from '../shell/Sprite'
import { cellProps, takenKey } from '../shell/cell'
import { AgainIcon, BackIcon, HomeIcon, PlayIcon } from '../shell/icons'
import { HEROES, type HeroId, type Mood } from '../shell/types'
import type { App } from '../shell/useApp'
import { T, heroName } from '../texts'
import { PairsBoard, PairsScore, PlayerBadge, SizeChoice, loadCards, pairsNews } from './Pairs'
import './kitchen.css'
import './pairs.css'

const PICTURES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
const NAMES = ['ginger', 'pampushka', 'croissant', 'cookie', 'waffle']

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
            {app.game === 'pairs' ? <PlayerBadge mark={app.picking} /> : <Piece mark={app.picking} />}
            {T.picks}
          </>
        ) : (
          T.chooseHero
        )}
      </p>
    )}
    <InstallButton app={app} className="o-knob o-knob-small" />
    <SoundButton app={app} className="o-knob" />
  </header>
)

const SHOWCASE: (Mark | null)[] = ['X', null, 'O', 'O', 'X', null, null, 'O', 'X']

const Shop = ({ app, active }: { app: App; active: boolean }) => (
  <div className="o-wall" inert={!active}>
    <h1>{T.appName}</h1>
    <i className="o-plank" />
    <i className="o-plank o-plank-low" />
    <button type="button" className="o-first" onClick={() => app.openGame('tic-tac-toe')}>
      <span className="o-tray" aria-hidden>
        <img src={PICTURES.tray} alt="" />
        {SHOWCASE.map((mark, i) => (
          <i key={i}>{mark && <Piece mark={mark} />}</i>
        ))}
      </span>
      <strong>{T.games['tic-tac-toe']}</strong>
    </button>
    <button type="button" className="o-next o-ready" data-game="pairs" style={{ '--side': -1 }} onClick={() => app.openGame('pairs')}>
      <img src={PICTURES.pairs} alt="" />
      <strong>{T.games.pairs}</strong>
    </button>
    {COMING_SOON.map((game) => (
      <div key={game} className="o-next" data-game={game} style={{ '--side': 1 }}>
        <img src={PICTURES.boat} alt="" />
        <p>
          <b>{T.games[game]}</b>
          <small>{T.soon}</small>
        </p>
      </div>
    ))}
    <img className="o-oven" src={PICTURES.oven} alt="" />
  </div>
)

/** Place of a hero on the table; the style sheet knows the coordinates. */
const spotOf = (app: App, view: View, hero: HeroId): string => {
  const mark = app.heroes.X === hero ? 'X' : app.heroes.O === hero ? 'O' : null
  if (view === 'shop' || view === 'counter') {
    if (hero === 'bot') return app.mode === 'bot' ? 'robot' : 'away'
    return `row-${hero}`
  }
  if (!mark) return 'away'
  if (view === 'tray') return `play-${mark}`
  if (app.result?.kind !== 'win') return `both-${mark}`
  return app.result.winner === mark ? 'best' : 'away'
}

/** Whom a chosen hero plays for, in words. Against the robot there is only one player. */
const sideOf = (app: App, owner: Mark) => (app.game === 'tic-tac-toe' ? T.marks[owner] : app.mode === 'two' ? T.player[owner] : undefined)

/** The game in words, for those who cannot see it. */
const standing = (app: App) => {
  if (!app.result) return T.turn(heroName(app.heroes[app.turn]))
  return app.result.kind === 'draw' ? T.draw : T.wins(heroName(app.heroes[app.result.winner]))
}

/** What has just happened and what comes next, in words. */
const news = (app: App) => {
  if (app.game === 'pairs') return pairsNews(app) ?? standing(app)
  const { last, board } = app.ticTacToe
  const robotMoved = app.mode === 'bot' && last !== null && board[last] === 'O'
  return [robotMoved && T.moved(T.robot, last + 1), standing(app)].filter(Boolean).join('. ')
}

const Board = ({ app }: { app: App }) => {
  const round = app.ticTacToe
  return (
    <div className="o-tray o-board" role="group" aria-label={T.board} data-away={app.ended || undefined} inert={app.ended}>
      <img src={PICTURES.tray} alt="" />
      {round.board.map((mark, i) => (
        <button key={i} {...cellProps(round, i)}>
          {mark && (
            <span key={takenKey(round, i)} className={takenKey(round, i) ? 'o-no' : round.last === i ? 'o-put' : ''} style={{ '--n': round.line?.indexOf(i) }}>
              <Piece mark={mark} />
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

const Table = ({ app, view }: { app: App; view: View }) => {
  const choosing = view === 'counter'
  /** A new round is a new tray out of the oven. */
  const round = `${app.ended}-${app.fresh}`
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
              {owner && choosing && (app.game === 'tic-tac-toe' ? <Piece mark={owner} /> : app.mode === 'two' && <PlayerBadge mark={owner} />)}
            </>
          )
          const shared = { className: 'o-guest', 'data-spot': spotOf(app, view, h), 'data-owner': owner, 'data-mood': mood }
          return h === 'bot' ? (
            <div key={h} {...shared}>
              {art}
            </div>
          ) : (
            <button type="button" key={h} {...shared} aria-pressed={!!owner} aria-label={T.chosenBy(heroName(h), owner && sideOf(app, owner))} onClick={() => app.pickHero(h)}>
              {art}
            </button>
          )
        })}
      </div>

      {app.screen === 'game' &&
        (app.game === 'pairs' ? (
          <>
            <PairsScore app={app} face={(mark) => <Hero hero={app.heroes[mark]} mood="turn" />} />
            <PairsBoard key={round} app={app} />
          </>
        ) : (
          <>
            <Score app={app} />
            <Board key={round} app={app} />
          </>
        ))}
      <p className="spoken" aria-live="polite">
        {view === 'tray' && news(app)}
      </p>
    </div>
  )
}

const Score = ({ app }: { app: App }) => (
  <div className="o-score" role="group" aria-label={T.score}>
    {(['X', 'O'] as const).map((mark) => (
      <span key={mark} data-mark={mark} data-on={['turn', 'win'].includes(app.mood(mark)) || undefined}>
        <Piece mark={mark} />
        <i className="spoken">{heroName(app.heroes[mark])}</i>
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
      {app.game === 'pairs' && <SizeChoice app={app} />}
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
        <h2>
          {T[app.outcome!]} {app.outcome !== 'draw' && <span className="spoken">{standing(app)}</span>}
        </h2>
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

export const Kitchen = ({ app }: { app: App }) => {
  const view = viewOf(app)
  useEffect(() => {
    if (app.game === 'pairs' && view === 'counter') loadCards()
  }, [app.game, view])
  return (
    <div className="kit o-root" data-view={view} data-mode={app.mode} data-game={app.game}>
      <div className="o-tiles" />
      <div className="o-behind" inert={app.card !== null}>
        <Shop app={app} active={view === 'shop'} />
        <Table app={app} view={view} />
        <Controls app={app} view={view} />
        <Top app={app} />
      </div>
      <LeaveDialog app={app} art={<Hero hero={app.heroes.X} mood="turn" />} />
      <InstallHelp app={app} />
    </div>
  )
}
