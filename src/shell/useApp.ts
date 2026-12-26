import { type ReactNode, createElement, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Entry, Frame, Game, Round, Table } from '../games/game'
import { loadGame, loadedGame } from '../games'
import { T, standing } from '../texts'
import { OpenRound } from './OpenRound'
import { NO_SCORE, type Score, addResult } from './score'
import type { Note, SoundName } from './sound'
import { HEROES, type HeroId, type Heroes, type Level, type Mark, type Mode, type Mood, other } from './types'

export type Screen = 'home' | 'heroes' | 'game'

/** All state of the app. The kitchen only draws it, so a new size of the screen keeps the game. */
export function useApp(play: (sound: SoundName | readonly Note[]) => void) {
  const [screen, setScreen] = useState<Screen>('home')
  const [opened, setOpened] = useState<{ entry: Entry; game: Game } | null>(null)
  /** The game that was tapped and is still on its way over a slow connection. */
  const [coming, setComing] = useState<string | null>(null)
  const [settings, setSettings] = useState<Record<string, unknown>>({})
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
  /** The last thing a round has said, and which round that was. */
  const [reported, setReported] = useState<{ round: Round; number: number } | null>(null)
  const counted = useRef(false)

  const game = opened?.game ?? null
  const id = opened?.entry.id
  const lastRound = (screen === 'game' && reported?.round) || null
  const round = reported?.number === fresh ? lastRound : null
  const result = round?.result ?? null
  const setting = id !== undefined && id in settings ? settings[id] : game?.setting?.first
  /** Something would be lost by leaving: a started round or a score. The end screen may be left at once. */
  const running = !!round && !ended && (round.touched || (!game?.scoreIsNothingToLose && score.X + score.O > 0))
  const heroes = useMemo<Heroes>(() => ({ X: chosen.X, O: mode === 'bot' ? 'bot' : mode === 'one' ? null : chosen.O }), [chosen, mode])

  const choose = useCallback((value: unknown) => id !== undefined && setSettings((s) => ({ ...s, [id]: value })), [id])
  const table = useMemo<Table>(
    () => ({ mode, level, heroes, starter, setting, choose, paused: leaving, play }),
    [mode, level, heroes, starter, setting, choose, leaving, play],
  )

  const report = useCallback(
    (next: Round) => {
      setReported({ round: next, number: fresh })
      if (!next.result || counted.current) return
      counted.current = true
      const over = next.result
      setScore((s) => addResult(s, over))
    },
    [fresh],
  )

  const outcome: 'win' | 'draw' | 'lose' | null = !result ? null : result.kind === 'draw' ? 'draw' : result.winner === 'O' && mode !== 'two' ? 'lose' : 'win'

  useEffect(() => {
    if (!outcome) return
    const sound = setTimeout(() => play(outcome), 350)
    return () => clearTimeout(sound)
  }, [outcome, play])

  useEffect(() => {
    if (!outcome || leaving) return
    const end = setTimeout(() => setEnded(true), game!.endShowsMs)
    return () => clearTimeout(end)
  }, [outcome, leaving, game])

  const start = (first: Mark) => {
    setStarter(first)
    counted.current = false
    setFresh((n) => n + 1)
    setEnded(false)
  }

  const go = (to: Screen) => {
    play('tap')
    setScreen(to)
  }

  /** The last thing that was asked for. A game that comes too late does not open. */
  const asked = useRef(0)

  const showCard = (next: typeof card) => {
    asked.current++
    setComing(null)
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
  const isAway = useRef(away)
  /** The app itself has asked to go back. The browser takes its time, and the next game may be open by then. */
  const returning = useRef(false)
  useEffect(() => {
    const onPop = () => {
      const own = returning.current
      returning.current = false
      if (!isAway.current) return
      history.pushState('app', '')
      if (!own) back.current()
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  useEffect(() => {
    if (!away) return
    isAway.current = true
    if (!returning.current) history.pushState('app', '')
    return () => {
      isAway.current = false
      if (returning.current) return
      returning.current = true
      history.back()
    }
  }, [away])

  /** Neither player can take the other's hero. */
  const isTaken = (mark: Mark, hero: HeroId) => mode === 'two' && chosen[other(mark)] === hero

  /** Two players never share a hero. */
  const apart = (c: Record<Mark, HeroId>) => (c.X === c.O ? { ...c, O: HEROES.find((h) => h !== c.X)! } : c)

  const begin = () => {
    start('X')
    setReported(null)
    setScore(NO_SCORE)
    go('game')
  }

  const enter = (entry: Entry, game: Game) => {
    setOpened({ entry, game })
    if (!game.modes.includes(mode)) setMode(game.modes[0]!)
    setChosen(apart(chosen))
    setPicking('X')
    setScreen('heroes')
  }

  /** To be spread over the board. */
  const frame: Frame = { role: 'group', 'aria-label': T.board, tabIndex: -1, 'data-board': true, 'data-away': ended || undefined, inert: ended }

  return {
    screen,
    id,
    game,
    round,
    /** The same, but until a new round has reported it is still the one before: the score stays in sight. */
    lastRound,
    table,
    frame,
    /** Has to be drawn somewhere: the open round lives in it. */
    runner: (screen === 'game' && game && createElement(OpenRound, { key: fresh, game, table, report })) as ReactNode,
    mode,
    level,
    setting,
    choose: (value: unknown) => {
      play('tap')
      choose(value)
    },
    goBack,
    away,
    card,
    openHelp: () => showCard('install'),
    closeCard: () => showCard(null),
    coming,
    openGame: (entry: Entry) => {
      play('tap')
      const there = loadedGame(entry)
      const mine = ++asked.current
      if (there) {
        setComing(null)
        return enter(entry, there)
      }
      setComing(entry.id)
      loadGame(entry)
        .then(
          (game) => mine === asked.current && enter(entry, game),
          () => mine === asked.current && play('taken'),
        )
        .finally(() => mine === asked.current && setComing(null))
    },
    /** Two players or against the robot. */
    switchMode: (m: Mode) => {
      play('tap')
      setMode(m)
      setPicking('X')
      setChosen(apart(chosen))
    },
    picking: mode === 'two' ? picking : 'X',
    /** Takes a hero for the player whose turn it is to choose; a hero of the other player is swapped. */
    pickHero: (hero: HeroId) => {
      const mark = mode === 'two' ? picking : 'X'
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

    fresh,
    result,
    score,
    /** The game in words, for those who cannot see it. */
    news: round ? (round.news ?? standing(heroes, round.turn, result)) : '',
    /** Who has won, in words. */
    winner: standing(heroes, null, result),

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
      if (!result) return (round ? round.turn : starter) === mark ? 'turn' : 'wait'
      if (result.kind === 'draw') return 'draw'
      return result.winner === mark ? 'win' : 'lost'
    },
  }
}

export type App = ReturnType<typeof useApp> & { sound: { on: boolean; toggle: () => void } }
