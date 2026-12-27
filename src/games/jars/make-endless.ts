// Chooses the levels behind the list in levels.ts and prints what belongs into found.ts, for some of the waves:
// node src/games/jars/make-endless.ts <first wave> <last wave>
// The list stays as it is once it is published: a level has to be the same whenever it is played again. The waves 0 to 12
// (levels 97 to 200) come from an earlier version of this file, with a gentler curve. Run in other portions it may choose
// other deals: solve() remembers ways, and so sometimes rates one a little differently.
import { FIRST, LETTERS, SHAPES, type Shape, WAVE, seedOf } from './endless.ts'
import { type Jars, type Move, canMove, deal, goAlong, groupOf, isDone, isSolved, move, numbers, onlyFor, shuffled } from './rules.ts'
import { isStuck, lengthOf, outlook, solve } from './solver.ts'

/**
 * How many players spoil it. All take care: they join what is alike before they use an empty jar, and do nothing that
 * ends the game at once, and nobody goes round in circles. With `ahead` they also think: they turn back from what is lost within so many positions.
 */
export function risk(jars: Jars, seed: number, players: number, ahead = 0): number {
  const lost = (now: Jars) => (ahead ? outlook(now, ahead) === 'none' : isStuck(now))
  const next = numbers(seed)
  const nameOf = (now: Jars) => now.map((jar, i) => `${onlyFor(now, i)}:${jar.map((s) => s.kind)}`).sort().join()
  let spoiled = 0
  for (let n = 0; n < players; n++) {
    let now = jars
    const seen = new Set([nameOf(now)])
    while (!isSolved(now)) {
      const joins: Move[] = []
      const others: Move[] = []
      now.forEach((a, from) => {
        if (!a.length || isDone(a)) return
        const pure = groupOf(a) === a.length
        now.forEach((b, to) => {
          const home = onlyFor(now, to) !== undefined
          if (!canMove(now, { from, to }) || (pure && !home && (!b.length || (b.length < a.length && groupOf(b) === b.length)))) return
          // Pouring only a part away uncovers nothing.
          ;((b.length || home) && goAlong(now, { from, to }) === groupOf(a) ? joins : others).push({ from, to })
        })
      })
      // Whoever sees that it ends here takes another one, if there is one.
      const after = [...shuffled(joins, next), ...shuffled(others, next)].map((way) => () => move(now, way)).find((go) => !seen.has(nameOf(go())) && !lost(go()))
      if (!after) break
      now = after()
      seen.add(nameOf(now))
    }
    if (!isSolved(now)) spoiled++
  }
  return spoiled / players
}

/** From which wave on there is something new, more kinds, higher jars or jars for one kind alone, and the easy level that brings it. */
const NEWS: readonly { wave: number; kinds: number; room: number; own: number; first: Shape }[] = [
  { wave: 7, kinds: 10, room: 5, own: 0, first: [8, 2, 4] },
  { wave: 14, kinds: 11, room: 5, own: 0, first: [8, 2, 4] },
  { wave: 17, kinds: 12, room: 5, own: 0, first: [9, 2, 4] },
  { wave: 20, kinds: 12, room: 6, own: 0, first: [6, 2, 6] },
  { wave: 29, kinds: 12, room: 7, own: 0, first: [6, 2, 7] },
  { wave: 34, kinds: 12, room: 7, own: 1, first: [8, 2, 5, 1] },
  { wave: 40, kinds: 12, room: 7, own: 2, first: [10, 1, 6, 2] },
]

/** The curve: the moves of the last level of a wave. Between these waves it rises evenly, behind them it stays. */
const CURVE = [[12, 34.5], [25, 54], [38, 60], [69, 68], [125, 77]] as const
const TOP = CURVE.at(-1)![0]
function heightOf(wave: number): number {
  const i = CURVE.findIndex(([to]) => wave < to)
  if (i < 0) return CURVE.at(-1)![1]
  const [[from, low], [to, high]] = [CURVE[i - 1]!, CURVE[i]!]
  return low + ((high - low) * (wave - from)) / (to - from)
}

/**
 * The levels of a wave as a part of its height, and which jars are empty: two, one (and one with a tag), only one, or one
 * and two with a tag, which is long but gentle.
 */
type Empty = 'two' | 'one' | 'sharp' | 'gentle'
const WAVES: readonly (readonly (readonly [part: number, empty: Empty])[])[] = [
  [[0.82, 'two'], [0.84, 'two'], [0.88, 'one'], [0.92, 'two'], [0.92, 'one'], [0.95, 'two'], [0.96, 'one'], [1, 'two']],
  [[0.82, 'gentle'], [0.86, 'one'], [0.88, 'two'], [0.92, 'one'], [0.94, 'two'], [0.94, 'one'], [0.96, 'two'], [1, 'two']],
  [[0.82, 'two'], [0.84, 'one'], [0.88, 'two'], [0.93, 'gentle'], [0.93, 'one'], [0.95, 'two'], [0.96, 'one'], [1, 'two']],
]
/** Where it does not get higher any more, the waves differ all the more. */
const WAVES_ON_TOP: typeof WAVES = [
  WAVES[0]!,
  [[0.75, 'gentle'], [0.86, 'two'], [0.86, 'gentle'], [0.95, 'one'], [0.9, 'gentle'], [0.95, 'two'], [0.98, 'one'], [1, 'two']],
  WAVES[2]!,
  [[0.75, 'two'], [0.5, 'sharp'], [0.86, 'two'], [0.55, 'sharp'], [0.95, 'one'], [0.55, 'sharp'], [0.98, 'two'], [1, 'one']],
]
const isFor = ([, empty, , own]: Shape, wanted: Empty, most: number) =>
  wanted === 'two' || (wanted === 'gentle' && most < 2) ? empty === 2 && !own : wanted === 'gentle' ? own === 2 : empty === 1 && (wanted === 'sharp' || !most ? !own : own !== 2)

const kindsOf = ([kinds]: Shape) => [...Array(kinds).keys()]
/** The fewest moves that are usual for each of SHAPES, measured once. */
const USUAL = [21, 25, 27, 31, 35, 38, 23, 29, 33, 37, 42, 44, 50, 28, 34, 40, 44, 50, 55, 60, 20, 24, 29, 31, 33, 27, 32, 36, 33, 38, 34, 54, 60, 65, 72, 32, 56, 61, 65, 71, 50, 56, 65, 41]

/** Every position that careless players came to has its answer after so many: an old phone needs a moment for them. */
const QUICK = 4000
function isQuick(jars: Jars, seed: number): boolean {
  const next = numbers(seed)
  for (let n = 0; n < 6; n++) {
    let now = jars
    for (let i = 0; i < 60; i++) {
      const all = now.flatMap((_, from) => now.flatMap((_, to) => (canMove(now, { from, to }) ? [{ from, to }] : [])))
      const joins = all.filter(({ to }) => now[to]!.length)
      const list = joins.length ? joins : all
      if (!list.length) break
      now = move(now, list[Math.floor(next() * list.length)]!)
      const sure = outlook(now, QUICK)
      if (!sure) return false
      if (sure === 'none' || isSolved(now)) break
    }
  }
  return true
}

let before = -1
function choose(wave: number, place: number): string {
  if (!place) before = -1
  const fresh = place === 0 ? NEWS.find((n) => n.wave === wave)?.first : undefined
  const rhythms = wave > TOP ? WAVES_ON_TOP : WAVES
  const [part, empty] = rhythms[wave % rhythms.length]![place]!
  const last = place === WAVE - 1
  const height = heightOf(wave) * part
  const { kinds, room, own } = NEWS.findLast((n) => n.wave <= wave)!
  const possible = SHAPES.flatMap((s, i) => (s[0] <= kinds && s[2] <= room && (s[3] ?? 0) <= own && isFor(s, empty, own) && (last || i !== before) ? [i] : []))
    .sort((a, b) => Math.abs(USUAL[a]! - height) - Math.abs(USUAL[b]! - height))
  const near = possible.filter((i, n) => n === 0 || Math.abs(USUAL[i]! - height) <= 2.5).slice(0, 3)
  const index = fresh ? SHAPES.findIndex((s) => s.join() === fresh.join()) : near[last ? 0 : (wave + place) % near.length]!
  before = index
  const shape = SHAPES[index]!
  const wanted = fresh ? USUAL[index]! - 2 : Math.min(Math.max(height, USUAL[index]! - 3), USUAL[index]! + (shape[1] === 1 && !shape[3] ? 3 : 4))
  const level = FIRST + wave * WAVE + place
  let best = { off: Infinity, turn: 0, moves: 0, jars: [] as Jars, thinking: 0 }
  for (let turn = 0, tried = 0; tried < 6 || best.off === Infinity; turn++) {
    const jars = deal(kindsOf(shape), shape[1], seedOf(level, turn), shape[2], shape[3])
    // Most need one or two moves more than that. To know it exactly takes long. Whoever has looked for long takes less.
    const least = lengthOf(jars, 3000)
    if (least === null || Math.abs(least + 1 - wanted) > 1.5 + turn / 1500) continue
    const answer = solve(jars, 6000)
    const moves = answer.kind === 'way' && answer.fewest ? answer.moves : least
    const far = Math.abs(moves - wanted) / 2
    tried++
    if (far >= best.off) continue
    const thinking = risk(jars, turn, 8, 60)
    // Something new is easy, a breather lets more than half of those who think through.
    const off = far + 5 * (fresh ? Math.abs(risk(jars, turn, 24) - 0.2) : place === 0 ? Math.abs(thinking - 0.35) : 1 - thinking)
    if (off >= best.off || !isQuick(jars, turn)) continue
    best = { off, turn, moves, jars, thinking }
  }
  console.error(level, shape.join('+'), best.moves, risk(best.jars, best.turn, 8).toFixed(2), best.thinking.toFixed(2))
  return LETTERS[index]! + best.turn.toString(36)
}

const [from, to] = process.argv.slice(2).map(Number) as [number, number]
for (let wave = from; wave <= to; wave++) console.log(Array.from({ length: WAVE }, (_, place) => choose(wave, place)).join(' '))
