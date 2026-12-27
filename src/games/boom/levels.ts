import { FIRST, PLACES, type Place, type Recipe, SHAPES, type Shape } from './recipes.ts'
import { CELLS, type Goal, type Plan, W, xOf, yOf } from './rules.ts'
import { MOVES } from './moves.ts'
import { type Random, numbers, seedOf, shuffled } from './random.ts'

/** The sweets there are, in the order of pictures.ts. */
const KINDS = 6
/** A wave: it begins with a breather and ends with its hardest level. It is also one page of the book. */
export const WAVE = 8
/** Behind this level it goes on with the same recipes, but mirrored, with other sweets and with other luck. */
export const MEASURED = 1000
/** So many of the last measured ones take turns there: all of them of full height. */
const AGAIN = 600

const SHAPE_NAMES = (Object.keys(SHAPES) as Shape[]).filter((s) => s !== 'small' && s !== 'wide')
const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!

const CHOCOLATE: readonly Place[] = ['middle', 'lower', 'yolk', 'star', 'rim', 'chess', 'stripes', 'posts', 'corners', 'diagonals', 'sides', 'heart', 'all']
const BOXES: readonly Place[] = ['low', 'dots', 'gates', 'feet', 'smile', 'belt', 'rails', 'trio', 'bottom', 'corners']
const NETS: readonly Place[] = ['belt', 'middle', 'sides', 'rails', 'dots', 'corners', 'yolk', 'posts', 'stripes', 'diagonals']
const JAMS: readonly Place[] = ['feet', 'bottom', 'dots', 'ends', 'belt', 'trio', 'pair', 'heart']
const OVENS: readonly Place[] = ['lone', 'pair', 'ends', 'trio']

/** The parts a level can be built from. A new thing for the board joins in here. */
const PARTS: readonly ((recipe: Recipe, random: Random, height: number) => Recipe | null)[] = [
  (r, random, height) => ({ ...r, chocolate: [pick(CHOCOLATE, random), random() < 0.25 + height * 0.45 ? 2 : 1] }),
  (r, random, height) => ({ ...r, box: [pick(BOXES, random), 1 + Math.floor(random() * (1.4 + height * 1.6))] }),
  (r, random) => ({ ...r, net: pick(NETS, random) }),
  (r, random) => ({ ...r, jam: pick(JAMS, random) }),
  // A cake would stand on an oven for ever.
  (r, random) => (r.cake ? null : { ...r, oven: [pick(OVENS, random), 3 + Math.floor(random() * 5)] }),
  (r, random, height) => (r.oven ? null : { ...r, cake: 2 + Math.floor(random() * (1.5 + height * 2)) }),
  (r, random) => ({ ...r, get: random() < 0.5 ? [20 + 5 * Math.floor(random() * 5)] : [15 + 5 * Math.floor(random() * 4), 15 + 5 * Math.floor(random() * 4)] }),
]

/** 0 at the first level behind the list, 1 from level 250 on. */
export const heightOf = (level: number) => Math.min(1, Math.max(0, (level - FIRST.length) / (250 - FIRST.length)))

function mixed(level: number, salt: number): Recipe {
  const random = numbers(seedOf(level, salt, 7))
  const height = heightOf(level)
  const place = (level - 1) % WAVE
  let recipe: Recipe = { shape: pick(SHAPE_NAMES, random), kinds: random() < 0.06 + height * 0.1 && place > 3 ? 6 : 5 }
  let missing = place === 0 ? 1 : random() < 0.25 + height * 0.4 ? 3 : 2
  for (const part of shuffled(PARTS, random)) {
    if (!missing) break
    const next = part(recipe, random, height)
    if (!next) continue
    recipe = next
    missing--
  }
  // Caramel alone is no goal, it only stands in the way.
  if (!recipe.get && Object.keys(recipe).every((k) => k === 'shape' || k === 'kinds' || k === 'net')) recipe = { ...recipe, get: [25, 25] }
  return recipe
}

/** Moves and, where a first idea was no good, the number of the next one: two signs for each level, chosen by make-levels.ts. */
const listed = (level: number) => ({ moves: parseInt(MOVES[level * 2 - 2]!, 36) + 5, salt: parseInt(MOVES[level * 2 - 1]!, 36) })

export const recipeOf = (level: number, salt: number): Recipe => FIRST[level - 1] ?? mixed(level, salt)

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
  const at = (place: Place | undefined, cell: number) => !!place && floor[cell]! && (PLACES[place] as (x: number, y: number) => boolean)(column(cell), yOf(cell))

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
  const cakes = recipe.cake ?? 0
  const lie = Math.min(cakes, 2)
  if (cakes) {
    // On the highest squares, never in the same column.
    const places = model === level ? random : numbers(seedOf(model, 3))
    if (model !== level) shuffled(all, places)
    const across = (cell: number) => cell - xOf(cell) + column(cell)
    const tops = shuffled(squares.map(across).filter((cell) => floor[cell] && !taken.has(cell) && !squares.some((c) => c < cell && xOf(c) === xOf(cell) && floor[c])), places)
    for (const cell of tops.slice(0, lie)) put('cake', 1, cell)
  }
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
  ].filter((g) => g.count > 0)
  return { level, kinds, floor, things, chocolate, net, goals, cakes: cakes - lie, moves }
}

/** The same number is the same level on every phone, and there is one for every number. */
export function planOf(level: number): Plan {
  if (level <= MEASURED) {
    const { moves, salt } = listed(level)
    return build(level, recipeOf(level, salt), moves)
  }
  const round = Math.floor((level - MEASURED - 1) / AGAIN)
  const model = MEASURED - AGAIN + ((level - MEASURED - 1) % AGAIN) + 1
  const { moves, salt } = listed(model)
  // Nobody has played this one: another beginning may make it a little harder, and that must not hurt.
  return build(level, recipeOf(model, salt), Math.round(moves * 1.07), round % 2 === 0, model)
}
