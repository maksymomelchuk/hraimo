import type { Novelty } from './novelties.ts'
import type { Wanted } from './rules.ts'
import type { Tool } from './tools.ts'
import type { What } from './things.ts'

const NAMES: Record<Novelty['id'], string> = {
  slide: 'Три однакові!',
  pin: 'Качалка',
  pot: 'Казанок',
  ring: 'Чарівний бублик',
  chocolate: 'Шоколад',
  box: 'Коробка',
  cake: 'Торт їде вниз',
  pairs: 'Разом — бум!',
  net: 'Карамель',
  jam: 'Варення тікає',
  oven: 'Піч',
  spoon: 'Ложка',
  whisk: 'Вінчик',
  glove: 'Рукавичка',
  timer: 'Таймер',
  bee: 'Бджілка',
  mouse: 'Мишка краде!',
  belt: 'Конвеєр',
  pie: 'Пиріг пригорає',
}
const THINGS: Record<What, string> = { sweet: '', 'pin-row': 'качалка, котиться вбік', 'pin-col': 'качалка, котиться вгору і вниз', pot: 'казанок', ring: 'чарівний бублик', bee: 'бджілка', cake: 'торт', box: 'коробка', jam: 'варення', oven: 'піч', mouse: 'мишка', pie: 'пиріг', coal: 'пригорілий пиріг' }
const SWEETS = ['вишні', 'зірка', 'ведмедик', 'апельсин', 'тістечко', 'цукерка']
const WANTED: Record<Exclude<Wanted, 'sweet'>, string> = { chocolate: 'шоколад', net: 'карамель', cake: 'торт', box: 'коробка', jam: 'варення', oven: 'піч', mouse: 'мишка', pie: 'пиріг' }

export const T = {
  level: (n: number) => `Рівень ${n}`,
  ready: 'Готово!',
  next: 'Далі',
  boom: 'Бум!',
  names: NAMES,
  understood: 'Грати',

  // Spoken by screen readers only.
  levels: 'Рівні',
  earlier: 'Попередні рівні',
  later: 'Наступні рівні',
  farBack: (n: number) => `На ${n} рівнів назад`,
  newest: 'До останнього рівня',
  solved: (stars: number) => `пройдено, зірок: ${stars}`,
  locked: 'ще закрито',
  movesLeft: (n: number) => `Лишилось ходів: ${n}`,
  goals: 'Що зібрати',
  goal: (name: string, left: number) => (left > 0 ? `${name}: ще ${left}` : `${name}: готово`),
  wanted: (what: Wanted, kind: number) => (what === 'sweet' ? SWEETS[kind]! : WANTED[what]),
  tools: 'Помічники',
  tool: (id: Tool, left: number) => `${NAMES[id]}, лишилось: ${left}`,
  gift: (id: Tool) => `Подарунок: ${NAMES[id]}`,
  square: (x: number, y: number) => `Рядок ${y}, місце ${x}`,
  piece: (what: What, kind: number) => (what === 'sweet' ? SWEETS[kind]! : THINGS[what]),
  empty: 'порожньо',
  burnsIn: (moves: number) => `пригорить через ${moves}`,
  onBelt: 'на конвеєрі',
  onChocolate: 'на шоколаді',
  inCaramel: 'у карамелі',
  noMoves: 'Ходи закінчились',
}
