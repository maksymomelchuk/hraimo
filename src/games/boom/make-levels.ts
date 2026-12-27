// Chooses the number of moves for each level by letting the players of players.ts play it, and writes moves.ts.
// node src/games/boom/make-levels.ts [games per level] [last level]; REPORT=<file> also writes what was measured.
// The first 64 stay for ever as they are; those behind them may change with a new version, when something new joins in.
import fs from 'node:fs'
import os from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { MEASURED, WAVE, build, recipeOf } from './levels.ts'
import { NOVELTIES } from './novelties.ts'
import { child, good, movesNeeded } from './players.ts'
import { numbers, seedOf } from './random.ts'
import { FIRST_MOVES, begin, movesOf } from './rules.ts'
import { FIRST } from './recipes.ts'

const [least, most] = [5, 40]

const between = (list: readonly (readonly [number, number])[], x: number) => {
  const after = list.findIndex(([at]) => at >= x)
  if (after < 0) return list.at(-1)![1]
  if (!after) return list[0]![1]
  const [[a, one], [b, two]] = [list[after - 1]!, list[after]!]
  return one + ((two - one) * (x - a)) / (b - a)
}
/** How often the good player is to win: the first and the last level of a wave, and between them up and down. Flat from 250 on. */
const CALM = [[1, 0.99], [40, 0.97], [60, 0.93], [100, 0.85], [200, 0.72], [250, 0.68]] as const
const PEAK = [[1, 0.99], [10, 0.97], [30, 0.88], [50, 0.75], [100, 0.5], [200, 0.33], [250, 0.29]] as const
const RISE = [0, 0.3, 0.55, 0.4, 0.65, 0.85, 0.6, 1]
export const wantedRate = (level: number) => {
  const [calm, peak] = [between(CALM, level), between(PEAK, level)]
  return calm + (peak - calm) * RISE[(level - 1) % WAVE]!
}

const share = (sorted: readonly number[], moves: number) => sorted.filter((n) => n <= moves).length / sorted.length
const at = (sorted: readonly number[], part: number) => sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))]!

/** The first levels are for those who take the first good move they see. */
const SMALL = [[1, 0.99], [10, 0.97], [16, 0.9], [24, 0.8], [40, 0.5], [56, 0.25], [70, 0]] as const

/** Playing takes long, choosing does not: what was played is kept as long as the level stays the same. Empty the folder after a change of the rules. */
const KEPT = process.env.KEPT
function played(level: number, salt: number, games: number) {
  const plan = build(level, recipeOf(level, salt), 0)
  const file = KEPT && `${KEPT}/${level}-${salt}-${games}-${seedOf(...[...JSON.stringify(plan)].map((c) => c.charCodeAt(0)))}.json`
  if (file && fs.existsSync(file)) return { plan, ...(JSON.parse(fs.readFileSync(file, 'utf8')) as { strong: number[]; small: number[] }) }
  const play = (player: typeof good, count: number, row: number) =>
    Array.from({ length: count }, (_, i) => movesNeeded(plan, player, i + 1, numbers(seedOf(level, i, row)))).sort((a, b) => a - b)
  const both = { strong: play(good, games, 5), small: play(child, level <= FIRST.length ? games : Math.ceil(games / 4), 6) }
  if (file) fs.writeFileSync(file, JSON.stringify(both))
  return { plan, ...both }
}

function measure(level: number, games: number) {
  for (let salt = 0; ; salt++) {
    if (level > FIRST.length && movesOf(begin(build(level, recipeOf(level, salt), 0))).length < FIRST_MOVES) continue
    const { plan, strong, small } = played(level, salt, games)
    let moves = at(strong, wantedRate(level))
    const easy = between(SMALL, level)
    if (easy > 0) moves = Math.max(moves, Math.min(36, at(small, easy)))
    if (NOVELTIES.some((n) => n.level === level)) moves = Math.max(moves, at(strong, 0.97), Math.min(30, at(small, 0.8)))
    // Nobody may need luck alone, or an hour; and with only a few moves nothing special ever comes together.
    const lucky = at(strong, 0.75) / at(strong, 0.25)
    const fits = moves >= 14 && moves <= 36 && lucky <= 2 && share(strong, 89) > 0.97
    if (level > FIRST.length && !fits && salt < 35) continue
    moves = Math.min(most, Math.max(least, moves))
    return { level, salt, moves, good: share(strong, moves), child: share(small, moves), lucky, never: 1 - share(strong, 89), goals: plan.goals.map((g) => `${g.count} ${g.what}`).join(', ') }
  }
}
type Measured = ReturnType<typeof measure>

if (!isMainThread) {
  const { games } = workerData as { games: number }
  parentPort!.on('message', (level: number) => parentPort!.postMessage(measure(level, games)))
} else if (process.argv[1]?.endsWith('make-levels.ts')) {
  const [games, last] = [Number(process.argv[2] ?? 300), Number(process.argv[3] ?? MEASURED)]
  const found: Measured[] = []
  let next = 1
  await Promise.all(
    Array.from({ length: Math.min(Number(process.env.WORKERS ?? 6), os.cpus().length) }, () =>
      new Promise<void>((done) => {
        const worker = new Worker(new URL(import.meta.url), { workerData: { games } })
        const more = () => (next <= last ? worker.postMessage(next++) : void worker.terminate().then(() => done()))
        worker.on('message', (m: Measured) => (found.push(m), more()))
        worker.on('error', (e) => { throw e })
        more()
      }),
    ),
  )
  found.sort((a, b) => a.level - b.level)
  const signs = found.map((m) => (m.moves - least).toString(36) + m.salt.toString(36))
  const lines = Array.from({ length: Math.ceil(signs.length / 50) }, (_, i) => `  '${signs.slice(i * 50, i * 50 + 50).join('')}'`)
  fs.writeFileSync(new URL('./moves.ts', import.meta.url), `/** Written by make-levels.ts. Two signs for each level: the moves above ${least}, and which recipe. */\nexport const MOVES =\n${lines.join(' +\n')}\n`)
  if (process.env.REPORT) fs.writeFileSync(process.env.REPORT, JSON.stringify(found, null, 1))
  for (const m of found.filter((m) => m.good < 0.2 || m.never > 0.03 || m.lucky > 2.6)) console.log('look at', JSON.stringify(m))
}
