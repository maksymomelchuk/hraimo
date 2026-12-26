import { type Level, type Mark, other } from '../../shell/types'

export const CUPCAKES = 12
export const PEPPERS = 3
/** So many cherries in the jar win the round. */
export const GOAL = 10

export interface Chili {
  /** Where the peppers of this tray are. Fixed when the tray comes, never changed by what the players do. */
  readonly peppers: readonly number[]
  /** Cupcakes that have been bitten, in this order. */
  readonly eaten: readonly number[]
  /** Safe for good. */
  readonly jar: Readonly<Record<Mark, number>>
  /** Won in this turn, gone with a pepper. */
  readonly hands: number
  readonly turn: Mark
  /** The last bite was a pepper; the turn ends as soon as everybody has seen it. */
  readonly burnt: boolean
}

function hide(random: () => number): number[] {
  const places = Array.from({ length: CUPCAKES }, (_, i) => i)
  return Array.from({ length: PEPPERS }, () => places.splice(Math.floor(random() * places.length), 1)[0]!)
}

export const newGame = (starter: Mark, random: () => number = Math.random): Chili => ({
  peppers: hide(random),
  eaten: [],
  jar: { X: 0, O: 0 },
  hands: 0,
  turn: starter,
  burnt: false,
})

export const cupcakesLeft = (game: Chili): number => CUPCAKES - game.eaten.length
/** Everybody may know this number: a pepper that was found lies open on the tray. */
export const peppersLeft = (game: Chili): number => PEPPERS - game.peppers.filter((i) => game.eaten.includes(i)).length

export const winner = ({ jar }: Chili): Mark | null => (jar.X >= GOAL ? 'X' : jar.O >= GOAL ? 'O' : null)

/** With these cherries the jar is full: nobody has to risk anything any more. */
export const isEnough = (game: Chili): boolean => game.hands > 0 && game.jar[game.turn] + game.hands >= GOAL

/** Nothing left to guess: every pepper is found, or nothing but peppers is left. */
export const isTrayOver = (game: Chili): boolean => peppersLeft(game) === 0 || cupcakesLeft(game) === peppersLeft(game)

/** The same object comes back when this cupcake cannot be bitten now. */
export function bite(game: Chili, cupcake: number): Chili {
  if (game.burnt || winner(game) || isEnough(game) || isTrayOver(game) || game.eaten.includes(cupcake)) return game
  const eaten = [...game.eaten, cupcake]
  return game.peppers.includes(cupcake) ? { ...game, eaten, burnt: true } : { ...game, eaten, hands: game.hands + 1 }
}

/** After a pepper: what was in the hands is gone, and the other one goes. */
export const coolDown = (game: Chili): Chili => (game.burnt ? { ...game, burnt: false, hands: 0, turn: other(game.turn) } : game)

/** «Досить!» Only with something in the hands: a turn begins with at least one bite. */
export function stop(game: Chili): Chili {
  if (game.burnt || game.hands === 0) return game
  const jar = { ...game.jar, [game.turn]: Math.min(GOAL, game.jar[game.turn] + game.hands) }
  return { ...game, jar, hands: 0, turn: other(game.turn) }
}

/** A new tray changes nothing else: whoever was eating goes on, with the same cherries in the hands. */
export const newTray = (game: Chili, random: () => number = Math.random): Chili => ({ ...game, peppers: hide(random), eaten: [] })

/** What anybody at the table sees. The robot gets this and nothing else, so it cannot know where a pepper is. */
export interface Seen {
  readonly closed: readonly number[]
  readonly peppers: number
  readonly hands: number
  readonly mine: number
  readonly theirs: number
}
export const seenBy = (game: Chili): Seen => ({
  closed: Array.from({ length: CUPCAKES }, (_, i) => i).filter((i) => !game.eaten.includes(i)),
  peppers: peppersLeft(game),
  hands: game.hands,
  mine: game.jar[game.turn],
  theirs: game.jar[other(game.turn)],
})

/** Easy stops whenever it feels like it. */
const EASY_STOPS = 0.6
/** Medium always wants the same number, whatever lies on the tray. */
const MEDIUM_WANTS = 2
/** When the other one is so close to the end, hard no longer waits for a better chance. */
const NEARLY_THERE = GOAL - 2

const hasEnough: Record<Level, (seen: Seen, random: () => number) => boolean> = {
  easy: (_, random) => random() < EASY_STOPS,
  medium: ({ hands }) => hands >= MEDIUM_WANTS,
  /** One more cherry for every good cupcake, against all in the hands for every pepper. */
  hard: ({ closed, peppers, hands, theirs }) => {
    const good = closed.length - peppers
    return peppers * hands >= good * (theirs >= NEARLY_THERE ? 2 : 1)
  },
}

/** The cupcake the robot bites next, or "stop". All closed cupcakes are the same to it. */
export function robotMove(level: Level, seen: Seen, random: () => number = Math.random): number | 'stop' {
  if (seen.hands > 0 && hasEnough[level](seen, random)) return 'stop'
  return seen.closed[Math.floor(random() * seen.closed.length)]!
}
