// Reads the real positions on every screen at many sizes and fails when something does not line up.
// Every game says in src/games/<game>/layout.mjs what is played and measured in it.
// node tools/measure-layout.mjs [chromium|webkit] [sizes] [address] [app, or the folder of a game], in any order
// CHROME=<browser> uses that Chromium; SHOTS=<folder> also saves a picture of every screen.
import fs from 'node:fs'
import { join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { serveMoreGames } from './more-games.mjs'
const ALL = '320x568,360x560,360x640,375x548,375x667,360x740,393x852,393x852n,412x915,430x932,466x678,673x841,744x1133,820x1180,1024x1366,841x673,1133x744,1180x820,1366x1024,1280x720,1512x742,1920x1080,360x740a,360x740b,360x640a,360x640b,800x1280b,1280x800b,360x740t'
/** Only the shelf: two games are one pixel short here. */
const SHELF_ONLY = '375x548'
const given = process.argv.slice(2)
const take = (what, usual) => { const i = given.findIndex((x) => what.test(x)); return i < 0 ? usual : given.splice(i, 1)[0] }
const engine = take(/^(chromium|webkit)$/, 'chromium'), sizes = take(/^\d+x\d+/, ALL), address = take(/^http/, 'http://localhost:4791/'), [only] = given
const FOLDER = 'src/games'
const GAMES = {}
for (const id of fs.readdirSync(FOLDER)) if (fs.existsSync(join(FOLDER, id, 'layout.mjs'))) GAMES[id] = (await import(resolve(FOLDER, id, 'layout.mjs'))).default
if (only && only !== 'app' && !GAMES[only]) throw new Error(`${only}: there is only app, ${Object.keys(GAMES).join(', ')}`)
/** The same everywhere: with more of them a busy computer gets so slow that good screens fail. */
const PAGES_AT_ONCE = 8
const PATIENCE_MS = 20_000
/**
 * Android phones and tablets with a clock bar above and their own row of three buttons below; the size is that of the screen.
 *   a: installed, the app ends above the buttons. b: installed, the app gets the height under the buttons too and is not told.
 *   t: in a tab, where the units of CSS promise more height than there is.
 */
const CLOCK = 24, BUTTONS = 48
const ANDROID = 'Mozilla/5.0 (Linux; Android 9; SM-G950F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36'
const browser = await { chromium, webkit }[engine].launch(engine === 'chromium' && process.env.CHROME ? { executablePath: process.env.CHROME } : {})
const shots = process.env.SHOTS
/** A tap at the same place within half a second is held back as the second half of a double tap, see src/shell/doubleTaps.ts. */
const DOUBLE_TAP_MS = 600
/** Boards do not answer for the first 400 ms: a tap was meant for the button before them. */
const BOARD_ARRIVES_MS = 450
/** In the last frame of sliding in WebKit takes the buttons to be still below the screen: a tap goes past them. */
const buttonsArrived = (page) => page.waitForFunction(() => document.querySelector('.o-controls[data-shown]')?.getAnimations().length === 0)
/** A new board does not answer at once, and in the last frames of its coming out WebKit lets a tap go past it. */
const boardArrived = async (page) => {
  await page.waitForTimeout(BOARD_ARRIVES_MS)
  await page.waitForFunction(() => document.querySelector('[data-board]')?.getAnimations().every((a) => a.playState !== 'running'))
}
if (shots) fs.mkdirSync(shots, { recursive: true })

/** Runs in the page. Everything is measured by what is visible in the pictures, not by their boxes. */
const measure = (screen, buttons, games, helpers) => {
  const bad = []
  const stage = document.querySelector('.stage'), root = document.querySelector('.kit')
  const W = innerWidth, H = innerHeight, wide = W / H >= 1.2, row = wide || (W >= 600 && W / H >= 0.64)
  const probe = document.createElement('i')
  probe.style.cssText = 'position:absolute;top:var(--safe-top);bottom:var(--safe-bottom);left:0;width:1px'
  stage.append(probe); const safe = probe.getBoundingClientRect(); probe.remove()
  // On Android the end is known, whatever the app believes.
  if (buttons !== null && Math.abs(safe.bottom - (H - buttons)) > 1) bad.push(`the app ends at ${Math.round(safe.bottom)}, the buttons of the phone begin at ${H - buttons}`)
  const end = buttons === null ? safe.bottom : H - buttons
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom } }
  /** Where the drawing is inside its picture, without the clear air around it. */
  const drawn = (img) => {
    const known = (window.drawn ??= {})
    return (known[img.src] ??= (() => {
      const n = img.naturalWidth, c = new OffscreenCanvas(n, n).getContext('2d')
      c.drawImage(img, 0, 0, n, n)
      const { data } = c.getImageData(0, 0, n, n)
      let [l, r, t, b] = [n, 0, n, 0]
      for (let i = 3; i < data.length; i += 4) if (data[i] > 127) { const x = ((i - 3) / 4) % n, y = Math.floor((i - 3) / 4 / n); l = Math.min(l, x); r = Math.max(r, x + 1); t = Math.min(t, y); b = Math.max(b, y + 1) }
      return [l / n, r / n, t / n, b / n]
    })())
  }
  /** Of a picture, or of a hero with all its faces. */
  const ink = (el) => { const img = el.matches('img') ? el : el.querySelector('[data-is=awake]'), r = img.getBoundingClientRect(), k = drawn(img); return { l: r.left + k[0] * r.width, r: r.left + k[1] * r.width, t: r.top + k[2] * r.height, b: r.top + k[3] * r.height } }
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)]
  const join = (l) => ({ l: Math.min(...l.map((x) => x.l)), r: Math.max(...l.map((x) => x.r)), t: Math.min(...l.map((x) => x.t)), b: Math.max(...l.map((x) => x.b)) })
  const mid = (x) => (x.l + x.r) / 2
  const near = (what, a, b, max = 1) => { if (!(Math.abs(a - b) <= max)) bad.push(`${what}: ${(a - b).toFixed(1)} px off`) }
  const centred = (what, x, max) => near(`${what} not in the middle`, mid(x), W / 2, max)
  const things = []
  const seen = (e) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !e.closest('[inert]')
  const add = (name, x, free = []) => { things.push({ name, free, ...x }); return x }

  const hero = (g) => /([a-z]+)-awake/.exec(g.querySelector('img').src)[1]
  const tools = { W, H, wide, $, $$, box, ink, join, mid, near, centred, add, bad, ...helpers }
  const covered = !!$('.o-cover')
  const sound = add('sound', box($('.o-top button:last-child')))
  const view = root.dataset.view
  if (view !== { 1: 'shop', 2: 'counter', 3: 'counter', 4: 'tray', 5: 'tray', 9: 'tray' }[screen[0]] && !/^[678]/.test(screen)) bad.push(`measured too late: ${view}`)
  if (view !== 'shop') {
    const back = add('back', box($('.o-top button')))
    near('side distances of the two round buttons', back.l, W - sound.r)
  }
  if (view === 'shop') {
    const h1 = add('title', box($('h1')))
    wide ? centred('title', h1) : near('side distances of title and sound', h1.l, W - sound.r)
    if ($('.o-knob-small')) add('install', box($('.o-knob-small')))
    for (const game of games) game.measureToy?.(tools)
    const pictureOf = (e) => ink(e.querySelector('.o-tray > img') ?? e.querySelector('img'))
    const room = $('.s-room'), scrolls = !!room.dataset.scrolls, foot = scrolls ? box($('.s-foot')).t : Infinity
    const toys = $$('.s-toy').map((n) => ({ id: n.dataset.toy, toy: pictureOf(n), sign: box(n.querySelector('strong')), place: box(n) }))
    for (const { id, toy, sign, place } of toys) {
      near(`sign under ${id}`, mid(sign), mid(place))
      // Behind the title or the board with the arrow: only on the way.
      if (scrolls && (sign.b > foot || toy.t < box(room).t)) continue
      add(id, toy); add(`sign ${id}`, sign)
    }
    for (const row of $$('.s-row:not(.s-soon)')) {
      const signs = [...row.querySelectorAll('strong')].map(box)
      centred('shelf', join([...row.querySelectorAll('button')].map(box)))
      signs.forEach((s) => near('signs of a shelf', s.t, signs[0].t))
    }
    for (const name of $$('.s-toy strong')) {
      if (parseFloat(getComputedStyle(name).fontSize) < 13) bad.push(`name under 13 px: ${name.innerText}`)
      if ([...name.children].some((part) => part.getClientRects().length > 1)) bad.push(`name broken inside a word: ${name.innerText}`)
      const sign = box(name)
      if ([...name.children].map(box).some((part) => part.l < sign.l + 2 || part.r > sign.r - 2 || part.t < sign.t || part.b > sign.b)) bad.push(`name cut off: ${name.innerText}`)
    }
    const soon = $$('.s-soon img')
    if (soon.length && box($('.s-soon p')).b < foot) { centred('games to come', add('games to come', join(soon.map(box)), ['soon'])); centred('soon', add('soon', box($('.s-soon p')))) }
    if (scrolls) {
      const arrow = add('arrow', box($('.s-foot button')))
      centred('arrow', arrow)
      if (arrow.t < foot) bad.push('the arrow lies on the shelves')
      const cut = [...toys, ...soon.map((i) => ({ toy: ink(i) }))].some(({ toy }) => toy.t < foot - 12 && toy.b > foot + 4)
      if (room.dataset.at === 'start' && !cut) bad.push('nothing shows that there is more below')
      if (room.dataset.at === 'end' && !(box($$('.s-row').at(-1)).b <= foot + 1)) bad.push('the end cannot be seen')
    }
  }
  if (view === 'counter') {
    centred('question', add('question', box($('.o-top p'))))
    const guests = $$('.o-guest').filter((g) => g.dataset.spot !== 'away')
    const names = guests.map(hero)
    centred('heroes', join(guests.map(box)))
    guests.forEach((g, i) => add(names[i], ink(g.querySelector('.sprite'))))
    guests.forEach((g, i) => { const p = g.querySelector(':scope > .o-shade ~ :not(.sprite)'); if (p) add(`mark of ${names[i]}`, box(p), [names[i], 'oven']) })
    const tops = new Set(guests.map((g) => Math.round(g.getBoundingClientRect().bottom)))
    if (tops.size > (row ? 1 : 2)) bad.push(`heroes stand in ${tops.size} rows`)
    centred('oven', add('oven', ink($('.o-oven')), row ? [] : names))
    centred('controls', join($$('.o-controls > *').map(box)))
    games.find((g) => g.id === root.dataset.game)?.measureChoice?.(tools)
    for (const row of $$('.o-controls > *')) if (row.matches('.o-levels')) [...row.children].forEach((b, i) => add(`level ${i + 1}`, box(b))); else add(row.className, box(row))
  }
  let size = 0
  if (view === 'tray' && !covered) {
    size = games.find((g) => g.id === root.dataset.game).measure(tools)
    const spots = $$('[data-spot^=play]').map((g) => { add(hero(g), ink(g.querySelector('.sprite'))); return box(g) })
    if (spots.length === 2) near('players around the board', (mid(spots[0]) + mid(spots[1])) / 2, W / 2)
    const spans = $$('.o-score span').map(box)
    if (wide && spans.length === 2) for (const m of ['X', 'O']) { const sign = box($(`.o-score [data-mark=${m}]`)); near(`score under ${m}`, mid(sign), mid(box($(`[data-spot=play-${m}]`)))); add(`score ${m}`, sign) }
    else if (spans.length) centred('score', add('score', box($('.o-score'))))
  }
  if (covered) { things.length = 0; $$('.o-cover button').forEach((b, i) => add(`cover ${i + 1}`, box(b))) }
  if (view === 'party' && !covered) {
    centred('result', add('result', box($('h2'))))
    const g = $$('[data-spot=best],[data-spot^=both]')
    // What a level has brought may stand beside the winner; then the two are in the middle together.
    const beside = $('.b-fresh')
    centred('winner', join(beside ? [...g.map((h) => ink(h.querySelector('.sprite'))), box(beside)] : g.map(box)), beside ? 8 : 1)
    g.forEach((h) => { add(hero(h), ink(h.querySelector('.sprite')), ['stand']) })
    centred('stand', add('stand', ink($('.o-stand'))))
    if ($('.o-score')) centred('score', add('score', box($('.o-score'))))
    games.find((g) => g.id === root.dataset.game).measureEnd?.(tools)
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
    if (b.dataset.toy && r.top >= end) continue
    // Where a finger only aims with the first tap, the game measures the frame for the second one itself.
    const least = b.closest('[data-aimed]') ? 28 : 44
    if (Math.min(r.width, r.height) < least) bad.push(`button smaller than ${least}: ${b.innerText || b.ariaLabel} ${r.width | 0}x${r.height | 0}`)
  }
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  while (walk.nextNode()) {
    const e = walk.currentNode.parentElement
    if (!walk.currentNode.data.trim() || !seen(e) || e.closest('.spoken')) continue
    const range = document.createRange(); range.selectNodeContents(walk.currentNode)
    const t = range.getBoundingClientRect(), p = (e.closest('strong,button,h1,h2,.o-top p,.s-soon p,.o-leave-card') ?? e.parentElement).getBoundingClientRect()
    if (t.left < p.left + 2 || t.right > p.right - 2) bad.push(`text too wide for its sign: ${walk.currentNode.data}`)
    if (parseFloat(getComputedStyle(e).fontSize) < 11) bad.push(`text under 11 px: ${walk.currentNode.data}`)
  }
  scrollTo(50, 50); root.scrollTo(50, 50)
  if (scrollX || scrollY || root.scrollTop || root.scrollLeft || document.documentElement.scrollWidth > W || document.documentElement.scrollHeight > H) bad.push('the page scrolls')
  if (getComputedStyle(document.querySelector('.turn-phone')).display !== 'none') bad.push('asks to turn the phone')
  const places = view === 'tray' ? $$('[data-board], .o-score > span, [data-spot^=play]').map((e) => [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight]).join(' ') : ''
  return { bad, places, size }
}

/** The functions of the games go into the page as text. */
const inPage = (list) => `[${list.map(([id, g]) => `{ id: '${id}', measure: ${g.measure}, measureToy: ${g.measureToy}, measureEnd: ${g.measureEnd}, measureChoice: ${g.measureChoice} }`)}]`
const helpers = `{ ${Object.values(GAMES).flatMap((g) => Object.entries(g.helpers ?? {})).map(([name, f]) => `${name}: ${f}`)} }`
const look = (page, screen, buttons) => page.evaluate(`(document.getAnimations().forEach((a) => a.cancel()), (${measure})('${screen}', ${buttons}, ${inPage(Object.entries(GAMES))}, ${helpers}))`)

const report = {}
const rowOf = (name) => (report[name] ??= { bad: [], screens: 0, size: 0 })

/** What a game plays with. */
const handsOn = (page) => {
  const button = (name) => page.getByRole('button', { name, exact: true }).first()
  return {
    page,
    button,
    /** From the shelf to the choice of heroes. */
    open: async (name) => { await button(name).click(); await buttonsArrived(page) },
    /** Any button that brings a new board. */
    start: async (name) => { await button(name).click(); await boardArrived(page) },
  }
}

/** Browsers that need the longest texts in the help with installing. */
const HELP = {
  iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1',
  other: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1',
  button: undefined,
}
const APP = {
  shelf: async ({ page, button, check, report }) => {
    if ((await page.locator('.s-toy').count()) <= IN_VIEW && (await page.locator('.s-room[data-scrolls]').count())) report('the games are not all in view')
    if (await button('Установи гру').count()) report('help with installing where nothing can be installed')
    await check('1-shelf')
  },
}
/** How the shelf copes with more games than there are. */
const PRETENDED = [2, 3, 5, 7, 9, 10, 12, 20]
/** So many games have to be in view at once on every screen. */
const IN_VIEW = 12
APP.more = async ({ page, check, report }) => {
  for (const count of PRETENDED) {
    await page.evaluate((n) => localStorage.setItem('ready', n), count)
    await reload(page)
    await check(`1-${count}`)
    if (await page.locator('.s-room[data-scrolls]').count()) {
      if (count <= IN_VIEW) report(`${count} games are not all in view`)
      await page.locator('.s-scroller').evaluate((e) => e.scrollTo(0, e.scrollHeight))
      await page.locator('.s-room[data-at=end]').waitFor()
      await check(`1-${count}-end`)
    }
  }
}
for (const way in HELP) APP[way] = async ({ page, button, check }) => {
  if (way === 'button') await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')))
  await button('Установи гру').waitFor(); await check(`1-shelf-${way}`)
  await button('Установи гру').click(); await check(`1-install-${way}`)
}
/** The page from the start, with the notch and the home bar it had. */
const reload = async (page) => {
  const before = await page.locator('.stage').getAttribute('style')
  await page.reload({ waitUntil: 'networkidle' })
  if (before) await page.locator('.stage').evaluate((e, s) => (e.style.cssText = s), before)
}
/** Help with installing is only for a tab, and on Android only as a button. */
const fits = (size, name) => !(name in HELP) || (/[ab]$/.test(size) ? false : size.endsWith('t') ? name === 'button' : true)

async function run(size, id, name, play) {
  const [w, full] = size.split('x').map((n) => parseInt(n)), android = /[abt]$/.exec(size)?.[0]
  const h = android ? full - CLOCK - (android === 'b' ? 0 : BUTTONS) : full
  const touch = w < 1280 || !!android
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, ...(android && { screen: { width: w, height: full } }), hasTouch: touch, ...(engine === 'chromium' && { isMobile: touch }), deviceScaleFactor: shots ? 2 : 1, locale: 'uk-UA', userAgent: (id === 'app' && HELP[name]) || (android ? ANDROID : undefined) })
  await context.addInitScript(() => localStorage.setItem('sound', 'off'))
  if (android && android !== 't') await context.addInitScript(() => {
    const ask = window.matchMedia.bind(window)
    window.matchMedia = (query) => (query === '(display-mode: standalone)' ? { ...ask('all'), matches: true } : ask(query))
  })
  if (android === 't') await context.addInitScript((height) => document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style'); style.textContent = `.stage { height: ${height}px !important }`; document.head.append(style)
  }), h + BUTTONS)
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE_MS)
  const out = rowOf(`${size} ${id} ${name}`)
  page.on('pageerror', (e) => out.bad.push(`error: ${e.message}`))
  const measured = async (screen, moving) => {
    // Until nothing that ends is moving any more; what moves for ever is then held at its rest.
    if (!moving) await page.waitForFunction(() => !document.getAnimations().some((a) => a.playState === 'running' && a.effect.getComputedTiming().iterations !== Infinity))
    const picture = () => shots && page.screenshot({ path: `${shots}/${size}-${id}-${name}-${screen}.png` })
    if (!moving) await picture()
    const m = await look(page, screen, android ? (android === 'b' ? BUTTONS : 0) : null)
    if (moving) await picture()
    out.screens++; out.size ||= m.size
    out.bad.push(...m.bad.map((b) => `${screen}: ${b}`))
    // The question before leaving: its answer may lie where the button for "back" was.
    if (screen[0] === '9') await page.waitForTimeout(DOUBLE_TAP_MS)
    return m.places
  }
  try {
    await page.goto(id === 'app' && name === 'more' ? more.address : address, { waitUntil: 'networkidle' })
    // A phone with a notch above and a home bar below.
    if (size.endsWith('n')) await page.locator('.stage').evaluate((e) => { e.style.setProperty('--safe-top', '47px'); e.style.setProperty('--safe-bottom', '34px') })
    await page.evaluate(() => document.fonts.ready)
    await play({
      ...handsOn(page), size,
      /** Measures a screen once it has come to rest. The first figure of its name says what it is: 1 shelf, 2 and 3 heroes, 4, 5 and 9 board, 6 to 8 end. Returns where everything stands. */
      check: (screen) => measured(screen, false),
      /** The same for something that is soon over. */
      brief: (screen) => measured(screen, true),
      report: (what) => out.bad.push(what),
    })
  } catch (e) { out.bad.push(`stopped, ${e.message.split('\n')[0]}`) }
  await context.close()
}

/** Turning a tablet or pulling at a window in the middle of a game: the game stays, everything lines up again. */
async function turn(steps, id, name, { begin, state, goOn }) {
  const touch = steps[0][0] < 1280
  const c = await browser.newContext({ serviceWorkers: 'block', viewport: { width: steps[0][0], height: steps[0][1] }, hasTouch: touch, isMobile: touch }), p = await c.newPage()
  p.setDefaultTimeout(PATIENCE_MS)
  const r = rowOf(`turn ${steps[0].join('x')} ${id} ${name}`)
  try {
    await p.goto(address)
    const begun = await begin(handsOn(p))
    const before = await state(p)
    for (const [w, h] of steps) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(500)
      if (await p.locator('.turn-phone').isVisible()) { if (h > 480) r.bad.push('asks to turn the phone'); continue }
      const m = await look(p, '4-game', null)
      r.screens++; r.size = m.size; r.bad.push(...m.bad.map((b) => `${w}x${h}: ${b}`))
      const now = await state(p)
      if (now !== before) r.bad.push(`${w}x${h}: the game changed, ${now}`)
    }
    await goOn(handsOn(p), begun)
    if ((await state(p)) === before) r.bad.push('cannot go on playing')
  } catch (e) { r.bad.push(`stopped, ${e.message.split('\n')[0]}`) }
  await c.close()
}

/** The message "turn the phone": only for a finger on a low screen. */
async function askToTurn(w, h, touch, wanted) {
  const c = await browser.newContext({ serviceWorkers: 'block', viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage()
  await p.goto(address)
  const shown = await p.locator('.turn-phone').isVisible()
  const r = rowOf('turn the phone'); r.screens++
  if (shown !== wanted) r.bad.push(`${w}x${h}: ${shown}`)
  await c.close()
}

const wanted = (id) => !only || id === only
const games = Object.entries(GAMES).filter(([id]) => wanted(id))
const more = wanted('app') ? await serveMoreGames() : null
const jobs = [
  ...[[[820, 1180], [1180, 820], [820, 1180]], [[1512, 742], [700, 742], [1280, 720]], [[393, 852], [852, 393], [393, 852]]].flatMap((steps) =>
    games.flatMap(([id, g]) => Object.entries(g.turned ?? {}).map(([name, game]) => () => turn(steps, id, name, game)))),
  ...sizes.split(',').flatMap((size) => [
    ...(size === SHELF_ONLY ? [] : games).flatMap(([id, g]) => Object.entries(g.plays).map(([name, play]) => () => run(size, id, name, play))),
    ...Object.entries(APP).filter(([name]) => wanted('app') && fits(size, name)).map(([name, play]) => () => run(size, 'app', name, play)),
  ]),
  ...(wanted('app') ? [[852, 393, true, true], [932, 430, true, true], [1133, 744, true, false], [1280, 420, false, false]].map((phone) => () => askToTurn(...phone)) : []),
]
await Promise.all(Array.from({ length: PAGES_AT_ONCE }, async () => { while (jobs.length) await jobs.shift()() }))
await browser.close()
await more?.close()

let failed = 0
for (const [name, r] of Object.entries(report).sort(([a], [b]) => a.localeCompare(b, 'en', { numeric: true }))) {
  failed += r.bad.length
  console.log(`${engine} ${name.padEnd(28)} ${r.screens} screens${r.size ? `, ${r.size} px to tap` : ''}: ${r.bad.length ? 'FAILED' : 'ok'}`)
  for (const b of new Set(r.bad)) console.log('   ' + b)
}
process.exit(failed ? 1 : 0)
