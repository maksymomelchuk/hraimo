import type { Entry } from '../game'
import picture from './toy.webp'

export default {
  id: 'pairs',
  name: 'Знайди пару',
  toy: { picture, foot: 0.731 },
  load: () => import('./game'),
} satisfies Entry
