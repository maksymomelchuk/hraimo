import type { Level } from './engine/bot'
import type { GameId } from './games'
import type { HeroId } from './shell/types'

/** Every word in the app. */
export const T = {
  appName: 'Граймо!',
  games: { 'tic-tac-toe': 'Хрестики-нулики', pairs: 'Знайди пару', 'sea-battle': 'Морський бій' } satisfies Record<GameId, string>,
  soon: 'Скоро',

  two: 'Удвох',
  bot: 'З роботом',
  levels: { easy: 'Легко', medium: 'Середньо', hard: 'Важко' } satisfies Record<Level, string>,
  chooseHero: 'Обери героя',
  chooseHeroes: 'Оберіть героїв',
  /** After the picture of a mark: this player taps a hero now. */
  picks: 'обирає',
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

  heroes: ['Пряник', 'Пампух', 'Круасан', 'Печиво', 'Вафля'],
  robot: 'Робот',
}

export const heroName = (hero: HeroId): string => (hero === 'bot' ? T.robot : T.heroes[hero]!)
