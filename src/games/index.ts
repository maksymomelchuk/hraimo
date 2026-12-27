import type { Entry, Game } from './game'
import boom from './boom/entry'
import chili from './chili/entry'
import drawing from './drawing/entry'
import jars from './jars/entry'
import pairs from './pairs/entry'
import same from './same/entry'
import seaBattle from './sea-battle/entry'
import squares from './squares/entry'
import ticTacToe from './tic-tac-toe/entry'

/** The shelf, in order. Games without `load` stand apart, under one sign: soon. */
export const GAMES: readonly Entry[] = [ticTacToe, pairs, same, seaBattle, chili, squares, jars, boom, drawing]

const loaded = new Map<string, Game>()
export const loadedGame = (entry: Entry) => loaded.get(entry.id)

export async function loadGame(entry: Entry): Promise<Game> {
  const { default: game } = await entry.load!()
  loaded.set(entry.id, game)
  return game
}

/** One after the other once the shelf stands, so that every game opens at once and the start stays light. */
export function loadGamesSoon() {
  const start = async () => {
    // A game that did not come is asked for again when it is opened.
    for (const entry of GAMES) if (entry.load) await loadGame(entry).catch(() => {})
  }
  const soon = () => setTimeout(start, 300)
  if (document.readyState === 'complete') soon()
  else window.addEventListener('load', soon, { once: true })
}
