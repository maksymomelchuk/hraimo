// Chooses the levels behind the list in levels.ts and prints what belongs into found.ts, for some of the waves:
// node src/games/jars/make-endless.ts <first wave> <last wave>
// The list stays as it is once it is published: a level has to be the same whenever it is played again.
import { FIRST, SHAPES, type Shape, WAVE, seedOf } from './endless.ts'
import { type Jars, type Move, canMove, deal, goAlong, groupOf, isDone, isSolved, move, numbers } from './rules.ts'
import { isStuck, lengthOf, solve } from './solver.ts'

/** Of players who take care, how many spoil it: they join what is alike before they use an empty jar, and do nothing that ends the game at once. */
export function risk(jars: Jars, seed: number, players: number): number {
  const next = numbers(seed)
  let spoiled = 0
  for (let n = 0; n < players; n++) {
    let now = jars
    for (let i = 0; i < 400 && !isSolved(now); i++) {
      const joins: Move[] = []
      const others: Move[] = []
      now.forEach((a, from) => {
        if (!a.length || isDone(a)) return
        const pure = groupOf(a) === a.length
        now.forEach((b, to) => {
          if (!canMove(now, { from, to }) || (pure && (!b.length || (b.length < a.length && groupOf(b) === b.length)))) return
          // Pouring only a part away uncovers nothing.
          ;(b.length && goAlong(now, { from, to }) === groupOf(a) ? joins : others).push({ from, to })
        })
      })
      const list = joins.length ? joins : others
      const way = list[Math.floor(next() * list.length)]
      if (!way) break
      const after = move(now, way)
      // Whoever sees that it ends here takes another one, if there is one.
      const again = isStuck(after) ? [...joins, ...others].find((other) => !isStuck(move(now, other))) : way
      if (!again) break
      now = move(now, again)
    }
    if (!isSolved(now)) spoiled++
  }
  return spoiled / players
}

/** From which wave on there is something new, more kinds or higher jars, and the easy level that brings it. */
const NEWS: readonly { wave: number; kinds: number; room: number; first: Shape }[] = [
  { wave: 0, kinds: 9, room: 4, first: [9, 2, 4] },
  { wave: 3, kinds: 9, room: 5, first: [6, 2, 5] },
  { wave: 7, kinds: 10, room: 5, first: [8, 2, 4] },
  { wave: 14, kinds: 11, room: 5, first: [8, 2, 4] },
  { wave: 24, kinds: 12, room: 5, first: [9, 2, 4] },
  { wave: 36, kinds: 12, room: 6, first: [6, 2, 6] },
]

/** The wave that is as high as it gets, and the fewest moves of its last level. */
const HIGHEST = 164
const heightOf = (wave: number) => 30 + 31 * (wave / HIGHEST) ** 0.7
/** The levels of a wave as a part of its height, and whether there is only one empty jar. */
const WAVES: readonly (readonly (readonly [part: number, empty: 1 | 2])[])[] = [
  [[0.82, 2], [0.84, 2], [0.88, 1], [0.92, 2], [0.92, 1], [0.95, 2], [0.96, 1], [1, 2]],
  [[0.82, 2], [0.86, 1], [0.88, 2], [0.92, 1], [0.94, 2], [0.94, 1], [0.96, 2], [1, 2]],
  [[0.82, 2], [0.84, 1], [0.88, 2], [0.93, 2], [0.93, 1], [0.95, 2], [0.96, 1], [1, 2]],
]
/** The first waves end like the last levels of the list, with one empty jar. Later more moves are needed than that has. */
const ENDS_WITH_ONE = 10
/** With one empty jar fewer moves are just as hard, and so many as with two cannot be found. */
const ONE_IS_SHORTER = 0.93

const kindsOf = ([kinds]: Shape) => [...Array(kinds).keys()]
const fewest = (jars: Jars) => {
  const answer = solve(jars, 30_000)
  return answer.kind === 'way' && answer.fewest ? answer.moves : null
}
/** The fewest moves that are usual for each of SHAPES, measured once. */
const USUAL = [21, 25, 27, 31, 35, 38, 23, 29, 33, 37, 42, 44, 50, 28, 34, 40, 44, 50, 55, 60, 20, 24, 29, 31, 33, 27, 32, 36, 33, 38]

let before = -1
function choose(wave: number, place: number): string {
  if (!place) before = -1
  const fresh = place === 0 ? NEWS.find((n) => n.wave === wave)?.first : undefined
  const [part, usually] = WAVES[wave % WAVES.length]![place]!
  const last = place === WAVE - 1
  const empty = last && wave < ENDS_WITH_ONE ? 1 : usually
  const height = heightOf(wave) * part * (empty === 1 && !last ? ONE_IS_SHORTER : 1)
  const { kinds, room } = NEWS.findLast((n) => n.wave <= wave)!
  const possible = SHAPES.flatMap((s, i) => (s[0] <= kinds && s[2] <= room && s[1] === empty && (last || i !== before) ? [i] : []))
    .sort((a, b) => Math.abs(USUAL[a]! - height) - Math.abs(USUAL[b]! - height))
  const near = possible.filter((i, n) => n === 0 || Math.abs(USUAL[i]! - height) <= 2.5).slice(0, 3)
  const index = fresh ? SHAPES.findIndex((s) => s.join() === fresh.join()) : near[last ? 0 : (wave + place) % near.length]!
  before = index
  const shape = SHAPES[index]!
  const wanted = fresh ? USUAL[index]! - 2 : Math.min(Math.max(height, USUAL[index]! - 3), USUAL[index]! + 3)
  const level = FIRST + wave * WAVE + place
  let best = { off: Infinity, turn: 0, moves: 0, risk: 0 }
  for (let turn = 0, tried = 0; tried < (empty === 1 && !last ? 3 : 6); turn++) {
    const jars = deal(kindsOf(shape), empty, seedOf(level, turn), shape[2])
    // Most need two or three moves more than that. To know it exactly takes long.
    const least = lengthOf(jars, 5000)
    if (least === null || Math.abs(least + 2 - wanted) > 2) continue
    const moves = fewest(jars)
    if (!moves) continue
    tried++
    // A breather lets half of them through, and more where something is new.
    const far = Math.max(0, Math.abs(moves - wanted) - 0.5) / 2
    if (far >= best.off) continue
    const spoiled = risk(jars, turn, 24)
    const off = far + (place === 0 ? Math.abs(spoiled - (fresh ? 0.2 : 0.5)) : 1 - spoiled) * 5
    if (off < best.off) best = { off, turn, moves, risk: spoiled }
  }
  console.error(level, shape.join('+'), best.moves, best.risk.toFixed(2))
  return index.toString(36) + best.turn.toString(36)
}

const [from, to] = process.argv.slice(2).map(Number) as [number, number]
for (let wave = from; wave <= to; wave++) console.log(Array.from({ length: WAVE }, (_, place) => choose(wave, place)).join(' '))
