import type { Entry } from '../game'
import picture from './toy.webp'

export default {
  id: 'sea-battle',
  name: 'Морський бій',
  toy: { picture, foot: 0.895 },
  load: () => import('./game'),
} satisfies Entry
