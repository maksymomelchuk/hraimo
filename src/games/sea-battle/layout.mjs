// What tools/measure-layout.mjs plays and measures in this game.

/** Buttons follow each other on the same place, and a tap right after another one is the end of a double tap: it does not count. */
export const PAUSE_MS = 600
/** The hidden boats, each as a list of its squares. Only the one who hides them has them on the page. */
export const boatsHere = (page) =>
  page.$$eval('.sb-hide .sb-boat', (all) => {
    const size = Math.sqrt(document.querySelectorAll('.sb-hide .sb-cell').length)
    return all.map((boat) => {
      const at = Number(boat.style.getPropertyValue('--y')) * size + Number(boat.style.getPropertyValue('--x'))
      return Array.from({ length: Number(/на (\d)/.exec(boat.ariaLabel)[1]) }, (_, i) => at + i * (boat.hasAttribute('data-down') ? size : 1))
    })
  })
const square = (page, cell) => page.locator(`[data-square="${cell}"]`)
/** Enter looks at once, whatever the size of the squares. */
export const lookAt = (page, cell) => square(page, cell).press('Enter')
/** Somebody may look again: no sign, no robot, no miss on show. */
export const mayLook = (page) => page.waitForFunction(() => document.querySelector('[data-square][aria-label$="ще не шукали"]:not([aria-disabled])'))
export const itsMe = async (page) => {
  await page.waitForTimeout(PAUSE_MS)
  await page.getByRole('button', { name: 'Це я!' }).click()
  await page.locator('.sb-hide').waitFor()
  await page.waitForTimeout(PAUSE_MS)
}
/** The squares without a boat, the ones in the middle first. */
export const emptyOf = (boats, size) => {
  const far = (cell) => Math.hypot((cell % size) - size / 2, Math.floor(cell / size) - size / 2)
  return Array.from({ length: size * size }, (_, i) => i).filter((i) => !boats.flat().includes(i)).sort((a, b) => far(a) - far(b))
}
/** Both players hide their boats. Returns where. */
export const bothHide = async (page, look = async () => {}) => {
  await look('4-pass')
  await itsMe(page)
  const X = await boatsHere(page)
  await look('4-hide')
  await page.getByRole('button', { name: 'Готово' }).click()
  await itsMe(page)
  const O = await boatsHere(page)
  await look('4-hide-other')
  await page.getByRole('button', { name: 'Готово' }).click()
  return { X, O }
}

/** The end screen is measured by the tool, but it does not know the two seas on it. */
const seasAtTheEnd = (page) =>
  page.evaluate(() => {
    const box = (s) => document.querySelector(s).getBoundingClientRect(), bad = []
    // The picture of the stand is empty above and below: 520 px high, painted from 120 to 375.
    const { top, left, right, height } = box('.o-stand'), stand = { left, right, top: top + (height * 120) / 520, bottom: top + (height * 375) / 520 }
    const seas = [...document.querySelectorAll('.sb-ends > span')].map((e) => e.getBoundingClientRect())
    if (Math.abs((seas[0].left + seas[1].right) / 2 - innerWidth / 2) > 1) bad.push('the two seas are not in the middle')
    for (const [name, other] of Object.entries({ title: box('h2'), stand, winner: box('[data-spot=best] .sprite'), button: box('.o-controls[data-shown] .o-main') }))
      for (const sea of seas) if (Math.min(sea.right, other.right) - Math.max(sea.left, other.left) > 0.5 && Math.min(sea.bottom, other.bottom) - Math.max(sea.top, other.top) > 0.5) bad.push(`a sea and the ${name} overlap at the end`)
    if (seas[0].left < 0 || seas[1].right > innerWidth) bad.push('a sea is cut off at the end')
    return bad
  })

const play = (size) => async ({ page, open, button, start, check, brief, report }) => {
  await open('Морський бій'); await button(`Море ${size} на ${size}`).click()
  if (size === 6) { await check('2-heroes'); await button('З роботом').click(); await check('3-robot'); await button('Удвох').click() }
  await button('Грати').click(); await page.locator('.sb-pass').waitFor()
  const boats = await bothHide(page, check)
  await page.locator('.sb-turn').waitFor(); await brief('4-first-turn')
  await mayLook(page); const places = await check('4-sea')
  // Not asked of the page whether it has touch: WebKit says no here. Without touch the tap itself fails.
  if ((await square(page, 0).boundingBox()).width < 44) {
    await square(page, 0).tap(); await brief('4-aim')
    if (!(await page.locator('.sb-spot').count())) report('no frame for the second tap')
    if (await page.locator('[data-known]').count()) report('a small square is looked at with the first tap')
  }
  await lookAt(page, emptyOf(boats.O, size)[0]); await page.waitForTimeout(100); await mayLook(page); await check('4-other-sea')
  await lookAt(page, boats.X[0][0]); await lookAt(page, emptyOf(boats.X, size)[0]); await page.waitForTimeout(100); await mayLook(page)
  for (const cell of boats.O[0]) await lookAt(page, cell)
  if ((await check('4-found')) !== places) report('something moved during the game')
  await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
  for (const cell of boats.O.slice(1).flat()) await lookAt(page, cell)
  await page.waitForTimeout(800); await brief('5-end')
  await button('Ще раз').waitFor(); await check('6-win'); (await seasAtTheEnd(page)).forEach(report)
  // The second round: the stars of the first one need room too.
  await button('Ще раз').click(); await page.locator('.sb-pass').waitFor(); await bothHide(page); await mayLook(page); await check('4-second-round')
}

const robot = async ({ page, open, button, check, brief, report }) => {
  await open('Морський бій'); await button('Море 8 на 8').click(); await button('З роботом').click(); await button('Легко').click()
  await page.locator('.sb-hide').waitFor(); await page.waitForTimeout(PAUSE_MS)
  await check('4-hide'); const boats = await boatsHere(page); await button('Готово').click(); await mayLook(page)
  // Tries until the robot is on. Nothing on the page says where its boats are.
  const robotIsOn = () => page.locator('.sb-sea[data-turn=O]').count()
  for (const cell of emptyOf([], 8)) {
    if (await robotIsOn()) break
    if (await square(page, cell).getAttribute('data-known')) continue
    await lookAt(page, cell)
    await page.waitForTimeout(100)
    await Promise.race([mayLook(page), page.locator('.sb-sea[data-turn=O]').waitFor()])
  }
  // It is on for a few seconds only.
  if ((await page.locator('.sb-boat').count()) !== boats.length) report('the own boats are not there while the robot looks')
  await brief('4-robot-looks')
}

const turned = {
  hiding: {
    begin: async ({ page, open, button }) => {
      await open('Морський бій'); await button('Море 8 на 8').click(); await button('Грати').click()
      await itsMe(page); await button('Перемішати').click(); await page.waitForTimeout(350)
    },
    state: async (page) => JSON.stringify(await boatsHere(page)),
    goOn: ({ button }) => button('Перемішати').click(),
  },
  playing: {
    begin: async ({ page, open, button }) => {
      await open('Морський бій'); await button('Море 10 на 10').click(); await button('Грати').click()
      const { O } = await bothHide(page); await mayLook(page)
      for (const cell of O[0]) await lookAt(page, cell)
      return O[1][0]
    },
    state: (page) => page.$$eval('[data-square]', (l) => l.map((x) => x.dataset.known?.[0] ?? '-').join('')),
    goOn: ({ page }, next) => lookAt(page, next),
  },
}

export default {
  measure: ({ $, $$, W, wide, box, mid, near, centred, add, bad }) => {
    const sea = add('sea', box($('.sb-sea')), ['flag']), grid = box($('.sb-grid')), cells = $$('.sb-cell').map(box), n = Math.sqrt(cells.length), side = (grid.r - grid.l) / n
    centred('sea', sea)
    near('sea as wide as high', sea.r - sea.l, sea.b - sea.t)
    near('left and right of the water', grid.l - sea.l, sea.r - grid.r)
    near('above and below the water', grid.t - sea.t, sea.b - grid.b)
    cells.forEach((c, i) => { near(`square ${i + 1}`, c.l - grid.l, (i % n) * side); near(`square ${i + 1}`, c.t - grid.t, Math.floor(i / n) * side) })
    for (const boat of $$('.sb-hull').map(box)) {
      const x = (boat.l - grid.l) / side, y = (boat.t - grid.t) / side
      if (Math.max(Math.abs(x - Math.round(x)), Math.abs(y - Math.round(y))) * side > 1 || boat.r > grid.r + 1 || boat.b > grid.b + 1) bad.push(`a boat lies beside its squares: ${x.toFixed(2)}, ${y.toFixed(2)}`)
    }
    if ($('.sb-hide')) {
      add('task', box($('.sb-task')))
      const tools = $$('.sb-tools button').map(box)
      tools.forEach((b, i) => add(`button ${i + 1}`, b))
      if (!wide) { centred('task', box($('.sb-task'))); near('buttons in the middle', (tools[0].l + tools[1].r) / 2, W / 2) }
      return Math.round(side)
    }
    centred('flag', add('flag', box($('.sb-flag')), ['sea']))
    if ($('.sb-turn')) centred('whose turn', box($('.sb-turn b')))
    const halves = $$('.sb-panel > span').map(box)
    if (wide) for (const [i, mark] of ['X', 'O'].entries()) near(`sign under ${mark}`, mid(add(`sign ${mark}`, halves[i])), mid(box($(`[data-spot=play-${mark}]`))))
    else centred('panel', add('panel', box($('.sb-panel'))))
    for (const half of $$('.sb-panel > span')) for (const inner of half.querySelectorAll(':scope > :not(.spoken, small)')) {
      const a = box(inner), b = box(half)
      if (a.l < b.l - 1 || a.r > b.r + 1 || a.t < b.t - 1 || a.b > b.b + 1) bad.push('the map or the fleet is larger than its place')
    }
    const aim = $('.sb-spot')
    if (aim) {
      const at = $('.sb-aim').style, a = box(aim)
      near('aim beside its square', mid(a), grid.l + (Number(at.getPropertyValue('--x')) + 0.5) * side)
      near('aim beside its square', (a.t + a.b) / 2, grid.t + (Number(at.getPropertyValue('--y')) + 0.5) * side)
      if (Math.min(a.r - a.l, a.b - a.t) < 44) bad.push(`the frame for the second tap has only ${Math.round(a.r - a.l)} px`)
    }
    return Math.round(side)
  },
  plays: { 6: play(6), 8: play(8), 10: play(10), robot },
  turned,
}
