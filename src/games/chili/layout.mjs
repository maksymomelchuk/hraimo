// What tools/measure-layout.mjs plays and measures in this game.

/** The peppers are always in the last three cupcakes, and the fire burns longer: a busy computer has to see it too. */
const prepare = (page) =>
  page.evaluate(() => {
    Math.random = () => 0.999
    const wait = window.setTimeout
    window.setTimeout = (what, ms, ...more) => wait(what, ms === 2500 ? 7500 : ms, ...more)
  })
const at = (page, moment) => page.waitForFunction((m) => document.querySelector('.c-board').dataset.moment === m, moment, { polling: 30 })
const eat = async (page, i) => {
  await at(page, 'choose')
  // A tap that comes too soon after a change of turns does not count.
  await page.waitForTimeout(420)
  await page.locator(`[data-cupcake="${i}"]`).click()
  await page.waitForFunction((n) => document.querySelector(`[data-cupcake="${n}"]`).dataset.state !== 'closed', i)
}

/** The hero with the fire comes forward and may cover the tray, but it stays on the screen and does not cover the words. */
const fire = (page) =>
  page.evaluate(() => {
    const bad = [], box = (s) => document.querySelector(s).getBoundingClientRect()
    const img = document.querySelector('.c-actor[data-moment=hot] .c-hot img'), n = img.naturalWidth
    const c = new OffscreenCanvas(n, n).getContext('2d')
    c.drawImage(img, 0, 0)
    const { data } = c.getImageData(0, 0, n, n), solid = [...Array(n * n).keys()].filter((i) => data[i * 4 + 3] > 127)
    document.getAnimations().forEach((a) => a.cancel())
    const r = img.getBoundingClientRect(), words = box('.c-shout'), k = r.width / n
    const xs = solid.map((i) => i % n), ys = solid.map((i) => Math.floor(i / n)), end = (list, f) => list.reduce((a, b) => f(a, b))
    const [left, right, top, bottom] = [r.left + end(xs, Math.min) * k, r.left + (end(xs, Math.max) + 1) * k, r.top + end(ys, Math.min) * k, r.top + (end(ys, Math.max) + 1) * k]
    if (left < 0 || right > innerWidth || top < 0) bad.push(`the hero with the fire is cut off: ${[left, right, top].map(Math.round)}`)
    if (bottom > words.top + 1) bad.push(`the hero covers the words by ${Math.round(bottom - words.top)} px`)
    if (Math.abs(words.left + words.right - innerWidth) > 2) bad.push('the words are not in the middle')
    if (words.bottom > box('.c-strip').top) bad.push('the words cover the dish')
    return bad.map((b) => `4-fire: ${b}`)
  })
const places = (page) => page.$$eval('.c-tray, .c-hands, .c-stop, .o-score > span', (l) => l.map((e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]).join(' '))

export default {
  measure: ({ $, $$, W, H, box, add, centred, near, bad }) => {
    const board = add('board', box($('.c-tray'))), cells = $$('[data-cupcake]').map(box)
    centred('board', board)
    centred('strip', box($('.c-strip')))
    near('left and right of the cupcakes', Math.min(...cells.map((c) => c.l)) - board.l, board.r - Math.max(...cells.map((c) => c.r)))
    if (Math.max(...cells.map((c) => c.b)) > board.b || Math.min(...cells.map((c) => c.t)) < box($('.c-hidden')).b - 1) bad.push('cupcakes stick out of the tray')
    const columns = new Set(cells.map((c) => Math.round(c.l))).size
    if (columns !== (W / H >= 0.56 ? 4 : 3)) bad.push(`cupcakes lie in ${columns} columns`)
    const hands = add('hands', box($('.c-hands'))), dish = box($('.c-dish'))
    add('stop', box($('.c-stop')))
    for (const c of $$('.c-cherries > i').map(box)) if (c.l < dish.l - 1 || c.r > dish.r + 1 || c.t < hands.t || c.b > hands.b) bad.push('a cherry lies beside the dish')
    const words = document.createRange()
    words.selectNodeContents($('.c-hands b'))
    const number = words.getBoundingClientRect()
    if (number.width && (number.left < dish.r - 1 || number.right > hands.r - 4)) bad.push('the number of cherries does not fit')
    // The knob of the lid is higher than its box.
    for (const jar of $$('.c-jar').map(box)) add('jar', { ...jar, t: jar.t - (jar.b - jar.t) * 0.14 }, ['score', 'score X', 'score O', 'jar'])
    return Math.round(cells[0].r - cells[0].l)
  },

  plays: {
    two: async ({ page, report, open, button, start, check }) => {
      await prepare(page)
      await open('Перчинка'); await check('2-heroes')
      await button('З роботом').click(); await check('3-robot'); await button('Удвох').click()
      await start('Грати'); await check('4-game')
      const before = await places(page)
      await eat(page, 0); await eat(page, 11); await at(page, 'hot'); await page.waitForTimeout(1500)
      for (const what of await fire(page)) report(what)
      for (let i = 1; i < 8; i++) await eat(page, i)
      await at(page, 'choose'); await check('4-seven-cherries')
      if ((await places(page)) !== before) report('something moved with seven cherries')
      await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
      await eat(page, 8); await at(page, 'tray'); await eat(page, 0); await at(page, 'choose'); await check('4-nine-cherries')
      await eat(page, 1); await button('Ще раз').waitFor(); await check('6-win')
      await start('Ще раз'); await check('4-second-round')
    },
  },

  /** Two cherries are in a jar, a pepper is found, one cherry lies on the dish. */
  turned: {
    two: {
      begin: async ({ page, open, button, start }) => {
        await prepare(page)
        await open('Перчинка'); await start('Грати')
        await eat(page, 0); await eat(page, 1); await at(page, 'choose'); await button('Досить!').click()
        await eat(page, 11); await eat(page, 2); await at(page, 'choose')
      },
      state: (page) => page.$$eval('[data-cupcake], .c-jar b, .c-hands', (l) => l.map((x) => x.dataset.state?.[0] ?? (x.ariaLabel || x.textContent)).join(' ')),
      goOn: async ({ page }) => { await eat(page, 3) },
    },
  },
}
