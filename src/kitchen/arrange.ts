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
  /** The games that are not ready yet: smaller, all on one shelf. */
  soonToy: number
  soonRow: number
  scrolls: boolean
}

/** Height of a shelf as a part of the height of its toys: the toy, the board, the sign and some air. */
const ROW = 1.5
const SOON_ROW = 1.75
/** A toy never takes the whole place, or two of them would touch. */
const FILLS = 0.86
const LARGEST = 380
/** Narrower places leave no room for a name that can be read. */
const NARROWEST = 135
/** The board with the arrow, only there when the shelves scroll. */
export const FOOT = 58

export function arrange(ready: number, soon: number, width: number, height: number): Shelves {
  const soonToy = soon ? Math.min((width / soon) * 0.8, Math.max(52, Math.min(width, height) * 0.13)) : 0
  const soonRow = soonToy * SOON_ROW
  const smallest = Math.min(150, Math.max(94, Math.min(width, height) * 0.2))

  let columns = 1
  let toy = 0
  const most = Math.max(2, Math.min(6, Math.floor(width / NARROWEST)))
  for (let c = 1; c <= Math.min(ready, most); c++) {
    const size = Math.min((width / c) * FILLS, (height - soonRow) / Math.ceil(ready / c) / ROW, LARGEST)
    if (size > toy + 1) [columns, toy] = [c, size]
  }

  const scrolls = toy < smallest
  if (scrolls) {
    columns = Math.max(2, Math.min(most, Math.floor((width * FILLS) / (smallest * 1.15))))
    const wanted = Math.min((width / columns) * FILLS, smallest * 1.4)
    // The board with the arrow cuts through the middle of a toy: that is how one sees that there is more.
    const cut = Math.max(1, Math.ceil((height - FOOT) / (ROW * wanted) - 0.45)) + 0.45
    toy = Math.min(wanted, (height - FOOT) / cut / ROW)
  }

  const count = Math.ceil(ready / columns)
  return {
    rows: Array.from({ length: count }, (_, i) => Math.floor(ready / count) + (i < ready % count ? 1 : 0)),
    toy,
    place: Math.min(width / columns, toy * 1.9),
    row: toy * ROW,
    soonToy,
    soonRow,
    scrolls: scrolls && count * toy * ROW + soonRow > height + 1,
  }
}
