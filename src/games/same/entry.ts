import type { Entry } from '../game'
import picture from './toy.webp'

export default {
  id: 'same',
  name: 'Лови однакове!',
  toy: { picture, foot: 0.97 },
  load: () => import('./game'),
} satisfies Entry
