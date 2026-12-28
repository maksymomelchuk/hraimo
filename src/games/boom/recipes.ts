import { H, SETTLED, W } from './rules.ts'

/*
 * What a level is made of. The first ones are chosen by hand, so that everything new gets an easy level of its own;
 * behind them recipes are put together from the same parts by the number of the level, without end.
 */

/** Our own trays: a dot is no square. */
export const SHAPES = {
  small: ['.......', '.#####.', '.#####.', '.#####.', '.#####.', '.#####.', '.......', '.......'],
  wide: ['.......', '#######', '#######', '#######', '#######', '#######', '#######', '.......'],
  full: ['#######', '#######', '#######', '#######', '#######', '#######', '#######', '#######'],
  bun: ['..###..', '.#####.', '#######', '#######', '#######', '#######', '.#####.', '..###..'],
  corners: ['.#####.', '#######', '#######', '#######', '#######', '#######', '#######', '.#####.'],
  tiers: ['..###..', '..###..', '.#####.', '.#####.', '.#####.', '#######', '#######', '#######'],
  cup: ['#######', '#######', '#######', '#######', '.#####.', '.#####.', '..###..', '.#####.'],
  heart: ['.##.##.', '#######', '#######', '#######', '#######', '.#####.', '..###..', '..###..'],
  pretzel: ['#######', '#######', '##.#.##', '#######', '#######', '##.#.##', '#######', '#######'],
  ring: ['.#####.', '#######', '#######', '##...##', '##...##', '#######', '#######', '.#####.'],
  glass: ['#######', '#######', '.#####.', '..###..', '..###..', '.#####.', '#######', '#######'],
  windows: ['#######', '#.###.#', '#######', '#######', '#######', '#######', '#.###.#', '#######'],
  twins: ['###.###', '###.###', '###.###', '#######', '#######', '#######', '#######', '#######'],
  bridge: ['#######', '#######', '#######', '#######', '#######', '###.###', '###.###', '###.###'],
  candy: ['##...##', '#######', '#######', '#######', '#######', '#######', '#######', '##...##'],
  cross: ['..###..', '..###..', '#######', '#######', '#######', '#######', '..###..', '..###..'],
  steps: ['#####..', '######.', '#######', '#######', '#######', '#######', '.######', '..#####'],
  diamond: ['...#...', '..###..', '.#####.', '#######', '#######', '.#####.', '..###..', '...#...'],
  arch: ['.#####.', '#######', '#######', '#######', '#######', '##...##', '##...##', '##...##'],
  bend: ['####...', '#####..', '######.', '.######', '.######', '######.', '#####..', '####...'],
  bow: ['##...##', '###.###', '#######', '.#####.', '.#####.', '#######', '###.###', '##...##'],
  hill: ['##.....', '####...', '#####..', '######.', '#######', '#######', '#######', '#######'],
  clover: ['.##.##.', '#######', '#######', '.#####.', '.#####.', '#######', '#######', '.##.##.'],
  buttons: ['#######', '#######', '##.#.##', '#######', '##.#.##', '#######', '#######', '#######'],
  halves: ['###.###', '###.###', '###.###', '###.###', '###.###', '###.###', '###.###', '###.###'],
  slim: ['.#####.', '.#####.', '.#####.', '.#####.', '.#####.', '.#####.', '.#####.', '.#####.'],
  mug: ['######.', '######.', '#######', '#####.#', '#####.#', '#######', '######.', '######.'],
  crown: ['#..#..#', '##.#.##', '#######', '#######', '#######', '#######', '#######', '.#####.'],
  fir: ['...#...', '..###..', '.#####.', '#######', '..###..', '.#####.', '#######', '#######'],
} satisfies Record<string, readonly string[]>
export type Shape = keyof typeof SHAPES

/** Where things lie, counted from the upper left. */
export const PLACES = {
  all: () => true,
  bottom: (_, y) => y === H - 1,
  low: (_, y) => y >= H - 2,
  lower: (_, y) => y >= H - 3,
  middle: (_, y) => y === 3 || y === 4,
  belt: (_, y) => y === 4,
  heart: (x, y) => Math.abs(x - 3) <= 1 && y >= 3 && y <= 5,
  yolk: (x, y) => Math.abs(x - 3) + Math.abs(y - 4) <= 2,
  star: (x, y) => x === 3 || y === 4,
  rim: (x, y) => x === 0 || x === W - 1 || y === 0 || y === H - 1,
  sides: (x) => x === 0 || x === W - 1,
  rails: (x) => x === 1 || x === W - 2,
  chess: (x, y) => (x + y) % 2 === 0,
  stripes: (_, y) => y % 2 === 1,
  posts: (x) => x % 2 === 1,
  corners: (x, y) => (x <= 1 || x >= W - 2) && (y <= 1 || y >= H - 2),
  feet: (x, y) => (x <= 1 || x >= W - 2) && y >= H - 2,
  gate: (x, y) => y === 5 && x % 2 === 0,
  gates: (x, y) => (y === 3 || y === 5) && x % 2 === 0,
  dots: (x, y) => (x === 1 || x === 3 || x === 5) && (y === 3 || y === 5),
  pair: (x, y) => (x === 1 || x === 5) && y === 4,
  trio: (x, y) => (x === 1 && y === 3) || (x === 5 && y === 3) || (x === 3 && y === 5),
  lone: (x, y) => x === 3 && y === 4,
  ends: (x, y) => (x === 0 || x === W - 1) && (y === 3 || y === 4),
  smile: (x, y) => (y === 6 && x >= 2 && x <= 4) || (y === 5 && (x === 1 || x === 5)),
  hat: (x, y) => y <= 2 && x >= 2 && x <= 4,
  diagonals: (x, y) => Math.abs(x - 3) === Math.abs(y - 4),
} satisfies Record<string, (x: number, y: number) => boolean>
export type Place = keyof typeof PLACES

/** A conveyor goes round, or across the tray and from its end back to its beginning. `>` and `<`: every square of that row. */
export const BELTS = {
  line: [[3, '>']],
  low: [[6, '<']],
  both: [[2, '>'], [5, '<']],
  three: [[1, '>'], [4, '<'], [7, '>']],
  heart: [[2, 3, 4, 5]],
  round: [[1, 2, 5, 6]],
  flat: [[0, 3, 6, 5]],
} satisfies Record<string, readonly (readonly [row: number, way: '>' | '<'] | readonly [left: number, top: number, right: number, bottom: number])[]>
export type Belt = keyof typeof BELTS

/** From which level on these are there. All levels behind that may have them. */
export const FROM = { bee: 65, mouse: 81, belt: 97, pie: 121, jar: SETTLED + 1, basket: 161, fountain: 185, holes: 209, giant: 233, cloud: 257 }

/** Pairs of columns: what falls out of the first one below comes in again above in the second. */
export const HOLES = {
  rightwards: [[0, 6]],
  leftwards: [[6, 0]],
  outwards: [[2, 6], [4, 0]],
  inwards: [[0, 4], [6, 2]],
  middle: [[3, 0], [6, 3]],
  short: [[1, 5]],
} satisfies Record<string, readonly (readonly [into: number, outOf: number])[]>
export type Hole = keyof typeof HOLES

/** Where giant biscuits lie: the upper left one of four squares. */
export const GIANTS = {
  one: [[3, 4]],
  high: [[2, 2]],
  two: [[1, 3], [4, 3]],
  stairs: [[1, 1], [4, 4]],
  tower: [[3, 1], [3, 5]],
  three: [[1, 1], [4, 1], [3, 4]],
} satisfies Record<string, readonly (readonly [x: number, y: number])[]>
export type Giant = keyof typeof GIANTS

export interface Recipe {
  shape: Shape
  /** How many different sweets fall. */
  kinds: number
  /** So many of the first, second, third of them are to be collected. */
  get?: readonly number[]
  chocolate?: readonly [Place, layers: number]
  box?: readonly [Place, layers: number]
  net?: Place
  jam?: Place
  /** Where the ovens stand, and how often they have to bake. */
  oven?: readonly [Place, count: number]
  cake?: number
  /** So many mice are to be caught. */
  mouse?: number
  belt?: Belt
  /** So many pies, and after how many moves one burns. */
  pie?: readonly [count: number, fuse: number]
  /** Jars, and how many biscuits are in each. */
  jar?: readonly [Place, layers: number]
  /** Baskets, and how many sweets each of them takes. */
  basket?: readonly [Place, layers: number]
  /** They pour chocolate, so there is always some to be cleared away. */
  fountain?: Place
  holes?: Hole
  giant?: Giant
  cloud?: Place
}

/** The first levels. Each page of eight begins with something new. */
export const FIRST: readonly Recipe[] = [
  // Sliding, the rolling pin, the pot.
  { shape: 'small', kinds: 4, get: [9] },
  { shape: 'small', kinds: 4, get: [12, 12] },
  { shape: 'wide', kinds: 4, get: [18, 18] },
  { shape: 'wide', kinds: 5, get: [16, 16] },
  { shape: 'bun', kinds: 5, get: [22, 14] },
  { shape: 'full', kinds: 4, get: [30, 30] },
  { shape: 'corners', kinds: 5, get: [20, 20, 20] },
  { shape: 'tiers', kinds: 5, get: [24, 24] },
  // Chocolate on the squares; the spoon; the doughnut.
  { shape: 'wide', kinds: 4, chocolate: ['belt', 1] },
  { shape: 'corners', kinds: 5, chocolate: ['heart', 1], get: [15] },
  { shape: 'full', kinds: 5, chocolate: ['middle', 1] },
  { shape: 'bun', kinds: 5, chocolate: ['yolk', 1], get: [20] },
  { shape: 'cup', kinds: 4, chocolate: ['lower', 1] },
  { shape: 'heart', kinds: 5, get: [28, 28] },
  { shape: 'full', kinds: 4, get: [40, 40] },
  { shape: 'ring', kinds: 4, chocolate: ['rim', 1] },
  // Boxes; the whisk.
  { shape: 'wide', kinds: 5, box: ['trio', 1], get: [20] },
  { shape: 'full', kinds: 5, box: ['bottom', 1], get: [30] },
  { shape: 'corners', kinds: 5, box: ['dots', 1], get: [30, 20] },
  { shape: 'pretzel', kinds: 5, get: [30, 20], box: ['gate', 1] },
  { shape: 'twins', kinds: 5, box: ['low', 1] },
  { shape: 'glass', kinds: 5, chocolate: ['lower', 1], box: ['belt', 1], get: [30] },
  { shape: 'candy', kinds: 5, box: ['dots', 2], get: [40] },
  { shape: 'full', kinds: 5, box: ['low', 1], chocolate: ['bottom', 1] },
  // A cake on its way down; two special ones together.
  { shape: 'small', kinds: 4, cake: 1 },
  { shape: 'wide', kinds: 5, cake: 2, get: [15] },
  { shape: 'steps', kinds: 5, cake: 2, chocolate: ['belt', 1] },
  { shape: 'tiers', kinds: 5, cake: 3 },
  { shape: 'full', kinds: 4, get: [50, 50] },
  { shape: 'windows', kinds: 5, cake: 2, box: ['belt', 1] },
  { shape: 'bridge', kinds: 5, cake: 2, get: [25] },
  { shape: 'cup', kinds: 5, cake: 3, box: ['gate', 2], chocolate: ['heart', 1] },
  // Caramel holds sweets tight; the glove.
  { shape: 'wide', kinds: 5, net: 'belt', get: [30] },
  { shape: 'full', kinds: 5, net: 'sides', get: [35, 35] },
  { shape: 'bun', kinds: 5, net: 'yolk', chocolate: ['yolk', 2] },
  { shape: 'wide', kinds: 5, net: 'dots', cake: 3 },
  { shape: 'full', kinds: 5, net: 'corners', get: [30, 30] },
  { shape: 'pretzel', kinds: 5, net: 'stripes', chocolate: ['rails', 1] },
  { shape: 'heart', kinds: 5, net: 'middle', box: ['smile', 2], get: [35] },
  { shape: 'ring', kinds: 4, net: 'posts', chocolate: ['all', 1] },
  // Jam that runs.
  { shape: 'wide', kinds: 5, jam: 'pair', get: [30] },
  { shape: 'full', kinds: 5, jam: 'feet', get: [45] },
  { shape: 'corners', kinds: 5, jam: 'heart', get: [40] },
  { shape: 'tiers', kinds: 5, jam: 'bottom', chocolate: ['lower', 1], get: [35] },
  { shape: 'full', kinds: 5, chocolate: ['heart', 2], get: [50] },
  { shape: 'candy', kinds: 5, jam: 'dots', box: ['bottom', 2], get: [25] },
  { shape: 'windows', kinds: 5, jam: 'belt', cake: 2 },
  { shape: 'cross', kinds: 5, jam: 'star', chocolate: ['rim', 1], get: [20] },
  // The oven; the timer.
  { shape: 'wide', kinds: 5, oven: ['lone', 3], get: [30] },
  { shape: 'full', kinds: 5, oven: ['pair', 6], get: [45] },
  { shape: 'corners', kinds: 5, oven: ['pair', 5], chocolate: ['lower', 2] },
  { shape: 'bun', kinds: 5, oven: ['lone', 4], box: ['feet', 3], get: [45] },
  { shape: 'full', kinds: 5, chocolate: ['chess', 1], get: [30] },
  { shape: 'full', kinds: 5, oven: ['trio', 10], net: 'sides', get: [50] },
  { shape: 'steps', kinds: 5, oven: ['pair', 8], jam: 'bottom', get: [35] },
  { shape: 'glass', kinds: 5, oven: ['ends', 3], box: ['low', 1], chocolate: ['low', 1] },
  // Everything together.
  { shape: 'wide', kinds: 5, box: ['trio', 3], get: [30] },
  { shape: 'full', kinds: 5, chocolate: ['yolk', 2], net: 'rails', get: [50] },
  { shape: 'pretzel', kinds: 5, cake: 2, net: 'belt', box: ['low', 1] },
  { shape: 'corners', kinds: 5, jam: 'ends', oven: ['lone', 4], chocolate: ['diagonals', 2] },
  { shape: 'fir', kinds: 5, chocolate: ['all', 1], get: [25] },
  { shape: 'full', kinds: 6, get: [25, 25], box: ['gates', 1] },
  { shape: 'heart', kinds: 5, jam: 'low', net: 'dots', cake: 2, get: [35] },
  { shape: 'ring', kinds: 5, box: ['corners', 2], chocolate: ['rim', 2], get: [25] },
]
