export const T = {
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
}
