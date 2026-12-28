import { useEffect } from 'react'
import './rubik.css'
import { InstallButton, InstallHelp } from '../shell/InstallHelp'
import { LeaveDialog } from '../shell/LeaveDialog'
import { SoundButton } from '../shell/SoundButton'
import { AgainIcon, BackIcon, HomeIcon, PlayIcon } from '../shell/icons'
import { HEROES, type HeroId, LEVELS, type Mark } from '../shell/types'
import type { App } from '../shell/useApp'
import { useFocusKept } from '../shell/useFocusKept'
import { T, heroName } from '../texts'
import { Hero, PICTURES, PlayerBadge } from './Hero'
import { Shelves } from './Shelves'
import './kitchen.css'

/** Where the camera looks. Nothing below is ever taken away: the camera moves and everybody walks to a new place. */
type View = 'shop' | 'counter' | 'tray' | 'party'
const viewOf = (app: App): View => (app.screen === 'home' ? 'shop' : app.screen !== 'game' ? 'counter' : app.ended ? 'party' : 'tray')

/** What a chosen hero wears. Against the robot and alone there is nobody to be told apart. */
const badgeOf = (app: App) => app.game?.badge?.Show ?? (app.mode === 'two' ? PlayerBadge : null)

const Top = ({ app }: { app: App }) => {
  const Badge = badgeOf(app)
  return (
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
              {Badge && <Badge mark={app.picking} />}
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
}

const Shop = ({ app, active }: { app: App; active: boolean }) => (
  <div className="o-wall" inert={!active}>
    <h1>{T.appName}</h1>
    <Shelves app={app} />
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
  if (app.mode === 'one') return 'best'
  if (app.result?.kind !== 'win') return `both-${mark}`
  return app.result.winner === mark ? 'best' : 'away'
}

/** Whom a chosen hero plays for, in words. */
const sideOf = (app: App, owner: Mark) => (app.game?.badge?.names ?? (app.mode === 'two' ? T.player : undefined))?.[owner]

const Table = ({ app, view }: { app: App; view: View }) => {
  const choosing = view === 'counter'
  const { game, round, lastRound } = app
  const Badge = badgeOf(app)
  return (
    <div className="o-table">
      <img className="o-stand" src={PICTURES.stand} alt="" />
      <div className="o-guests" role="group" tabIndex={-1} aria-label={app.mode === 'two' ? T.chooseHeroes : T.chooseHero} inert={!choosing}>
        {([...HEROES, 'bot'] as const).map((h) => {
          const owner = app.heroes.X === h ? 'X' : app.heroes.O === h ? 'O' : undefined
          const mood = owner && app.screen === 'game' ? (view === 'party' && !(app.mode === 'one' && app.outcome === 'lose') ? 'win' : app.mood(owner)) : 'turn'
          const art = (
            <>
              <i className="o-shade" />
              <Hero hero={h} mood={mood} />
              {owner && choosing && Badge && <Badge mark={owner} />}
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

      {game && lastRound && <game.Score key={app.id} round={lastRound} heroes={app.heroes} score={app.score} mood={app.mood} ended={app.ended} show={app.showSheet} />}
      {/* A new round is a new board out of the oven. */}
      {game && round && <game.Board key={app.fresh} round={round} table={app.table} frame={app.frame} />}
      <p className="spoken" aria-live="polite">
        {view === 'tray' && app.news}
      </p>
    </div>
  )
}

const Controls = ({ app, view }: { app: App; view: View }) => {
  const modes = app.game?.modes ?? (['two', 'bot'] as const)
  const Choice = app.game?.setting?.Choice
  const { round } = app
  return (
    <>
      <div className="o-controls" data-shown={view === 'counter' || undefined} inert={view !== 'counter'}>
        {modes.length > 1 && (
          <div className="o-modes" role="group" aria-label={T.players}>
            {modes.map((mode) => (
              <button type="button" key={mode} aria-pressed={app.mode === mode} onClick={() => app.switchMode(mode)}>
                <span>
                  <Hero hero={app.heroes.X} mood="turn" />
                  {mode !== 'one' && <Hero hero={mode === 'bot' ? 'bot' : typeof app.heroes.O === 'number' ? app.heroes.O : app.heroes.X === 1 ? 0 : 1} mood="turn" />}
                </span>
                {T.modes[mode]}
              </button>
            ))}
          </div>
        )}
        {Choice && <Choice value={app.setting} choose={app.choose} show={app.showSheet} />}
        {app.mode !== 'bot' ? (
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
          <h2 id="result">
            {round?.title ?? T[app.outcome!]} {app.outcome !== 'draw' && <span className="spoken">{app.winner}</span>}
          </h2>
          <div className="o-controls" data-shown>
            <button type="button" className="o-main" aria-describedby="result" onClick={app.again}>
              <AgainIcon />
              {round?.again ?? T.again}
            </button>
          </div>
        </>
      )}
    </>
  )
}

/** Where the keyboard goes on after a change of the screen. */
const placeOf = (app: App, view: View) => ({ shop: `[data-toy="${app.id}"]`, counter: '.o-guests', tray: '[data-board]', party: '.o-controls[data-shown] .o-main' })[view]

export const Kitchen = ({ app }: { app: App }) => {
  const { game, round } = app
  const view = viewOf(app)
  const Cover = round?.covered ? game?.Cover : undefined
  const Sheet = app.sheet
  useEffect(() => {
    if (view === 'counter') for (const url of game?.pictures ?? []) new Image().src = url
  }, [game, view])
  useFocusKept(Cover ? '.o-cover button' : placeOf(app, view), [view, app.fresh, !!round, !!Cover].join(), app.card !== null)
  return (
    <div className="kit o-root" data-view={view} data-mode={app.mode} data-game={app.id}>
      <div className="o-tiles" />
      <div className="o-behind" inert={app.card !== null || !!Cover || !!Sheet}>
        <Shop app={app} active={view === 'shop'} />
        <Table app={app} view={view} />
        <Controls app={app} view={view} />
        <Top app={app} />
      </div>
      {Cover && round && (
        <div className="o-cover" inert={app.card !== null}>
          <Cover round={round} table={app.table} />
        </div>
      )}
      {Sheet && (
        <div className="o-cover">
          <Sheet close={app.closeSheet} />
        </div>
      )}
      <LeaveDialog app={app} art={<Hero hero={app.heroes.X} mood="turn" />} />
      <InstallHelp app={app} />
    </div>
  )
}
