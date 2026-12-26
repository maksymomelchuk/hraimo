import type { Entry } from '../game'
import picture from './toy.webp'

export default {
  id: 'jars',
  name: 'Цукеркові баночки',
  toy: { picture, foot: 0.985 },
  load: () => import('./game'),
} satisfies Entry
