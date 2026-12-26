// Chooses the levels and prints the list for levels.ts: node src/games/jars/make-levels.ts
// The list stays as it is once it is published: a level has to be the same whenever it is played again.
import { type Jars, type Move, canMove, deal, isSolved, move, numbers } from './rules.ts'
import { isStuck, solve } from './solver.ts'

/** Of players who move without thinking (but never take a move that does nothing), how many spoil the level. */
function risk(jars: Jars, seed: number, players = 24): number {
  const next = numbers(seed)
  let spoiled = 0
  for (let n = 0; n < players; n++) {
    let now = jars
    for (let i = 0; i < 300 && !isSolved(now); i++) {
      const moves: Move[] = []
      now.forEach((a, from) => now.forEach((b, to) => {
        const pure = a.every((s) => s.kind === a[0]!.kind)
        if (canMove(now, { from, to }) && !(pure && (!b.length || b.length < a.length))) moves.push({ from, to })
      }))
      if (!moves.length || isStuck(now)) break
      now = move(now, moves[Math.floor(next() * moves.length)]!)
    }
    if (!isSolved(now)) spoiled++
  }
  return spoiled / players
}

type Span = [first: number, last: number]
/** How many levels, kinds, empty jars, then the shortest way and the risk from the first to the last level of the group. */
const GROUPS: [levels: number, kinds: number, empty: number, moves: Span, risk: Span][] = [
  [6, 3, 2, [4, 8], [0, 0]],
  [6, 4, 2, [9, 12], [0, 0.05]],
  [10, 5, 2, [12, 16], [0, 0.25]],
  [4, 4, 1, [9, 12], [0.2, 0.4]],
  [12, 6, 2, [16, 20], [0.05, 0.45]],
  [6, 5, 1, [13, 17], [0.3, 0.6]],
  [16, 7, 2, [19, 24], [0.15, 0.65]],
  [8, 6, 1, [17, 21], [0.6, 0.85]],
  [14, 7, 1, [20, 25], [0.8, 0.98]],
  [14, 8, 1, [22, 28], [0.9, 1]],
]
const TRIES = 60

let seed = 0
for (const [levels, kinds, empty, moves, risks] of GROUPS) {
  const rows: [seed: number, moves: number][] = []
  for (let i = 0; i < levels; i++) {
    const at = ([first, last]: Span) => first + ((last - first) * i) / (levels - 1)
    let best = { off: Infinity, seed: 0, moves: 0, risk: 0 }
    for (let found = 0; found < TRIES; ) {
      const jars = deal([...Array(kinds).keys()], empty, ++seed)
      const answer = solve(jars)
      if (answer.kind !== 'way') continue
      found++
      // Counting the risk takes long, so only for those that can still be better.
      const far = Math.abs(answer.moves - at(moves)) / 2
      if (far >= best.off) continue
      const spoiled = risk(jars, seed)
      const off = far + Math.abs(spoiled - at(risks)) * 4
      if (off < best.off) best = { off, seed, moves: answer.moves, risk: spoiled }
    }
    rows.push([best.seed, best.moves])
    console.error(kinds, empty, best.moves, best.risk.toFixed(2))
  }
  rows.sort((a, b) => a[1] - b[1])
  console.log(`  { kinds: ${kinds}, empty: ${empty}, deals: [${rows.map(([seed, moves]) => `[${seed}, ${moves}]`).join(', ')}] },`)
}
