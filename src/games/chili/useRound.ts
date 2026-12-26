import { useEffect, useRef, useState } from 'react'
import type { Mark } from '../../shell/types'
import { T as APP, heroName } from '../../texts'
import type { Round, Table } from '../game'
import { type Chili, GOAL, PEPPERS, bite, coolDown, isEnough, isTrayOver, newGame, newTray, peppersLeft, robotMove, seenBy, stop, winner } from './rules'
import { CHERRY, CRUNCH, FIRE, HEART, LIFT, OH, TRAY, intoJar } from './sounds'
import { T } from './texts'

/**
 * What is on show right now.
 *   choose: the player thinks. bite: the cupcake is at the mouth and nobody knows. yum: it was good.
 *   oh: a pepper looks out. hot: fire. bank: the cherries go into the jar. clear, tray: the old tray goes, a new one comes.
 */
export type Moment = 'choose' | 'bite' | 'yum' | 'oh' | 'hot' | 'bank' | 'clear' | 'tray'

/**
 * The robot looks round before its first cupcake, and shows what it reaches for before it takes it.
 * A long run would be a long wait, so with every cupcake it gets quicker.
 */
const ROBOT = [
  { thinks: 700, reaches: 450, bite: 1050, yum: 700 },
  { thinks: 220, reaches: 380, bite: 850, yum: 480 },
  { thinks: 120, reaches: 320, bite: 700, yum: 400 },
]
/** By the cherries it has on the dish before the bite. */
const paceOf = (hands: number) => ROBOT[Math.min(hands, ROBOT.length - 1)]!

const LASTS_MS: Record<Exclude<Moment, 'choose'>, (hands: number, robots: boolean) => number> = {
  // The more there is to lose, the longer everybody holds their breath, but not for the robot.
  bite: (hands, robots) => (robots ? paceOf(hands).bite : 1050 + 90 * Math.min(hands, 6)),
  yum: (hands, robots) => (robots ? paceOf(hands - 1).yum : 700),
  oh: () => 800,
  hot: () => 2500,
  bank: (hands) => 620 + 90 * hands,
  clear: () => 1150,
  tray: () => 650,
}
/** A new tray is on its way, or it is the turn of the other one: a tap was meant for what was there before. */
const NOT_YET_MS = 400
/** A tap that did something, and those right after it, are one. Taps that did nothing never count, or whoever drums would wait for ever. */
const ONE_TAP_MS = 350

interface State {
  game: Chili
  moment: Moment
  /** The cupcake at the mouth, or the one that was there last. */
  bitten: number | null
  /** Counts the trays of this round. */
  tray: number
}

/** What comes after the moment on show. */
function next(state: State): State {
  const { game, moment, bitten } = state
  const goOn = (after: Chili): State => ({ ...state, game: after, moment: !winner(after) && isTrayOver(after) ? 'clear' : 'choose' })
  switch (moment) {
    case 'bite': {
      const after = bite(game, bitten!)
      return { ...state, game: after, moment: after.burnt ? 'oh' : 'yum' }
    }
    case 'yum':
      return isEnough(game) ? { ...state, moment: 'bank' } : goOn(game)
    case 'oh':
      return { ...state, moment: 'hot' }
    case 'hot':
      return goOn(coolDown(game))
    case 'bank':
      return goOn(stop(game))
    case 'clear':
      return { game: newTray(game), moment: 'tray', bitten: null, tray: state.tray + 1 }
    default:
      return { ...state, moment: 'choose' }
  }
}

/** Whoever is quick need not wait for the end of a good bite. */
const isFree = ({ game, moment }: State) => !winner(game) && (moment === 'choose' || (moment === 'yum' && !isEnough(game) && !isTrayOver(game)))

type Move = number | 'stop'
/** The same object comes back when this cannot be done now, for example because of a second tap before the screen has changed. */
function begin(state: State, move: Move): State {
  const { game } = state
  if (!isFree(state) || (move === 'stop' ? stop(game) : bite(game, move)) === game) return state
  return move === 'stop' ? { ...state, moment: 'bank' } : { ...state, moment: 'bite', bitten: move }
}

export interface ChiliRound extends Round, Omit<State, 'game'>, Omit<Chili, 'turn'> {
  turn: Mark
  /** The robot plays, and taps do nothing. */
  robots: boolean
  /** How long a bite takes now. */
  biteMs: number
  /** What the robot is reaching for. */
  aim: Move | null
  /** «Досить!» can be tapped, or the robot may choose it. */
  mayStop: boolean
  tap: (move: Move) => void
}

export function useRound({ play, paused, mode, level, starter, heroes }: Table): ChiliRound {
  const [state, setState] = useState<State>(() => ({ game: newGame(starter), moment: 'choose', bitten: null, tray: 0 }))
  const [aim, setAim] = useState<Move | null>(null)
  const { game, moment, bitten } = state
  const { hands, turn, jar } = game
  const won = winner(game)
  const robots = mode === 'bot' && turn === 'O' && !won

  useEffect(() => {
    if (paused || moment === 'choose') return
    const timer = setTimeout(() => setState((now) => (now === state ? next(now) : now)), LASTS_MS[moment](hands, robots))
    return () => clearTimeout(timer)
  }, [paused, state, moment, hands, robots])

  const biteMs = LASTS_MS.bite(hands, robots)
  const latest = useRef({ hands, biteMs })
  latest.current = { hands, biteMs }
  useEffect(() => {
    const { hands, biteMs } = latest.current
    const [now, soon, after] = (
      {
        choose: [],
        bite: [LIFT, HEART, biteMs / 2],
        yum: [CRUNCH, CHERRY, 260],
        oh: [CRUNCH, OH, 220],
        hot: [FIRE],
        bank: [intoJar(hands)],
        clear: [],
        tray: [TRAY],
      } as const
    )[moment]
    if (now) play(now)
    if (!soon) return
    const timer = setTimeout(() => play(soon), after)
    return () => clearTimeout(timer)
  }, [moment, play])

  useEffect(() => {
    if (paused || !robots || moment !== 'choose') return
    const move = robotMove(level, seenBy(game))
    const { thinks, reaches } = paceOf(hands)
    const reach = setTimeout(() => setAim(move), thinks)
    const take = setTimeout(() => setState((s) => begin(s, move)), thinks + reaches)
    return () => {
      clearTimeout(reach)
      clearTimeout(take)
      setAim(null)
    }
  }, [paused, robots, moment, level, game, hands])

  const pause = useRef({ since: 0, ms: 0 })
  useEffect(() => {
    pause.current = { since: performance.now(), ms: NOT_YET_MS }
  }, [turn])
  const tap = (move: Move) => {
    // One clock only: that of the events may go wrong by minutes while the phone is locked. If this one ever jumps back, the pause is over.
    const passed = performance.now() - pause.current.since
    if (robots || (passed >= 0 && passed < pause.current.ms) || begin(state, move) === state) return
    pause.current = { since: performance.now(), ms: ONE_TAP_MS }
    setState((s) => begin(s, move))
  }

  return {
    ...game,
    moment,
    bitten,
    tray: state.tray,
    aim,
    robots,
    biteMs,
    result: won && { kind: 'win', winner: won },
    touched: state.tray > 0 || game.eaten.length > 0 || moment !== 'choose',
    news: inWords(),
    mayStop: hands > 0 && (robots ? moment === 'choose' : isFree(state)),
    tap,
  }

  /** What has just happened. Null when only the turn is of interest. */
  function inWords(): string | null {
    const who = robots ? `${APP.robot}. ` : ''
    const going = APP.turn(heroName(heroes[turn]))
    switch (moment) {
      case 'yum':
        return `${who}${T.cupcake(bitten! + 1)}. ${T.yum} ${T.dish(hands)}`
      case 'oh':
      case 'hot':
        return `${who}${T.cupcake(bitten! + 1)}. ${hands > 0 ? T.lost : T.pepper} ${T.peppersHidden(peppersLeft(game))}`
      case 'bank':
        return T.safe(heroName(heroes[turn]), Math.min(GOAL, jar[turn] + hands))
      case 'clear':
      case 'tray':
        return T.newTray
      default:
        if (won) return null
        if (hands > 0) return `${going}. ${T.dish(hands)}`
        return game.eaten.length + jar.X + jar.O === 0 ? `${going}. ${T.peppersHidden(PEPPERS)}` : null
    }
  }
}
