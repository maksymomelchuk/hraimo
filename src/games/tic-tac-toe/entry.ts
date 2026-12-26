import type { Entry } from '../game'
import { ShelfTray } from './Tray'
import picture from './img/tray.webp'

export default {
  id: 'tic-tac-toe',
  name: 'Хрестики-нулики',
  toy: { picture, foot: 0.98, Large: ShelfTray },
  load: () => import('./game'),
} satisfies Entry
