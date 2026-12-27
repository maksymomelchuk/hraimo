import { type Dispatch, type SetStateAction, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { type Mark, other } from '../../shell/types'
import { heroName } from '../../texts'
import type { Round, Table } from '../game'
import { type Count, type Deal, Deck } from './deal'
import { search } from './robot'
import { NO_POINTS, type Points, addPoints, creamMs, resultOf } from './rules'
import { FOUND, GO, LIDS, SPLAT } from './sounds'
import { SWEETS } from './sweets'
import { T } from './texts'
import { WAITS_MS, firstOf } from './touches'

/**
 * shut: the lids come down on the old plates. ready: new sweets lie under them. search: both lids are gone in the same
 * moment, and everybody looks. found: everybody sees which one it was.
 */
export type Phase = 'shut' | 'ready' | 'search' | 'found'

/** The first time everybody still has to sit down. */
const READY_MS = { first: 1700, then: 750 }
const SHUT_MS = 320
const FOUND_MS = 1700
/** Nobody can have found it so soon: these are the last taps of whoever drums. */
const TOO_SOON_MS = 250
/** When nobody finds it, the right ones begin to nod on both plates. Sooner the first time: that explains the game. */
const NODS_MS = { first: 12_000, then: 25_000 }

interface State {
  phase: Phase
  deal: Deal
  /** Counts the plates of this round. */
  number: number
  points: Points
  /** Who has touched it first. Both, if it was in the same moment. */
  finders: readonly Mark[]
  /** Wrong touches on these plates. */
  wrong: Points
  cream: Readonly<Record<Mark, boolean>>
}

const CLEAN = { wrong: NO_POINTS, cream: { X: false, O: false } }

const listen = (changed: () => void) => {
  document.addEventListener('visibilitychange', changed)
  return () => document.removeEventListener('visibilitychange', changed)
}
const useHidden = () => useSyncExternalStore(listen, () => document.hidden)

export interface SameRound extends Round, State {
  count: Count
  /** What the robot looks at. */
  look: number | null
  /** The right ones nod. */
  nods: boolean
  /** Whose touches count now. */
  mayTouch: (mark: Mark) => boolean
  /** The right sweet was touched at this time, by the clock of the events. */
  find: (mark: Mark, at: number) => void
  miss: (mark: Mark) => void
}

/** The cream runs off by itself. Each plate has its own clock. */
function useCream(mark: Mark, state: State, setState: Dispatch<SetStateAction<State>>) {
  const covered = state.cream[mark]
  const times = state.wrong[mark]
  useEffect(() => {
    if (!covered) return
    const timer = setTimeout(() => setState((s) => ({ ...s, cream: { ...s.cream, [mark]: false } })), creamMs(times))
    return () => clearTimeout(timer)
  }, [covered, times, mark, setState])
}

export function useRound({ play, paused: asked, mode, level, heroes, setting: count }: Table<Count>): SameRound {
  const [deck] = useState(() => new Deck(SWEETS.length))
  const [state, setState] = useState<State>(() => ({ phase: 'ready', deal: deck.deal(count), number: 0, points: NO_POINTS, finders: [], ...CLEAN }))
  const [look, setLook] = useState<number | null>(null)
  const [nods, setNods] = useState(false)
  const hidden = useHidden()
  const paused = asked || hidden
  const { phase, deal, number, points, cream, wrong } = state
  const result = resultOf(points)
  const robots = mode === 'bot'

  /** Who has touched the right one, until it is known who was first. */
  const found = useRef<{ at: Partial<Record<Mark, number>>; timer?: ReturnType<typeof setTimeout> }>({ at: {} })
  const opened = useRef(0)

  // Whoever stops the game could go on looking: the plates are covered, and afterwards there are new ones.
  useEffect(() => {
    if (paused && phase === 'search') setState((s) => ({ ...s, ...CLEAN, phase: 'shut' }))
  }, [paused, phase])

  useEffect(() => {
    if (paused || phase === 'search' || (phase === 'found' && result)) return
    const lasts = phase === 'shut' ? SHUT_MS : phase === 'found' ? FOUND_MS : number ? READY_MS.then : READY_MS.first
    const timer = setTimeout(() => {
      if (phase === 'found') return setState((s) => ({ ...s, phase: 'shut' }))
      if (phase === 'ready') return setState((s) => ({ ...s, phase: 'search' }))
      // Under the lids, so that nobody sees anything before the other.
      const next = deck.deal(count)
      setState((s) => ({ ...s, ...CLEAN, phase: 'ready', deal: next, number: s.number + 1, finders: [] }))
    }, lasts)
    return () => clearTimeout(timer)
  }, [paused, phase, number, result, deck, count])

  useEffect(() => {
    if (phase === 'shut') play(LIDS)
    if (phase !== 'search') return
    play(GO)
    opened.current = performance.now()
    const nod = setTimeout(() => setNods(true), number ? NODS_MS.then : NODS_MS.first)
    return () => {
      clearTimeout(nod)
      clearTimeout(found.current.timer)
      found.current = { at: {} }
      setNods(false)
    }
  }, [phase, number, play])

  useEffect(() => {
    if (phase !== 'search' || !robots || paused) return
    const { looks, takes } = search(deal, level)
    const timers = looks.map(({ kind, at }) => setTimeout(() => setLook(kind), at))
    const touches = performance.now() + takes
    timers.push(setTimeout(() => latest.current.find('O', touches), takes))
    return () => {
      timers.forEach(clearTimeout)
      setLook(null)
    }
  }, [phase, robots, paused, deal, level])

  useCream('X', state, setState)
  useCream('O', state, setState)

  // Several touches may come before anything is drawn anew, so they ask what is true now.
  const covered = useRef(cream)
  covered.current = cream
  const mayTouch = (mark: Mark) => phase === 'search' && !paused && !covered.current[mark] && performance.now() - opened.current >= TOO_SOON_MS

  const settle = () => {
    const { at } = found.current
    clearTimeout(found.current.timer)
    found.current = { at: {} }
    const first = firstOf(at)
    if (!first.length) return
    setState((s) => (s.phase === 'search' ? { ...s, phase: 'found', finders: first, points: addPoints(s.points, first), cream: CLEAN.cream } : s))
    first.forEach((mark) => play(FOUND[mark]))
  }
  const find = (mark: Mark, at: number) => {
    if (!mayTouch(mark) || found.current.at[mark] !== undefined) return
    found.current.at[mark] = at
    if (found.current.at[other(mark)] !== undefined) return settle()
    found.current.timer = setTimeout(() => latest.current.settle(), WAITS_MS)
  }
  const miss = (mark: Mark) => {
    // Once anybody has found it, it is only not yet known who was first.
    if (!mayTouch(mark) || Object.keys(found.current.at).length) return
    covered.current = { ...covered.current, [mark]: true }
    play(SPLAT)
    setState((s) => (s.phase === 'search' ? { ...s, wrong: { ...s.wrong, [mark]: s.wrong[mark] + 1 }, cream: { ...s.cream, [mark]: true } } : s))
  }
  const latest = useRef({ find, settle })
  latest.current = { find, settle }

  return {
    ...state,
    count: deal.plates.X.length as Count,
    look,
    nods,
    turn: null,
    result: phase === 'found' ? result : null,
    touched: number > 0 || points.X + points.O > 0 || wrong.X + wrong.O > 0,
    news: inWords(),
    mayTouch,
    find,
    miss,
  }

  function inWords(): string | null {
    const name = (mark: Mark) => heroName(heroes[mark])
    if (phase === 'found') return result && result.kind === 'win' ? null : T.found(SWEETS[deal.common]!.name, `${name('X')} ${points.X}, ${name('O')} ${points.O}`)
    if (phase !== 'search') return T.ready
    return cream.X ? T.notThis(name('X')) : cream.O ? T.notThis(name('O')) : T.go
  }
}
