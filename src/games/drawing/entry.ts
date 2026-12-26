import type { Entry } from '../game'
import picture from './toy.webp'

export default {
  id: 'drawing',
  name: 'Малюй глазур’ю!',
  toy: { picture, foot: 0.92 },
  load: () => import('./game'),
} satisfies Entry
