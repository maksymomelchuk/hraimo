import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { heroName, T as APP } from '../../texts'
import type { Round, Table } from '../game'
import { planOf } from './levels.ts'
import { bring, isHere } from './lists.ts'
import { type Novelty, newIn } from './novelties.ts'
import { begun, isKnown, keepOpen, learn, nextAttempt, reached, solve, spend, stockOf } from './progress.ts'
import { type Action, type Board, type Step, act, begin, copyOf, finale, isWon, signOf, starsFor } from './rules.ts'
import { bakedBy } from './window.ts'
import { TAKE } from './sounds.ts'
import { T } from './texts'
import { TOOLS, type Tool, toolsAt } from './tools.ts'

/** Something has been done, and the board on the screen plays it. */
export interface Play {
  steps: readonly Step[]
  /** The moves that are left while it is played, and the rules afterwards. */
  before: number
  after: Board
  finale: boolean
}

/** Null: not possible now. 'nothing': it is tried and goes back, and costs nothing. */
export type Done = 'done' | 'nothing' | null

export interface BoomRound extends Round {
  level: number
  /** As it lies when nothing moves. */
  board: Board
  play: Play | null
  /** The board on the screen has finished. */
  rested: () => void
  doIt: (action: Action) => Done
  /** Something is being played, or is about to be. */
  isBusy: () => boolean
  /** Nothing can be done any more, only watched. */
  over: boolean
  tools: readonly { id: Tool; left: number }[]
  useTool: (tool: Tool, cells: readonly number[]) => Done
  /** No moves left, but the timer could bring some. Nobody is asked and no clock runs: it waits until somebody does something. */
  out: boolean
  giveUp: () => void
  stars: number
  gift: Tool | null
  /** What this level has added to the shop window: its place there. */
  baked: number | null
  /** Shown before the first move. */
  novelty: Novelty | null
  closeNovelty: () => void
  /** For the face of the hero. */
  feels: 'glad' | 'worried' | null
}

/** After the last move everybody sees that it was the last one. */
const LOST_MS = 700

/** What was new and has been seen since the app is open: once is enough, however often the level is tried. */
const seen = new Set<string>()

const toolsOf = (level: number) => toolsAt(Math.max(level, reached()))
/** Out of moves is not the end while the timer can bring more. */
const goesOn = (board: Board, level: number) => board.moves > 0 || (stockOf('timer') > 0 && toolsOf(level).some(({ id }) => id === 'timer'))

/** A level goes on where it was left when the phone closed the app. */
function open(level: number) {
  const there = begun()
  const plan = planOf(level)
  if (there?.level === level) {
    const board = begin(plan, there.attempt)
    let fits = true
    for (const action of there.actions) fits &&= !isWon(board) && !!act(board, action)
    if (fits && signOf(board) === there.sign && !isWon(board) && goesOn(board, level)) return { board, attempt: there.attempt, actions: there.actions, waits: false }
  }
  // Its list did not come: what was begun waits until it does.
  const waits = there?.level === level && !isHere(level)
  const attempt = nextAttempt(level)
  return { board: begin(plan, attempt), attempt, actions: [] as Action[], waits }
}

export function useRound({ setting, choose, play: sound, heroes }: Table<number>): BoomRound {
  const [level] = useState(setting)
  const [start] = useState(() => open(level))
  const [board, setBoard] = useState(start.board)
  const [play, setPlay] = useState<Play | null>(null)
  const actions = useRef<readonly Action[]>(start.actions)
  /** The rules answer at once, long before anything is drawn anew. */
  const now = useRef({ board: start.board, busy: false })
  const [outcome, setOutcome] = useState<'won' | 'lost' | null>(null)
  const [decided, setDecided] = useState(false)
  const [end, setEnd] = useState<{ stars: number; gift: Tool | null; baked: number | null }>({ stars: 0, gift: null, baked: null })
  const [stock, setStock] = useState(() => toolsOf(level).map(({ id }) => ({ id, left: stockOf(id) })))
  const [news, setNews] = useState(() => (start.actions.length ? [] : newIn(board.plan, Math.max(level, reached()), seen, isKnown)))
  const novelty = news[0] ?? null

  /** What was begun before stays untouched while its list is missing; this is only a level to pass the time. */
  const keep = useCallback((round: Parameters<typeof keepOpen>[0]) => void (start.waits || keepOpen(round)), [start])
  useEffect(() => {
    if (start.waits) void bring(level).catch(() => {})
    // In a new row: React tries every effect twice while the app is being built.
    const timer = setTimeout(() => keep({ level, attempt: start.attempt, actions: [...actions.current], board: now.current.board }))
    return () => {
      clearTimeout(timer)
      // Left on purpose: nobody wants to go on here. A phone that closes the app never gets here.
      keep(null)
    }
  }, [level, start, keep])

  const show = useCallback((steps: readonly Step[], before: number, after: Board, last = false) => {
    now.current = { board: after, busy: true }
    setPlay({ steps, before, after, finale: last })
  }, [])

  const doIt = useCallback(
    (action: Action, tool?: Tool): Done => {
      const { board, busy } = now.current
      if (busy || isWon(board) || (board.moves <= 0 && (action.do === 'swap' || action.do === 'fire'))) return null
      const next = copyOf(board)
      const before = next.moves
      const steps = act(next, action)
      if (!steps) return null
      const counts = steps[0]?.do !== 'back'
      if (counts) {
        // Before a level that is won brings a new one.
        if (tool) spend(tool)
        actions.current = [...actions.current, action]
        const won = isWon(next)
        const lost = !won && !goesOn(next, level)
        if (won) keepOpen(null)
        else keep(lost ? null : { level, attempt: start.attempt, actions: [...actions.current], board: next })
        if (won) {
          // Remembered at once: the app may be closed during the cheering.
          const stars = starsFor(next.moves)
          const there = bakedBy(reached())
          const gift = solve(level, stars)
          setEnd({ stars, gift, baked: bakedBy(reached()) > there ? there : null })
          choose(level + 1)
          void bring(level + 1).catch(() => {})
          setOutcome('won')
        } else if (lost) setOutcome('lost')
      }
      show(steps, before, next)
      return counts ? 'done' : 'nothing'
    },
    [level, start, choose, show, keep],
  )

  const isBusy = useCallback(() => now.current.busy, [])

  const useTool = useCallback(
    (tool: Tool, cells: readonly number[]) => {
      const done = stockOf(tool) ? doIt(TOOLS.find((t) => t.id === tool)!.does(cells), tool) : null
      if (done !== 'done') return done
      setStock((all) => all.map((t) => (t.id === tool ? { ...t, left: stockOf(tool) } : t)))
      return done
    },
    [doIt],
  )

  const isFinale = play?.finale ?? false
  const rested = useCallback(() => {
    const { board: after } = now.current
    setBoard(after)
    if (isWon(after) && !isFinale) {
      const last = copyOf(after)
      const steps = finale(last)
      if (steps.length) return show(steps, after.moves, last, true)
    }
    setPlay(null)
    // Once it is won nothing can be done any more.
    if (isWon(after)) setDecided(true)
    else now.current.busy = false
  }, [isFinale, show])

  const lost = outcome === 'lost' && !play
  useEffect(() => {
    if (!lost) return
    const timer = setTimeout(() => setDecided(true), LOST_MS)
    return () => clearTimeout(timer)
  }, [lost])

  const empty = !outcome && !play && board.moves <= 0
  const [out, setOut] = useState(false)
  useEffect(() => {
    if (!empty) return
    // A finger that was still sliding for the next move has not given up.
    const timer = setTimeout(() => setOut(true), LOST_MS)
    return () => {
      clearTimeout(timer)
      setOut(false)
    }
  }, [empty])
  const giveUp = useCallback(() => {
    keep(null)
    setOutcome('lost')
    setDecided(true)
  }, [keep])

  const closeNovelty = useCallback(() => {
    if (!novelty) return
    seen.add(novelty.id)
    learn(novelty.id)
    sound(TAKE)
    setNews((all) => all.slice(1))
  }, [novelty, sound])

  const won = outcome === 'won'
  const spoken = useMemo(() => {
    const goals = board.plan.goals.map((g, i) => T.goal(T.wanted(g.what, g.kind), board.wanted[i]!))
    return [T.level(level), T.movesLeft(board.moves), ...goals].join('. ')
  }, [board, level])
  const biggest = play?.steps.some((s) => s.do === 'boom' && (s.chain >= 3 || s.blasts.length)) ?? false

  return {
    turn: 'X',
    result: decided ? { kind: 'win', winner: won ? 'X' : 'O' } : null,
    // From the first touch on, not only when the sweets have come to rest.
    touched: !outcome && (board !== start.board || start.actions.length > 0 || (!!play && play.steps[0]?.do !== 'back')),
    news: decided ? (won ? APP.wins(heroName(heroes.X)) : T.noMoves) : novelty ? T.names[novelty.id] : play ? '' : out ? `${T.noMoves}. ${T.tool('timer', stockOf('timer'))}` : spoken,
    title: won ? T.ready : undefined,
    again: won ? T.next : undefined,
    level,
    board,
    play,
    rested,
    doIt,
    isBusy,
    over: outcome !== null,
    tools: stock,
    useTool,
    out,
    giveUp,
    ...end,
    novelty,
    closeNovelty,
    feels: won || biggest ? 'glad' : board.moves <= 3 ? 'worried' : null,
  }
}
