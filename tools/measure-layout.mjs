// Reads the real positions on every screen at many sizes and fails when something does not line up.
// node tools/measure-layout.mjs [chromium|webkit] [sizes] [address]
// CHROME=<browser> uses that Chromium; SHOTS=<folder> also saves a picture of every screen.
import fs from 'node:fs'
import { availableParallelism } from 'node:os'
import { chromium, webkit } from 'playwright'
const ALL = '320x568,360x640,375x667,360x740,393x852,393x852n,412x915,430x932,466x678,673x841,744x1133,820x1180,1024x1366,841x673,1133x744,1180x820,1366x1024,1280x720,1512x742,1920x1080,360x740a,360x740b,360x640b,800x1280b,1280x800b,360x740t'
const [, , engine = 'chromium', sizes = ALL, address = 'http://localhost:4791/'] = process.argv
/** Here one player finds all 15 pairs, elsewhere only the first few. */
const LONG_GAME_AT = ['320x568', '393x852', '820x1180', '1180x820', '1512x742', '360x740b', '360x640b']
/** Pages mostly wait for a movement to end, so there may be one for each processor. */
const AT_ONCE = Math.max(4, availableParallelism())
/**
 * Android phones and tablets with a clock bar above and their own row of three buttons below; the size is that of the screen.
 *   a: installed, the app ends above the buttons. b: installed, the app gets the height under the buttons too and is not told.
 *   t: in a tab, where the units of CSS promise more height than there is.
 */
const CLOCK = 24, BUTTONS = 48
const ANDROID = 'Mozilla/5.0 (Linux; Android 9; SM-G950F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36'
const browser = await { chromium, webkit }[engine].launch(engine === 'chromium' && process.env.CHROME ? { executablePath: process.env.CHROME } : {})
const shots = process.env.SHOTS
/** Squares do not answer earlier, src/shell/useApp.ts. */
const trayArrives = (page) => page.waitForTimeout(400)
/** In the last frame of sliding in WebKit takes the buttons to be still below the screen: a tap goes past them. */
const buttonsArrived = (page) => page.waitForFunction(() => document.querySelector('.o-controls[data-shown]')?.getAnimations().length === 0)
if (shots) fs.mkdirSync(shots, { recursive: true })

/** Runs in the page. Everything is measured by what is visible in the pictures, not by their boxes. */
const measure = (screen, buttons) => {
  const bad = []
  const stage = document.querySelector('.stage'), root = document.querySelector('.kit')
  const W = innerWidth, H = innerHeight, wide = W / H >= 1.2, row = wide || (W >= 600 && W / H >= 0.64)
  const probe = document.createElement('i')
  probe.style.cssText = 'position:absolute;top:var(--safe-top);bottom:var(--safe-bottom);left:0;width:1px'
  stage.append(probe); const safe = probe.getBoundingClientRect(); probe.remove()
  // On Android the end is known, whatever the app believes.
  if (buttons !== null && Math.abs(safe.bottom - (H - buttons)) > 1) bad.push(`the app ends at ${Math.round(safe.bottom)}, the buttons of the phone begin at ${H - buttons}`)
  const end = buttons === null ? safe.bottom : H - buttons
  // left, right, top, bottom of the drawing inside its square picture
  const INK = { ginger: [.148, .852, .048, .926], pampushka: [.062, .938, .176, .914], croissant: [.119, .881, .114, .779], cookie: [.064, .957, .048, .945], waffle: [.076, .921, .074, .907], robot: [.121, .971, .129, .931], oven: [.014, .986, .157, .819], stand: [.015, .985, .231, .721], boat: [.062, .938, .083, .895], pairs: [.045, .955, .298, .731] }
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom } }
  const ink = (el, name) => { const r = el.getBoundingClientRect(), k = INK[name]; return { l: r.left + k[0] * r.width, r: r.left + k[1] * r.width, t: r.top + k[2] * r.height, b: r.top + k[3] * r.height } }
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)]
  const join = (l) => ({ l: Math.min(...l.map((x) => x.l)), r: Math.max(...l.map((x) => x.r)), t: Math.min(...l.map((x) => x.t)), b: Math.max(...l.map((x) => x.b)) })
  const mid = (x) => (x.l + x.r) / 2
  const near = (what, a, b, max = 1) => { if (!(Math.abs(a - b) <= max)) bad.push(`${what}: ${(a - b).toFixed(1)} px off`) }
  const centred = (what, x) => near(`${what} not in the middle`, mid(x), W / 2)
  const things = []
  const seen = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[inert]')
  const add = (name, x, free = []) => { things.push({ name, free, ...x }); return x }

  const pairs = root.dataset.game === 'pairs' && root.dataset.view !== 'shop'
  const sound = add('sound', box($('.o-top button:last-child')))
  const view = root.dataset.view
  if (view !== { 1: 'shop', 2: 'counter', 3: 'counter', 4: 'tray', 5: 'tray', 9: 'tray' }[screen[0]] && !/^[678]/.test(screen)) bad.push(`measured too late: ${view}`)
  const pieces = (tray, cells) => {
    const t = tray.querySelector(':scope > img').getBoundingClientRect()
    cells.forEach((cell, i) => {
      const x = t.left + t.width * (.5 + ((i % 3) - 1) * .3135), y = t.top + t.height * (.5 + (Math.floor(i / 3) - 1) * .3135)
      for (const el of [cell, cell.querySelector('.o-piece')]) {
        if (!el) continue
        const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - x, dy = r.top + r.height / 2 - y
        if (Math.hypot(dx, dy) > 1) bad.push(`${el === cell ? 'square' : 'piece'} ${i + 1}: ${dx.toFixed(1)}, ${dy.toFixed(1)} px from the middle of its square`)
      }
    })
  }

  if (view !== 'shop') {
    const back = add('back', box($('.o-top button')))
    near('side distances of the two round buttons', back.l, W - sound.r)
  }
  if (view === 'shop') {
    const h1 = add('title', box($('h1')))
    wide ? centred('title', h1) : near('side distances of title and sound', h1.l, W - sound.r)
    if ($('.o-knob-small')) add('install', box($('.o-knob-small')))
    centred('main game', add('tray', box($('.o-first .o-tray')), ['sign']))
    centred('sign of the main game', add('sign', box($('.o-first strong'))))
    pieces($('.o-first .o-tray'), $$('.o-first .o-tray > i'))
    const toys = $$('.o-next').map((n) => {
      const toy = ink(n.querySelector('img'), n.dataset.game === 'pairs' ? 'pairs' : 'boat'), sign = box(n.querySelector('p, strong'))
      near(`sign under ${n.dataset.game}`, mid(sign), mid(toy))
      add(n.dataset.game, toy); add(`sign ${n.dataset.game}`, sign)
      return { toy, sign }
    })
    near('next games around the middle', (mid(toys[0].toy) + mid(toys[1].toy)) / 2, W / 2)
    near('feet of the next games', toys[0].toy.b, toys[1].toy.b)
    near('signs of the next games', toys[0].sign.t + toys[0].sign.b, toys[1].sign.t + toys[1].sign.b)
  }
  if (view === 'counter') {
    centred('question', add('question', box($('.o-top p'))))
    const guests = $$('.o-guest').filter((g) => g.dataset.spot !== 'away')
    const names = guests.map((g) => /([a-z]+)-awake/.exec(g.querySelector('img').src)[1])
    centred('heroes', join(guests.map(box)))
    guests.forEach((g, i) => add(names[i], ink(g.querySelector('.sprite'), names[i])))
    guests.forEach((g, i) => { const p = g.querySelector(':scope > .o-piece, :scope > .p-badge'); if (p) add(`mark of ${names[i]}`, box(p), [names[i], 'oven']) })
    const tops = new Set(guests.map((g) => Math.round(g.getBoundingClientRect().bottom)))
    if (tops.size > (row ? 1 : 2)) bad.push(`heroes stand in ${tops.size} rows`)
    centred('oven', add('oven', ink($('.o-oven'), 'oven'), row ? [] : names))
    centred('controls', join($$('.o-controls > *').map(box)))
    add('modes', box($('.o-modes')))
    if ($('.p-sizes')) add('sizes', box($('.p-sizes')))
    if ($('.o-levels')) $$('.o-levels button').forEach((b, i) => add(`level ${i + 1}`, box(b)))
    else add('play', box($('.o-main')))
  }
  if (view === 'tray') {
    if (pairs) {
      const board = add('board', box($('.p-board'))), cards = $$('[data-card]').map(box)
      centred('board', board)
      near('left and right of the cards', Math.min(...cards.map((c) => c.l)) - board.l, board.r - Math.max(...cards.map((c) => c.r)))
      near('above and below the cards', Math.min(...cards.map((c) => c.t)) - board.t, board.b - Math.max(...cards.map((c) => c.b)))
      if (Math.max(...cards.map((c) => c.r - c.l)) - Math.min(...cards.map((c) => c.r - c.l)) > 1) bad.push('cards of different sizes')
      const columns = new Set(cards.map((c) => Math.round(c.l))).size, rows = new Set(cards.map((c) => Math.round(c.t))).size
      if (columns * rows !== cards.length || columns > rows !== wide) bad.push(`${cards.length} cards lie in ${columns} columns and ${rows} rows`)
      for (const card of $$('[data-open]')) {
        const c = card.getBoundingClientRect(), s = card.querySelector('.p-sweet').getBoundingClientRect()
        near('open sweet beside its card', s.left + s.width / 2, c.left + c.width / 2)
        if (s.width < c.width * 0.65) bad.push('an open sweet is too small')
      }
    } else {
      centred('board', add('board', box($('.o-board > img'))))
      pieces($('.o-board'), $$('[data-cell]'))
    }
    const [x, o] = ['X', 'O'].map((m) => { const g = $(`[data-spot=play-${m}]`), n = /([a-z]+)-awake/.exec(g.querySelector('img').src)[1]; add(n, ink(g.querySelector('.sprite'), n)); return box(g) })
    near('players around the board', (mid(x) + mid(o)) / 2, W / 2)
    const spans = $$('.o-score span').map(box)
    if (wide) { near('score under X', mid(spans[0]), mid(x)); near('score under O', mid(spans[1]), mid(o)); add('score X', spans[0]); add('score O', spans[1]) }
    else centred('score', add('score', box($('.o-score'))))
  }
  if (view === 'party') {
    centred('result', add('result', box($('h2'))))
    const g = $$('[data-spot=best],[data-spot^=both]')
    centred('winner', join(g.map(box)))
    g.forEach((h) => { const n = /([a-z]+)-awake/.exec(h.querySelector('img').src)[1]; add(n, ink(h.querySelector('.sprite'), n), ['stand']) })
    centred('stand', add('stand', ink($('.o-stand'), 'stand')))
    centred('score', add('score', box($('.o-score'))))
    centred('again', add('again', box($('.o-controls[data-shown] .o-main'))))
  }
  if (/leave|install/.test(screen)) {
    things.length = 0
    centred('question', add('card', box($('.o-leave-card'))))
    const inner = $$('.o-leave-card > *').map(box)
    if (inner.some((x) => x.t < things[0].t || x.b > things[0].b || x.l < things[0].l || x.r > things[0].r)) bad.push('the question is wider or higher than its card')
  }

  for (const [i, a] of things.entries()) {
    if (a.l < -.5 || a.r > W + .5 || a.t < safe.top - .5 || a.b > end + .5) bad.push(`${a.name} is cut off: ${[a.l, a.t, a.r, a.b].map(Math.round)}`)
    for (const b of things.slice(i + 1)) {
      if (a.free.includes(b.name) || b.free.includes(a.name)) continue
      const x = Math.min(a.r, b.r) - Math.max(a.l, b.l), y = Math.min(a.b, b.b) - Math.max(a.t, b.t)
      if (x > .5 && y > .5) bad.push(`${a.name} and ${b.name} overlap by ${x.toFixed(0)}x${y.toFixed(0)}`)
    }
  }
  for (const b of $$('button').filter(seen)) {
    const r = b.getBoundingClientRect()
    if (Math.min(r.width, r.height) < 44) bad.push(`button smaller than 44: ${b.innerText || b.ariaLabel} ${r.width | 0}x${r.height | 0}`)
  }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const e = walk.currentNode.parentElement
    if (!walk.currentNode.data.trim() || !seen(e) || e.closest('.spoken')) continue
    const range = document.createRange(); range.selectNodeContents(walk.currentNode)
    const t = range.getBoundingClientRect(), p = (e.closest('button,h1,h2,strong,.o-top p,.o-next p,.o-leave-card') ?? e.parentElement).getBoundingClientRect()
    if (t.left < p.left + 2 || t.right > p.right - 2) bad.push(`text too wide for its sign: ${walk.currentNode.data}`)
    if (parseFloat(getComputedStyle(e).fontSize) < 11) bad.push(`text under 11 px: ${walk.currentNode.data}`)
  }
  scrollTo(50, 50); root.scrollTo(50, 50)
  if (scrollX || scrollY || root.scrollTop || root.scrollLeft || document.documentElement.scrollWidth > W || document.documentElement.scrollHeight > H) bad.push('the page scrolls')
  if (getComputedStyle(document.querySelector('.turn-phone')).display !== 'none') bad.push('asks to turn the phone')
  const cell = $('[data-cell], [data-card]')
  const places = view === 'tray' ? $$('.p-board, .o-score > span, [data-spot^=play]').map((e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]).join(' ') : ''
  return { bad, places, cell: cell && view === 'tray' ? Math.round(cell.getBoundingClientRect().width) : 0 }
}

const report = {}
/** Browsers that need the longest texts in the help with installing. */
const HELP = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1',
  other: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1',
  button: undefined,
}
const pairsOn = async (page) => {
  const sweets = await page.$$eval('[data-card] .p-sweet', (l) => l.map((x) => x.src))
  return sweets.flatMap((s, i) => { const k = sweets.indexOf(s, i + 1); return k > 0 ? [[i, k]] : [] })
}
async function run(size, flow, cards) {
  const [w, full] = size.split('x').map((n) => parseInt(n)), android = /[abt]$/.exec(size)?.[0]
  const h = android ? full - CLOCK - (android === 'b' ? 0 : BUTTONS) : full
  const touch = w < 1280 || !!android
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, ...(android && { screen: { width: w, height: full } }), hasTouch: touch, ...(engine === 'chromium' && { isMobile: touch }), deviceScaleFactor: shots ? 2 : 1, locale: 'uk-UA', userAgent: HELP[flow] ?? (android && ANDROID) })
  await context.addInitScript(() => localStorage.setItem('sound', 'off'))
  if (android && android !== 't') await context.addInitScript(() => {
    const ask = window.matchMedia.bind(window)
    window.matchMedia = (query) => (query === '(display-mode: standalone)' ? { ...ask('all'), matches: true } : ask(query))
  })
  if (android === 't') await context.addInitScript((height) => document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style'); style.textContent = `.stage { height: ${height}px !important }`; document.head.append(style)
  }), h + BUTTONS)
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  const out = (report[cards ? `${size} ${cards}` : size] ??= { bad: [], screens: 0, cell: 0 })
  page.on('pageerror', (e) => out.bad.push(`error: ${e.message}`))
  await page.goto(address, { waitUntil: 'networkidle' })
  // A phone with a notch above and a home bar below.
  if (size.endsWith('n')) await page.locator('.stage').evaluate((e) => { e.style.setProperty('--safe-top', '47px'); e.style.setProperty('--safe-bottom', '34px') })
  await page.evaluate(() => document.fonts.ready)
  const button = (name) => page.getByRole('button', { name }).first()
  const cell = (i) => page.locator(`[data-cell="${i}"]`)
  const check = async (screen, brief) => {
    // Until nothing that ends is moving any more; what moves for ever is then held at its rest.
    if (!brief) await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity))
    const picture = () => shots && page.screenshot({ path: `${shots}/${size}-${cards ? `${cards}-` : ''}${screen}.png` })
    if (!brief) await picture()
    const m = await page.evaluate(`(document.getAnimations().forEach((a) => a.cancel()), (${measure})('${screen}', ${android ? (android === 'b' ? BUTTONS : 0) : null}))`)
    if (brief) await picture()
    out.screens++; out.cell ||= m.cell
    out.bad.push(...m.bad.map((b) => `${screen}: ${b}`))
    return m.places
  }
  try {
    if (flow === 'pairs') {
      await button('Знайди пару').click(); await buttonsArrived(page); await button(`${cards} карток`).click()
      // Choosing looks the same for every number of cards.
      if (cards === 12) { await check('2-heroes'); await button('З роботом').click(); await check('3-robot'); await button('Удвох').click() }
      await button('Грати').click(); await trayArrives(page); const places = await check('4-game')
      const card = (i) => page.locator(`[data-card="${i}"]`), pairs = await pairsOn(page)
      const settled = (n) => page.waitForFunction((n) => !document.querySelector('[data-open]') && document.querySelectorAll('[data-gone]').length === n, n)
      await card(pairs[0][0]).click(); await card(pairs[1][0]).click(); await page.waitForTimeout(700); await check('4-open', true); await settled(0)
      const whole = cards === 12 || (cards === 30 && LONG_GAME_AT.includes(size))
      for (const [n, [a, b]] of pairs.slice(0, whole ? pairs.length : 1).entries()) {
        await card(a).click(); await card(b).click()
        if (!n) { await page.waitForTimeout(600); await check('4-pair', true) }
        await settled(2 * n + 2)
        if (n === 11 && (await check('4-twelve-pairs')) !== places) out.bad.push('something moved after twelve pairs')
      }
      if (whole) {
        await button('Ще раз').waitFor(); await check('6-win'); await button('Ще раз').click(); await trayArrives(page); await check('4-second-round')
      }
      await button('До ігор').click(); await check('9-leave')
    } else if (flow in HELP) {
      if (flow === 'button') await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')))
      await button('Установи гру').waitFor(); await check(`1-shelf-${flow}`)
      await button('Установи гру').click(); await check(`1-install-${flow}`)
    } else if (flow === 'two') {
      if (await button('Установи гру').count()) out.bad.push('help with installing where nothing can be installed')

      await check('1-shelf'); await button(/Хрестики/).click(); await check('2-heroes')
      await button('Грати').click(); await trayArrives(page); for (const c of [4, 0, 2, 8]) await cell(c).click()
      await check('4-game'); await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
      await cell(6).click(); await page.waitForTimeout(400); await check('5-line', true); await button('Ще раз').waitFor(); await check('6-win')
      await button('Ще раз').click(); await trayArrives(page); for (const c of [4, 0, 2, 6, 3, 5, 1, 7, 8]) await cell(c).click(); await button('Ще раз').waitFor(); await check('7-draw')
    } else {
      await button(/Хрестики/).click(); await buttonsArrived(page); await button('З роботом').click(); await check('3-robot'); await button('Важко').click()
      for (let k = 0; k < 40; k++) {
        if (await page.locator('[data-view=party]').count()) {
          if (await page.getByText('Майже!').count()) break
          await button('Ще раз').click(); await page.waitForTimeout(1100); continue
        }
        const free = await page.$$eval('[data-cell]', (l) => l.map((x, i) => (x.dataset.mark ? -1 : i)).filter((i) => i >= 0))
        // The worst player there is: edges first.
        const next = [1, 3, 5, 7, 0, 2, 6, 8, 4].find((i) => free.includes(i))
        if (next !== undefined) await cell(next).click({ timeout: 800 }).catch(() => {})
        await page.waitForTimeout(950)
      }
      await page.getByText('Майже!').waitFor(); await check('8-loss')
    }
  } catch (e) { out.bad.push(`${flow}: stopped, ${e.message.split('\n')[0]}`) }
  await context.close()
}

// Help with installing is only for a tab, and on Android only as a button.
const flows = (size) => (/[ab]$/.test(size) ? ['two', 'bot'] : size.endsWith('t') ? ['two', 'bot', 'button'] : ['two', 'bot', ...Object.keys(HELP)])
const jobs = sizes.split(',').flatMap((s) => [
  ...[30, 20, 12].map((cards) => () => run(s, 'pairs', cards)),
  ...flows(s).map((flow) => () => run(s, flow)),
])
const screens = Promise.all(Array.from({ length: AT_ONCE }, async () => { while (jobs.length) await jobs.shift()() }))

// Turning a tablet or pulling at a window in the middle of a game: the game stays, everything lines up again.
const turns = [[[820, 1180], [1180, 820], [820, 1180]], [[1512, 742], [700, 742], [1280, 720]], [[393, 852], [852, 393], [393, 852]]]
await Promise.all(turns.flatMap((steps) => ['tic-tac-toe', 12, 20, 30].map(async (game) => {
  const touch = steps[0][0] < 1280, cards = typeof game === 'number'
  const c = await browser.newContext({ serviceWorkers: 'block', viewport: { width: steps[0][0], height: steps[0][1] }, hasTouch: touch, isMobile: touch }), p = await c.newPage()
  const r = (report[`turn ${steps[0].join('x')}${cards ? ` ${game}` : ''}`] = { bad: [], screens: 0, cell: 0 })
  const state = () => p.$$eval('[data-cell], [data-card]', (l) => l.map((x) => x.dataset.mark ?? x.dataset.gone ?? (x.dataset.open ? '1' : '-')).join(''))
  await p.goto(address)
  await p.getByRole('button', { name: cards ? 'Знайди пару' : /Хрестики/ }).click(); await buttonsArrived(p)
  if (cards) await p.getByRole('button', { name: `${game} карток` }).click()
  await p.getByRole('button', { name: 'Грати' }).click(); await trayArrives(p)
  // One pair is found and one card is open.
  const pairs = cards && (await pairsOn(p)), [first, last] = cards ? [[...pairs[0], pairs[1][0]], pairs[1][1]] : [[4, 0, 2], 6]
  const tap = (i) => p.locator(`[data-cell="${i}"], [data-card="${i}"]`).click()
  for (const [n, i] of first.entries()) {
    if (cards && n === 2) await p.waitForFunction(() => !document.querySelector('[data-open]'))
    await tap(i)
  }
  const before = await state()
  for (const [w, h] of steps) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500)
    if (await p.locator('.turn-phone').isVisible()) { if (h > 480) r.bad.push('asks to turn the phone'); continue }
    const m = await p.evaluate(`(document.getAnimations().forEach((a) => a.cancel()), (${measure})('4-game', null))`)
    r.screens++; r.cell = m.cell; r.bad.push(...m.bad.map((b) => `${w}x${h}: ${b}`))
    if ((await state()) !== before) r.bad.push(`${w}x${h}: the game changed, ${await state()}`)
  }
  await tap(last)
  if ((await state())[last] === '-') r.bad.push('cannot go on playing')
  await c.close()
})))

// The message "turn the phone": only for a finger on a low screen.
for (const [w, h, touch, wanted] of [[852, 393, true, true], [932, 430, true, true], [1133, 744, true, false], [1280, 420, false, false]]) {
  const c = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage()
  await p.goto(address)
  const shown = await p.locator('.turn-phone').isVisible()
  if (shown !== wanted) (report.turn ??= { bad: [], screens: 0, cell: 0 }).bad.push(`turn the phone at ${w}x${h}: ${shown}`)
  await c.close()
}
await screens
await browser.close()
let failed = 0
for (const s of [...sizes.split(','), ...Object.keys(report).filter((k) => /^turn| /.test(k))]) {
  const r = report[s]
  if (!r) continue
  failed += r.bad.length
  console.log(`${engine} ${s.padEnd(10)} ${r.screens} screens, ${/ \d+$/.test(s) ? 'card' : 'square'} ${r.cell} px: ${r.bad.length ? 'FAILED' : 'ok'}`)
  for (const b of new Set(r.bad)) console.log('   ' + b)
}
process.exit(failed ? 1 : 0)
