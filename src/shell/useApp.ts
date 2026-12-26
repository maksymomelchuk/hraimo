import { useCallback, useEffect, useRef, useState } from 'react'
import type { Level } from '../engine/bot'
import type { Size } from '../engine/pairs'
import { NO_SCORE, type Score, addResult } from '../engine/score'
import { type Mark, other } from '../engine/ticTacToe'
import type { ReadyGame } from '../games'
import type { SoundName } from './sound'
import { HEROES, type HeroId, type Mood } from './types'
import { usePairs } from './usePairs'
import { useTicTacToe } from './useTicTacToe'

export type Screen = 'home' | 'heroes' | 'game'
export type Mode = 'two' | 'bot'

/** The end is on show for this long before the end screen: the winning line, or the last pair on its way. */
const END_SHOWS_MS: Record<ReadyGame, number> = { 'tic-tac-toe': 1300, pairs: 1500 }

/** What a game needs to know about the app around it. */
export interface Around {
  play: (sound: SoundName) => void
  /** This game is on the screen. */
  live: boolean
  /** A question is open: the robot waits. */
  paused: boolean
  withBot: boolean
  level: Level
  onResult: (result: { kind: 'win'; winner: Mark } | { kind: 'draw' }) => void
}

/** All state of the app. The kitchen only draws it, so a new size of the screen keeps the game. */
export function useApp(play: (sound: SoundName) => void) {
  const [screen, setScreen] = useState<Screen>('home')
  const [game, setGame] = useState<ReadyGame>('tic-tac-toe')
  const [size, setSize] = useState<Size>(12)
  const [mode, setMode] = useState<Mode>('two')
  const [level, setLevel] = useState<Level>('easy')
  const [chosen, setChosen] = useState<Record<Mark, HeroId>>({ X: 0, O: 1 })
  /** Whose hero the next tap chooses. */
  const [picking, setPicking] = useState<Mark>('X')
  const [score, setScore] = useState<Score>(NO_SCORE)
  const [ended, setEnded] = useState(false)
  /** The card in front of everything: "End the game?" or the help with installing. */
  const [card, setCard] = useState<'leave' | 'install' | null>(null)
  const leaving = card === 'leave'
  /** Counts the rounds, so every new board comes in with a movement. */
  const [fresh, setFresh] = useState(0)
  const [starter, setStarter] = useState<Mark>('X')

  const onResult = useCallback<Around['onResult']>((over) => setScore((s) => addResult(s, over)), [])
  const around = { play, paused: leaving, withBot: mode === 'bot', level, onResult }
  const ticTacToe = useTicTacToe({ ...around, live: screen === 'game' && game === 'tic-tac-toe' })
  const pairs = usePairs({ ...around, live: screen === 'game' && game === 'pairs' })
  const { result, turn, touched } = game === 'pairs' ? pairs : ticTacToe
  /** Something would be lost by leaving: a started round or a score. The end screen may be left at once. */
  const running = screen === 'game' && !ended && (touched || score.X + score.O > 0)
  const heroes: Record<Mark, HeroId> = { X: chosen.X, O: mode === 'bot' ? 'bot' : chosen.O }

  const outcome: 'win' | 'draw' | 'lose' | null = !result ? null : result.kind === 'draw' ? 'draw' : heroes[result.winner] === 'bot' ? 'lose' : 'win'

  useEffect(() => {
    if (!outcome) return
    const sound = setTimeout(() => play(outcome), 350)
    return () => clearTimeout(sound)
  }, [outcome, play])

  useEffect(() => {
    if (!outcome || leaving) return
    const end = setTimeout(() => setEnded(true), END_SHOWS_MS[game])
    return () => clearTimeout(end)
  }, [outcome, leaving, game])

  const start = (first: Mark) => {
    setStarter(first)
    if (game === 'pairs') pairs.start(first, size)
    else ticTacToe.start(first)
    setFresh((n) => n + 1)
    setEnded(false)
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
    game,
    mode,
    level,
    size,
    setSize: (n: Size) => {
      play('tap')
      setSize(n)
    },
    goBack,
    away,
    card,
    openHelp: () => showCard('install'),
    closeCard: () => showCard(null),
    openGame: (id: ReadyGame) => {
      setGame(id)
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

    ticTacToe,
    pairs,
    fresh,
    turn,
    result,
    score,

    /** Set as soon as the round is decided. */
    outcome,
    /** Set once the end of the round has been seen: time for the end screen. */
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
