// Plays through what can happen to an installed app: no internet, a new version, a broken download,
// refused storage, no service worker, trouble with sound.
// Every game brings scenarios of its own in src/games/<game>/check.mjs.
// node tools/check-app.mjs [chromium|webkit] [folder with the build] [app, a game, or any part of the names of scenarios]
// CHROME=<browser> uses that Chromium. OLD=<folder with an older build> also updates that one to this.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { availableParallelism, tmpdir } from 'node:os'
import { extname, join, resolve } from 'node:path'
import { chromium, webkit } from 'playwright'
import { build } from 'vite'
import { player } from '../src/games/tic-tac-toe/check.mjs'
import { buildMoreGames } from './more-games.mjs'

const [, , engine = 'chromium', first = 'dist', only = ''] = process.argv
/** "2/3" is the second third of the scenarios. GitHub runs the parts next to each other. */
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number)
const GAMES = 'src/games'
const FOLDERS = readdirSync(GAMES, { withFileTypes: true }).filter((f) => f.isDirectory()).map((f) => f.name)
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const POLICY = /Content-Security-Policy "(.+)"/.exec(readFileSync('server/Caddyfile', 'utf8'))[1]

const launch = { chromium: { executablePath: process.env.CHROME }, webkit: {} }[engine]
const type = { chromium, webkit }[engine]
/** More would make a small computer, like the one of GitHub, so slow that good code fails. */
const AT_ONCE = Math.max(1, availableParallelism() >> 1)
const PATIENCE_MS = 20_000
const browser = await type.launch(launch)

// The next version: the same app with another title on the shelf.
const nextVersion = mkdtempSync(join(tmpdir(), 'app-'))
await build({
  logLevel: 'error',
  build: { outDir: nextVersion, emptyOutDir: true },
  plugins: [{ name: 'next-version', enforce: 'pre', transform: (code, id) => (id.endsWith('src/texts.ts') ? code.replace("appName: 'Граймо!'", "appName: 'Граймо! 2'") : null) }],
})

const moreGames = await buildMoreGames()

/** A web server that can go away, change to the next version, break off or answer slowly. */
async function site() {
  const state = { folder: first, down: false, slow: Promise.resolve(), wait: () => {}, change: (path, body) => body, asked: [] }
  const server = createServer(async (request, response) => {
    if (state.down) return request.socket.destroy()
    const path = new URL(request.url, 'http://x').pathname
    state.asked.push(path)
    // What was asked for before a change is still answered from the old folder.
    const { folder } = state
    if (path === '/' || path.startsWith('/assets/')) await state.slow
    await state.wait(path)
    const file = [folder, state.keeps]
      .filter(Boolean)
      .map((from) => join(from, path === '/' ? 'index.html' : path))
      .find((name) => statSync(name, { throwIfNoEntry: false })?.isFile())
    if (!file) return response.writeHead(404).end()
    // Nothing is cached by the browser itself, or it would hide what the service worker has lost.
    const headers = { 'Content-Type': TYPES[extname(file)] ?? 'text/plain', 'Content-Security-Policy': POLICY, 'Cache-Control': 'no-store' }
    const body = readFileSync(file)
    const sent = state.change(path, body)
    response.writeHead(200, { ...headers, 'Content-Length': Buffer.byteLength(sent ?? body) })
    if (sent === null) return response.write(body.subarray(0, body.length >> 1), () => setTimeout(() => request.socket.destroy(), 20))
    response.end(sent)
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { state, address: `http://localhost:${server.address().port}/`, close: () => server.closeAllConnections() ?? server.close() }
}

/** Boards do not answer for the first 400 ms: a tap was meant for the button before them. */
const BOARD_ARRIVES_MS = 450

const check = (ok, what) => {
  if (!ok) throw new Error(what)
}

/** The open ones of every scenario, by the address of its server. */
const contexts = {}

/** A phone with its own storage. Everything that goes wrong in a page is collected in `errors`. */
async function phone(address, prepare) {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, locale: 'uk-UA' })
  ;(contexts[address] ??= []).push(context)
  if (prepare) await context.addInitScript(prepare)
  const errors = []
  const open = async (waitUntil = 'load') => {
    const page = await context.newPage()
    page.setDefaultTimeout(PATIENCE_MS)
    page.on('pageerror', (e) => errors.push([e.message, e.stack].join(' ')))
    page.on('console', (m) => /Content.Security.Policy|Refused to/i.test(m.text()) && errors.push(m.text()))
    await page.goto(address, { waitUntil })
    await page.locator('h1').waitFor()
    return page
  }
  return { context, errors, open }
}

const title = (page) => page.locator('h1').innerText()
const button = (page, name) => page.getByRole('button', { name, exact: true }).first()
const caches = (page) => page.evaluate(async () => Promise.all((await window.caches.keys()).map(async (name) => ({ name, files: (await (await window.caches.open(name)).keys()).length }))))
/** The download has failed and nothing of it stays. Only the names are read: opening a storage that is just being deleted creates it again. */
const refused = (page, count, what) =>
  until(what, () =>
    page.evaluate(async (count) => !(await navigator.serviceWorker.getRegistration())?.installing && (await window.caches.keys()).length === count, count),
  )
const loseStorage = (page) =>
  page.evaluate(async () => {
    for (const name of await window.caches.keys()) await window.caches.delete(name)
  })
const until = async (what, test) => {
  for (const started = Date.now(); Date.now() - started < PATIENCE_MS; ) {
    if (await test()) return
    await new Promise((r) => setTimeout(r, 100))
  }
  throw new Error(`waited in vain: ${what}`)
}
/** How many files a complete version has, by the name of its storage. */
const COMPLETE = Object.fromEntries([first, nextVersion, moreGames, process.env.OLD].filter(Boolean).map((folder) => {
  const worker = readFileSync(join(folder, 'sw.js'), 'utf8')
  return [/const CACHE = ['"](.+?)['"]/.exec(worker)[1], JSON.parse(/const FILES = (\[\[.*\]\])/.exec(worker)[1]).length]
}))
const stored = (page, count = 1) =>
  until(`${count} complete version(s) stored`, async () => {
    // Counted by name first: opening a storage that is just being deleted creates it again.
    if ((await page.evaluate(() => window.caches.keys())).length !== count) return false
    const all = await caches(page)
    return all.length === count && all.every((c) => c.files === COMPLETE[c.name]) && page.evaluate(() => !!navigator.serviceWorker.controller)
  })
/** The storage of the build in this folder is complete. */
const holds = (page, folder) => {
  const files = readdirSync(join(folder, 'assets')).map((name) => `/assets/${name}`)
  return until('the new version in the storage', () =>
    page.evaluate(async (wanted) => {
      for (const name of await window.caches.keys()) {
        const there = (await (await window.caches.open(name)).keys()).map((r) => new URL(r.url).pathname)
        if (['/', ...wanted].every((f) => there.includes(f))) return true
      }
      return false
    }, files),
  )
}
const workerStates = (page) =>
  page.evaluate(async () => {
    const { installing, waiting, active } = await navigator.serviceWorker.getRegistration()
    return [installing, waiting, active].map((worker) => worker?.state)
  })
/** The new version is complete. It may still wait for the old service worker. */
const installed = (page) => until('the end of the installation', async () => !(await workerStates(page)).includes('installing'))
const settled = (page) =>
  until('the new service worker', async () => {
    // Only the states count: a busy WebKit goes on calling a worker "waiting" that has long taken over.
    // It may also finish "activating" only at the next start, and that start works.
    const states = await workerStates(page)
    return !states.includes('installing') && !states.includes('installed') && states.some((state) => state === 'activating' || state === 'activated')
  })
/** Lets the server answer slowly until the returned function is called. */
const slowDown = (state) => {
  let release
  state.slow = new Promise((done) => (release = done))
  return release
}
const offlineStart = async ({ state, open, page }, wanted) => {
  state.down = true
  await page.close()
  const next = await open().catch(() => check(false, 'no start without internet'))
  check((await title(next)) === wanted, `the start without internet shows ${await title(next)}`)
  await picturesAreThere(next)
  return next
}
/** What happens by itself every hour and whenever the phone is online again. */
const lookForUpdate = (page) => page.evaluate(() => window.dispatchEvent(new Event('online')))
const leaveAndReturn = (page) =>
  page.evaluate(() => {
    for (const hidden of [true, false]) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
const picturesAreThere = async (page) => {
  await page.waitForFunction(() => [...document.images].every((i) => i.complete))
  const missing = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src))
  check(!missing.length, `pictures missing: ${missing}`)
}
/** The buttons slide in from below. In the last frame of that WebKit takes them to be still below the screen: a tap goes past them. */
const buttonsArrived = (page) =>
  page.waitForFunction(() => {
    const controls = document.querySelector('.o-controls[data-shown]')
    return controls && !controls.getAnimations().length && controls.getBoundingClientRect().bottom <= innerHeight + 1
  })
/**
 * A new board does not answer at once, and in the last frame of its way WebKit lets a tap go past it.
 * That holds for the board itself and for everything it lies on: the table moves for longer than the board.
 */
const boardArrived = async (page) => {
  await page.waitForTimeout(BOARD_ARRIVES_MS)
  await page.waitForFunction(() => {
    const board = document.querySelector('[data-board]')
    return board && document.getAnimations().every((a) => a.playState !== 'running' || !a.effect.target.contains(board))
  })
}
/** On the way back to the shelf the camera still moves, and in WebKit a tap may slip off the toy. */
const shelfArrived = (page) => page.waitForFunction(() => document.querySelector('[data-view=shop]') && !document.querySelector('.o-wall').getAnimations().length)
/** Opens a game from the shelf, up to the choice of heroes. */
const enter = async (page, name) => {
  await shelfArrived(page)
  await button(page, name).click()
  await buttonsArrived(page)
  await picturesAreThere(page)
}

/**
 * Fingers with a clock of their own, so that a slow computer changes nothing. Each step is [type, finger, x, y, ms, width],
 * the place as a part of the element; `click` follows a finger. Two phases of one story have to go on with the same clock.
 */
const fingers = (page, selector, ...steps) =>
  page.evaluate(
    async ([selector, steps]) => {
      // There is no real finger that could be captured.
      Element.prototype.setPointerCapture = () => {}
      window.fingersFrom ??= performance.now() + 5000
      for (const [type, pointerId, x, y, ms, width = 20] of steps) {
        const el = document.querySelector(selector), box = el.getBoundingClientRect()
        const init = { bubbles: true, cancelable: true, pointerId, pointerType: 'touch', button: type === 'pointermove' ? -1 : 0, detail: type === 'click' ? 1 : 0, clientX: box.left + x * box.width, clientY: box.top + y * box.height, width, height: width }
        const event = type === 'click' ? new MouseEvent(type, init) : new PointerEvent(type, init)
        Object.defineProperty(event, 'timeStamp', { value: window.fingersFrom + ms })
        el.dispatchEvent(event)
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
      }
    },
    [selector, steps],
  )

/** For `phone`: every note that is played counts in `window.notes`. */
const countNotes = () => {
  window.notes = 0
  const real = BaseAudioContext.prototype.createOscillator
  BaseAudioContext.prototype.createOscillator = function () {
    window.notes++
    return real.call(this)
  }
}

/** What the scenarios in src/games/<game>/check.mjs work with. */
const kit = { engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, boardArrived, fingers, countNotes, BOARD_ARRIVES_MS }
const { openGame, tap, marks, playForTwo, playWithRobot } = player(kit)

/** Up to the question whether a started game may end. */
const leaveQuestion = async (page) => {
  await openGame(page)
  await tap(page, [0])
  await button(page, 'До ігор').click()
  await page.getByRole('alertdialog').waitFor()
}

/** Every game in the middle of a round, as measure-layout.mjs begins it. */
const TURNED = []
for (const id of FOLDERS) if (existsSync(join(GAMES, id, 'layout.mjs'))) for (const [name, turned] of Object.entries((await import(resolve(GAMES, id, 'layout.mjs'))).default.turned ?? {})) TURNED.push([id, name, turned])

const APP = {
  async 'first visit, then offline: both modes and a new start'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await stored(page)
    state.down = true
    await playForTwo(page)
    await button(page, 'До ігор').click()
    await playWithRobot(page)
    await page.close()
    const again = await open()
    await picturesAreThere(again)
    check(await again.evaluate(() => document.fonts.ready.then(() => document.fonts.check('700 20px "Rubik Variable"', 'Гра'))), 'the font is missing')
    await playForTwo(again)
    return errors
  },

  async 'a new version arrives during a game'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await stored(page)
    await openGame(page)
    await tap(page, [0, 3, 1])
    state.folder = nextVersion
    await lookForUpdate(page)
    await stored(page, 2)
    await settled(page)
    await leaveAndReturn(page)
    await page.waitForTimeout(500)
    check((await marks(page)) === 'XX-O-----', `the game was disturbed: ${await marks(page)}`)
    // The old version has to find its pictures although nobody serves them any more.
    state.down = true
    const lost = await page.evaluate(async () => {
      const own = performance.getEntriesByType('resource').map((r) => r.name).filter((n) => n.includes('/assets/'))
      const answers = await Promise.all(own.map((n) => fetch(n).then((r) => r.ok, () => false)))
      return own.filter((_, i) => !answers[i])
    })
    check(!lost.length, `files of the running version are gone: ${lost}`)
    await tap(page, [4, 2])
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    await page.close()
    const next = await open()
    check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
    await playForTwo(next)
    await stored(next, 1)
    return errors
  },

  async 'an app that is never closed gets the new version'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await stored(page)
    await page.evaluate(() => navigator.serviceWorker.addEventListener('controllerchange', () => (window.handedOver = true)))
    state.folder = nextVersion
    // Coming back looks for a new version, the next time it is used.
    await leaveAndReturn(page)
    await stored(page, 2)
    check((await title(page)) === 'Граймо!', 'changed in front of the eyes')
    // A busy phone hands the page to the new version a moment after that is stored. The very next time counts then.
    await until('the page to be handed over', () => page.evaluate(() => window.handedOver))
    await leaveAndReturn(page)
    await until('the new version', async () => (await title(page).catch(() => '')) === 'Граймо! 2')
    await stored(page, 1)
    return errors
  },

  async 'the new version breaks off in the middle'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await stored(page)
    let broken = 0
    state.folder = nextVersion
    state.change = (path, body) => (path.endsWith('.js') && path.startsWith('/assets/') ? (broken++, null) : body)
    await lookForUpdate(page)
    await until('the broken download', () => broken > 0)
    await refused(page, 1, 'the half version is thrown away')
    const old = await offlineStart({ state, open, page }, 'Граймо!')
    await playForTwo(old)
    await button(old, 'До ігор').click()

    // Something on the way changes the page: also refused.
    state.down = false
    state.change = (path, body) => (path === '/' ? body.toString().replace('</body>', '<i>ad</i></body>') : body)
    const before = state.asked.length
    await lookForUpdate(old)
    await until('the changed page', () => state.asked.slice(before).includes('/'))
    await refused(old, 1, 'the changed page is refused')

    state.change = (path, body) => body
    await lookForUpdate(old)
    await stored(old, 2)
    await old.close()
    check((await title(await open())) === 'Граймо! 2', 'the repaired version did not arrive')
    return errors
  },

  async 'the app is opened again while a new version is downloading'({ state, address }) {
    const { open, errors } = await phone(address)
    let page = await open()
    await stored(page)
    state.folder = nextVersion
    const release = slowDown(state)
    const before = state.asked.length
    await lookForUpdate(page)
    await until('the start of the download', () => state.asked.length > before + 1)
    // The files on their way may take all connections WebKit has. Then the manifest has to wait, and "load" with it, but the app is there.
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.close()
    page = await open('domcontentloaded')
    await page.waitForTimeout(500)
    release()
    await holds(page, nextVersion)
    await settled(page)
    await playForTwo(await offlineStart({ state, open, page }, 'Граймо! 2'))
    return errors
  },

  async 'stored files disappear: they come back, also with two windows'({ state, address }) {
    const { open, errors } = await phone(address)
    let page = await open()
    await stored(page)
    await loseStorage(page)
    const other = await open()
    await stored(other)
    await other.close()
    page = await offlineStart({ state, open, page }, 'Граймо!')

    // Only one picture is gone, and the first repair breaks off.
    state.down = false
    await page.evaluate(async () => {
      const cache = await window.caches.open((await window.caches.keys())[0])
      await cache.delete((await cache.keys()).find((r) => r.url.includes('table')))
    })
    let broken = 0
    state.change = (path, body) => (path.includes('table') ? (broken++, null) : body)
    await page.reload()
    await until('the broken repair', () => broken > 1)
    await page.waitForTimeout(300)
    check((await caches(page))[0]?.files > 30, 'a broken repair threw away what was left')
    // The page asked for the broken picture too, and WebKit calls that an error.
    errors.length = 0
    state.change = (path, body) => body
    const files = (await caches(page))[0].files
    await page.reload()
    await until('the last picture', async () => (await caches(page))[0].files === files + 1)
    await (await offlineStart({ state, open, page }, 'Граймо!')).close()
    return errors
  },

  async 'a new version arrives during a repair'({ state, address }) {
    const { open, errors } = await phone(address)
    let page = await open()
    await stored(page)
    await loseStorage(page)
    const release = slowDown(state)
    const before = state.asked.length
    // A start would send the same message, but its page could not load from this slow server.
    await page.evaluate(() => navigator.serviceWorker.controller.postMessage(document.querySelector('script[type=module]').src))
    await until('the repair', () => state.asked.slice(before).includes('/'))
    // With the old files still there the repair comes to its end, and tidies up while the new version is being stored.
    state.keeps = first
    state.folder = nextVersion
    await lookForUpdate(page)
    await page.waitForTimeout(500)
    release()
    await holds(page, nextVersion)
    // The repair keeps the old service worker busy, and Chromium may then let the new one wait until the app is closed.
    await installed(page)
    await playForTwo(await offlineStart({ state, open, page }, 'Граймо! 2'))
    return errors
  },

  async 'storage is refused or full'({ state, address }) {
    const { open, errors } = await phone(address, () => {
      const refuse = () => {
        throw new DOMException('no', 'SecurityError')
      }
      Object.defineProperty(window, 'localStorage', { get: refuse })
    })
    state.change = (path, body) => (path === '/sw.js' ? `Cache.prototype.put = async () => { throw new DOMException('full', 'QuotaExceededError') }\n${body}` : body)
    const page = await open()
    await button(page, 'Вимкнути звук').click()
    await button(page, 'Увімкнути звук').click()
    await playForTwo(page)
    await button(page, 'До ігор').click()
    await until('sw.js', () => state.asked.includes('/sw.js'))
    await page.waitForTimeout(500)
    await refused(page, 0, 'the empty version is thrown away')
    await page.reload()
    await playWithRobot(page)
    return errors
  },

  async 'private mode without a service worker'({ address }) {
    const { open, errors } = await phone(address, () => {
      Object.defineProperty(Navigator.prototype, 'serviceWorker', { get: () => undefined })
    })
    await playForTwo(await open())
    const refused = await phone(address, () => {
      ServiceWorkerContainer.prototype.register = () => Promise.reject(new DOMException('no', 'SecurityError'))
    })
    await playWithRobot(await refused.open())
    return [...errors, ...refused.errors]
  },

  async 'the service worker is switched off for everybody, and on again'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await stored(page)
    state.folder = nextVersion
    const off = readFileSync(join(nextVersion, 'sw-off.js'), 'utf8')
    state.change = (path, body) => (path === '/sw.js' ? off : body)
    await lookForUpdate(page)
    await until('empty storage', async () => (await caches(page)).length === 0)
    await page.close()
    const next = await open()
    check((await title(next)) === 'Граймо! 2', 'the next start does not come from the server')
    await next.evaluate(async () => {
      await navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
      while (await navigator.serviceWorker.getRegistration()) await new Promise((r) => setTimeout(r, 50))
    })
    await next.close()
    state.change = (path, body) => body
    await stored(await open())
    return errors
  },

  async 'sound fails, or the phone has been away'({ address }) {
    const { open, errors } = await phone(address, () => {
      const Real = window.AudioContext
      window.made = 0
      window.notes = 0
      window.AudioContext = class extends Real {
        constructor() {
          super()
          window.made++
        }
        createOscillator() {
          window.notes++
          return super.createOscillator()
        }
      }
    })
    const page = await open()
    check((await page.evaluate(() => made)) === 0, 'sound before the first touch')
    await openGame(page)
    await until('sound', () => page.evaluate(() => notes > 0))
    await leaveAndReturn(page)
    const before = await page.evaluate(() => notes)
    await tap(page, [0])
    await until('sound after coming back', () => page.evaluate((n) => made === 2 && notes > n, before))
    await page.close()

    for (const [name, broken] of Object.entries({
      'no sound at all': () => (window.AudioContext = undefined),
      'cannot be made': () => (window.AudioContext = class { constructor() { throw new DOMException('no', 'NotSupportedError') } }),
      'never starts': () => (window.AudioContext = class { state = 'suspended'; currentTime = 0; resume = () => new Promise(() => {}); close = () => Promise.reject(new Error('no')) }),
      'refuses to start': () => (window.AudioContext = class { state = 'interrupted'; currentTime = 0; resume = () => Promise.reject(new Error('no')); close = () => Promise.resolve() }),
    })) {
      const other = await phone(address, broken)
      await playForTwo(await other.open())
      errors.push(...other.errors.map((e) => `${name}: ${e}`))
      await other.context.close()
    }
    return errors
  },

  async 'questions: asked until the end screen, nothing behind them within reach'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    const question = page.getByRole('alertdialog')
    const stays = async (card) => {
      for (let i = 0; i < 6; i++) {
        // Safari reaches buttons only with the option key.
        await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
        check(await page.evaluate((c) => document.activeElement === document.body || !!document.activeElement.closest(c), card), `the keyboard leaves ${card}`)
      }
      check(await page.evaluate(() => [...document.querySelectorAll('.kit button:not(.o-leave *)')].every((b) => b.closest('[inert]'))), `a button behind ${card} can be reached`)
    }
    await page.evaluate(() => window.dispatchEvent(new Event('beforeinstallprompt')))
    await button(page, 'Установи гру').click()
    await stays('.o-install')
    await page.keyboard.press('Escape')

    await openGame(page)
    await tap(page, [0, 3, 1, 4])
    await button(page, 'До ігор').click()
    await question.waitFor()
    await stays('.o-leave')
    await button(page, 'Граємо далі').click()
    // In one go: there is little time between the last mark and the end screen.
    await button(page, 'До ігор').evaluate((home) => {
      document.querySelector('[data-cell="2"]').click()
      home.click()
    })
    await question.waitFor()
    await page.waitForTimeout(1600)
    check(!(await page.locator('[data-view=party]').count()), 'the end screen came behind the question')
    await button(page, 'Граємо далі').click()
    await button(page, 'Ще раз').waitFor()
    await button(page, 'До ігор').click()
    await page.locator('[data-view=shop]').waitFor()
    return errors
  },

  async '"back" closes the question, and the next one asks again'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    const question = page.getByRole('alertdialog')
    await openGame(page)
    await tap(page, [0])
    for (let i = 0; i < 3; i++) {
      await page.goBack()
      await question.waitFor()
      await page.goBack()
      await question.waitFor({ state: 'detached' })
      check((await marks(page)) === 'X--------', `the game changed: ${await marks(page)}`)
    }
    await tap(page, [3])
    // Leaving and a reload leave nothing behind that "back" would have to go through.
    await page.goBack()
    await page.locator('.o-leave-go').click()
    await until('the history of the shelf', () => page.evaluate(() => !history.state))
    await openGame(page)
    await page.reload()
    await page.locator('h1').waitFor()
    await until('the history after a reload', () => page.evaluate(() => !history.state))
    check(await page.locator('[data-view=shop]').count(), 'a reload does not lead to the shelf')
    return errors
  },

  async 'robots and clocks wait under "turn the phone"'({ address }) {
    const { open, errors } = await phone(address)
    /** Each makes the move after which the robot, or the board by itself, goes on. */
    const moves = {
      'Хрестики-нулики': ['[data-cell="0"]'],
      'Знайди пару': ['[data-card="0"]', '[data-card="1"]'],
      'Перчинка': ['.c-cell'],
      'Солодкі квадратики': ['[data-line-no="0"]'],
    }
    await Promise.all(Object.entries(moves).map(async ([name, taps]) => {
      const page = await open()
      await enter(page, name)
      await button(page, 'З роботом').click()
      await button(page, 'Легко').click()
      await boardArrived(page)
      await page.waitForTimeout(300)
      // In one go. Behind the question everything waits, so nothing depends on how soon the phone is turned.
      await page.evaluate(async (taps) => {
        for (const selector of taps) {
          document.querySelector(selector).click()
          await new Promise(requestAnimationFrame)
        }
        document.querySelector('.o-knob').click()
      }, taps)
      await page.getByRole('alertdialog').waitFor()
      // The page hears of it a moment after the style sheet, on a busy computer much later: at the same time as this listener.
      await page.evaluate(() => {
        const lying = matchMedia('(orientation: landscape) and (max-height: 480px) and (pointer: coarse)')
        window.lies = new Promise((heard) => lying.addEventListener('change', heard, { once: true })).then(() => {})
      })
      await page.setViewportSize({ width: 852, height: 393 })
      await page.locator('.turn-phone').waitFor()
      await page.evaluate(() => window.lies)
      await page.evaluate(() => document.querySelector('.o-leave-stay').click())
      await page.waitForTimeout(400)
      const now = () => page.locator('[data-board]').evaluate((b) => [b, ...b.querySelectorAll('*')].map((e) => Object.entries(e.dataset).join()).join())
      const before = await now()
      await page.waitForTimeout(3000)
      const after = await now()
      check(after === before, `${name} plays on: ${before} | ${after}`)
      await page.setViewportSize({ width: 393, height: 852 })
      await until(`${name} goes on`, async () => (await now()) !== before)
    }))
    return errors
  },

  async 'a phone that refuses sound when the finger comes down still plays it when it is lifted'({ address }) {
    const { open, errors } = await phone(address, () => {
      window.notes = 0
      window.AudioContext = class {
        state = 'suspended'
        started = 0
        waiting = []
        get currentTime() { return this.state === 'running' ? (performance.now() - this.started) / 1000 : 0 }
        resume() {
          if (window.event?.type === 'pointerdown' || !window.event) return this.state === 'running' ? Promise.resolve() : new Promise((r) => this.waiting.push(r))
          if (this.state !== 'running') Object.assign(this, { state: 'running', started: performance.now() })
          for (const done of this.waiting.splice(0)) done()
          return Promise.resolve()
        }
        close() { this.state = 'closed'; return Promise.resolve() }
        createOscillator() { window.notes++; throw new Error('counted') }
      }
    })
    const page = await open()
    await openGame(page)
    for (const [cell, held] of [[0, 0], [1, 0], [2, 1300]]) {
      await leaveAndReturn(page)
      const before = await page.evaluate(() => window.notes)
      const { x, y, width, height } = await page.locator(`[data-cell="${cell}"]`).boundingBox()
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      await page.waitForTimeout(held)
      check((await page.evaluate(() => window.notes)) === before, 'this phone refuses nothing')
      await page.mouse.up()
      await until(`a sound after ${held} ms`, async () => (await page.evaluate(() => window.notes)) > before)
      await page.waitForTimeout(600)
    }
    return errors
  },

  async 'help with installing: closing is remembered, back closes it'({ address }) {
    const offer = (page) => page.evaluate(() => window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt: async () => void (window.asked = true) })))
    const { open, errors } = await phone(address)
    const page = await open()
    check(!(await button(page, 'Установи гру').count()), 'help although the browser cannot install')
    await offer(page)
    await button(page, 'Установи гру').click()
    await page.goBack()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    await openGame(page)
    check(!(await button(page, 'Установи гру').count()), 'help in the middle of a game')
    await button(page, 'До ігор').click()
    await button(page, 'Установи гру').click()
    await button(page, 'Установити').click()
    check(await page.evaluate(() => window.asked), 'the system was not asked')
    check(!(await button(page, 'Установи гру').count()), 'help after the question')
    await offer(page)
    await button(page, 'Установи гру').click()
    await button(page, 'Більше не показувати').click()
    await page.reload()
    await offer(page)
    await page.waitForTimeout(200)
    check(!(await button(page, 'Установи гру').count()), 'closing was forgotten')
    return errors
  },

  async 'every game opens offline, although none was opened before'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await stored(page)
    const next = await offlineStart({ state, open, page }, 'Граймо!')
    const games = await next.$$eval('button[data-toy]', (l) => l.map((b) => b.querySelector('strong').innerText))
    check(games.length === FOLDERS.filter((id) => readFileSync(join(GAMES, id, 'entry.ts'), 'utf8').includes('load:')).length, `only ${games} on the shelf`)
    for (const name of games) {
      await enter(next, name)
      await button(next, 'Назад').click()
    }
    return errors
  },

  async 'a game that is still on its way opens as soon as it is there'({ state, address }) {
    const { open, errors } = await phone(address)
    let release
    const late = new Promise((done) => (release = done))
    state.wait = (path) => /assets\/game-/.test(path) && late
    const page = await open()
    await page.locator('[data-toy=tic-tac-toe]').click()
    await page.locator('[data-toy=pairs]').click()
    check(await page.locator('[data-toy=pairs][data-coming]').count(), 'nothing shows that the game is coming')
    check(await page.locator('[data-view=shop]').count(), 'the screen changed before the game was there')
    release()
    await page.locator('[data-view=counter][data-game=pairs]').waitFor()
    return errors
  },

  async 'a game that is no longer wanted does not look as if it were still coming'({ state, address }) {
    const { open, errors } = await phone(address)
    let release
    const late = new Promise((done) => (release = done))
    state.wait = (path) => /assets\/game-/.test(path) && late
    const page = await open()
    await page.evaluate(() => window.dispatchEvent(Object.assign(new Event('beforeinstallprompt'), { prompt: async () => {} })))
    await page.locator('[data-toy=pairs]').click()
    await page.locator('[data-toy=pairs][data-coming]').waitFor()
    await button(page, 'Установи гру').click()
    await page.getByRole('dialog').waitFor()
    await page.goBack()
    await page.getByRole('dialog').waitFor({ state: 'detached' })
    release()
    await page.waitForTimeout(1000)
    check(await page.locator('[data-view=shop]').count(), 'the game opened all the same')
    check(!(await page.locator('[data-coming]').count()), 'the toy still looks as if its game were coming')
    return errors
  },

  async 'the score stays in sight from round to round'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await playForTwo(page)
    await page.waitForTimeout(1000)
    const seen = await page.evaluate(async () => {
      const score = document.querySelector('.o-score'), top = () => score.getBoundingClientRect().top
      const from = top(), started = performance.now(), frames = []
      ;[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Ще раз').click()
      while (performance.now() - started < 900) {
        await new Promise(requestAnimationFrame)
        frames.push(score.isConnected && getComputedStyle(score).opacity === '1')
      }
      return { gone: frames.filter((there) => !there).length, moved: Math.abs(top() - from) }
    })
    check(!seen.gone, `the score is gone or fades in ${seen.gone} frames`)
    check(seen.moved > 50, 'the score has not gone back to its place over the board')
    return errors
  },

  async 'the keyboard keeps its toy when the shelves are arranged anew'({ state, address }) {
    // With two games the shelves change between these heights, however many there really are.
    state.folder = moreGames
    const { open, errors } = await phone(address, () => localStorage.setItem('ready', '2'))
    const page = await open()
    const rows = () => page.$$eval('.s-row', (l) => l.map((r) => r.querySelectorAll('.s-toy').length).join())
    await page.setViewportSize({ width: 360, height: 616 })
    await until('both toys on one shelf', async () => (await rows()) === '2,0')
    await page.locator('[data-toy=pairs]').focus()
    for (const height of [668, 616]) {
      const before = await rows()
      await page.setViewportSize({ width: 360, height })
      await until('other rows', async () => (await rows()) !== before)
      const on = await page.evaluate(() => document.activeElement.dataset.toy)
      check(on === 'pairs', `the focus is on ${on}`)
    }
    return errors
  },

  async 'twenty games: the shelves scroll, stay where they were, and follow the keyboard'({ state, address }) {
    state.folder = moreGames
    const { open, errors } = await phone(address, () => localStorage.setItem('ready', '20'))
    const page = await open()
    await page.setViewportSize({ width: 320, height: 568 })
    const scroller = page.locator('.s-scroller'), top = () => scroller.evaluate((e) => e.scrollTop)
    const end = page.locator('.s-room[data-at=end]')
    await page.locator('.s-room[data-scrolls]').waitFor()
    check((await scroller.evaluate((e) => getComputedStyle(e).touchAction)) === 'pan-y', 'a finger cannot scroll')
    for (let i = 0; i < 6 && !(await end.count()); i++) {
      const before = await top()
      await button(page, 'Далі вниз').click()
      await until('the shelves to move', async () => (await top()) > before)
      await page.waitForTimeout(700)
    }
    await button(page, 'Вгору').click()
    await until('the first shelf', async () => (await top()) === 0)

    // Safari reaches buttons only with the option key.
    const key = engine === 'webkit' ? 'Alt+Tab' : 'Tab'
    const seen = []
    for (let i = 0; i < 20; i++) {
      if (i) await page.keyboard.press(key)
      else await page.locator('.s-toy').first().focus()
      await page.waitForTimeout(60)
      const { name, whole } = await page.evaluate(() => {
        const e = document.activeElement, r = e.getBoundingClientRect(), s = document.querySelector('.s-scroller').getBoundingClientRect()
        return { name: e.closest('.s-toy')?.innerText, whole: r.top >= s.top - 1 && r.bottom <= s.bottom + 1 }
      })
      check(name && whole, `the focus is on ${name}, and that is not in sight`)
      seen.push(name)
    }
    check(new Set(seen).size === 20, `reached with the keyboard: ${seen}`)

    await scroller.evaluate((e) => e.scrollTo(0, 60))
    // Not a tap by Playwright: that would scroll the toy into the middle first.
    await page.locator('[data-toy=pairs]').evaluate((e) => e.click())
    await buttonsArrived(page)
    await button(page, 'Назад').click()
    await page.locator('[data-view=shop]').waitFor()
    await page.waitForTimeout(900)
    check(Math.abs((await top()) - 60) < 2, `the shelves have moved to ${await top()}`)
    return errors
  },

  async 'a game opened right after another one was left stays open'({ address }) {
    // A busy phone takes its time to go back.
    const { open, errors } = await phone(address, () => {
      const go = history.go
      history.go = (by) => setTimeout(() => go.call(history, by), 1200)
    })
    const page = await open()
    const view = () => page.locator('.kit').getAttribute('data-view')
    await enter(page, 'Хрестики-нулики')
    await button(page, 'Назад').click()
    await shelfArrived(page)
    await button(page, 'Знайди пару').click()
    await page.waitForTimeout(1500)
    check((await view()) === 'counter', 'the game has closed by itself')
    // The phone's own "back" still closes it, and only it.
    await page.goBack()
    await until('the shelf', async () => (await view()) === 'shop')
    await page.waitForTimeout(1500)
    check((await page.title()) !== '' && (await view()) === 'shop', 'the app was left')
    return errors
  },

  async 'two games left one after the other do not close the third'({ address }) {
    // The phone goes back only when it is told to.
    const { open, errors } = await phone(address, () => {
      const go = history.go
      const asked = []
      history.go = (by) => void asked.push(by)
      window.goBackNow = (all) => asked.splice(0, all ? asked.length : 1).forEach((by) => go.call(history, by))
    })
    const page = await open()
    for (const name of ['Хрестики-нулики', 'Знайди пару']) {
      await enter(page, name)
      await button(page, 'Назад').click()
      await shelfArrived(page)
    }
    await page.evaluate(() => window.goBackNow())
    await until('the way back', () => page.evaluate(() => !history.state))
    await enter(page, 'Хрестики-нулики')
    await page.evaluate(() => window.goBackNow(true))
    await page.waitForTimeout(1500)
    check((await page.locator('.kit').getAttribute('data-view')) === 'counter', 'the third game has closed by itself')
    return errors
  },

  async 'many games opened and left quickly: "back" still asks in the next one'({ address }) {
    // Older Safaris are the strictest: 100 new entries in 30 seconds.
    const { open, errors } = await phone(address, () => {
      const push = history.pushState
      let made = []
      history.pushState = function (...entry) {
        made = made.filter((at) => performance.now() - at < 30_000)
        if (made.length >= 100) throw new DOMException('too many', 'SecurityError')
        made.push(performance.now())
        return push.apply(this, entry)
      }
    })
    const page = await open()
    const longest = []
    for (let i = 0; i < 11; i++) {
      await shelfArrived(page)
      await page.locator('[data-toy=pairs]').click()
      await until('an entry in front of the game', () => page.evaluate(() => history.state > 0))
      longest.push(await page.evaluate(() => history.length))
      await button(page, 'Назад').click()
      await until('the way back', () => page.evaluate(() => !history.state))
    }
    check(Math.max(...longest) === longest[0], `the history grows: ${longest}`)
    await openGame(page)
    await page.locator('[data-cell="0"]').click()
    await until('the move', async () => (await marks(page)) === 'X--------')
    await page.goBack()
    await page.getByRole('alertdialog').waitFor()
    check((await marks(page)) === 'X--------', 'the game is lost')
    return errors
  },

  async 'the shelf in words'({ state, address }) {
    const all = []
    // As it is, and with only three games that can be played.
    for (const [folder, ready] of [[first, ''], [moreGames, '3']]) {
      state.folder = folder
      const { open, errors } = await phone(address, `localStorage.setItem('ready', '${ready}')`)
      const page = await open()
      const names = await page.$$eval('.s-toy', (l) => l.map((b) => b.innerText.trim()))
      for (const name of names) check((await page.getByRole('button', { name, exact: true }).count()) === 1, `no button says ${name}`)
      // One sign for all that are still to come, and none when there are none.
      const signs = names.length < FOLDERS.length ? 1 : 0
      check((await page.getByRole('img', { name: /^Скоро: / }).count()) === signs, `the games to come are not announced ${signs} times`)
      const spoken = await page.locator('.o-wall').ariaSnapshot()
      check(spoken.split('Скоро').length === signs + 1, `not said ${signs} times: ${spoken}`)
      all.push(...errors)
    }
    return all
  },

  ...Object.fromEntries(
    Object.entries({
      'a toy': { before: async () => {}, on: (page) => page.locator('[data-toy=pairs]') },
      'Назад': { before: (page) => enter(page, 'Знайди пару'), on: (page) => button(page, 'Назад') },
      'До ігор': { before: leaveQuestion, on: (page) => page.locator('.o-leave-go') },
      'Граємо далі': { before: leaveQuestion, on: (page) => page.locator('.o-leave-stay') },
      // On a low screen a level comes to lie where the button was.
      'З роботом': { size: { width: 360, height: 668 }, before: (page) => enter(page, 'Хрестики-нулики'), on: (page) => button(page, 'З роботом') },
    }).map(([name, { size, before, on }]) => [
      `a double tap on ${name} does what one tap does`,
      async ({ address }) => {
        // The page is loaded anew each time, and that would break off a service worker on its way.
        const { open, errors } = await phone(address, () => delete Navigator.prototype.serviceWorker)
        const page = await open()
        if (size) await page.setViewportSize(size)
        const after = async (...rhythm) => {
          await page.reload()
          await page.locator('h1').waitFor()
          await page.waitForLoadState('networkidle')
          await before(page)
          await page.waitForTimeout(600)
          const { x, y, width, height } = await on(page).boundingBox()
          const taps = [page.mouse.click(x + width / 2, y + height / 2)]
          for (const ms of rhythm) {
            await new Promise((r) => setTimeout(r, ms))
            taps.push(page.mouse.click(x + width / 2 + 5, y + height / 2 + 5))
          }
          await Promise.all(taps)
          await page.waitForTimeout(700)
          return page.evaluate(() => {
            const { view, game, mode } = document.querySelector('.kit').dataset
            const heroes = [...document.querySelectorAll('[data-owner]')].map((h) => h.dataset.owner + h.dataset.spot)
            return [view, game, mode, heroes, document.querySelectorAll('[role$=dialog]').length, document.querySelectorAll('[data-mark]').length].join(' ')
          })
        }
        const wanted = await after()
        const wrong = []
        for (const rhythm of [[20], [60], [100], [140], [180], [220], [260], [300], [340], [170, 170, 170, 170]]) {
          const got = await after(...rhythm)
          if (got !== wanted) wrong.push(`${rhythm} ms: ${got}`)
        }
        check(!wrong.length, `${wrong.length} of 10 did more. Wanted ${wanted}, got ${wrong.join('; ')}`)
        return errors
      },
    ]),
  ),

  async 'taps whose clock is wrong are held for a moment too, and not for ever'({ address }) {
    const all = []
    for (const wrong of [-60_000, 60_000]) {
      const { open, errors } = await phone(address, `{
        const { get } = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp')
        Object.defineProperty(Event.prototype, 'timeStamp', { get() { return get.call(this) + ${wrong} } })
      }`)
      const page = await open()
      await page.setViewportSize({ width: 360, height: 668 })
      await enter(page, 'Хрестики-нулики')
      await page.waitForTimeout(600)
      const view = () => page.locator('.kit').getAttribute('data-view')
      const tapOn = async (name) => {
        const { x, y, width, height } = await button(page, name).boundingBox()
        return () => page.mouse.click(x + width / 2, y + height / 2)
      }
      const robot = await tapOn('З роботом')
      await robot()
      await page.waitForTimeout(100)
      await robot()
      await page.waitForTimeout(500)
      check((await view()) === 'counter', `${wrong} ms: the second tap has started a game`)

      // The button of the cover lies where the one that starts the game was.
      await page.reload()
      await enter(page, 'Морський бій')
      const play = await tapOn('Грати')
      for (const started = Date.now(); !(await page.locator('.sb-hide').count()); await page.waitForTimeout(150)) {
        check(Date.now() - started < 8000, `${wrong} ms: no tap counts any more`)
        await play()
      }
      all.push(...errors)
    }
    return all
  },

  async 'a double tap on a page that is stuck does what one tap does'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await page.setViewportSize({ width: 360, height: 668 })
    // A game that is still on its way opens later, and then nothing is stuck at the second tap.
    await page.waitForLoadState('networkidle')
    // One of the heroes comes to lie where the toy was, and a tap there would change who plays.
    const heroes = () => page.$$eval('[data-owner]', (l) => l.map((h) => h.dataset.owner + h.dataset.spot).join())
    const { x, y, width, height } = await page.locator('[data-toy=pairs]').boundingBox()
    const tapThere = () => page.mouse.click(x + width / 2, y + height / 2)
    await page.evaluate(() => {
      window.late = []
      addEventListener('click', (e) => late.push(performance.now() - e.timeStamp), true)
      const stuck = new MutationObserver(() => {
        stuck.disconnect()
        for (const end = performance.now() + 1500; performance.now() < end; );
      })
      stuck.observe(document.querySelector('.kit'), { attributeFilter: ['data-view'] })
    })
    const before = await heroes()
    const first = tapThere()
    await new Promise((r) => setTimeout(r, 150))
    await Promise.all([first, tapThere()])
    const late = await page.evaluate(() => window.late)
    check(late.length === 2 && late[1] > 1000, `the second tap was not late: ${late}`)
    await buttonsArrived(page)
    await page.waitForTimeout(600)
    check((await heroes()) === before, `the second tap has changed the heroes: ${await heroes()}`)
    await tapThere()
    await until('a later tap to count', async () => (await heroes()) !== before)
    return errors
  },

  // Boards may answer to the pointer, before there is a click that could be held back.
  ...Object.fromEntries(
    TURNED.map(([game, name, { begin, state }]) => [
      `a double tap on Граємо далі leaves the board alone (${game}, ${name})`,
      async ({ address }) => {
        const { open, errors } = await phone(address)
        const page = await open()
        // A game may begin with a reload. In the middle of fetching sw.js WebKit would report that as an error.
        await stored(page)
        await begin({ page, button: (name) => button(page, name), open: (name) => enter(page, name), start: async (name) => (await button(page, name).click(), await boardArrived(page)) })
        await page.evaluate(() => {
          window.downs = []
          addEventListener('pointerdown', (e) => downs.push(e.timeStamp), true)
        })
        let quick = 0
        for (const size of [{ width: 320, height: 568 }, { width: 393, height: 852 }, { width: 820, height: 1180 }]) {
          await page.setViewportSize(size)
          // Not one series with the taps before.
          await page.waitForTimeout(700)
          for (const ms of [120, 280]) {
            const twice = async () => {
              await button(page, 'До ігор').click()
              const stay = button(page, 'Граємо далі')
              await stay.waitFor()
              await page.waitForTimeout(700)
              const { x, y, width, height } = await stay.boundingBox()
              const before = await state(page)
              const first = page.touchscreen.tap(x + width / 2, y + height / 2)
              await page.waitForTimeout(ms)
              await Promise.all([first, page.touchscreen.tap(x + width / 2, y + height / 2)])
              await page.waitForTimeout(700)
              check(!(await stay.count()), 'the question is still there')
              const now = await state(page)
              // On a busy computer the second tap may come so late that it is one of its own, and counts.
              const apart = await page.evaluate(() => downs.at(-1) - downs.at(-2))
              if (apart > 450) return false
              check(now === before, `${size.width}x${size.height}, ${Math.round(apart)} ms: ${now} instead of ${before}`)
              return true
            }
            for (let tries = 0, done = false; tries < 3 && !done; tries++) if ((done = await twice())) quick++
          }
        }
        check(quick >= 3, `only ${quick} of 6 double taps were quick enough to be one`)
        return errors
      },
    ]),
  ),

  async 'a quick tap at another place of the new screen counts'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    const middle = async (on) => {
      const { x, y, width, height } = await on.boundingBox()
      return [x + width / 2, y + height / 2]
    }
    await enter(page, 'Хрестики-нулики')
    const robot = await middle(button(page, 'З роботом'))
    await button(page, 'Назад').click()
    await page.waitForTimeout(1000)
    const toy = await middle(page.locator('[data-toy=tic-tac-toe]'))
    await page.mouse.click(...toy)
    // As soon as the button is where the finger goes, however early that is.
    await page.waitForFunction(([x, y]) => document.elementFromPoint(x, y)?.closest('.o-modes button'), robot, { polling: 'raf' })
    await page.mouse.click(...robot)
    await page.locator('.kit[data-mode=bot]').waitFor({ timeout: 1000 })
    return errors
  },

  ...(process.env.OLD && {
    async 'an older version is installed and gets this one'({ state, address }) {
      state.folder = process.env.OLD
      const { open, errors } = await phone(address)
      const page = await open()
      await button(page, 'Вимкнути звук').click()
      await stored(page)
      await button(page, 'Хрестики-нулики').click()
      await buttonsArrived(page)
      await button(page, 'Грати').click()
      await page.waitForTimeout(1200)
      await tap(page, [0, 3, 1])
      state.folder = first
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      await page.waitForTimeout(500)
      check((await marks(page)) === 'XX-O-----', `the game was disturbed: ${await marks(page)}`)
      await tap(page, [4, 2])
      await button(page, 'Ще раз').waitFor()
      await button(page, 'До ігор').click()
      await page.evaluate(() => (window.isOld = true))
      await leaveAndReturn(page)
      await until('the start of the new version', () => page.evaluate(() => !window.isOld && !!document.querySelector('.s-toy')).catch(() => false))
      check(await button(page, 'Увімкнути звук').count(), 'the choice of the sound is lost')
      await stored(page, 1)
      const next = await offlineStart({ state, open, page }, 'Граймо!')
      check(await button(next, 'Увімкнути звук').count(), 'the choice of the sound is lost offline')
      await playForTwo(next)
      await button(next, 'До ігор').click()
      await enter(next, 'Знайди пару')
      await button(next, 'Грати').click()
      await next.locator('[data-card]').first().waitFor()
      await picturesAreThere(next)
      return errors
    },
  }),

  async 'the melody of a round is not heard again in the next game'({ address }) {
    const { open, errors } = await phone(address, () => {
      window.notes = 0
      const real = BaseAudioContext.prototype.createOscillator
      BaseAudioContext.prototype.createOscillator = function () {
        window.notes++
        return real.call(this)
      }
    })
    const page = await open()
    const quietly = async (what, go) => {
      await page.waitForTimeout(500)
      const before = await page.evaluate(() => window.notes)
      await go()
      await page.waitForTimeout(700)
      const more = (await page.evaluate(() => window.notes)) - before
      check(more === 1, `${what}: ${more} notes instead of the one for the tap`)
    }
    await openGame(page)
    // The second player wins: against the robot that would be a lost round.
    await tap(page, [0, 3, 1, 4, 8, 5])
    await button(page, 'Ще раз').waitFor()
    await quietly('leaving', () => button(page, 'До ігор').click())
    await quietly('another game', () => button(page, 'Знайди пару').click())
    await quietly('back', () => button(page, 'Назад').click())
    await quietly('the same game', () => button(page, 'Хрестики-нулики').click())
    await quietly('against the robot', () => button(page, 'З роботом').click())
    return errors
  },

  async 'the keyboard finds its place on every screen'({ state, address }) {
    const { open, errors } = await phone(address)
    // The styles of the second game are still on their way when the first one opens: then WebKit may refuse the focus.
    const styles = readdirSync(join(first, 'assets')).find((f) => f.endsWith('.css') && /data-game=\W?pairs/.test(readFileSync(join(first, 'assets', f), 'utf8')))
    let release
    const late = new Promise((done) => (release = done))
    state.wait = (path) => path === `/assets/${styles}` && late
    const page = await open()
    await until('the request for the second game', () => state.asked.includes(`/assets/${styles}`))
    const at = (selector) => until(`the focus on ${selector}`, () => page.evaluate((s) => document.activeElement.matches(s), selector))
    const press = async (locator) => {
      await locator.focus()
      await page.keyboard.press('Enter')
    }
    check(await page.evaluate(() => document.activeElement === document.body), 'the focus is somewhere at the start')
    await press(button(page, 'Хрестики-нулики'))
    await at('.o-guests')
    release()
    await buttonsArrived(page)
    await press(button(page, 'Грати'))
    await at('[data-board]')
    await boardArrived(page)
    await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
    await at('[data-cell="0"]')
    await page.keyboard.press('Enter')
    await press(button(page, 'До ігор'))
    await at('.o-leave-stay')
    await page.keyboard.press('Escape')
    await at('.o-knob')
    for (const cell of [3, 1, 4, 2]) await press(page.locator(`[data-cell="${cell}"]`))
    await at('.o-controls[data-shown] .o-main')
    await page.keyboard.press('Enter')
    await at('[data-board]')
    await press(button(page, 'До ігор'))
    await page.locator('.o-leave-go').focus()
    await page.keyboard.press('Enter')
    await at('[data-toy=tic-tac-toe]')
    return errors
  },

  ...(engine === 'chromium' && {
    // `page.goBack()` goes wherever it is told. The button of a phone skips what was added to the history without a touch.
    async 'the real "back" of the browser, pressed again and again, never leaves a game'({ address }) {
      const [profile, helper] = ['profile-', 'helper-'].map((name) => mkdtempSync(join(tmpdir(), name)))
      writeFileSync(join(helper, 'manifest.json'), JSON.stringify({ manifest_version: 3, name: 'back', version: '1', permissions: ['tabs'], background: { service_worker: 'back.js' } }))
      writeFileSync(join(helper, 'back.js'), 'self.back = async () => { const [tab] = await chrome.tabs.query({ active: true }); await chrome.tabs.goBack(tab.id) }')
      const context = await type.launchPersistentContext(profile, {
        ...(process.env.CHROME ? launch : { channel: 'chromium' }), viewport: { width: 393, height: 852 }, hasTouch: true, locale: 'uk-UA',
        args: [`--disable-extensions-except=${helper}`, `--load-extension=${helper}`], ignoreDefaultArgs: ['--disable-extensions'],
      })
      try {
        const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'))
        const page = context.pages()[0]
        await page.goto(address)
        const errors = []
        page.on('pageerror', (e) => errors.push(e.message))
        for (const [times, asks] of [[1, 1], [2, 0], [9, 1]]) {
          await page.goto(address)
          await page.locator('h1').waitFor()
          await openGame(page)
          await page.waitForTimeout(600)
          const { x, y } = await page.locator('[data-cell="0"]').boundingBox()
          await page.touchscreen.tap(x + 20, y + 20)
          await page.waitForTimeout(500)
          // The page is not asked in between: for the browser that would be a touch.
          for (let i = 0; i < times; i++) {
            await worker.evaluate(() => self.back())
            await new Promise((r) => setTimeout(r, 60))
          }
          await new Promise((r) => setTimeout(r, 500))
          check(page.url() === address, `${times} times "back" have left the app: ${page.url()}`)
          check((await marks(page)) === 'X--------', `${times} times: ${await marks(page)}`)
          check((await page.getByRole('alertdialog').count()) === asks, `${times} times: the question is ${asks ? 'not ' : ''}there`)
        }
        return errors
      } finally {
        await context.close()
        for (const folder of [profile, helper]) rmSync(folder, { recursive: true })
      }
    },

    async 'Chromium says the app can be installed'({ address }) {
      const profile = mkdtempSync(join(tmpdir(), 'profile-'))
      // Only a normal profile can install, a private one never.
      const context = await type.launchPersistentContext(profile, launch)
      const page = await context.newPage()
      await page.goto(address)
      await stored(page)
      const devtools = await context.newCDPSession(page)
      const { installabilityErrors } = await devtools.send('Page.getInstallabilityErrors')
      const { errors, data } = await devtools.send('Page.getAppManifest')
      await context.close()
      rmSync(profile, { recursive: true })
      check(data?.includes('Граймо!'), 'no manifest was read')
      return [...installabilityErrors.map((e) => e.errorId), ...errors.map((e) => e.message)]
    },
  }),
}

const SCENARIOS = { app: APP }
for (const id of FOLDERS) if (existsSync(join(GAMES, id, 'check.mjs'))) SCENARIOS[id] = (await import(resolve(GAMES, id, 'check.mjs'))).default(kit)

let failed = 0
const waiting = Object.entries(SCENARIOS)
  .flatMap(([id, all]) => Object.entries(all).map(([name, run]) => [`${id}: ${name}`, run]))
  .filter(([name]) => name.includes(only))
  .filter((_, i) => i % parts === part - 1)
if (!waiting.length) throw new Error(`no scenario has "${only}" in its name`)
const work = async () => {
  for (let next; (next = waiting.shift()); ) {
    const [name, run] = next
    const server = await site()
    const started = Date.now()
    const failure = (e) => [`${e.message || e} (line ${[...String(e.stack).matchAll(/(check(?:-app)?)\.mjs:(\d+)/g)].map((m) => m[2]).join(' < ')})`.replace(/\n+/g, ' ')]
    const errors = [...(await run(server).catch(failure))]
    for (const context of contexts[server.address] ?? []) {
      if (errors.length) for (const page of context.pages()) errors.push(`on the screen: ${await page.evaluate(() => document.querySelector('.kit')?.dataset.view).catch(() => 'nothing')}`)
      await context.close()
    }
    server.close()
    if (errors.length) failed++
    console.log(`${engine} ${errors.length ? 'FAILED' : 'ok    '} ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`)
    for (const e of new Set(errors)) console.log(`   ${e}`)
  }
}
await Promise.all(Array.from({ length: AT_ONCE }, work))
await browser.close()
for (const folder of [nextVersion, moreGames]) rmSync(folder, { recursive: true })
process.exit(failed ? 1 : 0)
