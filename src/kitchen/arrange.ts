/**
 * How large the toys are and how many stand next to each other, so that the games fill the room there is.
 * All lengths are in pixels.
 */
interface Shelves {
  /** How many games stand on each shelf. */
  rows: number[]
  toy: number
  /** Width of one place, and height from shelf to shelf. */
  place: number
  row: number
  /** Lines of a name on its sign, and the size of its letters. */
  lines: 1 | 2
  letters: number
  /** The games that are not ready yet: smaller, all on one shelf. */
  soonToy: number
  soonRow: number
  scrolls: boolean
}

/** Height of a shelf as a part of the height of its toys: the toy, the board, the sign and some air. */
const ROW = 1.5
const SOON_ROW = 1.75
/** The same without the sign, where the names take two lines. */
const ROW_WITHOUT_SIGN = 1.2
/** Height of a sign with two lines, as a part of its letters. */
const TWO_LINES = 2.7
/** Letters as a part of the toy: as large as they get, and in pixels as small as they may get. */
const LETTERS = 0.15
const SMALLEST_LETTERS = 13
/** A toy never takes the whole place, or two of them would touch. */
const FILLS = 0.86
const LARGEST = 380
/** Narrower places leave no room for a toy and one long word under it. */
const NARROWEST = 100
/** Narrower places have the names in two lines. */
const ONE_LINE = 157
const USUAL_NAME = 18
/** To have all games in view, toys may get this much smaller than those on shelves that scroll. */
const TO_SEE_ALL = 0.7
/** The board with the arrow, only there when the shelves scroll. */
export const FOOT = 58

const linesIn = (place: number) => (place < ONE_LINE ? 2 : 1)
/** From shelf to shelf with toys of this size, and the largest toys for that distance. */
const rowOf = (toy: number, lines: number) => (lines === 1 ? toy * ROW : toy * ROW_WITHOUT_SIGN + TWO_LINES * Math.max(SMALLEST_LETTERS, toy * LETTERS))
const toyIn = (row: number, lines: number) =>
  lines === 1 ? row / ROW : Math.min((row - TWO_LINES * SMALLEST_LETTERS) / ROW_WITHOUT_SIGN, row / (ROW_WITHOUT_SIGN + TWO_LINES * LETTERS))

/** `longest`: characters of the longest name. Beyond `USUAL_NAME` the letters get smaller, or its sign would not fit. */
export function arrange(ready: number, soon: number, width: number, height: number, longest = USUAL_NAME): Shelves {
  const soonToy = soon ? Math.min((width / soon) * 0.8, Math.max(52, Math.min(width, height) * 0.13)) : 0
  const soonRow = soonToy * SOON_ROW
  const smallest = Math.min(150, Math.max(94, Math.min(width, height) * 0.2))

  let columns = 1
  let toy = 0
  const most = Math.max(2, Math.min(6, Math.floor(width / NARROWEST)))
  for (let c = 1; c <= Math.min(ready, most); c++) {
    const size = Math.min((width / c) * FILLS, toyIn((height - soonRow) / Math.ceil(ready / c), linesIn(width / c)), LARGEST)
    if (size > toy + 1) [columns, toy] = [c, size]
  }

  const scrolls = toy < smallest * TO_SEE_ALL
  if (scrolls) {
    columns = Math.max(Math.min(3, most), Math.min(most, Math.floor((width * FILLS) / (smallest * 1.15))))
    const wanted = Math.min((width / columns) * FILLS, smallest * 1.4)
    const row = rowOf(wanted, linesIn(width / columns))
    // The board with the arrow cuts through the middle of a toy: that is how one sees that there is more.
    const cut = Math.max(1, Math.ceil((height - FOOT) / row - 0.45)) + 0.45
    toy = Math.min(wanted, toyIn((height - FOOT) / cut, linesIn(width / columns)))
  }

  const count = Math.ceil(ready / columns)
  const place = Math.min(width / columns, toy * 1.9)
  const lines = linesIn(width / columns)
  const row = rowOf(toy, lines)
  return {
    rows: Array.from({ length: count }, (_, i) => Math.floor(ready / count) + (i < ready % count ? 1 : 0)),
    toy,
    place,
    row,
    lines,
    letters: lines === 1 ? Math.max(SMALLEST_LETTERS, Math.min(0.155 * toy, place * (longest > USUAL_NAME ? 1.46 / longest : 0.083), 40)) : Math.max(SMALLEST_LETTERS, Math.min(LETTERS * toy, 0.14 * place)),
    soonToy,
    soonRow,
    scrolls: scrolls && count * row + soonRow > height + 1,
  }
}
