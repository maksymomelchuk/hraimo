// What tools/measure-layout.mjs plays and measures in this game.

/** Here one player finds all 15 pairs, elsewhere only the first few. */
const LONG_GAME_AT = ['320x568', '393x852', '820x1180', '1180x820', '1512x742', '360x740b', '360x640b']

const card = (page, i) => page.locator(`[data-card="${i}"]`)
const pairsOn = async (page) => {
  const sweets = await page.$$eval('[data-card] .p-sweet', (l) => l.map((x) => x.src))
  return sweets.flatMap((s, i) => { const k = sweets.indexOf(s, i + 1); return k > 0 ? [[i, k]] : [] })
}
const settled = (page, gone) => page.waitForFunction((n) => !document.querySelector('[data-open]') && document.querySelectorAll('[data-gone]').length === n, gone)

const play = (cards) => async ({ page, size, report, open, button, start, check, brief }) => {
  await open('Знайди пару'); await button(`${cards} карток`).click()
  // Choosing looks the same for every number of cards.
  if (cards === 12) { await check('2-heroes'); await button('З роботом').click(); await check('3-robot'); await button('Удвох').click() }
  await start('Грати'); const places = await check('4-game')
  const pairs = await pairsOn(page)
  await card(page, pairs[0][0]).click(); await card(page, pairs[1][0]).click(); await page.waitForTimeout(700); await brief('4-open'); await settled(page, 0)
  const whole = cards === 12 || (cards === 30 && LONG_GAME_AT.includes(size))
  for (const [n, [a, b]] of pairs.slice(0, whole ? pairs.length : 1).entries()) {
    await card(page, a).click(); await card(page, b).click()
    if (!n) { await page.waitForTimeout(600); await brief('4-pair') }
    await settled(page, 2 * n + 2)
    if (n === 11 && (await check('4-twelve-pairs')) !== places) report('something moved after twelve pairs')
  }
  if (whole) { await button('Ще раз').waitFor(); await check('6-win'); await start('Ще раз'); await check('4-second-round') }
  await button('До ігор').click(); await check('9-leave')
}

/** One pair is found and one card is open. */
const turned = (cards) => ({
  begin: async ({ page, open, button, start }) => {
    await open('Знайди пару'); await button(`${cards} карток`).click(); await start('Грати')
    const pairs = await pairsOn(page)
    await card(page, pairs[0][0]).click(); await card(page, pairs[0][1]).click(); await settled(page, 2)
    await card(page, pairs[1][0]).click()
    return pairs[1][1]
  },
  state: (page) => page.$$eval('[data-card]', (l) => l.map((x) => x.dataset.gone ?? (x.dataset.open ? '1' : '-')).join('')),
  goOn: ({ page }, twin) => card(page, twin).click(),
})

export default {
  measure: ({ $, $$, box, add, centred, near, bad, wide }) => {
    const board = add('board', box($('.p-board'))), cards = $$('[data-card]').map(box)
    centred('board', board)
    near('left and right of the cards', Math.min(...cards.map((c) => c.l)) - board.l, board.r - Math.max(...cards.map((c) => c.r)))
    near('above and below the cards', Math.min(...cards.map((c) => c.t)) - board.t, board.b - Math.max(...cards.map((c) => c.b)))
    const widths = cards.map((c) => c.r - c.l)
    if (Math.max(...widths) - Math.min(...widths) > 1) bad.push('cards of different sizes')
    const columns = new Set(cards.map((c) => Math.round(c.l))).size, rows = new Set(cards.map((c) => Math.round(c.t))).size
    if (columns * rows !== cards.length || columns > rows !== wide) bad.push(`${cards.length} cards lie in ${columns} columns and ${rows} rows`)
    for (const open of $$('[data-open]')) {
      const c = open.getBoundingClientRect(), s = open.querySelector('.p-sweet').getBoundingClientRect()
      near('open sweet beside its card', s.left + s.width / 2, c.left + c.width / 2)
      if (s.width < c.width * 0.65) bad.push('an open sweet is too small')
    }
    return Math.round(widths[0])
  },
  plays: { 30: play(30), 20: play(20), 12: play(12) },
  turned: { 12: turned(12), 20: turned(20), 30: turned(30) },
}
