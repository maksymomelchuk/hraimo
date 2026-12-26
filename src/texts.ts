import type { Level } from './engine/bot'
import type { GameId } from './games'
import type { DirectionId, HeroId } from './shell/types'

/** Every word in the app. */
export const T = {
  appName: 'Граймо!',
  games: { 'tic-tac-toe': 'Хрестики-нулики', pairs: 'Знайди пару', 'sea-battle': 'Морський бій' } satisfies Record<GameId, string>,
  soon: 'Скоро',

  who: 'Хто грає?',
  two: 'Удвох',
  bot: 'З роботом',
  levels: { easy: 'Легко', medium: 'Середньо', hard: 'Важко' } satisfies Record<Level, string>,
  chooseHero: 'Обери героя',
  chooseHeroes: 'Оберіть героїв',
  /** After the picture of a mark: this player taps a hero now. */
  picks: 'обирає',
  otherHero: 'Інший герой',
  previousHero: 'Попередній герой',
  play: 'Грати',

  win: 'Перемога!',
  lose: 'Майже!',
  draw: 'Нічия!',
  again: 'Ще раз',

  leaveQuestion: 'Закінчити гру?',
  stay: 'Граємо далі',
  leave: 'До ігор',

  turnPhone: 'Поверни телефон',

  // Spoken by screen readers only.
  home: 'До ігор',
  back: 'Назад',
  soundOn: 'Увімкнути звук',
  soundOff: 'Вимкнути звук',
  board: 'Поле',
  cell: (n: number) => `Клітинка ${n}`,
  marks: { X: 'хрестик', O: 'нулик' },
  turn: (name: string) => `Ходить ${name}`,
  score: 'Рахунок',
  players: 'Хто грає',
  chosenBy: (name: string, mark?: string) => (mark ? `${name}, ${mark}` : name),

  // The preview around the app; it will not be part of the real app.
  preview: 'Варіанти дизайну',
  icons: 'Іконки',
  close: 'Закрити',
  iconsTitle: 'Так виглядатиме іконка на телефоні',
  directions: {
    bakery: 'Пекарня',
    tiny: 'Десерт',
    box: 'Коробка',
    oven: 'Піч',
    was: 'Було',
  } satisfies Record<DirectionId, string>,

  heroes: {
    bakery: ['Капкейк', 'Полуниця', 'Круасан', 'Морозиво', 'Панкейк'],
    tiny: ['Вишня', 'Торт', 'Макарун', 'Желе', 'Тарт'],
    box: ['Капкейк', 'Полуниця', 'Круасан', 'Морозиво', 'Панкейк'],
    oven: ['Пряник', 'Пампух', 'Круасан', 'Печиво', 'Вафля'],
    was: ['Кексик', 'Полуничка', 'Круасан', 'Морозиво', 'Млинчик'],
  } satisfies Record<DirectionId, readonly string[]>,
  robot: 'Робот',
}

export const heroName = (direction: DirectionId, hero: HeroId): string =>
  hero === 'bot' ? T.robot : T.heroes[direction][hero]!
