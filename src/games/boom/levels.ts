import { listedAt, isHere, MEASURED, PIECE } from './lists.ts'
import { BELTS, type Belt, FIRST, FROM, PLACES, type Place, type Recipe, SHAPES, type Shape } from './recipes.ts'
import { CELLS, FIRST_MOVES, type Goal, MICE, PIES, type Plan, W, begin, cellAt, movesOf, xOf, yOf } from './rules.ts'
import { type Random, numbers, seedOf, shuffled } from './random.ts'

/** The sweets there are, in the order of pictures.ts. */
const KINDS = 6
/** A wave: it begins with a breather and ends with its hardest level. It is also one page of the book. */
export const WAVE = 8
/** Behind the measured levels it goes on with the same recipes, but mirrored, with other sweets and with other luck. So many of the last ones take turns there. */
const AGAIN = 600

const SHAPE_NAMES = (Object.keys(SHAPES) as Shape[]).filter((s) => s !== 'small' && s !== 'wide')
const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!

const CHOCOLATE: readonly Place[] = ['middle', 'lower', 'yolk', 'star', 'rim', 'chess', 'stripes', 'posts', 'corners', 'diagonals', 'sides', 'heart', 'all']
const BOXES: readonly Place[] = ['low', 'dots', 'gates', 'feet', 'smile', 'belt', 'rails', 'trio', 'bottom', 'corners']
const NETS: readonly Place[] = ['belt', 'middle', 'sides', 'rails', 'dots', 'corners', 'yolk', 'posts', 'stripes', 'diagonals']
const JAMS: readonly Place[] = ['feet', 'bottom', 'dots', 'ends', 'belt', 'trio', 'pair', 'heart']
const OVENS: readonly Place[] = ['lone', 'pair', 'ends', 'trio']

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
  oven: { add: (r, random) => (r.cake ? null : { ...r, oven: [pick(OVENS, random), 3 + Math.floor(random() * 5)] }) },
  cake: { add: (r, random, height) => (r.oven ? null : { ...r, cake: 2 + Math.floor(random() * (1.5 + height * 2)) }) },
  get: { add: (r, random) => ({ ...r, get: random() < 0.5 ? [30 + 5 * Math.floor(random() * 6)] : [20 + 5 * Math.floor(random() * 5), 20 + 5 * Math.floor(random() * 5)] }) },
  mouse: { from: FROM.mouse, add: (r, random, height) => ({ ...r, mouse: 7 + Math.floor(random() * (5 + height * 6)) }) },
  belt: { from: FROM.belt, add: (r, random) => { const belt = pick(Object.keys(BELTS) as Belt[], random); return beltsOf(belt, r.shape).length ? { ...r, belt } : null } },
  pie: { from: FROM.pie, add: (r, random, height) => ({ ...r, pie: [7 + Math.floor(random() * (5 + height * 6)), 9 - Math.floor(random() * (1 + height * 4))] }) },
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

function mixed(level: number, salt: number): Recipe {
  const random = numbers(seedOf(level, salt, 7))
  const height = heightOf(level)
  const place = (level - 1) % WAVE
  let recipe: Recipe = { shape: pick(SHAPE_NAMES, random), kinds: random() < 0.06 + height * 0.1 && place > 3 ? 6 : 5 }
  // Never more than three, or nobody knows where to look first.
  let missing = place === 0 ? 1 : random() < 0.25 + height * 0.4 ? 3 : 2
  const newest = newestFor(level, random)
  const parts = shuffled(Object.keys(PARTS) as Part[], random).filter((part) => part !== newest && (PARTS[part].from ?? 0) <= level)
  for (const part of newest ? [newest, ...parts] : parts) {
    if (!missing) break
    const next = PARTS[part].add(recipe, random, height)
    if (!next) continue
    recipe = next
    missing--
  }
  // Caramel or a conveyor alone is no goal, they only stand in the way.
  if (Object.keys(recipe).every((k) => k === 'shape' || k === 'kinds' || k === 'net' || k === 'belt')) recipe = { ...recipe, get: [25, 25] }
  return recipe
}

export const recipeOf = (level: number, salt: number): Recipe => FIRST[level - 1] ?? mixed(level, salt)

/** Is everything there that the recipe speaks of? A conveyor may lie where the ovens should stand. */
export const isWhole = (recipe: Recipe, { goals, net, belts }: Plan) =>
  (['chocolate', 'box', 'jam', 'oven', 'cake', 'mouse', 'pie'] as const).every((part) => !recipe[part] || goals.some((g) => g.what === part)) && (!recipe.net || net.some(Boolean)) && (!recipe.belt || !!belts)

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
  const belted = new Set(belts.flat())
  const at = (place: Place | undefined, cell: number) => !!place && floor[cell]! && !belted.has(cell) && (PLACES[place] as (x: number, y: number) => boolean)(column(cell), yOf(cell))

  const things: Plan['things'][number][] = []
  const taken = new Set<number>()
  const put = (what: Plan['things'][number]['what'], layers: number, cell: number) => {
    if (taken.has(cell)) return
    taken.add(cell)
    things.push({ cell, what, layers })
  }
  for (const cell of squares) {
    if (at(recipe.oven?.[0], cell)) put('oven', 3, cell)
    if (at(recipe.box?.[0], cell)) put('box', recipe.box![1], cell)
    if (at(recipe.jam, cell)) put('jam', 1, cell)
  }
  const across = (cell: number) => cell - xOf(cell) + column(cell)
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
  if (recipe.mouse) for (const cell of free(3).slice(0, Math.min(MICE, recipe.mouse))) put('mouse', 1, cell)
  if (recipe.pie) for (const cell of free(1).slice(0, Math.min(PIES, recipe.pie[0]))) put('pie', recipe.pie[1], cell)
  // An oven never goes away, so nobody would get at what lies below it.
  const ovens = new Set(things.flatMap((t) => (t.what === 'oven' ? t.cell : [])))
  const chocolate = squares.map((cell) => (at(recipe.chocolate?.[0], cell) && !ovens.has(cell) ? recipe.chocolate![1] : 0))
  const net = squares.map((cell) => at(recipe.net, cell) && !taken.has(cell))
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
  ].filter((g) => g.count > 0)
  return { level, kinds, floor, things, chocolate, net, goals, cakes: cakes - lie, moves, ...(level >= FROM.bee && { bees: true }), ...(belts.length && { belts }), ...(recipe.pie && { fuse: recipe.pie[1] }) }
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
    // Nobody has played this one: another beginning may make it a little harder, and that must not hurt.
    const plan = build(level, recipe, Math.round(moves * 1.12), round % 2 === 0, model)
    if (movesOf(begin(plan)).length >= FIRST_MOVES) return plan
  }
}
