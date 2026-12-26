// Plays through what can happen to an installed app: no internet, a new version, a broken download,
// refused storage, no service worker, trouble with sound.
// node tools/check-app.mjs [chromium|webkit] [folder with the build]
// CHROME=<browser> uses that Chromium.
import { createReadStream, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { chromium, webkit } from 'playwright'
import { build } from 'vite'

const [, , engine = 'chromium', first = 'dist'] = process.argv
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
const POLICY = /Content-Security-Policy "(.+)"/.exec(readFileSync('server/Caddyfile', 'utf8'))[1]

const launch = { chromium: { executablePath: process.env.CHROME }, webkit: {} }[engine]
const type = { chromium, webkit }[engine]
const browser = await type.launch(launch)

// The next version: the same app with another title on the shelf.
const second = mkdtempSync(join(tmpdir(), 'app-'))
await build({
  logLevel: 'error',
  build: { outDir: second, emptyOutDir: true },
  plugins: [{ name: 'next-version', enforce: 'pre', transform: (code, id) => (id.endsWith('src/texts.ts') ? code.replace("appName: 'Граймо!'", "appName: 'Граймо! 2'") : null) }],
})

/** A web server that can go away, change to the next version or break off. */
async function site() {
  const state = { folder: first, down: false, change: (path, body) => body, asked: [] }
  const server = createServer((request, response) => {
    if (state.down) return request.socket.destroy()
    const path = new URL(request.url, 'http://x').pathname
    state.asked.push(path)
    const file = join(state.folder, path === '/' ? 'index.html' : path)
    // Nothing is cached by the browser itself, or it would hide what the service worker has lost.
    const headers = { 'Content-Type': TYPES[extname(file)] ?? 'text/plain', 'Content-Security-Policy': POLICY, 'Cache-Control': 'no-store' }
    if (!statSync(file, { throwIfNoEntry: false })?.isFile()) return response.writeHead(404).end()
    const body = readFileSync(file)
    const sent = state.change(path, body)
    response.writeHead(200, { ...headers, 'Content-Length': body === sent || sent === null ? body.length : Buffer.byteLength(sent) })
    if (sent === null) return response.write(body.subarray(0, body.length >> 1), () => setTimeout(() => request.socket.destroy(), 20))
    if (sent === body) createReadStream(file).pipe(response)
    else response.end(sent)
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  return { state, address: `http://localhost:${server.address().port}/`, close: () => server.closeAllConnections() ?? server.close() }
}

const check = (ok, what) => {
  if (!ok) throw new Error(what)
}

/** A phone with its own storage. Everything that goes wrong in a page is collected in `errors`. */
async function phone(address, prepare) {
  const context = await browser.newContext({ viewport: { width: 393, height: 852 }, hasTouch: true, locale: 'uk-UA' })
  if (prepare) await context.addInitScript(prepare)
  const errors = []
  const open = async () => {
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    page.on('pageerror', (e) => errors.push(e.stack))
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
const until = async (what, test) => {
  for (let i = 0; i < 80; i++) {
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
const openGame = async (page) => {
  await page.getByRole('button', { name: /Хрестики/ }).click()
  await picturesAreThere(page)
  await button(page, 'Грати').click()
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

const SCENARIOS = {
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
    state.folder = second
    await lookForUpdate(page)
    await stored(page, 2)
    await until('the new service worker', () =>
      page.evaluate(async () => {
        const { installing, waiting, active } = await navigator.serviceWorker.getRegistration()
        return !installing && !waiting && active.state === 'activated'
      }),
    )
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
    state.folder = second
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
    state.folder = second
    state.change = (path, body) => (path.endsWith('.js') && path.startsWith('/assets/') ? (broken++, null) : body)
    await lookForUpdate(page)
    await until('the broken download', () => broken > 0)
    await page.waitForTimeout(700)
    check((await caches(page)).length === 1, 'half a version was kept')
    state.down = true
    await page.close()
    const old = await open()
    check((await title(old)) === 'Граймо!', 'the old version is gone')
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
    state.folder = second
    const off = readFileSync(join(second, 'sw-off.js'), 'utf8')
    state.change = (path, body) => (path === '/sw.js' ? off : body)
    await lookForUpdate(page)
    await until('empty storage', async () => (await caches(page)).length === 0)
    await page.close()
    const next = await open()
    check((await title(next)) === 'Граймо! 2', 'the next start does not come from the server')
    await next.waitForTimeout(500)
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
await Promise.all(
  Object.entries(SCENARIOS).map(async ([name, run]) => {
    const server = await site()
    const started = Date.now()
    const errors = await run(server).catch((e) => [e.message.split('\n').slice(0, 3).join(' ')])
    server.close()
    if (errors.length) failed++
    console.log(`${engine} ${errors.length ? 'FAILED' : 'ok    '} ${name} (${((Date.now() - started) / 1000).toFixed(1)} s)`)
    for (const e of new Set(errors)) console.log(`   ${e}`)
  }),
)
await browser.close()
rmSync(second, { recursive: true })
process.exit(failed ? 1 : 0)
