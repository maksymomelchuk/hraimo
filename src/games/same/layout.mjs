// What tools/measure-layout.mjs plays and measures in this game.

/** The game waits longer for whoever measures: nobody finds anything, and nothing nods. */
const prepare = (page) => page.addInitScript(() => {
  const wait = window.setTimeout
  window.setTimeout = (what, ms, ...more) => wait(what, ms === 12_000 || ms === 25_000 ? 600_000 : ms, ...more)
})
const phase = (page, name) => page.waitForFunction((p) => document.querySelector('.m-board')?.dataset.phase === p, name, { polling: 30 })
/** Finds the right one on this plate, or takes a wrong one. */
const touch = async (page, plate, right = true) => {
  await phase(page, 'search')
  await page.waitForTimeout(350)
  const at = await page.evaluate(([plate, right]) => {
    const on = (p) => [...document.querySelectorAll(`[data-plate=${p}] [data-kind]`)]
    const other = on(plate === 'X' ? 'O' : 'X').map((e) => e.dataset.kind)
    const r = on(plate).find((e) => other.includes(e.dataset.kind) === right).getBoundingClientRect()
    return [r.left + r.width / 2, r.top + r.height / 2]
  }, [plate, right])
  await page.mouse.click(...at)
}

export default {
  measure: ({ $, $$, W, wide, box, add, near, bad }) => {
    const round = (el) => { const b = box(el); return { x: (b.l + b.r) / 2, y: (b.t + b.b) / 2, r: (b.r - b.l) / 2 } }
    const knobs = ['back', 'sound']
    const plates = ['X', 'O'].map((m) => { add(`plate ${m}`, box($(`[data-plate=${m}] .m-dish`)), knobs); return round($(`[data-plate=${m}]`)) })
    const [mine, theirs] = plates
    near('the plates are not equally large', mine.r, theirs.r, 0.1)
    if (wide) { near('plates beside each other', mine.y, theirs.y); near('left and right of the plates', mine.x, W - theirs.x) }
    else for (const p of plates) near('plate not in the middle', p.x, W / 2)
    for (const k of $$('.o-top button').map(round)) for (const p of plates) if (Math.hypot(k.x - p.x, k.y - p.y) < k.r + p.r) bad.push('a button lies on a plate')
    // Each hero sits in the end of a sign, away from the points.
    const heroes = $$('.o-guest').map((g) => /([a-z]+)-awake/.exec(g.querySelector('img').src)[1])
    const signs = ['X', 'O'].map((m) => { const b = box($(`.m-signs [data-mark=${m}]`)); add(`sign ${m}`, b, heroes); add(`points ${m}`, box($(`.m-signs [data-mark=${m}] b`)), [`sign ${m}`]); return b })
    near('left and right of the signs', signs[0].l, W - signs[1].r)
    let least = Infinity
    const end = document.createElement('i')
    end.style.cssText = 'position:absolute;top:var(--safe-top);bottom:var(--safe-bottom)'
    $('.o-tiles').parentElement.append(end); const safe = box(end); end.remove()
    if ($('.m-board').dataset.phase === 'search') for (const [i, m] of ['X', 'O'].entries()) {
      const sweets = $$(`[data-plate=${m}] .m-sweet`).map(round), p = plates[i]
      for (const [k, s] of sweets.entries()) {
        least = Math.min(least, s.r * 2)
        if (Math.hypot(s.x - p.x, s.y - p.y) + s.r > p.r * 0.91) bad.push('a sweet lies on the rim')
        if (s.y - s.r < safe.t + 12 || s.y + s.r > safe.b - 12) bad.push('a sweet lies where the phone has its own gestures')
        for (const o of sweets.slice(k + 1)) if (Math.hypot(s.x - o.x, s.y - o.y) < s.r + o.r) bad.push('two sweets touch')
      }
    }
    return least === Infinity ? 0 : Math.floor(least)
  },

  plays: {
    ...Object.fromEntries([6, 8, 10].map((count) => [String(count), async ({ page, open, button, start, check, brief, report }) => {
      await prepare(page); await page.reload({ waitUntil: 'networkidle' })
      await open('Лови однакове!')
      await button(`${count} солодощів`).click(); await check('2-heroes')
      if (count === 6) { await button('З роботом').click(); await check('3-robot'); await page.waitForTimeout(500); await button('Удвох').click() }
      await start('Грати'); await phase(page, 'search'); await check('4-game')
      await touch(page, 'X', false); await page.waitForTimeout(400); await brief('4-cream')
      await touch(page, 'O'); await phase(page, 'found'); await page.waitForTimeout(600); await brief('4-found')
      if (count !== 10) return
      await phase(page, 'search'); await check('4-next')
      await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
      for (let i = 0; i < 6; i++) { await touch(page, 'O'); await phase(page, 'found') }
      await button('Ще раз').waitFor(); await check('6-win')
      await start('Ще раз'); await phase(page, 'search'); await check('4-second-round')
      if (!(await page.locator('.m-signs small').count())) report('the rounds won before are not shown')
    }])),
    robot: async ({ page, open, button, start, check }) => {
      await prepare(page); await page.reload({ waitUntil: 'networkidle' })
      await open('Лови однакове!'); await button('З роботом').click()
      await start('Легко'); await phase(page, 'search')
      await check('4-robot')
    },
  },

  /** One point is made, and the next plates are open. */
  turned: {
    two: {
      begin: async ({ page, open, start }) => {
        await prepare(page); await page.reload({ waitUntil: 'networkidle' })
        await open('Лови однакове!'); await start('Грати')
        await touch(page, 'X'); await phase(page, 'found'); await phase(page, 'search')
      },
      // On a phone that lies on its side the plates are covered, and there are new ones afterwards.
      state: (page) => page.$$eval('.m-signs b', (l) => l.map((x) => x.textContent).join(' ')),
      goOn: async ({ page }) => { await touch(page, 'X'); await phase(page, 'found') },
    },
  },
}
