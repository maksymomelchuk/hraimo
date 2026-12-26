import type { Colour } from './icing'

export const T = {
  calm: 'Спокійно',
  clock: 'На час',
  pace: 'Як граємо',

  /** Under the name of the hero who has the phone now. */
  draws: (name: string) => `Малює ${name}`,
  looksAway: (name: string) => `${name} не підглядає!`,
  withPicture: 'З малюнком',
  wordOnly: 'Тільки слово',
  openWord: 'Глянути',
  otherWord: 'Інше слово',
  startDrawing: 'Малюю!',
  goOn: 'Малюю далі',

  guessed: 'Вгадано!',
  giveUp: 'Здаємось',
  lastTry: 'Час вийшов! Остання спроба',
  /** Over a drawing nobody has recognised. */
  notGuessed: 'Оце картина!',
  itIs: (word: string) => `Це ${word}!`,
  swap: 'Міняємось!',
  next: 'Далі',

  // Spoken by screen readers only.
  colours: { white: 'Біла глазур', yellow: 'Жовта глазур', pink: 'Рожева глазур', red: 'Червона глазур', green: 'Зелена глазур', blue: 'Блакитна глазур', chocolate: 'Шоколадна глазур' } satisfies Record<Colour, string>,
  bags: 'Глазур',
  thin: 'Тонка лінія',
  thick: 'Товста лінія',
  undo: 'Крок назад',
  clear: 'Почати спочатку',
  look: 'Глянути на слово',
  gingerbread: 'Пряник для малювання',
  stars: (n: number) => `Зірочок: ${n}`,
  stillToWin: (n: number) => `За цей малюнок: ${n}`,
  timeLeft: (time: string) => `Лишилося ${time}`,
  answers: 'Відповіді',
  notThis: (word: string) => `Ні, це не ${word}`,
  guess: (name: string) => `Малює ${name}. Вгадуй!`,
}
