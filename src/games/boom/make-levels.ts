// Chooses the number of moves for each level by letting the players of players.ts play it, and writes one piece of moves/.
// node src/games/boom/make-levels.ts <piece> [games per level]; the first piece are the levels 1 to 1000.
// KEPT=<folder> goes on where it was stopped, REPORT=<file> also writes what was measured, WORKERS=<number> work at once.
// The levels up to SETTLED stay for ever as they are, and the pieces that are published are not measured again.
import fs from 'node:fs'
import os from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { WAVE, build, isWhole, recipeOf, thingsIn } from './levels.ts'
import { PIECE, bring, listedAt } from './lists.ts'
import { child, good, movesNeeded } from './players.ts'
import { numbers, seedOf } from './random.ts'
import { FIRST_MOVES, SETTLED, begin, movesOf } from './rules.ts'
import { FROM, type Recipe } from './recipes.ts'
import { twinsOf } from './twins.ts'

const [least, most] = [5, 40]

const between = (list: readonly (readonly [number, number])[], x: number) => {
  const after = list.findIndex(([at]) => at >= x)
  if (after < 0) return list.at(-1)![1]
  if (!after) return list[0]![1]
  const [[a, one], [b, two]] = [list[after - 1]!, list[after]!]
  return one + ((two - one) * (x - a)) / (b - a)
}
/** How often the good player is to win: the first and the last level of a wave, and between them up and down. It gets harder for thousands of levels. */
const CALM = [[64, 0.93], [150, 0.89], [500, 0.83], [1000, 0.79], [2000, 0.75], [5000, 0.68], [10_000, 0.62]] as const
const PEAK = [[64, 0.76], [150, 0.64], [500, 0.5], [1000, 0.42], [2000, 0.35], [5000, 0.25], [10_000, 0.19]] as const
const RISE = [0, 0.3, 0.55, 0.4, 0.65, 0.85, 0.6, 1]
export const wantedRate = (level: number) => {
  const [calm, peak] = [between(CALM, level), between(PEAK, level)]
  return calm + (peak - calm) * RISE[(level - 1) % WAVE]!
}

const share = (sorted: readonly number[], moves: number) => sorted.filter((n) => n <= moves).length / sorted.length
const at = (sorted: readonly number[], part: number) => sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))]!

const NEW = Object.values(FROM)
const NEWS = Object.entries(FROM)
/** The first four levels are there to learn it, so it has to be on the tray. The bee comes by itself. */
const hasNews = (level: number, recipe: Recipe) => NEWS.every(([part, from]) => part === 'bee' || level < from || level > from + 3 || recipe[part as Exclude<keyof typeof FROM, 'bee'>] !== undefined)
/** The first level with something new is for everybody, and the next two are nearly as easy. */
const learning = (level: number) => (NEW.includes(level) ? 0.97 : NEW.some((n) => level > n && level < n + 3) ? 0.93 : 0)

/** Playing takes long, choosing does not: what was played is kept as long as the level stays the same. Empty the folder after a change of the rules. */
const KEPT = process.env.KEPT
function played(level: number, salt: number, games: number) {
  const plan = build(level, recipeOf(level, salt), 0)
  const file = KEPT && `${KEPT}/${level}-${salt}-${games}-${seedOf(...[...JSON.stringify(plan)].map((c) => c.charCodeAt(0)))}.json`
  if (file && fs.existsSync(file)) return { plan, ...(JSON.parse(fs.readFileSync(file, 'utf8')) as { strong: number[]; small: number[] }) }
  const play = (player: typeof good, count: number, row: number) =>
    Array.from({ length: count }, (_, i) => movesNeeded(plan, player, i + 1, numbers(seedOf(level, i, row)))).sort((a, b) => a - b)
  const both = { strong: play(good, games, 5), small: play(child, Math.ceil(games / 2), 6) }
  if (file) fs.writeFileSync(file, JSON.stringify(both))
  return { plan, ...both }
}

function measure(level: number, games: number, first = 0) {
  // Published for ever.
  if (level <= SETTLED) return { level, ...listedAt(level) }
  for (let salt = first; ; salt++) {
    if (salt > 35) throw new Error(`nothing good for level ${level}`)
    const recipe = recipeOf(level, salt)
    const start = build(level, recipe, 0)
    if (!isWhole(recipe, start) || start.goals.length > 3 || thingsIn(start) > 3 || !hasNews(level, recipe) || movesOf(begin(start)).length < FIRST_MOVES) continue
    // Most of what is no good shows in a few games.
    const few = Array.from({ length: 9 }, (_, i) => movesNeeded(start, good, i + 1, numbers(seedOf(level, i, 5)))).sort((a, b) => a - b)
    if (few[4]! < 11 || few[4]! > 45) continue
    const { plan, strong, small } = played(level, salt, games)
    let moves = at(strong, Math.max(wantedRate(level), learning(level)))
    if (NEW.includes(level)) moves = Math.max(moves, at(small, 0.8))
    // Nobody may need luck alone, or an hour; and with only a few moves nothing special ever comes together.
    const lucky = at(strong, 0.75) / at(strong, 0.25)
    if (moves < 14 || moves > most || lucky > 1.8 || share(strong, 89) < 0.98) continue
    const [often, seldom] = [share(strong, moves), share(small, moves)]
    // What makes a level hard has to be the thinking: whoever does not look ahead must feel it.
    if (learning(level) === 0 && (level - 1) % WAVE > 3 && often - seldom < Math.min(0.25, often * 0.7)) continue
    return { level, salt, moves, good: often, child: seldom, lucky, never: 1 - share(strong, 89), goals: plan.goals.map((g) => `${g.count} ${g.what}`).join(', '), recipe }
  }
}
type Measured = ReturnType<typeof measure>

if (!isMainThread) {
  const { games } = workerData as { games: number }
  parentPort!.on('message', ([level, first]: [number, number]) => parentPort!.postMessage(measure(level, games, first)))
} else if (process.argv[1]?.endsWith('make-levels.ts')) {
  const [piece, games] = [Number(process.argv[2]), Number(process.argv[3] ?? 80)]
  const last = Number(process.env.LAST ?? piece * PIECE)
  const from = Number(process.env.FROM ?? (piece - 1) * PIECE + 1)
  const found: Measured[] = []
  // The pieces before this one stay as they are.
  await bring((piece - 1) * PIECE)
  const before = Array.from({ length: (piece - 1) * PIECE }, (_, i) => ({ level: i + 1, ...listedAt(i + 1) }))
  const due: [level: number, first: number][] = Array.from({ length: last - from + 1 }, (_, i) => [from + i, 0])
  const work = () => Promise.all(
    Array.from({ length: Math.min(Number(process.env.WORKERS ?? 6), os.cpus().length) }, () =>
      new Promise<void>((done) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { games } })
        const more = () => (due.length ? worker.postMessage(due.shift()) : void worker.terminate().then(() => done()))
        worker.on('message', (m: Measured) => (found.push(m), more()))
        worker.on('error', (e) => { throw e })
        more()
      }),
    ),
  )
  while (due.length) {
    await work()
    found.sort((a, b) => a.level - b.level)
    // Of two levels that look the same the later one is made of something else.
    for (const level of twinsOf([...before, ...found])) {
      const [twin] = found.splice(found.findIndex((m) => m.level === level), 1)
      due.push([level, twin!.salt + 1])
    }
  }
  const signs = found.map((m) => (m.moves - least).toString(36) + m.salt.toString(36))
  const lines = Array.from({ length: Math.ceil(signs.length / 50) }, (_, i) => `  '${signs.slice(i * 50, i * 50 + 50).join('')}'`)
  if (signs.length === PIECE) fs.writeFileSync(new URL(`./moves/${piece}.ts`, import.meta.url), `/** Written by make-levels.ts. Two signs for each level: the moves above ${least}, and which recipe. */\nexport const MOVES =\n${lines.join(' +\n')}\n`)
  if (process.env.REPORT) fs.writeFileSync(process.env.REPORT, JSON.stringify(found, null, 1))
}
