import { GOAL } from './rules'

export const T = {
  stop: 'Досить!',
  hidden: 'Сховалися',
  hot: 'Ой, гостро!',
  gone: 'Вишні втекли!',
  newTray: 'Нова таця!',

  // Spoken by screen readers only.
  cupcake: (n: number) => `Кексик ${n}`,
  states: { closed: 'цілий', good: "з'їдений", pepper: 'тут була перчинка' },
  peppersHidden: (n: number) => `Сховано перчинок: ${n}`,
  dish: (n: number) => `На тарілці вишень: ${n}`,
  jar: (name: string, n: number, wins: number) => `${name}: у банці ${n} з ${GOAL}, перемог ${wins}`,
  yum: 'Ням!',
  safe: (name: string, n: number) => `${name}: у банці ${n} з ${GOAL}`,
  pepper: 'Перчинка!',
  lost: 'Перчинка! Вишні з тарілки пропали.',
}
