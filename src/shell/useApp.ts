import { useCallback, useEffect, useRef, useState } from 'react'
import { type Level, botMove } from '../engine/bot'
import { NO_SCORE, type Score, addResult } from '../engine/score'
import { type Board, EMPTY_BOARD, type Mark, type Result, getResult, getTurn, other, place } from '../engine/ticTacToe'
import type { SoundName } from './sound'
import { morph } from './morph'
import { type Direction, HEROES, type HeroId, type Mood } from './types'

export type Screen = 'home' | 'mode' | 'level' | 'heroes' | 'game'
export type Mode = 'two' | 'bot'

const BOT_THINKS_MS = 850
/** The winning line is on show for this long before the end screen. */
const LINE_SHOWS_MS = 1300

interface Match {
  board: Board
  starter: Mark
  last: number | null
}
const newMatch = (starter: Mark): Match => ({ board: EMPTY_BOARD, starter, last: null })

/** All state of the app. The designs only draw it, so switching a design keeps the game. */
export function useApp(play: (sound: SoundName) => void, { short, morphs }: Pick<Direction, 'short' | 'morphs'>) {
  const [screen, setScreen] = useState<Screen>('home')
  const [mode, setMode] = useState<Mode>('two')
  const [level, setLevel] = useState<Level>('easy')
  const [chosen, setChosen] = useState<Record<Mark, HeroId>>({ X: 0, O: 1 })
  /** Whose hero the next tap chooses. */
  const [picking, setPicking] = useState<Mark>('X')
  const [match, setMatch] = useState<Match>(() => newMatch('X'))
  const [score, setScore] = useState<Score>(NO_SCORE)
  const [ended, setEnded] = useState(false)
  const [leaving, setLeaving] = useState(false)
  /** Counts the rounds, so a design can bring in every new board with a movement. */
  const [fresh, setFresh] = useState(0)
  const [taken, setTaken] = useState<{ cell: number; times: number } | null>(null)

  const change = useCallback((update: () => void) => (morphs ? morph(update) : update()), [morphs])

  const { board, starter, last } = match
  const result: Result | null = getResult(board)
  const turn = getTurn(board, starter)
  /** Something would be lost by leaving: marks on the board or a score. */
  const running = screen === 'game' && !result && (last !== null || score.X + score.O > 0)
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
    const end = setTimeout(() => change(() => setEnded(true)), LINE_SHOWS_MS)
    return () => {
      clearTimeout(sound)
      clearTimeout(end)
    }
  }, [outcome, play, change])

  const tapCell = (cell: number) => {
    if (result) return
    if (board[cell] !== null) {
      setTaken((t) => ({ cell, times: (t?.times ?? 0) + 1 }))
      play('taken')
    } else if (!botTurn) put(cell)
  }

  const start = (first: Mark) => {
    setMatch(newMatch(first))
    setFresh((n) => n + 1)
    setEnded(false)
    setTaken(null)
  }

  const go = (to: Screen) => {
    play('tap')
    change(() => setScreen(to))
  }

  const goBack = () => {
    if (running) {
      play('tap')
      setLeaving(true)
      return
    }
    const parent: Record<Screen, Screen> = {
      home: 'home',
      mode: 'home',
      level: 'mode',
      heroes: short ? 'home' : mode === 'two' ? 'mode' : 'level',
      game: 'home',
    }
    go(short ? 'home' : parent[screen])
  }

  // The phone's own "back" does the same as the button in the app: one history
  // entry stands in front of the page for as long as we are not on the shelf.
  const back = useRef(goBack)
  back.current = goBack
  const away = screen !== 'home'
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
    openGame: () => {
      setPicking('X')
      go(short ? 'heroes' : 'mode')
    },
    /** One-screen set-up: who plays. */
    switchMode: (m: Mode) => {
      play('tap')
      setMode(m)
      setPicking('X')
      setChosen(apart(chosen))
    },
    picking: mode === 'bot' ? 'X' : picking,
    pickFor: (mark: Mark) => {
      play('tap')
      setPicking(mark)
    },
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
    chooseMode: (m: Mode) => {
      setMode(m)
      go(m === 'two' ? 'heroes' : 'level')
      if (m === 'two') setChosen(apart(chosen))
    },
    chooseLevel: (l: Level) => {
      setLevel(l)
      go('heroes')
    },

    heroes,
    isTaken,
    chooseHero: (mark: Mark, hero: HeroId) => {
      if (isTaken(mark, hero)) return
      setChosen({ ...chosen, [mark]: hero })
      play('tap')
    },
    /** The next free hero, forwards or backwards. */
    turnHero: (mark: Mark, step: 1 | -1) => {
      let i = HEROES.findIndex((h) => h === chosen[mark])
      do i = (i + step + HEROES.length) % HEROES.length
      while (isTaken(mark, HEROES[i]!))
      setChosen({ ...chosen, [mark]: HEROES[i]! })
      play('tap')
    },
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
      change(() => start(other(starter)))
    },

    leaving,
    stay: () => {
      play('tap')
      setLeaving(false)
    },
    leave: () => {
      setLeaving(false)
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
