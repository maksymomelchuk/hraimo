import { useCallback, useEffect, useRef, useState } from 'react'
import { type Heroes, type Mark, other } from '../../shell/types'
import { useLying } from '../../shell/useLying'
import { heroName, standing } from '../../texts'
import type { Round, Table } from '../game'
import { robotLook, seenOf } from './robot'
import { type Battle, type Boat, type Size, hide, known, look, newBattle, winnerOf } from './rules'
import { BERRY, BOAT, MIX, PUT, SPLASH } from './sounds'
import { T } from './texts'

/** The robot shows where it is going to look before it does. */
const ROBOT = { aims: 650, looks: 1300 }
/** Everybody sees what a miss has found before the other sea comes. */
const MISS_SHOWS_MS = 1100
/** Until then a tap was meant for the button before, or is the end of a double tap. */
const ARRIVES_MS = 400
/** The sign that says whose turn it is. The one who was quick has taken the finger away by then. */
const TURN_SHOWS_MS = 900
/** Fingers that still drum when the sign should go would take the turn of the next player. So it stays until they rest. */
const FINGERS_REST_MS = 500
/** But not for ever: whoever still taps then is the next player, who cannot wait. */
const SIGN_STAYS_MS = 3000
/** Before the first turn the phone has to be put down. */
const FIRST_TURN_SHOWS_MS = 1800

interface State {
  phase: 'hide' | 'seek'
  /** Who hides boats, or looks for them. Changes a moment later than the turn of the battle. */
  on: Mark
  boats: Record<Mark, readonly Boat[]>
  battle: Battle
  covered: boolean
  /** Boats were moved by hand. */
  arranged: boolean
  /** What was looked at in this turn and in the one before. */
  now: readonly number[]
  before: readonly number[]
  /** A sign says who is on, and no tap counts. */
  sign: 'first' | 'turn' | null
}

export interface SeaRound extends Round {
  phase: State['phase']
  size: Size
  on: Mark
  /** Whose sea lies on the table. */
  owner: Mark
  battle: Battle
  /** The boats that are being hidden. */
  boats: readonly Boat[]
  before: readonly number[]
  /** The latest look of this turn. */
  last: number | null
  /** Where the robot is going to look. */
  robotAims: number | null
  sign: State['sign']
  /** A person may look now. */
  open: boolean
  /** Whose hidden boats may be drawn. */
  mayShow: (mark: Mark) => boolean
  uncover: () => void
  /** The sea has only just appeared, and a tap was meant for what was there before. */
  tooSoon: () => boolean
  setBoats: (boats: readonly Boat[]) => void
  shuffle: () => void
  ready: () => void
  lookAt: (cell: number) => void
}

/** What the latest look has found, and whose turn it is now. */
function inWords({ battle, on, now, before }: State, heroes: Heroes): string {
  const turn = standing(heroes, on, winnerOf(battle) && { kind: 'win', winner: on })
  const [who, cell] = now.length > 0 ? [on, now.at(-1)!] : [other(on), before.at(-1)]
  if (cell === undefined) return turn
  const { size } = battle.seas.X
  const found = known(battle.seas[other(who)])[cell]!
  const look = `${heroName(heroes[who])}: ${T.square((cell % size) + 1, Math.floor(cell / size) + 1)}, ${T.known[found]}`
  return now.length > 0 && !winnerOf(battle) ? look : `${look}. ${turn}`
}

export function useRound({ play, paused: asked, mode, level, starter, heroes, setting: size }: Table<Size>): SeaRound {
  const two = mode === 'two'
  const lying = useLying()
  const paused = asked || lying
  const [state, setState] = useState<State>(() => {
    const boats = { X: hide(size), O: hide(size) }
    return { phase: 'hide', on: two ? starter : 'X', boats, battle: newBattle(size, boats, starter), covered: two, arranged: false, now: [], before: [], sign: null }
  })
  const [robotAims, setRobotAims] = useState<number | null>(null)
  const { phase, on, boats, battle, covered, now, sign } = state
  const seeking = phase === 'seek'
  const winner = winnerOf(battle)
  const robots = !two && seeking && on === 'O' && !winner
  /** The last look found nothing and is still on show. */
  const resting = seeking && battle.turn !== on && !winner
  const last = now.at(-1) ?? null

  const since = useRef(performance.now())
  const tooSoon = () => performance.now() - since.current < ARRIVES_MS
  const step = (next: Partial<State>) => {
    since.current = performance.now()
    play('tap')
    setState({ ...state, ...next })
  }

  const lookAt = useCallback(
    (cell: number) => {
      const next = look(battle, cell)
      if (next === battle) return
      setRobotAims(null)
      setState((s) => ({ ...s, battle: next, now: [...s.now, cell] }))
      const what = known(next.seas[other(on)])[cell]
      play(what === 'miss' ? SPLASH : what === 'found' ? BOAT : BERRY)
    },
    [battle, on, play],
  )

  useEffect(() => {
    if (paused || !resting) return
    const timer = setTimeout(() => {
      since.current = performance.now()
      setState((s) => ({ ...s, on: s.battle.turn, now: [], before: s.now, sign: two ? 'turn' : null }))
    }, MISS_SHOWS_MS)
    return () => clearTimeout(timer)
  }, [paused, resting, two])

  useEffect(() => {
    if (paused || !sign) return
    const came = performance.now()
    const shows = sign === 'first' ? FIRST_TURN_SHOWS_MS : TURN_SHOWS_MS
    let timer = 0
    const goesAfter = (ms: number) => {
      clearTimeout(timer)
      timer = window.setTimeout(() => setState((s) => ({ ...s, sign: null })), came + ms - performance.now())
    }
    const tapped = () => goesAfter(Math.min(Math.max(shows, performance.now() - came + FINGERS_REST_MS), SIGN_STAYS_MS))
    goesAfter(shows)
    window.addEventListener('pointerdown', tapped, true)
    window.addEventListener('keydown', tapped, true)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pointerdown', tapped, true)
      window.removeEventListener('keydown', tapped, true)
    }
  }, [paused, sign])

  useEffect(() => {
    if (paused || !robots || resting) return
    const cell = robotLook(level, seenOf(battle.seas.X))
    const aims = setTimeout(() => setRobotAims(cell), ROBOT.aims)
    const looks = setTimeout(() => lookAt(cell), ROBOT.looks)
    return () => {
      clearTimeout(aims)
      clearTimeout(looks)
      setRobotAims(null)
    }
  }, [paused, robots, resting, level, battle, lookAt])

  // Whoever takes the phone again after it was away may be the other one.
  useEffect(() => {
    if (!two || seeking) return
    const away = () => document.hidden && setState((s) => ({ ...s, covered: true }))
    document.addEventListener('visibilitychange', away)
    return () => document.removeEventListener('visibilitychange', away)
  }, [two, seeking])

  const open = seeking && !robots && !resting && !winner && !sign && !paused
  return {
    phase,
    size,
    on,
    owner: seeking ? other(on) : on,
    battle,
    boats: boats[on],
    before: state.before,
    last,
    robotAims,
    sign,
    open,
    covered,
    turn: on,
    result: winner ? { kind: 'win', winner } : null,
    touched: seeking || (two && on !== starter) || state.arranged,
    news: seeking ? inWords(state, heroes) : T.hides(heroName(heroes[on])),
    // The robot has no eyes, so against it the person's boats stay open.
    mayShow: (mark) => !!winner || (!two && mark === 'X'),
    tooSoon,
    uncover: () => !tooSoon() && step({ covered: false }),
    setBoats: (moved) => {
      play(PUT)
      setState({ ...state, arranged: true, boats: { ...boats, [on]: moved } })
    },
    shuffle: () => {
      play(MIX)
      setState({ ...state, arranged: true, boats: { ...boats, [on]: hide(size) } })
    },
    ready: () => {
      if (tooSoon()) return
      if (two && on === starter) step({ on: other(on), covered: true })
      else step({ phase: 'seek', on: starter, battle: newBattle(size, boats, starter), sign: two ? 'first' : null })
    },
    lookAt: (cell) => open && !tooSoon() && lookAt(cell),
  }
}
