/**
 * The shelf. To add a game: add its id here, its name in texts.ts and its
 * screens in each design.
 */
export type GameId = 'tic-tac-toe'

export const GAMES: readonly GameId[] = ['tic-tac-toe']

/** Empty places on the shelf that show "more games will come", without naming any. */
export const COMING_SOON_PLACES = 3
