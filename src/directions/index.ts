import type { Direction } from '../shell/types'
import { rounds } from './1-rounds'
import { pond } from './2-pond'
import { bakery } from './3-bakery'
import { night } from './4-night'
import { stickers } from './5-stickers'

/** In the order of the preview bar. */
export const DIRECTIONS: readonly Direction[] = [rounds, pond, bakery, night, stickers]
