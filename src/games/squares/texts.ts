export const T = {
  draws: 'малює',
  goAgain: 'Малюй ще!',
  drawsAgain: 'малює ще',

  // Spoken by screen readers only.
  sizes: 'Яке поле',
  size: (n: number) => `Поле ${n} на ${n}`,
  line: (lies: boolean, row: number, place: number) => `Лінія ${lies ? 'впоперек' : 'вниз'}, ряд ${row}, місце ${place}`,
  drawn: 'намальована',
  free: ['вільна', 'вільна, закриє квадратик', 'вільна, закриє два квадратики'],
  owned: (name: string, squares: number, wins: number) => `${name}: квадратиків ${squares}, перемог ${wins}`,
  drew: (name: string, line: string) => `${name}: ${line}`,
  closed: (name: string, run: number) => `${name}: є квадратик! За цей хід: ${run}`,
}
