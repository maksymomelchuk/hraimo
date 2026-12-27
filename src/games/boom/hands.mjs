// Plays the sweet boom in a browser, for layout.mjs and check.mjs.
import { NOVELTIES } from './novelties.ts'
import { WAVE } from './levels.ts'
import { FROM } from './recipes.ts'

export const NAME = 'Солодкий бум!'
const W = 7

/** What lies on each square of the resting board: a sweet as a figure, everything else by its name. */
export const lying = (page) => page.$$eval('.b-cell', (l) => l.map((e) => ({ cell: +e.dataset.cell, holds: e.dataset.holds ?? '', held: !!e.dataset.held })))
export const rested = (page) => page.waitForFunction(() => !document.querySelector('.b-board[data-moves]'))
export const movesLeft = async (page) => parseInt(await page.locator('.b-moves b').innerText())

/** Every swap that does something, those that burst most first. */
export async function swaps(page) {
  const there = new Map((await lying(page)).map((s) => [s.cell, s]))
  const bees = parseInt((await page.locator('.b-sign').innerText()).match(/\d+/)) >= FROM.bee
  const kinds = new Map([...there].map(([cell, { holds }]) => [cell, /^\d$/.test(holds) ? holds : null]))
  const special = (cell) => /^(pin-row|pin-col|pot|ring|bee)$/.test(there.get(cell).holds)
  const run = (cell, step) => {
    let n = 0
    for (let c = cell + step; kinds.get(c) === kinds.get(cell) && (Math.abs(step) > 1 || Math.floor(c / W) === Math.floor(cell / W)); c += step) n++
    return n
  }
  const line = (cell) => {
    if (kinds.get(cell) === null) return 0
    const [across, down] = [1 + run(cell, 1) + run(cell, -1), 1 + run(cell, W) + run(cell, -W)]
    const square = bees && [-1, 1].some((x) => [-W, W].some((y) => Math.floor((cell + x) / W) === Math.floor(cell / W) && [x, y, x + y].every((step) => kinds.get(cell + step) === kinds.get(cell))))
    return (across >= 3 ? across : 0) + (down >= 3 ? down : 0) || (square ? 4 : 0)
  }
  const found = []
  for (const a of there.keys()) for (const b of [a + 1, a + W]) {
    if (!there.has(b) || (b === a + 1 && b % W === 0)) continue
    const loose = (c) => !there.get(c).held && (kinds.get(c) !== null || special(c) || there.get(c).holds === 'cake')
    if (!loose(a) || !loose(b)) continue
    if (special(a) || special(b)) { found.push({ a, b, worth: special(a) && special(b) ? 20 : 6 }); continue }
    const [one, two] = [kinds.get(a), kinds.get(b)]
    if (one === two) continue
    kinds.set(a, two); kinds.set(b, one)
    const worth = line(a) + line(b)
    kinds.set(a, one); kinds.set(b, two)
    if (worth) found.push({ a, b, worth })
  }
  return found.sort((x, y) => y.worth - x.worth)
}
/** Two neighbours that do nothing together. */
export async function idle(page) {
  const good = new Set((await swaps(page)).map(({ a, b }) => `${a} ${b}`))
  const there = new Map((await lying(page)).map((s) => [s.cell, s]))
  const free = (c) => there.has(c) && !there.get(c).held && /^\d$/.test(there.get(c).holds)
  for (const a of there.keys()) if (a % W < W - 1 && free(a) && free(a + 1) && !good.has(`${a} ${a + 1}`)) return { a, b: a + 1 }
}
export const middle = async (page, cell) => {
  const box = await page.locator(`[data-cell="${cell}"]`).boundingBox()
  return [box.x + box.width / 2, box.y + box.height / 2]
}
export async function slide(page, { a, b }) {
  const [from, to] = [await middle(page, a), await middle(page, b)]
  await page.mouse.move(...from)
  await page.mouse.down()
  await page.mouse.move(...to, { steps: 3 })
  await page.mouse.up()
}
/** The best swap there is, and what follows from it. */
export async function playOn(page) {
  const [best] = await swaps(page)
  const moves = await movesLeft(page)
  await slide(page, best)
  // It may begin a moment later than the finger has gone, or on a busy computer be over before anybody looks.
  await page.waitForFunction((n) => document.querySelector('.b-board[data-moves]') || !(+document.querySelector('.b-moves b')?.textContent >= n), moves, { timeout: 10_000 })
  await rested(page)
}
/** Until the level is over, whichever way. */
export async function playToTheEnd(page) {
  while (await page.locator('.kit[data-view=tray]').count()) {
    await rested(page)
    if (!(await page.locator('.b-moves').count())) break
    // There is a timer, but nobody takes it.
    if (await page.locator('.b-board[data-out]').count()) await page.mouse.click(...(await middle(page, (await lying(page))[0].cell)))
    if (!(await swaps(page)).length || !(await movesLeft(page))) { await page.waitForTimeout(100); continue }
    await playOn(page)
  }
}
/** Where something is new. The levels may still move, and what is played with them goes with them. */
export const levelOf = (id) => NOVELTIES.find((n) => n.id === id).level
/** Every superpower is there, and it is one of the hardest. */
export const HARD = 32 * WAVE
/** Always the swap that brings least, until no moves are left. */
export async function wasteMoves(page) {
  for (let moves; (moves = await movesLeft(page)); ) {
    await slide(page, (await swaps(page)).at(-1))
    await page.waitForFunction((n) => +document.querySelector('.b-moves b')?.textContent < n, moves)
    await rested(page)
  }
}
/** Somebody who has got this far. */
export const progress = (level, tools) => JSON.stringify({ level, tools, stars: '321'.repeat(Math.ceil(level / 3)).slice(0, level - 1) })
/** Whatever is new has been seen, and the tray has come to rest. */
export const closeNew = async (page) => {
  const go = page.locator('.b-go')
  while (await go.count()) {
    await go.click()
    // The next one has its button at the same place, and a tap there within half a second would be the second half of a double tap.
    if (await go.count()) await page.waitForTimeout(600)
  }
  await page.waitForFunction(() => document.querySelector('.b-field')?.getAnimations().length === 0)
}
