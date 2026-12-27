import { recall, remember } from '../../shell/memory'
import { pickMixed, pickNew } from './rules'
import { EASY, HARDER, WITH_PICTURE, WORD_ONLY } from './words'

/** The words that were there, the latest at the end. The phone keeps them; a word that is no longer in the game is forgotten. */
export function keptWords(key: string, all: readonly string[]) {
  const known = new Set(all)
  const seen = new Set((recall(key) ?? '').split(',').filter((word) => known.has(word)))
  return (pick: (seen: Set<string>) => string) => {
    const word = pick(seen)
    remember(key, [...seen].join(','))
    return word
  }
}
const forParcels = keptWords('drawing-parcels', [...WITH_PICTURE, ...WORD_ONLY])
const forRobot = keptWords('drawing-robot', WITH_PICTURE)
export const nextWord = (withPicture: boolean) => forParcels((seen) => (withPicture ? pickNew(WITH_PICTURE, seen) : pickMixed(EASY, HARDER, seen)))
export const nextPicture = () => forRobot((seen) => pickNew(WITH_PICTURE, seen))

/*
 * Only in memory, until the players leave the game: the stars.
 * The score of the shell counts who has won against whom; here two people win together.
 */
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
