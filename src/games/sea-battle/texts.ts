import type { HeroId } from '../../shell/types'

/** Whose sea it is: the names of texts.ts in the genitive. */
const OF = ['Пряника', 'Пампуха', 'Круасана', 'Печива', 'Вафлі']
const of = (hero: HeroId | null) => (hero === null ? '' : hero === 'bot' ? 'Робота' : OF[hero]!)

export const T = {
  /** On the screen for passing the phone. */
  hides: (name: string) => `Ховає ${name}`,
  noPeeking: (name: string) => `${name}, не підглядай!`,
  itsMe: 'Це я!',
  hideBoats: 'Сховай кораблики',
  howToHide: 'Тягни або торкнись, щоб повернути',
  shuffle: 'Перемішати',
  ready: 'Готово',
  tapAgain: 'Торкнись ще раз',
  sea: (hero: HeroId | null) => `Море ${of(hero)}`,
  onTheTable: 'Телефон на стіл!',

  // Spoken by screen readers only.
  sizes: 'Яке море',
  size: (n: number) => `Море ${n} на ${n}`,
  left: (name: string, n: number, wins: number) => `${name}: ще сховано корабликів: ${n}, перемог: ${wins}`,
  square: (x: number, y: number) => `Ряд ${y}, місце ${x}`,
  unknown: 'ще не шукали',
  known: { hit: 'влучно', found: 'знайдений кораблик', miss: 'порожньо', near: 'порожньо' },
  ownBoat: 'мій кораблик',
  boat: (length: number, down: boolean, place: string) => `Кораблик на ${length}, ${down ? 'стоїть' : 'лежить'}. ${place}. Стрілки пересувають, Enter повертає`,
}
