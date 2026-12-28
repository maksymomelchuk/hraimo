import type { FC } from 'react'
import type { Note, SoundName } from '../shell/sound'
import type { Heroes, Level, Mark, Mode, Result } from '../shell/types'
import type { Score } from '../shell/score'

/** What the shelf knows about a game. It is there from the start, so it has to stay small. */
export interface Entry {
  /** Also the name of the folder. */
  id: string
  /** Under the toy on the shelf. */
  name: string
  toy: {
    picture: string
    /** How far down the picture the toy touches the shelf, as a part of its height. */
    foot: number
    /** Drawn instead of the picture. As wide as the place it gets. */
    Large?: FC
  }
  /** Brings the game itself. Without it the shelf says "soon". */
  load?: () => Promise<{ default: Game }>
}

/** What a round is given. */
export interface Table<Setting = unknown> {
  mode: Mode
  level: Level
  heroes: Heroes
  /** Takes turns from round to round. */
  starter: Mark
  /** What the players have chosen in `Game.setting`. */
  setting: Setting
  /** Counts from the next round on. */
  choose: (setting: Setting) => void
  /** A question is open, or the phone lies on its side: clocks and robots wait. */
  paused: boolean
  play: (sound: SoundName | readonly Note[]) => void
}

/** What the kitchen has to know about a round. Everything else in it is between the game and its board. */
export interface Round {
  /** This hero stands larger. Null when it is nobody's turn. */
  turn: Mark | null
  /** Set for good as soon as the round is decided. */
  result: Result | null
  /** Something would be lost by leaving. */
  touched: boolean
  /** What a screen reader says now. Without it: whose turn it is, or who has won. */
  news?: string | null
  /** Hides everything behind `Game.Cover`, for example while the phone is passed on. */
  covered?: boolean
  /** Other words on the end screen: over the winner, and on the button for the next round. */
  title?: string
  again?: string
}

/** To be spread over the outer element of a board: its name, its way out, and the keyboard finds it. */
export interface Frame {
  role: 'group'
  'aria-label': string
  tabIndex: -1
  'data-board': true
  'data-away': true | undefined
  inert: boolean
}

export interface BoardProps<R extends Round = Round> {
  round: R
  table: Table
  frame: Frame
}
/** Something to look at in front of everything, over the whole screen. "Back" closes it and leads to where it was opened. */
export type Sheet = FC<{ close: () => void }>
export type ShowSheet = (sheet: Sheet) => void

export interface ScoreProps<R extends Round = Round> {
  round: R
  heroes: Heroes
  /** Rounds won before this one, and this one once it is decided. */
  score: Score
  mood: (mark: Mark) => string
  /** The end screen is up. */
  ended: boolean
  show: ShowSheet
}

export interface Game<R extends Round = Round, Setting = unknown> {
  /** Who can play it. The first one is chosen for whoever comes from a game that has other modes. */
  modes: readonly Mode[]
  /** One round. Every round starts with a fresh one, and no other game is running. */
  useRound: (table: Table<Setting>) => R
  /** Lies on the table. It stays during the end screen and gets `data-away`. */
  Board: FC<BoardProps<R>>
  /** Stays from round to round. */
  Score: FC<ScoreProps<R>>
  /** A row of buttons under the heroes, for example the number of cards. */
  setting?: { first: Setting; Choice: FC<{ value: Setting; choose: (setting: Setting) => void; show: ShowSheet }> }
  /** What the chosen heroes wear, and how that is spoken. Without it: 1 and 2, when two people play. */
  badge?: { Show: FC<{ mark: Mark }>; names: Record<Mark, string> }
  /** Shown while `Round.covered` is set. Nothing else can be seen or reached then. */
  Cover?: FC<{ round: R; table: Table }>
  /** Every round stands for itself: only one that was touched is asked about before it is left, not the rounds won before. */
  scoreIsNothingToLose?: true
  /** For how long the end is on show before the end screen. */
  endShowsMs: number
  /** Fetched while the players choose their heroes, so nothing opens empty. */
  pictures?: readonly string[]
}

/** Keeps the types inside a game exact, and lets the kitchen treat all of them alike. */
export const defineGame = <R extends Round, Setting = undefined>(game: Game<R, Setting>) => game as unknown as Game
