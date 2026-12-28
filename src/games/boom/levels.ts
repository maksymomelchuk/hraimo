import { listedAt, isHere, MEASURED, PIECE } from './lists.ts'
import { BELTS, type Belt, FIRST, FROM, GIANTS, type Giant, HOLES, type Hole, PLACES, type Place, type Recipe, SHAPES, type Shape } from './recipes.ts'
import { FILLS, THINGS } from './things.ts'
import { CELLS, FIRST_MOVES, type Goal, MICE, PIES, type Plan, SETTLED, W, begin, cellAt, movesOf, neighbours, xOf, yOf } from './rules.ts'
import { type Random, numbers, seedOf, shuffled } from './random.ts'

/** The sweets there are, in the order of pictures.ts. */
const KINDS = 6
/** A wave: it begins with a breather and ends with its hardest level. It is also one page of the book. */
export const WAVE = 8
/** Behind the measured levels it goes on with the same recipes, but mirrored, with other sweets and with other luck. So many of the last ones take turns there. */
const AGAIN = 600
/** Behind the list a level gets so many times the moves of its model: nobody has tried it, and another beginning may be harder. */
const MORE_MOVES = 1.25
/** Models that turn out too hard with another beginning even then. */
const MOST_MOVES: Readonly<Record<number, number>> = { 9848: 1.5 }

const SHAPE_NAMES = (Object.keys(SHAPES) as Shape[]).filter((s) => s !== 'small' && s !== 'wide')
const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!

const CHOCOLATE: readonly Place[] = ['middle', 'lower', 'yolk', 'star', 'rim', 'chess', 'stripes', 'posts', 'corners', 'diagonals', 'sides', 'heart', 'all']
const BOXES: readonly Place[] = ['low', 'dots', 'gates', 'feet', 'smile', 'belt', 'rails', 'trio', 'bottom', 'corners']
const NETS: readonly Place[] = ['belt', 'middle', 'sides', 'rails', 'dots', 'corners', 'yolk', 'posts', 'stripes', 'diagonals']
const JAMS: readonly Place[] = ['feet', 'bottom', 'dots', 'ends', 'belt', 'trio', 'pair', 'heart']
const OVENS: readonly Place[] = ['lone', 'pair', 'ends', 'trio']
const JARS: readonly Place[] = ['trio', 'pair', 'dots', 'ends', 'gate', 'smile', 'heart', 'feet']
const BASKETS: readonly Place[] = ['pair', 'trio', 'lone', 'ends', 'gate']
const FOUNTAINS: readonly Place[] = ['lone', 'pair', 'trio']
const CLOUDS: readonly Place[] = ['belt', 'middle', 'heart', 'yolk', 'dots', 'gates', 'corners', 'trio', 'smile']
/** Only sweets to collect: for a breather, and where everything else is only in the way. Never the same for long. */
const GETS: readonly (readonly number[])[] = [[45], [55], [65], [30, 30], [25, 35], [40, 20], [50, 15], [35, 25], [20, 20, 20], [15, 25, 20], [30, 15, 15], [10, 20, 30]]

/** 0 at the first level behind the list, 1 at level 10 000: quickly at first, then slower and slower. */
export const heightOf = (level: number) => Math.min(1, Math.max(0, Math.log(level / FIRST.length) / Math.log(10_000 / FIRST.length)))

type Part = keyof Omit<Recipe, 'shape' | 'kinds'>
/** The parts a level can be built from. A new thing for the board joins in here. Null: it does not go together with what is there. */
const PARTS: Record<Part, { from?: number; add: (recipe: Recipe, random: Random, height: number) => Recipe | null }> = {
  chocolate: { add: (r, random, height) => ({ ...r, chocolate: [pick(CHOCOLATE, random), random() < 0.25 + height * 0.45 ? 2 : 1] }) },
  box: { add: (r, random, height) => ({ ...r, box: [pick(BOXES, random), 1 + Math.floor(random() * (1.4 + height * 1.6))] }) },
  net: { add: (r, random) => ({ ...r, net: pick(NETS, random) }) },
  jam: { add: (r, random) => ({ ...r, jam: pick(JAMS, random) }) },
  // A cake would stand on an oven for ever.
  oven: { add: (r, random) => (r.cake || r.fountain ? null : { ...r, oven: [pick(OVENS, random), 3 + Math.floor(random() * 5)] }) },
  cake: { add: (r, random, height) => (r.oven || r.fountain ? null : { ...r, cake: 2 + Math.floor(random() * (1.5 + height * 2)) }) },
  get: { add: (r, random) => ({ ...r, get: random() < 0.5 ? [30 + 5 * Math.floor(random() * 6)] : [20 + 5 * Math.floor(random() * 5), 20 + 5 * Math.floor(random() * 5)] }) },
  mouse: { from: FROM.mouse, add: (r, random, height) => ({ ...r, mouse: 7 + Math.floor(random() * (5 + height * 6)) }) },
  belt: { from: FROM.belt, add: (r, random) => { const belt = pick(Object.keys(BELTS) as Belt[], random); return beltsOf(belt, r.shape).length ? { ...r, belt } : null } },
  pie: { from: FROM.pie, add: (r, random, height) => ({ ...r, pie: [7 + Math.floor(random() * (5 + height * 6)), 9 - Math.floor(random() * (1 + height * 4))] }) },
  jar: { from: FROM.jar, add: (r, random, height) => ({ ...r, jar: [pick(JARS, random), 2 + Math.floor(random() * (0.6 + height * 1.6))] }) },
  basket: { from: FROM.basket, add: (r, random, height) => ({ ...r, basket: [pick(BASKETS, random), 2 + Math.floor(random() * (1.6 + height * 2.2))] }) },
  // It would hold up a cake for ever, as an oven does.
  fountain: { from: FROM.fountain, add: (r, random, height) => (r.cake || r.oven ? null : { ...r, chocolate: r.chocolate ?? [pick(['middle', 'lower', 'yolk', 'rim', 'chess', 'stripes', 'star', 'diagonals'] as const, random), random() < height * 0.5 ? 2 : 1], fountain: pick(FOUNTAINS, random) }) },
  // A cake makes the most of them: it has to go down twice.
  holes: { from: FROM.holes, add: (r, random) => ({ ...r, holes: pick(Object.keys(HOLES) as Hole[], random), ...(!r.cake && !r.oven && !r.fountain && random() < 0.6 && { cake: 2 }) }) },
  giant: { from: FROM.giant, add: (r, random) => ({ ...r, giant: pick(Object.keys(GIANTS) as Giant[], random) }) },
  cloud: { from: FROM.cloud, add: (r, random) => ({ ...r, cloud: pick(CLOUDS, random) }) },
}

/** The squares of a conveyor on this tray, in the order in which it carries. Shorter than three it would only be in the way. */
function beltsOf(name: Belt, shape: Shape, mirrored = false): number[][] {
  const floor = (x: number, y: number) => SHAPES[shape][y]![mirrored ? W - 1 - x : x] === '#'
  const found: number[][] = []
  for (const belt of BELTS[name]) {
    if (belt.length === 2) {
      const [y, way] = belt
      let run: number[] = []
      for (let x = 0; x <= W; x++) {
        if (x < W && floor(x, y)) run.push(cellAt(x, y))
        else {
          if (run.length >= 3) found.push((way === '>') === mirrored ? run.toReversed() : run)
          run = []
        }
      }
    } else {
      const [left, top, right, bottom] = belt
      const round: [number, number][] = []
      for (let x = left; x < right; x++) round.push([x, top])
      for (let y = top; y < bottom; y++) round.push([right, y])
      for (let x = right; x > left; x--) round.push([x, bottom])
      for (let y = bottom; y > top; y--) round.push([left, y])
      if (round.every(([x, y]) => floor(x, y))) found.push((mirrored ? round.toReversed() : round).map(([x, y]) => cellAt(x, y)))
    }
  }
  return found
}

/** The newest thing is at home in the first level of its wave and in the three behind that, and comes often in the next two waves. */
function newestFor(level: number, random: Random): Part | null {
  const newest = (Object.keys(PARTS) as Part[]).reduce<Part | null>((last, part) => ((PARTS[part].from ?? 0) <= level && PARTS[part].from && (!last || PARTS[part].from > PARTS[last].from!) ? part : last), null)
  if (!newest) return null
  const since = level - PARTS[newest].from!
  return since < 4 || (since < 3 * WAVE && random() < 0.6) ? newest : null
}

/** So often a conveyor is chosen first. */
const OFTEN = 0.24

function mixed(level: number, salt: number): Recipe {
  const random = numbers(seedOf(level, salt, 7))
  const height = heightOf(level)
  const place = (level - 1) % WAVE
  let recipe: Recipe = { shape: pick(SHAPE_NAMES, random), kinds: random() < 0.06 + height * 0.1 && place > 3 ? 6 : 5 }
  // Never more than three, or nobody knows where to look first.
  let missing = place === 0 ? 1 : random() < 0.25 + height * 0.4 ? 3 : 2
  const newest = newestFor(level, random)
  // The published levels are made as they were made then.
  const settled = level <= SETTLED
  const known = (Object.keys(PARTS) as Part[]).filter((part) => !settled || (PARTS[part].from ?? 0) <= SETTLED)
  const parts = shuffled(known, random).filter((part) => part !== newest && (PARTS[part].from ?? 0) <= level)
  // It changes every level it lies in, and among so many others it would hardly ever have its turn.
  if (!settled && parts.includes('belt') && random() < OFTEN) parts.unshift(...parts.splice(parts.indexOf('belt'), 1))
  for (const part of newest ? [newest, ...parts] : parts) {
    if (!missing) break
    const next = PARTS[part].add(recipe, random, height)
    if (!next) continue
    recipe = next
    missing--
  }
  const gets = settled ? [[25, 25]] : GETS
  // Alone these are done in a few moves, before anybody has understood them.
  if (place === 0 && newest && level === PARTS[newest].from && ['jar', 'fountain', 'giant', 'cloud'].includes(newest)) recipe = { ...recipe, get: pick(GETS.slice(0, 3), random) }
  // Caramel, a conveyor or two holes alone are no goal.
  if (Object.keys(recipe).every((k) => k === 'shape' || k === 'kinds' || k === 'net' || k === 'belt' || k === 'holes')) recipe = { ...recipe, get: pick(gets, random) }
  else if (!settled && place === 0 && recipe.get) recipe = { ...recipe, get: pick(GETS, random) }
  return recipe
}

export const recipeOf = (level: number, salt: number): Recipe => FIRST[level - 1] ?? mixed(level, salt)

/** Is everything there that the recipe speaks of? A conveyor may lie where the ovens should stand. */
export const isWhole = (recipe: Recipe, { goals, net, belts, holes, things }: Plan) =>
  (['chocolate', 'box', 'jam', 'oven', 'cake', 'mouse', 'pie', 'jar', 'basket', 'giant', 'cloud'] as const).every((part) => !recipe[part] || goals.some((g) => g.what === part)) && (!recipe.net || net.some(Boolean)) && (!recipe.belt || !!belts) && (!recipe.holes || !!holes) && (!recipe.fountain || things.some((t) => t.what === 'fountain'))

/** So many different things there are besides the sweets. An open jar and a shut one are the same. */
export const thingsIn = ({ things, chocolate, net, belts, holes, cloud }: Plan) =>
  new Set(things.map((t) => (t.what === 'lid' ? 'jar' : t.what))).size + [chocolate.some(Boolean), net.some(Boolean), belts, holes, cloud].filter(Boolean).length

/** Puts a recipe on the tray. `model`: the level for which the moves were measured; its cakes have to stand in the same places. */
export function build(level: number, recipe: Recipe, moves: number, mirrored = false, model = level): Plan {
  const random = numbers(seedOf(level, 3))
  const all = Array.from({ length: KINDS }, (_, kind) => kind)
  // The first levels show the sweets that are easiest to tell apart.
  const kinds = (level <= 2 ? all : shuffled(all, random)).slice(0, recipe.kinds)
  const shape = SHAPES[recipe.shape]
  const squares = Array.from({ length: CELLS }, (_, cell) => cell)
  const column = (cell: number) => (mirrored ? W - 1 - xOf(cell) : xOf(cell))
  const floor = squares.map((cell) => shape[yOf(cell)]![column(cell)] === '#')
  const belts = recipe.belt ? beltsOf(recipe.belt, recipe.shape, mirrored) : []
  /** Whatever belongs to a square and not to a sweet would only be hidden by a conveyor. */
  const side = (x: number) => (mirrored ? W - 1 - x : x)
  const holes = recipe.holes
    ? HOLES[recipe.holes].flatMap(([into, outOf]): [number, number][] => {
        const [last, first] = [squares.findLast((c) => floor[c] && xOf(c) === side(into)), squares.find((c) => floor[c] && xOf(c) === side(outOf))]
        return last === undefined || first === undefined ? [] : [[last, first]]
      })
    : []
  /** Nothing may stop up a hole either, and the column above it has to flow. */
  const belted = new Set([...belts, ...holes].flat())
  const flows = new Set(holes.map(([into]) => xOf(into)))
  const at = (place: Place | undefined, cell: number) => !!place && floor[cell]! && !belted.has(cell) && (PLACES[place] as (x: number, y: number) => boolean)(column(cell), yOf(cell))

  const things: Plan['things'][number][] = []
  const taken = new Set<number>()
  const put = (what: Plan['things'][number]['what'], layers: number, cell: number, more: { likes?: number; part?: number } = {}) => {
    if (taken.has(cell) || (flows.has(xOf(cell)) && !THINGS[what].loose)) return
    taken.add(cell)
    things.push({ cell, what, layers, ...more })
  }
  for (const [x, y] of recipe.giant ? GIANTS[recipe.giant] : []) {
    const first = cellAt(mirrored ? W - 2 - x : x, y)
    const four = [first, first + 1, first + W, first + W + 1]
    // Each quarter needs a square beside it from which somebody gets at it.
    if (four.some((c) => !floor[c] || belted.has(c) || flows.has(xOf(c)) || !neighbours(c).some((n) => floor[n] && !four.includes(n)))) continue
    four.forEach((c, part) => put('giant', 1, c, { part }))
  }
  let [baskets, jars] = [0, 0]
  const across = (cell: number) => cell - xOf(cell) + column(cell)
  for (const cell of squares.map(across)) {
    if (at(recipe.oven?.[0], cell)) put('oven', 3, cell)
    if (at(recipe.box?.[0], cell)) put('box', recipe.box![1], cell)
    if (at(recipe.fountain, cell)) put('fountain', FILLS, cell)
    if (at(recipe.basket?.[0], cell) && !taken.has(cell) && !flows.has(xOf(cell))) put('basket', recipe.basket![1], cell, { likes: kinds[baskets++ % kinds.length]! })
    // Some are open when the others are shut.
    if (at(recipe.jar?.[0], cell)) put(jars++ % 2 ? 'lid' : 'jar', recipe.jar![1], cell)
    if (at(recipe.jam, cell)) put('jam', 1, cell)
  }
  const cakes = recipe.cake ?? 0
  const lie = Math.min(cakes, 2)
  if (cakes) {
    // On the highest squares, never in the same column.
    const places = model === level ? random : numbers(seedOf(model, 3))
    if (model !== level) shuffled(all, places)
    const tops = shuffled(squares.map(across).filter((cell) => floor[cell] && !taken.has(cell) && !squares.some((c) => c < cell && xOf(c) === xOf(cell) && floor[c])), places)
    for (const cell of tops.slice(0, lie)) put('cake', 1, cell)
  }
  const free = (from: number) => shuffled(squares.map(across).filter((cell) => floor[cell] && !taken.has(cell) && yOf(cell) >= from), random)
  if (recipe.mouse) for (const cell of free(3).filter((c) => !flows.has(xOf(c))).slice(0, Math.min(MICE, recipe.mouse))) put('mouse', 1, cell)
  if (recipe.pie) for (const cell of free(1).slice(0, Math.min(PIES, recipe.pie[0]))) put('pie', recipe.pie[1], cell)
  // An oven or a fountain never goes away, so nobody would get at what lies below it.
  const ovens = new Set(things.flatMap((t) => (t.what === 'oven' || t.what === 'fountain' ? t.cell : [])))
  const chocolate = squares.map((cell) => (at(recipe.chocolate?.[0], cell) && !ovens.has(cell) ? recipe.chocolate![1] : 0))
  const net = squares.map((cell) => at(recipe.net, cell) && !taken.has(cell) && !flows.has(xOf(cell)))
  const cloud = squares.map((cell) => at(recipe.cloud, cell) && !ovens.has(cell))
  const count = (what: string) => things.filter((t) => t.what === what).length
  const goals: Goal[] = [
    ...(recipe.get ?? []).map((n, i): Goal => ({ what: 'sweet', kind: kinds[i]!, count: n })),
    { what: 'chocolate' as const, kind: -1, count: chocolate.filter(Boolean).length },
    { what: 'box' as const, kind: -1, count: count('box') },
    { what: 'jam' as const, kind: -1, count: count('jam') },
    { what: 'oven' as const, kind: -1, count: count('oven') ? recipe.oven![1] : 0 },
    { what: 'cake' as const, kind: -1, count: cakes },
    { what: 'mouse' as const, kind: -1, count: recipe.mouse ?? 0 },
    { what: 'pie' as const, kind: -1, count: recipe.pie?.[0] ?? 0 },
    { what: 'jar' as const, kind: -1, count: count('jar') + count('lid') },
    { what: 'basket' as const, kind: -1, count: count('basket') },
    { what: 'giant' as const, kind: -1, count: count('giant') / 4 },
    { what: 'cloud' as const, kind: -1, count: cloud.filter(Boolean).length },
  ].filter((g) => g.count > 0)
  return { level, kinds, floor, things, chocolate, net, goals, cakes: cakes - lie, moves, ...(level >= FROM.bee && { bees: true }), ...(belts.length && { belts }), ...(recipe.pie && { fuse: recipe.pie[1] }), ...(holes.length && { holes }), ...(recipe.cloud && { cloud }) }
}

/** The same number is the same level on every phone, and there is one for every number. */
export function planOf(level: number): Plan {
  // A piece that could not be fetched: then the list ends with the one that is always there.
  const known = isHere(level) ? MEASURED : PIECE
  if (level <= known) {
    const { moves, salt } = listedAt(level)
    return build(level, recipeOf(level, salt), moves)
  }
  const round = Math.floor((level - known - 1) / AGAIN)
  let model = known - AGAIN + ((level - known - 1) % AGAIN) + 1
  // How hard jam is depends on whether the first sweets let anybody get at it, and nobody has tried these.
  // The same place in an earlier wave is about as hard.
  // And on a tight tray another beginning may leave nothing to do at all.
  for (;; model -= WAVE) {
    const { moves, salt } = listedAt(model)
    const recipe = recipeOf(model, salt)
    if (recipe.jam) continue
    const plan = build(level, recipe, Math.round(moves * (MOST_MOVES[model] ?? MORE_MOVES)), round % 2 === 0, model)
    if (movesOf(begin(plan)).length >= FIRST_MOVES) return plan
  }
}
