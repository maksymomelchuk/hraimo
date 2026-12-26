import type { Picture } from './pictures'

/*
 * What lasts longer than one round, only in memory: the stars until the players leave the game, and
 * the words that were there until the app is closed.
 * The score of the shell counts who has won against whom; here two people win together.
 */
export const usedWords = new Set<string>()
export const usedPictures = new Set<Picture>()

let stars = 0
let rounds = 0
export const starsSoFar = () => stars
export const addStars = (more: number) => void (stars += more)

/** A round sits down at the table; the returned function lets it stand up. When no other one follows at once, the players have left. */
export function sitDown() {
  rounds++
  return () => {
    rounds--
    setTimeout(() => {
      if (rounds === 0) stars = 0
    })
  }
}
