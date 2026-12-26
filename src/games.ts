export type GameId = 'tic-tac-toe' | 'pairs' | 'sea-battle'

/**
 * The shelf, in order. To add a game: add its id above, its name in texts.ts,
 * its screens and its toy on the shelf (Kitchen.tsx).
 */
export const GAMES: readonly { id: GameId; ready: boolean }[] = [
  { id: 'tic-tac-toe', ready: true },
  { id: 'pairs', ready: true },
  { id: 'sea-battle', ready: false },
]

/** Shown on the shelf as "coming soon"; cannot be played yet. */
export const COMING_SOON = GAMES.filter((game) => !game.ready).map((game) => game.id)
export type ReadyGame = 'tic-tac-toe' | 'pairs'
