// What tools/measure-layout.mjs plays and measures in this game.

/** Every square and every piece has to lie exactly on its square of the picture. */
const onSquares = (tray, cells, bad) => {
  const t = tray.querySelector(':scope > img').getBoundingClientRect()
  cells.forEach((cell, i) => {
    const x = t.left + t.width * (0.5 + ((i % 3) - 1) * 0.3135)
    const y = t.top + t.height * (0.5 + (Math.floor(i / 3) - 1) * 0.3135)
    for (const el of [cell, cell.querySelector('.o-piece')]) {
      if (!el) continue
      const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y
      if (Math.hypot(dx, dy) > 1) bad.push(`${el === cell ? 'square' : 'piece'} ${i + 1}: ${dx.toFixed(1)}, ${dy.toFixed(1)} px from the middle of its square`)
    }
  })
}

const cell = (page, i) => page.locator(`[data-cell="${i}"]`)
const tap = async (page, cells) => {
  for (const i of cells) await cell(page, i).click()
}

export default {
  helpers: { onSquares },

  measure: ({ $, $$, box, add, centred, bad, onSquares }) => {
    centred('board', add('board', box($('.o-board > img'))))
    onSquares($('.o-board'), $$('[data-cell]'), bad)
    return Math.round($('[data-cell]').getBoundingClientRect().width)
  },
  measureToy: ({ $, $$, bad, onSquares }) => onSquares($('[data-toy] .o-tray'), $$('[data-toy] .o-tray > i'), bad),

  plays: {
    two: async ({ page, open, button, start, check, brief }) => {
      await open('Хрестики-нулики'); await check('2-heroes')
      await start('Грати'); await tap(page, [4, 0, 2, 8])
      await check('4-game'); await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
      await tap(page, [6]); await page.waitForTimeout(400); await brief('5-line'); await button('Ще раз').waitFor(); await check('6-win')
      await start('Ще раз'); await tap(page, [4, 0, 2, 6, 3, 5, 1, 7, 8]); await button('Ще раз').waitFor(); await check('7-draw')
    },
    robot: async ({ page, open, button, start, check }) => {
      await open('Хрестики-нулики'); await button('З роботом').click(); await check('3-robot'); await start('Важко')
      for (let k = 0; k < 40; k++) {
        if (await page.locator('[data-view=party]').count()) {
          if (await page.getByText('Майже!').count()) break
          await start('Ще раз'); await page.waitForTimeout(700); continue
        }
        const free = await page.$$eval('[data-cell]', (l) => l.map((x, i) => (x.dataset.mark ? -1 : i)).filter((i) => i >= 0))
        // The worst player there is: edges first.
        const next = [1, 3, 5, 7, 0, 2, 6, 8, 4].find((i) => free.includes(i))
        if (next !== undefined) await cell(page, next).click({ timeout: 800 }).catch(() => {})
        await page.waitForTimeout(950)
      }
      await page.getByText('Майже!').waitFor(); await check('8-loss')
    },
  },

  /** A game in the middle, for turning the tablet. `state` has to stay the same, then `goOn` has to work; it gets what `begin` returns. */
  turned: {
    two: {
      begin: async ({ page, open, start }) => { await open('Хрестики-нулики'); await start('Грати'); await tap(page, [4, 0, 2]) },
      state: (page) => page.$$eval('[data-cell]', (l) => l.map((x) => x.dataset.mark ?? '-').join('')),
      goOn: ({ page }) => tap(page, [6]),
    },
  },
}
