export const T = {
  // Spoken by screen readers only.
  cell: (n: number) => `Клітинка ${n}`,
  marks: { X: 'хрестик', O: 'нулик' },
  moved: (name: string, cell: number) => `${name}: клітинка ${cell}`,
}
