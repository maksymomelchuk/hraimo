// Prints found.ts: node src/games/jars/make-found.ts > found.ts, and then in its place.
import { FIRST, findTurn } from './endless.ts'

const turns = Array.from({ length: 1000 }, (_, i) => findTurn(FIRST + i).toString(36))
console.log(`/** What \`findTurn\` finds for the first levels behind the list, made by make-found.ts: an old phone has nothing to calculate there. */
export const TURNS = '${turns.join(' ')}'.split(' ').map((turn) => parseInt(turn, 36))`)
