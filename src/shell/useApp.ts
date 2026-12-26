import { useCallback, useEffect, useRef, useState } from 'react'
import { type Level, botMove } from '../engine/bot'
import { NO_SCORE, type Score, addResult } from '../engine/score'
import { type Board, EMPTY_BOARD, type Mark, type Result, getResult, getTurn, other, place } from '../engine/ticTacToe'
import type { SoundName } from './sound'
import { HEROES, type HeroId, type Mood } from './types'

export type Screen = 'home' | 'heroes' | 'game'
export type Mode = 'two' | 'bot'

const BOT_THINKS_MS = 850
/** The winning line is on show for this long before the end screen. */
const LINE_SHOWS_MS = 1300
/** Until then the tray is on its way, and a tap was meant for the button before it. */
const TRAY_ARRIVES_MS = 400

interface Match {
  board: Board
  starter: Mark
  last: number | null
}
const newMatch = (starter: Mark): Match => ({ board: EMPTY_BOARD, starter, last: null })

/** All state of the app. The kitchen only draws it, so a new size of the screen keeps the game. */
export function useApp(play: (sound: SoundName) => void) {
  const [screen, setScreen] = useState<Screen>('home')
  const [mode, setMode] = useState<Mode>('two')
  const [level, setLevel] = useState<Level>('easy')
  const [chosen, setChosen] = useState<Record<Mark, HeroId>>({ X: 0, O: 1 })
  /** Whose hero the next tap chooses. */
  const [picking, setPicking] = useState<Mark>('X')
  const [match, setMatch] = useState<Match>(() => newMatch('X'))
  const [score, setScore] = useState<Score>(NO_SCORE)
  const [ended, setEnded] = useState(false)
  /** The card in front of everything: "End the game?" or the help with installing. */
  const [card, setCard] = useState<'leave' | 'install' | null>(null)
  const leaving = card === 'leave'
  /** Counts the rounds, so every new board comes in with a movement. */
  const [fresh, setFresh] = useState(0)
  const [taken, setTaken] = useState<{ cell: number; times: number } | null>(null)

  const { board, starter, last } = match
  const result: Result | null = getResult(board)
  const turn = getTurn(board, starter)
  /** Something would be lost by leaving: marks on the board or a score. The end screen may be left at once. */
  const running = screen === 'game' && !ended && (last !== null || score.X + score.O > 0)
  const botTurn = mode === 'bot' && turn === 'O' && !result
  const heroes: Record<Mark, HeroId> = { X: chosen.X, O: mode === 'bot' ? 'bot' : chosen.O }

  const put = useCallback(
    (cell: number) => {
      const next = place(board, cell, turn)
      if (next === board) return
      setMatch({ board: next, starter, last: cell })
      setTaken(null)
      play(turn)
      const over = getResult(next)
      if (over) setScore((s) => addResult(s, over))
    },
    [board, turn, starter, play],
  )

  useEffect(() => {
    if (screen !== 'game' || !botTurn || leaving) return
    const timer = setTimeout(() => put(botMove(level, board, 'O')), BOT_THINKS_MS)
    return () => clearTimeout(timer)
  }, [screen, botTurn, leaving, put, level, board])

  const outcome: 'win' | 'draw' | 'lose' | null = !result ? null : result.kind === 'draw' ? 'draw' : heroes[result.winner] === 'bot' ? 'lose' : 'win'

  useEffect(() => {
    if (!outcome) return
    const sound = setTimeout(() => play(outcome), 350)
    return () => clearTimeout(sound)
  }, [outcome, play])

  useEffect(() => {
    if (!outcome || leaving) return
    const end = setTimeout(() => setEnded(true), LINE_SHOWS_MS)
    return () => clearTimeout(end)
  }, [outcome, leaving])

  const startedAt = useRef(0)

  const tapCell = (cell: number) => {
    if (result || performance.now() - startedAt.current < TRAY_ARRIVES_MS) return
    if (board[cell] !== null) {
      setTaken((t) => ({ cell, times: (t?.times ?? 0) + 1 }))
      play('taken')
    } else if (!botTurn) put(cell)
  }

  const start = (first: Mark) => {
    startedAt.current = performance.now()
    setMatch(newMatch(first))
    setFresh((n) => n + 1)
    setEnded(false)
    setTaken(null)
  }

  const go = (to: Screen) => {
    play('tap')
    setScreen(to)
  }

  const showCard = (next: typeof card) => {
    play('tap')
    setCard(next)
  }

  const goBack = () => {
    if (card === 'install') return showCard(null)
    if (running) return showCard('leave')
    go('home')
  }

  // The phone's own "back" does the same as the button in the app: one history
  // entry stands in front of the page for as long as we are not on the shelf.
  const back = useRef(goBack)
  back.current = goBack
  const away = screen !== 'home' || card !== null
  useEffect(() => {
    if (!away) return
    history.pushState('app', '')
    const onPop = () => {
      history.pushState('app', '')
      back.current()
    }
    window.addEventListener('popstate', onPop)
    return () => {
      window.removeEventListener('popstate', onPop)
      history.back()
    }
  }, [away])

  /** Neither player can take the other's hero. */
  const isTaken = (mark: Mark, hero: HeroId) => mode === 'two' && chosen[other(mark)] === hero

  /** Two players never share a hero. */
  const apart = (c: Record<Mark, HeroId>) => (c.X === c.O ? { ...c, O: HEROES.find((h) => h !== c.X)! } : c)

  const begin = () => {
    start('X')
    setScore(NO_SCORE)
    go('game')
  }

  return {
    screen,
    mode,
    level,
    goBack,
    away,
    card,
    openHelp: () => showCard('install'),
    closeCard: () => showCard(null),
    openGame: () => {
      setPicking('X')
      go('heroes')
    },
    /** Two players or against the robot. */
    switchMode: (m: Mode) => {
      play('tap')
      setMode(m)
      setPicking('X')
      setChosen(apart(chosen))
    },
    picking: mode === 'bot' ? 'X' : picking,
    /** Takes a hero for the player whose turn it is to choose; a hero of the other player is swapped. */
    pickHero: (hero: HeroId) => {
      const mark = mode === 'bot' ? 'X' : picking
      play(mark)
      setChosen(isTaken(mark, hero) ? { X: chosen.O, O: chosen.X } : { ...chosen, [mark]: hero })
      if (mode === 'two') setPicking(other(mark))
    },
    /** A tap on a level starts the game at once. */
    startLevel: (l: Level) => {
      setLevel(l)
      begin()
    },
    heroes,
    startGame: begin,

    board,
    fresh,
    turn,
    last,
    result,
    line: result?.kind === 'win' ? result.line : null,
    taken,
    tapCell,
    /** The bot is choosing its move. */
    botTurn,
    score,

    /** Set as soon as the round is decided. */
    outcome,
    /** Set once the winning line has been seen: time for the end screen. */
    ended,
    again: () => {
      play('tap')
      start(other(starter))
    },

    leave: () => {
      setCard(null)
      go('home')
    },

    mood: (mark: Mark): Mood => {
      if (!result) return turn === mark ? 'turn' : 'wait'
      if (result.kind === 'draw') return 'draw'
      return result.winner === mark ? 'win' : 'lost'
    },
  }
}

export type App = ReturnType<typeof useApp> & { sound: { on: boolean; toggle: () => void } }
