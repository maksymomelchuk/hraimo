/** The five heroes, by number; their names are in texts.ts, their pictures in the kitchen. */
export const HEROES = [0, 1, 2, 3, 4] as const
export type HeroId = (typeof HEROES)[number] | 'bot'

/** How a hero feels right now. */
export type Mood = 'turn' | 'wait' | 'win' | 'lost' | 'draw'
