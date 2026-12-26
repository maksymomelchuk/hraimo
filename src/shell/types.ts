/** The two places at the table. Whoever plays alone, or against the robot, is X. */
export type Mark = 'X' | 'O'
export const other = (mark: Mark): Mark => (mark === 'X' ? 'O' : 'X')

/** Two people, one against the robot, or one alone. */
export type Mode = 'two' | 'bot' | 'one'

export type Level = 'easy' | 'medium' | 'hard'
export const LEVELS: readonly Level[] = ['easy', 'medium', 'hard']

/** How a round has ended. When somebody plays alone, a win of O means that it went wrong. */
export type Result = { kind: 'win'; winner: Mark } | { kind: 'draw' }

/** The five heroes, by number; their names are in texts.ts, their pictures in the kitchen. */
export const HEROES = [0, 1, 2, 3, 4] as const
export type HeroId = (typeof HEROES)[number] | 'bot'
/** Who sits where. Nobody is at O when somebody plays alone. */
export type Heroes = { X: HeroId; O: HeroId | null }

/** How a hero feels right now. */
export type Mood = 'turn' | 'wait' | 'win' | 'lost' | 'draw'
