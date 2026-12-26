import type { Entry } from '../game'
import picture from './toy.webp'

export default {
  id: 'chili',
  name: 'Перчинка',
  toy: { picture, foot: 0.967 },
  load: () => import('./game'),
} satisfies Entry
