import type { Entry } from '../game'
import picture from './toy.webp'

export default {
  id: 'squares',
  name: 'Солодкі квадратики',
  toy: { picture, foot: 0.957 },
  load: () => import('./game'),
} satisfies Entry
