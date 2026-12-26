import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react'
import type { Mark, Result } from '../../shell/types'
import { other } from '../../shell/types'
import { useLying } from '../../shell/useLying'
import { heroName } from '../../texts'
import type { Round, Table } from '../game'
import { Drawing } from './drawing'
import { PICTURES, type Picture } from './pictures'
import { SECONDS, answersFor, pickNew, starsLeft } from './rules'
import { addStars, sitDown, starsSoFar, usedPictures, usedWords } from './session'
import { BACK, GUESSED, NO, PAPER, TIME } from './sounds'
import { T } from './texts'
import { WITH_PICTURE, WORD_ONLY } from './words'

export type Pace = 'calm' | 'clock'
/** Both win together, so there is nobody who has lost. */
const TOGETHER: Result = { kind: 'draw' }
/** Until then a tap was meant for the button that was there before. */
const ARRIVES_MS = 400

interface Common extends Round {
  drawing: Drawing
  /** In this game so far, with those of this round once it is decided. */
  stars: number
  /** Of this round; null as long as it runs. */
  won: number | null
  word: string | null
}

export interface TwoRound extends Common {
  kind: 'two'
  drawer: Mark
  /** Two closed parcels, the open word, drawing, and time is up. */
  stage: 'choose' | 'look' | 'draw' | 'last'
  /** The drawer wants to see the word again: first the other one looks away. */
  peek: 'shut' | 'open' | null
  picture: Picture | null
  seconds: number | null
  choose: (withPicture: boolean) => void
  otherWord: () => void
  begin: () => void
  look: () => void
  openWord: () => void
  finish: (guessed: boolean) => void
  /** The first line lies on the gingerbread. */
  begun: () => void
}

export interface RobotRound extends Common {
  kind: 'robot'
  right: Picture
  answers: readonly Picture[]
  wrong: readonly string[]
  /** Stars that can still be won with this drawing. */
  left: number
  guess: (word: string) => void
  /** How far the robot is, from 0 to 1. */
  drawn: (part: number) => void
}

export type DrawingRound = TwoRound | RobotRound

/** The app is in the background. */
function useHidden() {
  const [hidden, setHidden] = useState(document.hidden)
  useEffect(() => {
    const look = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', look)
    return () => document.removeEventListener('visibilitychange', look)
  }, [])
  return hidden
}

function useTwo(table: Table<Pace>, drawing: Drawing, active: boolean): TwoRound {
  const { play, paused, setting, starter: drawer, heroes } = table
  const [stage, setStage] = useState<TwoRound['stage']>('choose')
  const [peek, setPeek] = useState<TwoRound['peek']>(null)
  const [words, setWords] = useState<readonly string[]>(WITH_PICTURE)
  const [word, setWord] = useState<string | null>(null)
  const [won, setWon] = useState<number | null>(null)
  const [started, setStarted] = useState(false)
  // Whoever changes this in the middle of a round gets it in the next one.
  const [withClock] = useState(setting === 'clock')
  const [seconds, setSeconds] = useState(SECONDS)
  const hidden = useHidden()
  const lying = useLying()
  const over = won !== null
  const picture = useMemo(() => PICTURES.find((p) => p.word === word) ?? null, [word])

  const running = active && withClock && started && stage === 'draw' && !peek && !paused && !hidden && !lying && !over
  useEffect(() => {
    if (!running) return
    const tick = setTimeout(() => {
      setSeconds(seconds - 1)
      if (seconds > 1) return
      setStage('last')
      play(TIME)
    }, 1000)
    return () => clearTimeout(tick)
  }, [running, seconds, play])

  const drawerName = heroName(heroes[drawer])
  const guesserName = heroName(heroes[other(drawer)])
  const covered = !over && (stage === 'choose' || stage === 'look' || peek !== null)
  return {
    kind: 'two',
    drawing,
    drawer,
    stage,
    peek,
    word,
    picture,
    won,
    stars: starsSoFar(),
    seconds: withClock ? seconds : null,
    turn: over ? null : drawer,
    result: over ? TOGETHER : null,
    covered,
    touched: stage !== 'choose' || starsSoFar() > 0,
    news: covered || over ? (over ? `${won ? T.guessed : T.notGuessed} ${T.itIs(word!)}` : '') : stage === 'last' ? T.lastTry : `${T.draws(drawerName)}. ${T.looksAway(guesserName)}`,
    title: won ? T.guessed : T.notGuessed,
    again: T.swap,
    choose: (withPicture) => {
      const from = withPicture ? WITH_PICTURE : WORD_ONLY
      setWords(from)
      setWord(pickNew(from, usedWords))
      setStage('look')
      play(PAPER)
    },
    otherWord: () => {
      setWord(pickNew(words, usedWords))
      play(PAPER)
    },
    begin: () => {
      setPeek(null)
      if (stage === 'look') setStage('draw')
      play('tap')
    },
    look: () => {
      setPeek('shut')
      play('tap')
    },
    openWord: () => {
      setPeek('open')
      play(PAPER)
    },
    finish: (guessed) => {
      if (over) return
      const stars = guessed ? 1 : 0
      addStars(stars)
      setWon(stars)
      play(guessed ? GUESSED : BACK)
    },
    begun: useCallback(() => setStarted(true), []),
  }
}

function useRobot(table: Table<Pace>, drawing: Drawing, active: boolean): RobotRound {
  const { play, level } = table
  const [{ right, answers }] = useState(() => {
    const right = active ? pickNew(PICTURES, usedPictures) : PICTURES[0]!
    return { right, answers: answersFor(right, level, PICTURES) }
  })
  const [part, setPart] = useState(0)
  const [wrong, setWrong] = useState<readonly string[]>([])
  const [won, setWon] = useState<number | null>(null)
  const [arrived] = useState(() => performance.now())
  const left = starsLeft(level, part, wrong.length)
  const over = won !== null
  // Only what costs a star or ends the drawing is worth telling the kitchen.
  const drawn = useCallback((now: number) => setPart((before) => (now >= 1 || starsLeft(level, now, 0) !== starsLeft(level, before, 0) ? now : before)), [level])
  return {
    kind: 'robot',
    drawing,
    right,
    answers,
    wrong,
    left: won ?? left,
    word: right.word,
    won,
    stars: starsSoFar(),
    turn: over ? null : part >= 1 ? 'X' : 'O',
    result: over ? TOGETHER : null,
    touched: wrong.length > 0 || starsSoFar() > 0,
    news: over ? `${T.guessed} ${T.itIs(right.word)}` : wrong.length > 0 ? T.notThis(wrong.at(-1)!) : T.guess(heroName('bot')),
    title: T.guessed,
    again: T.next,
    guess: (word) => {
      if (over || wrong.includes(word) || performance.now() - arrived < ARRIVES_MS) return
      if (word === right.word) {
        addStars(left)
        setWon(left)
        play(GUESSED)
      } else {
        setWrong([...wrong, word])
        play(NO)
      }
    },
    drawn,
  }
}

export function useRound(table: Table<Pace>): DrawingRound {
  const [drawing] = useState(() => new Drawing())
  const robots = table.mode === 'bot'
  useLayoutEffect(sitDown, [])
  const two = useTwo(table, drawing, !robots)
  const robot = useRobot(table, drawing, robots)
  return robots ? robot : two
}
