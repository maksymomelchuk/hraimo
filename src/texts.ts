import type { HeroId, Heroes, Level, Mark, Mode, Result } from './shell/types'

/** Every word outside the games. Each game has its own in its folder. */
export const T = {
  appName: 'Граймо!',
  soon: 'Скоро',

  modes: { two: 'Удвох', bot: 'З роботом', one: 'Один гравець' } satisfies Record<Mode, string>,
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
  player: { X: 'перший гравець', O: 'другий гравець' },
  home: 'До ігор',
  back: 'Назад',
  more: 'Далі вниз',
  toTop: 'Вгору',
  /** Spoken in one go, the pictures themselves say nothing. */
  comingSoon: (names: string[]) => `Скоро: ${names.join(', ')}`,
  soundOn: 'Увімкнути звук',
  soundOff: 'Вимкнути звук',
  board: 'Поле',
  turn: (name: string) => `Ходить ${name}`,
  wins: (name: string) => `Виграє ${name}`,
  score: 'Рахунок',
  players: 'Хто грає',
  chosenBy: (name: string, mark?: string) => (mark ? `${name}, ${mark}` : name),

  heroes: ['Пряник', 'Пампух', 'Круасан', 'Печиво', 'Вафля'],
  robot: 'Робот',
}

export const heroName = (hero: HeroId | null): string => (hero === null ? '' : hero === 'bot' ? T.robot : T.heroes[hero]!)

/** The game in words, for those who cannot see it. */
export function standing(heroes: Heroes, turn: Mark | null, result: Result | null): string {
  if (result?.kind === 'draw') return T.draw
  const name = heroName(heroes[result ? result.winner : (turn ?? 'O')])
  if (!name || (!result && (!turn || heroes.O === null))) return ''
  return result ? T.wins(name) : T.turn(name)
}
