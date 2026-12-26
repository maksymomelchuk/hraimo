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

  /** The names in quotes are those of iOS 26.5 in Ukrainian. */
  install: {
    title: 'Установи гру',
    install: 'Установити',
    understood: 'Зрозуміло',
    never: 'Більше не показувати',
    add: 'Додати',
    steps: {
      dots: 'Натисни «…» унизу праворуч',
      share: 'Обери «Поширити»',
      shareBelow: 'Натисни «Поширити» внизу',
      shareAbove: 'Натисни «Поширити» вгорі праворуч',
      shareSomewhere: 'Натисни «Поширити» біля адреси сайту або в меню',
      more: 'Натисни «Переглянути ще»',
      scroll: 'Прокрути вниз і обери «На Початковий екран»',
      home: 'Обери «На Початковий екран»',
      homeOrMore: 'Обери «На Початковий екран». Не видно? Натисни «Переглянути ще»',
      add: 'Натисни «Додати» вгорі',
    },
    openSafari: 'Якщо такого пункту немає, відкрий цю сторінку в Safari.',
  },

  // Spoken by screen readers only.
  sizes: 'Скільки карток',
  size: (n: number) => `${n} карток`,
  card: (n: number) => `Картка ${n}`,
  gone: 'забрано',
  closed: 'закрита',
  same: 'Пара!',
  different: 'Різні',
  found: (name: string, pairs: number, wins: number) => `${name}: пар ${pairs}, перемог ${wins}`,
  sweets: ['кекс', 'морозиво', 'льодяник', 'крендель', 'зірка', 'серце', 'торт', 'вишні', 'цукерка', 'ескімо', 'місяць', 'чашка', 'будиночок', 'рибка', 'бублик'],
  player: { X: 'перший гравець', O: 'другий гравець' },
  home: 'До ігор',
  back: 'Назад',
  soundOn: 'Увімкнути звук',
  soundOff: 'Вимкнути звук',
  board: 'Поле',
  cell: (n: number) => `Клітинка ${n}`,
  marks: { X: 'хрестик', O: 'нулик' },
  turn: (name: string) => `Ходить ${name}`,
  moved: (name: string, cell: number) => `${name}: клітинка ${cell}`,
  wins: (name: string) => `Виграє ${name}`,
  score: 'Рахунок',
  players: 'Хто грає',
  chosenBy: (name: string, mark?: string) => (mark ? `${name}, ${mark}` : name),

  heroes: ['Пряник', 'Пампух', 'Круасан', 'Печиво', 'Вафля'],
  robot: 'Робот',
}

export const heroName = (hero: HeroId): string => (hero === 'bot' ? T.robot : T.heroes[hero]!)
