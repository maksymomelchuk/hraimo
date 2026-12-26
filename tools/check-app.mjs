// Plays through what can happen to an installed app: no internet, a new version, a broken download,
// refused storage, no service worker, trouble with sound.
// node tools/check-app.mjs [chromium|webkit] [folder with the build] [part of the names of scenarios]
// CHROME=<browser> uses that Chromium.
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { availableParallelism, tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { build } from 'vite'

const [, , engine = 'chromium', first = 'dist', only = ''] = process.argv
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

/** A web server that can go away, change to the next version, break off or answer slowly. */
async function site() {
  const state = { folder: first, down: false, slow: Promise.resolve(), change: (path, body) => body, asked: [] }
  const server = createServer(async (request, response) => {
    if (state.down) return request.socket.destroy()
    const path = new URL(request.url, 'http://x').pathname
    state.asked.push(path)
    if (path === '/' || path.startsWith('/assets/')) await state.slow
    const file = join(state.folder, path === '/' ? 'index.html' : path)
    // Nothing is cached by the browser itself, or it would hide what the service worker has lost.
    const headers = { 'Content-Type': TYPES[extname(file)] ?? 'text/plain', 'Content-Security-Policy': POLICY, 'Cache-Control': 'no-store' }
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return response.writeHead(404).end()
    const body = readFileSync(file)
    const sent = state.change(path, body)
    response.writeHead(200, { ...headers, 'Content-Length': Buffer.byteLength(sent ?? body) })
    if (sent === null) return response.write(body.subarray(0, body.length >> 1), () => setTimeout(() => request.socket.destroy(), 20))
    response.end(sent)
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { state, address: `http://localhost:${server.address().port}/`, close: () => server.closeAllConnections() ?? server.close() }
}

/** Squares do not answer earlier, src/shell/useApp.ts. */
const TRAY_ARRIVES_MS = 400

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
  const open = async () => {
    const page = await context.newPage()
    page.setDefaultTimeout(PATIENCE_MS)
    page.on('pageerror', (e) => errors.push([e.message, e.stack].join(' ')))
    page.on('console', (m) => /Content.Security.Policy|Refused to/i.test(m.text()) && errors.push(m.text()))
    await page.goto(address)
    await page.locator('h1').waitFor()
    return page
  }
  return { context, errors, open }
}

const title = (page) => page.locator('h1').innerText()
const button = (page, name) => page.getByRole('button', { name, exact: true }).first()
const caches = (page) => page.evaluate(async () => Promise.all((await window.caches.keys()).map(async (name) => ({ name, files: (await (await window.caches.open(name)).keys()).length }))))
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
const stored = (page, count = 1) =>
  until(`${count} complete version(s) stored`, async () => {
    const all = await caches(page)
    return all.length === count && all.every((c) => c.files > 30) && page.evaluate(() => !!navigator.serviceWorker.controller)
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
const settled = (page) =>
  until('the new service worker', () =>
    page.evaluate(async () => {
      const { installing, waiting, active } = await navigator.serviceWorker.getRegistration()
      // On a busy computer WebKit may finish "activating" only at the next start, and that start works.
      return !installing && !waiting && !!active
    }),
  )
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
const tap = async (page, cells) => {
  for (const cell of cells) await page.locator(`[data-cell="${cell}"]`).click()
}
const marks = (page) => page.$$eval('[data-cell]', (l) => l.map((x) => x.dataset.mark ?? '-').join(''))
/** The buttons slide in from below. In the last frame of that WebKit takes them to be still below the screen: a tap goes past them. */
const buttonsArrived = (page) =>
  page.waitForFunction(() => {
    const controls = document.querySelector('.o-controls[data-shown]')
    return controls && !controls.getAnimations().length && controls.getBoundingClientRect().bottom <= innerHeight + 1
  })
const openGame = async (page) => {
  await page.getByRole('button', { name: /Хрестики/ }).click()
  await picturesAreThere(page)
  await buttonsArrived(page)
  await button(page, 'Грати').click()
  await page.waitForTimeout(TRAY_ARRIVES_MS)
}

async function playForTwo(page) {
  await openGame(page)
  await tap(page, [0, 3, 1, 4, 2])
  await button(page, 'Ще раз').waitFor()
  await picturesAreThere(page)
  check(await page.getByText('Перемога!').count(), 'nobody has won')
}

async function playWithRobot(page) {
  await page.getByRole('button', { name: /Хрестики/ }).click()
  await button(page, 'З роботом').click()
  await button(page, 'Легко').click()
  await until('the end of a game with the robot', async () => {
    if (await button(page, 'Ще раз').count()) return true
    const free = (await marks(page)).indexOf('-')
    if (free >= 0) await page.locator(`[data-cell="${free}"]`).click({ timeout: 300 }).catch(() => {})
    return false
  })
  await picturesAreThere(page)
}

const openPairs = async (page, cards = 12, level) => {
  await button(page, 'Знайди пару').click()
  await buttonsArrived(page)
  if (level) await button(page, 'З роботом').click()
  await button(page, `${cards} карток`).click()
  await picturesAreThere(page)
  await button(page, level ?? 'Грати').click()
  await page.waitForTimeout(TRAY_ARRIVES_MS)
}
const turnOver = async (page, cards) => {
  for (const card of cards) await page.locator(`[data-card="${card}"]`).click()
}
/** Who has taken a card, and which ones are open. */
const cardsNow = (page) => page.$$eval('[data-card]', (l) => l.map((c) => c.dataset.gone ?? (c.dataset.open ? '1' : '-')).join(''))
const closed = (page) => until('closed cards', async () => !(await cardsNow(page)).includes('1'))
/** The pairs that are still there. */
const pairsLeft = async (page) => {
  const sweets = await page.$$eval('[data-card]', (l) => l.map((c) => (c.dataset.gone ? null : c.querySelector('.p-sweet').src)))
  return sweets.flatMap((sweet, i) => (sweet && sweets.indexOf(sweet, i + 1) > 0 ? [[i, sweets.indexOf(sweet, i + 1)]] : []))
}
const hasTurn = async (page, mark) => (await page.locator(`[data-spot="play-${mark}"][data-mood="turn"]`).count()) > 0
const findAll = async (page) => {
  for (const pair of await pairsLeft(page)) {
    await turnOver(page, pair)
    await closed(page)
  }
  await button(page, 'Ще раз').waitFor()
}
const pairsScore = (page) => page.$$eval('.p-score .spoken', (l) => l.map((x) => x.textContent).join('; '))

async function pairsForTwo(page) {
  await openPairs(page)
  const [first, second] = await pairsLeft(page)
  await turnOver(page, [first[0], second[0]])
  await until('the turn of the other player', () => hasTurn(page, 'O'))
  await turnOver(page, first)
  await closed(page)
  check(await hasTurn(page, 'O'), 'whoever finds a pair does not go again')
  await turnOver(page, [second[0], (await pairsLeft(page))[1][0]])
  await until('the turn of the first player', () => hasTurn(page, 'X'))
  await findAll(page)
  await picturesAreThere(page)
  check((await pairsScore(page)) === 'Пряник: пар 5, перемог 1; Пампух: пар 1, перемог 0', await pairsScore(page))
}

async function pairsWithRobot(page) {
  await openPairs(page, 12, 'Легко')
  const [first, second] = await pairsLeft(page)
  await turnOver(page, [first[0], second[0]])
  await until('the turn of the robot', () => hasTurn(page, 'O'))
  await until('two cards of the robot', async () => (await cardsNow(page)).split('1').length === 3)
  await until('the end of a game with the robot', async () => {
    if (await button(page, 'Ще раз').count()) return true
    const now = await cardsNow(page)
    if (now.includes('-') && !now.includes('1') && (await hasTurn(page, 'X'))) await turnOver(page, (await pairsLeft(page))[0])
    return false
  })
  await picturesAreThere(page)
}

const SCENARIOS = {
  async 'find the pair: two players, then the same offline'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await pairsForTwo(page)
    await stored(page)
    await pairsForTwo(await offlineStart({ state, open, page }, 'Граймо!'))
    return errors
  },

  async 'find the pair: against the robot, then the same offline'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await pairsWithRobot(page)
    await stored(page)
    await pairsWithRobot(await offlineStart({ state, open, page }, 'Граймо!'))
    return errors
  },

  async 'find the pair: a new version arrives during a game'({ state, address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await stored(page)
    await openPairs(page, 20)
    const [first, second] = await pairsLeft(page)
    await turnOver(page, first)
    await closed(page)
    await turnOver(page, [second[0]])
    const before = await cardsNow(page)
    state.folder = nextVersion
    await lookForUpdate(page)
    await stored(page, 2)
    await settled(page)
    await leaveAndReturn(page)
    await page.waitForTimeout(500)
    check((await cardsNow(page)) === before && /X.*1|1.*X/.test(before), `the game was disturbed: ${before} ${await cardsNow(page)}`)
    state.down = true
    await turnOver(page, [second[1]])
    await closed(page)
    await findAll(page)
    await picturesAreThere(page)
    await page.close()
    const next = await open()
    check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
    await pairsForTwo(next)
    return errors
  },

  async 'find the pair: leaving asks first, then the score starts from zero'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    const question = page.getByRole('alertdialog')
    await openPairs(page)
    await findAll(page)
    await button(page, 'Ще раз').click()
    await page.waitForTimeout(TRAY_ARRIVES_MS)
    check((await pairsScore(page)) === 'Пряник: пар 0, перемог 1; Пампух: пар 0, перемог 0', await pairsScore(page))
    check(await hasTurn(page, 'O'), 'the same player starts again')
    await turnOver(page, [0])
    const before = await cardsNow(page)
    // The button in the app and the "back" of the phone.
    for (const leave of [() => button(page, 'До ігор').click(), () => page.goBack()]) {
      await leave()
      await question.waitFor()
      check(await page.evaluate(() => [...document.querySelectorAll('[data-card]')].every((b) => b.closest('[inert]'))), 'a card behind the question can be reached')
      await button(page, 'Граємо далі').click()
      await question.waitFor({ state: 'detached' })
      check((await cardsNow(page)) === before, `the game changed: ${await cardsNow(page)}`)
    }
    await button(page, 'До ігор').click()
    await page.locator('.o-leave-go').click()
    await openPairs(page)
    check((await pairsScore(page)) === 'Пряник: пар 0, перемог 0; Пампух: пар 0, перемог 0', await pairsScore(page))
    check(/^-+$/.test(await cardsNow(page)), 'the old cards are still there')
    await button(page, 'До ігор').click()

    // The robot waits as long as the question is open.
    await openPairs(page, 12, 'Важко')
    const [[a], [b]] = await pairsLeft(page)
    await turnOver(page, [a, b])
    await until('the turn of the robot', () => hasTurn(page, 'O'))
    await button(page, 'До ігор').click()
    const waits = await cardsNow(page)
    await page.waitForTimeout(3000)
    check((await cardsNow(page)) === waits, 'the robot plays behind the question')
    await button(page, 'Граємо далі').click()
    await until('the robot', async () => (await cardsNow(page)) !== waits)
    return errors
  },

  async 'find the pair: the sound button'({ address }) {
    const { open, errors } = await phone(address, () => {
      window.notes = 0
      for (const what of ['createOscillator', 'createBufferSource']) {
        const real = BaseAudioContext.prototype[what]
        BaseAudioContext.prototype[what] = function () {
          window.notes++
          return real.call(this)
        }
      }
    })
    const page = await open()
    await openPairs(page)
    const notes = () => page.evaluate(() => window.notes)
    const [first, second, third] = await pairsLeft(page)
    const before = await notes()
    await turnOver(page, [first[0]])
    await until('the sound of paper', async () => (await notes()) > before)
    await button(page, 'Вимкнути звук').click()
    await page.waitForTimeout(200)
    const quiet = await notes()
    await turnOver(page, [first[1]])
    await closed(page)
    await turnOver(page, [second[0], third[0]])
    await closed(page)
    check((await notes()) === quiet, 'sound although it is off')
    await button(page, 'Увімкнути звук').click()
    await page.waitForTimeout(200)
    const again = await notes()
    await turnOver(page, [second[0]])
    await until('the sound of paper again', async () => (await notes()) > again)
    return errors
  },

  async 'find the pair: with the keyboard and without seeing it'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    const spoken = () => page.locator('[aria-live]').innerText()
    const says = async (wanted) => check((await spoken()) === wanted, `"${await spoken()}" instead of "${wanted}"`)
    const label = (card) => page.locator(`[data-card="${card}"]`).getAttribute('aria-label')
    await button(page, 'Знайди пару').click()
    const heroes = await page.$$eval('button.o-guest', (l) => l.map((b) => b.ariaLabel).join('; '))
    check(heroes === 'Пряник, перший гравець; Пампух, другий гравець; Круасан; Печиво; Вафля', heroes)
    await button(page, 'Грати').click()
    await page.waitForTimeout(TRAY_ARRIVES_MS)
    await says('Ходить Пряник')
    check((await page.$$eval('[data-card]', (l) => l.every((c, i) => c.ariaLabel === `Картка ${i + 1}, закрита` && !c.innerText && [...c.querySelectorAll('img')].every((x) => x.alt === '')))), 'a closed card tells what is in it')

    // Safari reaches buttons only with the option key.
    const reached = new Set()
    for (let i = 0; i < 20; i++) {
      await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
      reached.add(await page.evaluate(() => document.activeElement.dataset.card))
    }
    check([...reached].filter((c) => c !== undefined).length === 12, `the keyboard reaches ${[...reached]}`)

    const [first, second] = await pairsLeft(page)
    const press = async (card) => {
      await page.locator(`[data-card="${card}"]`).focus()
      await page.keyboard.press('Enter')
    }
    await press(first[0])
    const sweet = (await label(first[0])).split(', ')[1]
    check(sweet !== 'закрита', 'an open card does not tell what is in it')
    await says(`Картка ${first[0] + 1}, ${sweet}`)
    await press(second[0])
    const another = (await label(second[0])).split(', ')[1]
    await says(`Картка ${second[0] + 1}, ${another}. Різні`)
    await closed(page)
    await says('Ходить Пампух')
    check((await label(first[0])).endsWith('закрита'), 'a card tells what is in it after it was closed')
    await press(first[0])
    await press(first[1])
    await says(`Картка ${first[1] + 1}, ${sweet}. Пара!`)
    await closed(page)
    await says('Ходить Пампух')
    check((await label(first[1])).endsWith('забрано'), 'a taken card does not say so')
    check(await page.evaluate((card) => document.activeElement.dataset.card === `${card}`, first[1]), 'the keyboard lost its place')
    for (const pair of await pairsLeft(page)) {
      await press(pair[0])
      await press(pair[1])
      await closed(page)
    }
    await says('Виграє Пампух')
    await page.getByRole('heading', { name: 'Перемога! Виграє Пампух', exact: true }).waitFor()
    await button(page, 'До ігор').click()

    await openPairs(page, 12, 'Важко')
    const [[a], [b]] = await pairsLeft(page)
    await turnOver(page, [a, b])
    await until('the turn of the robot', async () => (await spoken()) === 'Ходить Робот')
    await until('its first card', async () => /^Робот\. Картка \d+, [а-яіїєґ]+$/.test(await spoken()))
    await until('its second card', async () => /^Робот\. Картка \d+, [а-яіїєґ]+\. (Пара!|Різні)$/.test(await spoken()))
    return errors
  },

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
    state.folder = nextVersion
    // Coming back looks for a new version, the next time it is used.
    await leaveAndReturn(page)
    await stored(page, 2)
    check((await title(page)) === 'Граймо!', 'changed in front of the eyes')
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
    await page.waitForTimeout(700)
    check((await caches(page)).length === 1, 'half a version was kept')
    const old = await offlineStart({ state, open, page }, 'Граймо!')
    await playForTwo(old)
    await button(old, 'До ігор').click()

    // Something on the way changes the page: also refused.
    state.down = false
    state.change = (path, body) => (path === '/' ? body.toString().replace('</body>', '<i>ad</i></body>') : body)
    const before = state.asked.length
    await lookForUpdate(old)
    await until('the changed page', () => state.asked.slice(before).includes('/'))
    await old.waitForTimeout(700)
    check((await caches(old)).length === 1, 'a changed page was accepted')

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
    await page.reload()
    await page.close()
    page = await open()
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
    await until('the repair', () => state.asked.length > before)
    state.folder = nextVersion
    await lookForUpdate(page)
    await page.waitForTimeout(500)
    release()
    await holds(page, nextVersion)
    await settled(page)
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
    check((await caches(page)).length === 0, 'an empty version was kept')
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

  async 'a double tap on a button places no mark, a quick first move does'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    await page.setViewportSize({ width: 820, height: 1180 })
    for (const mode of ['Грати', 'Легко']) {
      await page.getByRole('button', { name: /Хрестики/ }).click()
      if (mode === 'Легко') await button(page, 'З роботом').click()
      const early = await page.evaluate(async ([name, arrives]) => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms))
        const cells = () => [...document.querySelectorAll('[data-cell]')]
        const started = performance.now()
        ;[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === name).click()
        const seen = []
        await wait(50)
        // By the clock: on a busy machine every wait takes longer.
        while (performance.now() - started < arrives - 50) {
          cells()[4]?.click()
          await wait(50)
          seen.push(cells().filter((c) => c.dataset.mark).length)
        }
        await wait(100)
        cells()[4].click()
        await wait(50)
        return { early: Math.max(0, ...seen), first: cells()[4].dataset.mark }
      }, [mode, TRAY_ARRIVES_MS])
      check(early.early === 0, `${mode}: a mark after a double tap`)
      check(early.first === 'X', `${mode}: a move after half a second is lost`)
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').click()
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

  async 'the game can be followed without seeing it'({ address }) {
    const { open, errors } = await phone(address)
    const page = await open()
    const spoken = () => page.locator('[aria-live]').innerText()
    await openGame(page)
    check((await spoken()) === 'Ходить Пряник', await spoken())
    await tap(page, [0, 3, 1, 4, 2])
    check((await spoken()) === 'Виграє Пряник', await spoken())
    await button(page, 'Ще раз').waitFor()
    check(await page.getByRole('heading', { name: 'Перемога! Виграє Пряник', exact: true }).count(), 'the end does not say who won')
    const score = await page.getByRole('group', { name: 'Рахунок' }).innerText()
    check(/Пряник\s+1\s+Пампух\s+0/.test(score), score)
    await button(page, 'До ігор').click()

    await page.getByRole('button', { name: /Хрестики/ }).click()
    await button(page, 'З роботом').click()
    await button(page, 'Важко').click()
    await page.waitForTimeout(TRAY_ARRIVES_MS)
    await tap(page, [0])
    check((await spoken()) === 'Ходить Робот', await spoken())
    await until('the move of the robot', async () => (await marks(page)).includes('O'))
    check((await spoken()) === `Робот: клітинка ${(await marks(page)).indexOf('O') + 1}. Ходить Пряник`, await spoken())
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

  ...(engine === 'chromium' && {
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

let failed = 0
const waiting = Object.entries(SCENARIOS).filter(([name]) => name.includes(only))
const work = async () => {
  for (let next; (next = waiting.shift()); ) {
    const [name, run] = next
    const server = await site()
    const started = Date.now()
    const failure = (e) => [`${e.message || e} (line ${[...String(e.stack).matchAll(/check-app\.mjs:(\d+)/g)].map((m) => m[1]).join(' < ')})`.replace(/\n+/g, ' ')]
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
rmSync(nextVersion, { recursive: true })
process.exit(failed ? 1 : 0)
