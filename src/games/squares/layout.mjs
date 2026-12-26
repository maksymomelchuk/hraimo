// What tools/measure-layout.mjs plays and measures in this game.

/** Lines that lie are counted first, row by row, then those that stand. */
const line = (page, i) => page.locator(`[data-line-no="${i}"]`)
const drawAll = async (page, lines) => {
  for (const i of lines) await line(page, i).click()
}
const row = (from, count) => Array.from({ length: count }, (_, i) => from + i)

const play = (side) => async ({ page, report, open, button, start, check, brief }) => {
  const lying = side * (side + 1)
  await open('Солодкі квадратики'); await button(`Поле ${side} на ${side}`).click()
  // Choosing looks the same for every size.
  if (side === 5) { await check('2-heroes'); await button('З роботом').click(); await check('3-robot'); await button('Удвох').click() }
  await start('Грати'); await check('4-game')
  // The first row but for its last lines: from now on one player closes everything.
  await drawAll(page, [...row(0, 2 * side), lying]); const places = await check('4-row')
  const at = await line(page, lying + 1).boundingBox()
  await page.mouse.move(at.x + at.width / 2 + 8, at.y + at.height / 2 + 6); await page.mouse.down()
  if ((await page.locator('[data-shown]').getAttribute('data-line-no')) !== String(lying + 1)) report('another line shows itself under the finger')
  await brief('4-finger'); await page.mouse.up()
  if ((await check('4-again')) !== places) report('something moved with the first square')
  await drawAll(page, row(lying + 2, side - 1)); await page.waitForTimeout(500); await brief('5-run')
  await drawAll(page, await page.$$eval('[data-line-no]:not([data-mark])', (l) => l.map((x) => x.dataset.lineNo)))
  await button('Ще раз').waitFor(); await check('6-win')
  await start('Ще раз'); await line(page, 0).click(); await check('4-second-round')
  await button('До ігор').click(); await check('9-leave')
}

/** Three lines around the first square. */
const turned = (side) => ({
  begin: async ({ page, open, button, start }) => {
    const lying = side * (side + 1)
    await open('Солодкі квадратики'); await button(`Поле ${side} на ${side}`).click(); await start('Грати')
    await drawAll(page, [0, side, lying]); return lying + 1
  },
  state: (page) => page.$$eval('[data-line-no]', (l) => l.map((x) => x.dataset.mark ?? '-').join('')),
  goOn: ({ page }, last) => line(page, last).click(),
})

export default {
  measure: ({ $, $$, box, mid, add, centred, near, bad, wide }) => {
    const middle = (el) => { const r = box(el); return { x: mid(r), y: (r.t + r.b) / 2 } }
    const board = add('board', box($('.q-board'))), side = Number($('.q-board').dataset.side), pearls = $$('.q-pearl').map(middle)
    const first = pearls[0], last = pearls.at(-1), step = (pearls[side].x - first.x) / side
    centred('board', board)
    near('left and right of the pearls', first.x - board.l, board.r - last.x)
    near('above and below the pearls', first.y - board.t, board.b - last.y)
    /** Everything lies where the pearls promise it; places are counted in squares. */
    const lies = (what, el, x, y) => { if (el) { const m = middle(el); near(what, Math.hypot(m.x - first.x - x * step, m.y - first.y - y * step), 0) } }
    $$('.q-pearl').forEach((el, i) => lies(`pearl ${i + 1}`, el, i % (side + 1), Math.floor(i / (side + 1))))
    $$('.q-line').forEach((el, i) => {
      const lying = side * (side + 1), n = i - lying
      const [x, y] = n < 0 ? [(i % side) + 0.5, Math.floor(i / side)] : [n % (side + 1), Math.floor(n / (side + 1)) + 0.5]
      lies(`line ${i + 1}`, el, x, y); lies(`icing ${i + 1}`, el.querySelector('.q-icing'), x, y)
    })
    $$('.q-square').forEach((el, i) => {
      const x = (i % side) + 0.5, y = Math.floor(i / side) + 0.5
      lies(`square ${i + 1}`, el, x, y); lies(`sweet ${i + 1}`, el.querySelector('.o-piece'), x, y)
    })
    if (step < 46) bad.push(`the pearls are only ${step.toFixed(0)} px apart`)
    if ($('.q-turn')) { const turn = add('turn', box($('.q-turn'))); if (!wide) centred('turn', turn) }
    else if (!$('[data-over]')) bad.push('nobody says whose turn it is')
    return Math.round(step)
  },
  plays: { '5x5': play(5), '4x4': play(4), '3x3': play(3) },
  turned: { '3x3': turned(3), '4x4': turned(4), '5x5': turned(5) },
}
