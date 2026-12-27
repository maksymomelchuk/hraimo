import { useEffect, useRef, useState } from 'react'
import { heroName, T as APP } from '../../texts'
import type { Round, Table } from '../game'
import { jarsNow, prepare } from './ahead.ts'
import { reach } from './progress.ts'
import { type Jars, type Move, canMove, canTake, goAlong, groupOf, isDone, isSolved, move } from './rules.ts'
import { isStuck, solve } from './solver.ts'
import { HINT, NOT_HERE, PUT_BACK, RESTART, STEP_BACK, STUCK, drop, lid, lift } from './sounds.ts'
import { T } from './texts'

/** From the tap until a sweet lies in its new jar. The board and the sound both keep to it. */
export const LANDS_MS = 370
/** Sweets that move together follow each other at this distance. */
export const NEXT_MS = 105
/** After the last of `count` sweets the lid comes down, if the jar is finished. */
export const lidMs = (count: number) => LANDS_MS + (count - 1) * NEXT_MS + 240
/** The last lid is heard before the bell of the end. */
const LID_SHUTS_MS = 350
/** Until then the jars are on their way, and a tap was meant for the button before them. */
const JARS_ARRIVE_MS = 400

/**
 * Small children do not read: on the first level the game shows its first move by itself, the way the lamp does, but
 * silently and only twice. Then it leaves time to think.
 */
const EXAMPLE = { level: 1, after: 5000, shows: 3800, again: 12_000 }

/**
 * To find out by oneself that a move was wrong is part of the game, and who is told at once could simply try every move.
 * But nobody should pour on and on for nothing: after so many moves without a way out it says so, once somebody pauses.
 */
const LOST = { moves: 5, quiet: 1500 }

/** What has just happened: for the face of the hero, the shaking of a jar and the spoken words. `times` tells two equal ones apart. */
interface Event {
  what: 'start' | 'lift' | 'back' | 'drop' | 'done' | 'no' | 'undo' | 'restart' | 'hint' | 'stuck'
  jar: number
  /** How many sweets have moved. */
  count: number
  times: number
  says: string | null
}

export interface JarsRound extends Round {
  level: number
  jars: Jars
  /** The jar whose sweets are up: all equal ones on top. */
  lifted: number | null
  /** Asked for, or shown by itself. */
  hint: Move | null
  /** Nothing leads on from here, or nothing leads to the end. */
  advice: 'stuck' | 'deadEnd' | null
  event: Event
  canUndo: boolean
  tapJar: (jar: number) => void
  undo: () => void
  restart: () => void
  askHint: () => void
}

/** The first move, now and then after some quiet time. Whoever touches anything needs no example, and the quiet time begins anew. */
function useExample(jars: Jars, waits: boolean): Move | null {
  const [shown, setShown] = useState<Move | null>(null)
  useEffect(() => {
    if (!waits) return
    let timer = 0
    const show = () => {
      const answer = solve(jars)
      if (answer.kind === 'way') setShown(answer.first)
      timer = window.setTimeout(() => hide(EXAMPLE.again), EXAMPLE.shows)
    }
    const hide = (quiet: number) => {
      clearTimeout(timer)
      setShown(null)
      timer = window.setTimeout(show, quiet)
    }
    const touched = () => hide(EXAMPLE.after)
    touched()
    window.addEventListener('pointerdown', touched, true)
    window.addEventListener('keydown', touched, true)
    return () => {
      hide(0)
      clearTimeout(timer)
      window.removeEventListener('pointerdown', touched, true)
      window.removeEventListener('keydown', touched, true)
    }
  }, [jars, waits])
  return shown
}

export function useRound({ setting, choose, play, heroes, paused }: Table<number>): JarsRound {
  const [level] = useState(setting)
  /** Every position up to now. Starting again is one more step, so even that can be taken back. */
  const [past, setPast] = useState<readonly Jars[]>(() => [jarsNow(level)])
  const [lifted, setLifted] = useState<number | null>(null)
  const [hint, setHint] = useState<Move | null>(null)
  const [advice, setAdvice] = useState<JarsRound['advice']>(null)
  const [event, setEvent] = useState<Event>({ what: 'start', jar: -1, count: 0, times: 0, says: T.level(level) })
  const [decided, setDecided] = useState(false)
  /** Somebody has made a move, even if it was taken back. */
  const [played, setPlayed] = useState(false)
  const [startedAt] = useState(() => performance.now())

  const jars = past.at(-1)!
  const solved = isSolved(jars)
  const moved = event.count
  /** Back at the beginning there is nothing to lose. */
  const touched = jars !== past[0] && !solved

  const example = useExample(jars, level === EXAMPLE.level && !played && !paused && lifted === null && !hint)

  useEffect(() => prepare(level + 1), [level])

  useEffect(() => {
    if (!solved) return
    // Remembered at once: the app may be closed during the cheering.
    reach(level + 1)
    choose(level + 1)
    const timer = setTimeout(() => setDecided(true), lidMs(moved) + LID_SHUTS_MS)
    return () => clearTimeout(timer)
  }, [solved, moved, level, choose])

  const happened = (what: Event['what'], jar: number, says: string | null, count = 0) => setEvent((e) => ({ what, jar, says, count, times: e.times + 1 }))
  const onTop = (jar: number, count: number) => T.many(T.sweets[jars[jar]!.at(-1)!.kind]!, count)
  const answers = () => !solved && performance.now() - startedAt >= JARS_ARRIVE_MS

  const tapJar = (jar: number) => {
    if (!answers()) return
    const refuse = () => {
      play(NOT_HERE)
      happened('no', jar, T.notHere)
    }
    if (lifted === null) {
      if (advice === 'stuck' || !canTake(jars, jar)) return refuse()
      setLifted(jar)
      setAdvice(null)
      // The hint stays for whoever follows it.
      if (hint?.from !== jar) setHint(null)
      const count = groupOf(jars[jar]!)
      play(lift(count))
      return happened('lift', jar, T.lifted(onTop(jar, count), jar + 1))
    }
    if (lifted === jar) {
      setLifted(null)
      play(PUT_BACK)
      return happened('back', jar, T.putBack)
    }
    if (!canMove(jars, { from: lifted, to: jar })) return refuse()

    const count = goAlong(jars, { from: lifted, to: jar })
    const next = move(jars, { from: lifted, to: jar })
    const before = jars[jar]!.length
    const later = (count - 1) * (NEXT_MS / 1000)
    const done = isDone(next[jar]!)
    const stuck = !isSolved(next) && isStuck(next)
    setPast([...past, next])
    setPlayed(true)
    setLifted(null)
    setHint(null)
    setAdvice(stuck ? 'stuck' : null)
    play([
      ...Array.from({ length: count }, (_, i) => drop(before + i + 1, (LANDS_MS + i * NEXT_MS) / 1000)).flat(),
      ...(done ? lid(lidMs(count) / 1000) : []),
      ...(stuck ? STUCK.map((n) => ({ ...n, at: (n.at ?? 0) + later + 0.75 })) : []),
    ])
    const words = [T.dropped(onTop(lifted, count), jar + 1), count < groupOf(jars[lifted]!) && T.rest, done && T.jarDone(jar + 1), stuck && `${T.stuck}. ${T.back}?`]
    happened(done ? 'done' : stuck ? 'stuck' : 'drop', jar, words.filter(Boolean).join('. '), count)
  }

  const undo = () => {
    if (!answers()) return
    // Whoever holds sweets has not made a step yet.
    if (lifted !== null) return tapJar(lifted)
    if (past.length < 2) return
    const before = past.at(-2)!
    setPast(past.slice(0, -1))
    setHint(null)
    // Once somebody has been told that this leads nowhere, the advice stays until it leads somewhere again.
    const still = advice && solve(before).kind !== 'way'
    setAdvice(still ? 'deadEnd' : null)
    play(STEP_BACK)
    happened('undo', -1, still ? `${T.steppedBack}. ${T.deadEnd}` : T.steppedBack)
  }

  const restart = () => {
    if (!answers() || !touched) return
    setPast([...past, past[0]!])
    setLifted(null)
    setHint(null)
    setAdvice(null)
    play(RESTART)
    happened('restart', -1, T.restarted)
  }

  const tellDeadEnd = () => {
    setAdvice('deadEnd')
    play(STUCK)
    happened('stuck', -1, `${T.deadEnd}. ${T.back}?`)
  }
  /** How many positions there were when it was told, so that it is not told again after each move. */
  const told = useRef(1)
  told.current = Math.min(told.current, past.length)
  const pauses = !advice && !hint && !paused && !solved && lifted === null && past.length - told.current >= LOST.moves
  useEffect(() => {
    if (!pauses) return
    const timer = setTimeout(() => {
      if ([past.at(-LOST.moves)!, jars].some((one) => solve(one).kind === 'way')) return
      told.current = past.length
      tellDeadEnd()
    }, LOST.quiet)
    return () => clearTimeout(timer)
  }, [past, pauses])

  const askHint = () => {
    if (!answers()) return
    setLifted(null)
    const answer = solve(jars)
    if (answer.kind === 'way' && answer.first) {
      setHint(answer.first)
      setAdvice(null)
      play(HINT)
      return happened('hint', answer.first.from, T.tryThis(answer.first.from + 1, answer.first.to + 1))
    }
    tellDeadEnd()
  }

  return {
    turn: 'X',
    result: decided ? { kind: 'win', winner: 'X' } : null,
    touched,
    news: decided ? APP.wins(heroName(heroes.X)) : event.says,
    title: T.ready,
    again: T.next,
    level,
    jars,
    lifted,
    hint: hint ?? example,
    advice,
    event,
    canUndo: past.length > 1 || lifted !== null,
    tapJar,
    undo,
    restart,
    askHint,
  }
}
