import type { Direction } from '../shell/types'
import { bakery } from './a-bakery'
import { tiny } from './b-tiny'
import { box } from './c-box'
import { oven } from './d-oven'
import { was } from './was'

/** In the order of the preview bar: four new bakeries, then the one they grew from. */
export const DIRECTIONS: readonly Direction[] = [bakery, tiny, box, oven, was]
