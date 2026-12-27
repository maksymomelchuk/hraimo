export const T = {
  // Spoken by screen readers only.
  counts: 'Скільки солодощів на тарілці',
  count: (n: number) => `${n} солодощів`,
  plate: (name: string) => `Тарілка: ${name}`,
  ready: 'Приготуйтеся',
  go: 'Шукайте однакове!',
  notThis: (name: string) => `${name}: не те`,
  found: (sweet: string, scores: string) => `${sweet}! ${scores}`,
  points: (name: string, points: number, wins: number) => `${name}: ${points}, перемог ${wins}`,
}
