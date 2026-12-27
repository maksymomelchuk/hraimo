import { FIRST } from './endless.ts'
import { CHOSEN } from './found.ts'
import { jarsOf } from './levels.ts'
import { canMove, isSolved, move, numbers } from './rules.ts'
import { isStuck, solve } from './solver.ts'

/** What a level is, worked out here: every browser has to come to the same. */
const known = (level) => jarsOf(level).map((jar) => jar.map((s) => s.kind.toString(36)).join('')).join('|')

export default ({ engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, boardArrived, countNotes }) => {
  /** The whole board slides in. A busy WebKit is late with that, and a place read on the way is no place to tap. */
  const jarsArrived = async (page) => {
    await boardArrived(page)
    await page.waitForFunction(async () => {
      const place = () => document.querySelector('[data-jar="0"]')?.getBoundingClientRect()
      const before = place()
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const after = place()
      return before && after && after.top >= 0 && after.bottom <= innerHeight && before.top === after.top && before.left === after.left
    })
    // The buttons come in on their own way, and a tap can go past them as well.
    await page.waitForFunction(() => !document.querySelector('.j-tools').getAnimations().length)
  }
  const openJars = async (page, level) => {
    await enter(page, 'Цукеркові баночки')
    if (level) await page.getByRole('button', { name: new RegExp(`^Рівень ${level}(,|$)`) }).click()
    await button(page, 'Грати').click()
    await jarsArrived(page)
  }
  const now = (page) => page.$$eval('[data-jar]', (l) => l.map((x) => x.dataset.kinds).join('|'))
  const tap = async (page, jars) => {
    for (const jar of jars) await page.locator(`[data-jar="${jar}"]`).click()
  }
  /** What the hint says now. */
  const hinted = async (page) => {
    await button(page, 'Підказка').click()
    return [await page.locator('[data-next]').first().getAttribute('data-in'), await page.locator('.j-ghost').first().getAttribute('data-to')]
  }
  /** Every jar that is not empty has its lid on. */
  const solved = (page) => page.$$eval('[data-jar]', (l) => l.every((jar) => !jar.dataset.kinds || jar.dataset.done))
  const finish = async (page) => {
    for (let i = 0; i < 120 && !(await solved(page)); i++) await tap(page, await hinted(page))
    await button(page, 'Далі').waitFor()
  }
  /** The first move that is allowed and changes something. */
  const carelessMove = (jars) => {
    const same = (x) => new Set(x).size === 1
    return jars.flatMap((a, from) => jars.flatMap((b, to) => (from !== to && a && b.length < 4 && !(same(a) && (!b || a.length === 4)) && (!b || a.at(-1) === b.at(-1)) ? [[from, to]] : [])))[0]
  }
  const goHome = async (page, asks) => {
    await button(page, 'До ігор').click()
    if (asks) await page.locator('.o-leave-go').click()
    // The question would lie in front of it.
    await page.locator('[data-toy=jars]').click({ trial: true })
    check(!(await page.getByRole('alertdialog').count()), 'asks although nothing would be lost')
  }
  /** How many equal sweets lie on top. */
  const group = (jar) => /(.)\1*$/.exec(jar)[0].length
  const sign = (page) => page.locator('.j-sign').innerText()
  const isLevel = async (page, level) => {
    const [name, jars] = [await sign(page), await now(page)]
    check(name === `Рівень ${level}` && jars === known(level), `${name} instead of ${level}: ${jars}`)
  }
  const goOn = async (page) => {
    await button(page, 'Далі').click()
    await jarsArrived(page)
  }

  return {
    async 'a level, then the next one offline, and the phone remembers it'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openJars(page)
      check((await sign(page)) === 'Рівень 1', await sign(page))
      const first = await now(page)
      await finish(page)
      await picturesAreThere(page)
      await stored(page)
      const next = await offlineStart({ state, open, page }, 'Граймо!')
      await openJars(next)
      check((await sign(next)) === 'Рівень 2', `after a new start: ${await sign(next)}`)
      await finish(next)
      await button(next, 'Далі').click()
      await jarsArrived(next)
      check((await sign(next)) === 'Рівень 3', await sign(next))
      await goHome(next, false)
      // An older one again: it is the same as the first time, and nothing that was reached is lost.
      await openJars(next, 1)
      check((await now(next)) === first, 'level 1 is another one now')
      await finish(next)
      check((await next.evaluate(() => localStorage.getItem('jars'))) === '3', 'an old level changed what was reached')
      return errors
    },

    async 'the first level shows its first move by itself until somebody makes one'({ address }) {
      const { context, open, errors } = await phone(address, () => {
        localStorage.setItem('jars', '2')
        // Ten times as fast, only the waiting of the example.
        const real = window.setTimeout
        window.setTimeout = (f, ms, ...rest) => real(f, [5000, 12_000].includes(ms) ? ms / 10 : ms, ...rest)
      })
      await context.addInitScript(countNotes)
      const page = await open()
      const ghosts = page.locator('.j-ghost')
      const quietFor = async (what, ms = 2500) => {
        // In the page, so that no moment is missed.
        const seen = await page.evaluate(async (ms) => {
          let seen = false
          const look = new MutationObserver(() => (seen ||= !!document.querySelector('.j-ghost')))
          look.observe(document.querySelector('[data-board]'), { childList: true, subtree: true })
          await new Promise((r) => setTimeout(r, ms))
          return seen
        }, ms)
        check(!seen && !(await ghosts.count()), `${what}: a move is shown`)
      }
      await openJars(page, 1)
      const [first, words, notes] = [await now(page), await page.locator('[aria-live]').innerText(), await page.evaluate(() => window.notes)]
      await ghosts.first().waitFor()
      const move = [await page.locator('[data-next]').first().getAttribute('data-in'), await ghosts.first().getAttribute('data-to')]
      check((await page.locator('[aria-live]').innerText()) === words, 'a screen reader is interrupted')
      check((await page.evaluate(() => window.notes)) === notes, 'the example makes a noise')
      await ghosts.first().waitFor({ state: 'detached' })
      check((await now(page)) === first, 'the example plays by itself')
      // It comes back, and goes as soon as a finger touches a jar, before that is lifted.
      await ghosts.first().waitFor()
      const { x, y, width, height } = await page.locator('[data-jar="0"]').boundingBox()
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      await ghosts.first().waitFor({ state: 'detached', timeout: 400 })
      await page.mouse.up()
      await quietFor('sweets are lifted')
      await tap(page, [0])
      // The hint of the lamp shows the same move.
      check((await hinted(page)).join() === move.join(), 'the lamp shows another move')
      await tap(page, move)
      check((await now(page)) !== first, 'the move was not made')
      await quietFor('after a move')
      await button(page, 'Крок назад').click()
      check((await now(page)) === first, 'the move was not taken back')
      await quietFor('back at the beginning')
      await goHome(page, false)
      await openJars(page, 2)
      await quietFor('level 2')
      return errors
    },

    async 'after level 96 it goes on without end, also offline and after closing'({ state, address }) {
      const { open, errors } = await phone(address, () => (localStorage.jars ??= '96'))
      const page = await open()
      await openJars(page)
      check((await sign(page)) === 'Рівень 96', await sign(page))
      await finish(page)
      await page.getByRole('heading', { name: 'Готово! Виграє Пряник', exact: true }).waitFor()
      await goOn(page)
      await isLevel(page, 97)
      await tap(page, await hinted(page))
      await stored(page)
      const next = await offlineStart({ state, open, page }, 'Граймо!')
      await openJars(next)
      for (const level of [97, 98]) {
        await isLevel(next, level)
        await finish(next)
        await goOn(next)
      }
      check((await sign(next)) === 'Рівень 99', await sign(next))
      await goHome(next, false)
      await enter(next, 'Цукеркові баночки')
      await button(next, 'Рівень 98, складено').waitFor()
      await button(next, 'Рівень 100, ще закрито').waitFor()
      return errors
    },

    async 'an old level, a far one and the newest one are quickly found'({ address }) {
      const { open, errors } = await phone(address, () => (localStorage.jars ??= '10001'))
      const page = await open()
      const shown = async (first) => {
        await page.waitForFunction((n) => document.querySelector('.j-level').innerText === n, `${first}`)
        check((await page.locator('.j-level').count()) === 8, 'not eight levels at a time')
      }
      const leaf = async (name, first) => {
        await button(page, name).click()
        await shown(first)
      }
      await enter(page, 'Цукеркові баночки')
      await shown(10_001)
      check(await button(page, 'До найновішого рівня').isDisabled(), 'the newest one is here already')
      // One page is still to come, and no more.
      await leaf('Наступні рівні', 10_009)
      check(await button(page, 'Наступні рівні').isDisabled(), 'leafing leads far away from what can be played')
      await leaf('До найновішого рівня', 10_001)
      await leaf('На 80 рівнів назад', 9921)
      await leaf('Попередні рівні', 9913)
      await button(page, 'Рівень 9913, складено').click()
      await button(page, 'Грати').click()
      await jarsArrived(page)
      await isLevel(page, 9913)
      await goHome(page, false)
      // Whoever goes to the newest one wants to play it.
      await enter(page, 'Цукеркові баночки')
      await shown(9913)
      await leaf('До найновішого рівня', 10_001)
      await button(page, 'Грати').click()
      await jarsArrived(page)
      await isLevel(page, 10_001)
      await goHome(page, false)

      // Back to the very first ones, and for beginners there is no more than before.
      await page.evaluate(() => (localStorage.jars = '90'))
      await page.reload()
      await enter(page, 'Цукеркові баночки')
      await shown(89)
      await leaf('На 80 рівнів назад', 9)
      await leaf('На 80 рівнів назад', 1)
      check(await button(page, 'Попередні рівні').isDisabled(), 'something before level 1')
      await page.evaluate(() => (localStorage.jars = '3'))
      await page.reload()
      await enter(page, 'Цукеркові баночки')
      await shown(1)
      check(!(await page.locator('.j-far').count()), 'more buttons than a beginner needs')
      return errors
    },

    async 'higher jars: five, six and seven fit in, and only a full one gets its lid'({ address }) {
      const all = []
      for (const [level, room] of [[121, 5], [257, 6], [329, 7]]) {
        const { open, errors } = await phone(address, `localStorage.jars ??= '${level}'`)
        const page = await open()
        await openJars(page)
        await isLevel(page, level)
        check((await now(page)).split('|')[0].length === room, `not ${room} in a jar: ${await now(page)}`)
        const lids = page.locator('.j-lid')
        for (let i = 0; i < 60 && !(await lids.count()); i++) {
          const before = (await now(page)).split('|')
          await tap(page, await hinted(page))
          check((await now(page)).split('|').every((k) => k.length <= room), `too many in a jar after ${before}`)
        }
        const closed = await page.$$eval('[data-done]:is(button)', (l) => l.map((jar) => jar.dataset.kinds))
        check(closed.length === 1 && closed[0].length === room && new Set(closed[0]).size === 1, `closed: ${closed}`)
        if (room === 5) await finish(page)
        await picturesAreThere(page)
        all.push(...errors)
      }
      return all
    },

    async 'a jar with a tag takes only what is on it'({ address }) {
      const { open, errors } = await phone(address, `localStorage.jars ??= '369'`)
      const page = await open()
      await openJars(page)
      await isLevel(page, 369)
      const tagged = page.locator('[data-only]')
      const [only, last] = [await tagged.getAttribute('data-only'), await tagged.getAttribute('data-jar')]
      const before = await now(page)
      const other = before.split('|').findIndex((k) => k && k.at(-1) !== only)
      await tap(page, [other, last])
      check((await now(page)) === before && (await page.locator('[data-lifted]').count()) === 1, `went in: ${await now(page)}`)
      await tap(page, [other])
      for (let i = 0; i < 120 && !(await solved(page)); i++) {
        await tap(page, await hinted(page))
        const inside = await tagged.getAttribute('data-kinds')
        check([...inside].every((k) => k === only), `for ${only}, but with ${inside}`)
      }
      await button(page, 'Далі').waitFor()
      await picturesAreThere(page)
      return errors
    },

    async 'whoever pours on for nothing is told so after a while, and led back'({ address }) {
      // Moves of somebody careless that are lost for long before nothing can move any more.
      const LEVEL = 200
      const lostFor = (seed) => {
        const next = numbers(seed), moves = []
        let jars = jarsOf(LEVEL), lost = 0
        while (lost < 5) {
          const all = jars.flatMap((_, from) => jars.flatMap((_, to) => (canMove(jars, { from, to }) ? [{ from, to }] : [])))
          const way = all[Math.floor(next() * all.length)]
          if (!way) return null
          jars = move(jars, way)
          if (isStuck(jars) || isSolved(jars)) return null
          if (lost || solve(jars).kind === 'none') lost++
          moves.push([way.from, way.to])
        }
        return moves
      }
      let moves = null
      for (let seed = 1; !moves; seed++) moves = lostFor(seed)
      const { open, errors } = await phone(address, `localStorage.jars ??= '${LEVEL}'`)
      const page = await open()
      await openJars(page)
      const advice = page.locator('.j-tools p')
      for (const way of moves) {
        check(!(await advice.count()), 'told too early')
        await tap(page, way)
      }
      await advice.waitFor()
      check((await advice.innerText()) === 'Звідси вже не вийде', await advice.innerText())
      let back = 0
      for (; back < 80 && (await advice.count()); back++) await button(page, 'Крок назад').click()
      check(back === 5, `${back} steps back instead of 5`)
      await hinted(page)
      return errors
    },

    async 'levels that nobody has worked out before are found in time, offline and without a helper too'({ state, address }) {
      const first = FIRST + CHOSEN.length
      const playTwo = async (page, isFound = () => {}) => {
        await openJars(page)
        await isLevel(page, first)
        await isFound(first + 1)
        await finish(page)
        await goOn(page)
        await isLevel(page, first + 1)
        await isFound(first + 2)
      }
      const { open, errors, context } = await phone(address, () => {
        window.found = []
        const Real = window.Worker
        window.Worker = function (...how) {
          const helper = new Real(...how)
          helper.addEventListener('message', ({ data }) => window.found.push(data.level))
          return helper
        }
      })
      await context.addInitScript(`localStorage.jars ??= '${first}'`)
      const page = await open()
      await stored(page)
      const next = await offlineStart({ state, open, page }, 'Граймо!')
      await playTwo(next, (level) => next.waitForFunction((l) => window.found.includes(l), level))
      state.down = false
      const alone = await phone(address, `localStorage.jars ??= '${first}'; delete window.Worker`)
      const other = await alone.open()
      await openJars(other)
      await isLevel(other, first)
      return [...errors, ...alone.errors]
    },

    async 'nonsense in the storage, or none at all: it begins at level 1 and goes on'({ address }) {
      for (const kept of ['1e300', 'null', '-97', null]) {
        const { open, errors } = await phone(address, kept === null ? () => {
          Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('no', 'SecurityError') } })
        } : `localStorage.jars = '${kept}'`)
        const page = await open()
        await openJars(page)
        check((await sign(page)) === 'Рівень 1', `${kept}: ${await sign(page)}`)
        await finish(page)
        await goOn(page)
        check((await sign(page)) === 'Рівень 2', `${kept}: ${await sign(page)}`)
        if (errors.length) return errors
      }
      return []
    },

    ...(process.env.OLD && {
      async 'an older version is in the middle of a level that may be another one now: the old board or the new one, never both'({ state, address }) {
        const all = []
        const current = state.folder
        /** When the new version comes: the level is finished, or it is left in the middle, or somebody plays on. */
        for (const [level, how] of [[96, 'finished'], [96, 'left'], [300, 'left'], [1420, 'plays on']]) {
          state.folder = process.env.OLD
          const { open, errors } = await phone(`${address}?${level}${how}`, `localStorage.jars ??= '${level}'`)
          const page = await open()
          await stored(page)
          await openJars(page)
          for (let i = 0; i < (how === 'finished' ? 120 : 5) && !(await solved(page)); i++) await tap(page, await hinted(page))
          if (how === 'finished') await button(page, 'Далі').waitFor()
          const before = await now(page)
          state.folder = current
          await lookForUpdate(page)
          await stored(page, 2)
          await settled(page)
          check((await now(page)) === before, 'the level was disturbed')
          if (how === 'plays on') {
            await finish(page)
            await goOn(page)
            check((await sign(page)) === `Рівень ${level + 1}`, await sign(page))
            await finish(page)
          }
          await page.close()
          const next = await open()
          await openJars(next)
          await isLevel(next, level + { finished: 1, left: 0, 'plays on': 2 }[how])
          if (how === 'left') await finish(next)
          await next.close()
          all.push(...errors)
        }
        return all
      },
    }),

    async 'the choice of levels turns to the page of the next level'({ address }) {
      const { open, errors } = await phone(address, () => localStorage.setItem('jars', '8'))
      const page = await open()
      await openJars(page)
      await finish(page)
      await button(page, 'Далі').click()
      await jarsArrived(page)
      await goHome(page, false)
      await enter(page, 'Цукеркові баночки')
      const chosen = await page.$$eval('.j-level[aria-pressed=true]', (l) => l.map((b) => b.innerText))
      check(chosen.join() === '9', `chosen: ${chosen}`)
      // Leafing through the pages still works.
      await button(page, 'Попередні рівні').click()
      await button(page, 'Рівень 8, складено').click()
      await button(page, 'Грати').click()
      await jarsArrived(page)
      check((await sign(page)) === 'Рівень 8', await sign(page))
      return errors
    },

    async 'whoever chooses a hero here leaves two heroes for the next game'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await enter(page, 'Цукеркові баночки')
      await button(page, 'Пампух').click()
      for (const game of ['Хрестики-нулики', 'Знайди пару']) {
        await button(page, 'Назад').click()
        await enter(page, game)
        const owners = await page.$$eval('.o-guest[data-owner]', (l) => l.map((g) => g.dataset.owner).sort().join(''))
        check(owners === 'OX', `${game} for two has the heroes of ${owners}`)
      }
      return errors
    },

    async 'a tablet is turned: the hint and the sweets start from where they are now'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await page.setViewportSize({ width: 820, height: 1180 })
      await openJars(page)
      const [from] = await hinted(page)
      for (const [width, height] of [[1180, 820], [820, 1180], [1180, 820]]) {
        await page.setViewportSize({ width, height })
        // Nobody sees the turn before it is drawn, and a busy WebKit takes its time for that.
        await page.waitForFunction((w) => innerWidth === w, width)
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
        await page.waitForFunction(() => [...document.querySelectorAll('[data-sweet]')].every((e) => !e.getAnimations().length))
        const { hint, sweet } = await page.evaluate(async (jar) => {
          /** How far the beginning of a flight is from where it has to be. */
          const off = (e, place) => {
            const [flight] = e.getAnimations()
            flight.pause()
            flight.currentTime = 0
            const { x, y } = e.getBoundingClientRect()
            flight.play()
            return Math.round(Math.hypot(x - place.x, y - place.y))
          }
          const hint = off(document.querySelector('.j-ghost'), document.querySelector(`[data-mouth="${jar}"]`).getBoundingClientRect())
          const top = [...document.querySelectorAll(`[data-sweet][data-in="${jar}"]`)].sort((a, b) => b.dataset.slot - a.dataset.slot)[0]
          const place = top.getBoundingClientRect(), button = document.querySelector(`[data-jar="${jar}"]`)
          button.click()
          await new Promise((r) => setTimeout(r))
          const sweet = off(top, place)
          button.click()
          return { hint, sweet }
        }, from)
        check(hint < 3 && sweet < 3, `at ${width}x${height} the hint starts ${hint} px beside its jar, the sweet ${sweet} px beside its place`)
      }
      return errors
    },

    async 'quick fingers: a sweet goes on from where it is, and a lid still waits for the last one'({ address }) {
      const { open, errors } = await phone(address, () => localStorage.setItem('jars', '8'))
      const page = await open()
      await openJars(page)
      const [from, to] = await hinted(page)
      const jump = await page.evaluate(async ([from, to]) => {
        const top = [...document.querySelectorAll(`[data-sweet][data-in="${from}"]`)].sort((a, b) => b.dataset.slot - a.dataset.slot)[0]
        /** Where it is seen, without its being squeezed. */
        const place = () => {
          const { m41, m42 } = new DOMMatrix(getComputedStyle(top).transform)
          return [top.offsetLeft + m41, top.offsetTop + m42]
        }
        const stopAt = (ms) => {
          const [flight] = top.getAnimations()
          flight.pause()
          flight.currentTime = ms
        }
        document.querySelector(`[data-jar="${from}"]`).click()
        await new Promise((r) => setTimeout(r))
        stopAt(50)
        const [x, y] = place()
        const high = Math.abs(y - top.offsetTop)
        document.querySelector(`[data-jar="${to}"]`).click()
        await new Promise((r) => setTimeout(r))
        stopAt(0)
        const [nextX, nextY] = place()
        top.getAnimations()[0].play()
        return { high, px: Math.hypot(nextX - x, nextY - y) }
      }, [from, to])
      check(jump.high > 5, `the sweet was up already: ${jump.high} px`)
      check(jump.px < 2, `the sweet jumps ${Math.round(jump.px)} px`)

      const closed = page.locator('[data-jar][data-done]')
      for (let i = 0; i < 30 && !(await closed.count()); i++) await tap(page, await hinted(page))
      const waits = () => page.locator('.j-lid').first().evaluate((lid) => parseFloat(getComputedStyle(lid).animationDelay))
      const before = await waits()
      await tap(page, [(await now(page)).split('|').findIndex((k) => k && new Set(k).size > 1)])
      check(await page.locator('[data-lifted]').count(), 'nothing was lifted')
      check(before > 0.3 && (await waits()) === before, `the lid waits ${await waits()} s instead of ${before}`)
      return errors
    },

    async 'at a dead end the keyboard goes on at the step back'({ address }) {
      // One careless move is enough in this level.
      const { open, errors } = await phone(address, () => localStorage.setItem('jars', '73'))
      const page = await open()
      await openJars(page)
      await tap(page, carelessMove((await now(page)).split('|')))
      await button(page, 'Підказка').focus()
      await page.keyboard.press('Enter')
      await page.locator('.j-tools p').getByText('Звідси вже не вийде').waitFor()
      check(await page.evaluate(() => document.activeElement.matches('.j-back')), 'the focus is lost')
      await page.keyboard.press('Enter')
      await page.locator('.j-tools p').waitFor({ state: 'detached' })
      return errors
    },

    async 'equal sweets rise, move and go back together, as many as fit'({ address }) {
      const { open, errors } = await phone(address, () => localStorage.setItem('jars', '8'))
      const page = await open()
      await openJars(page)
      const start = await now(page)
      check(start === '2255|5065|2200|6066||', `level 8 is ${start}: this scenario is about another one`)
      await tap(page, [0])
      check((await page.locator('[data-in="0"][data-up]').count()) === 2, 'not all equal sweets are up')
      await tap(page, [4])
      check((await now(page)) === '22|5065|2200|6066|55|', await now(page))
      await button(page, 'Крок назад').click()
      check((await now(page)) === start, `one step back leads to ${await now(page)}`)
      // Two are up, and there is room for one.
      await tap(page, [1, 4, 3])
      check((await page.locator('[data-in="3"][data-up]').count()) === 2, 'not all equal sweets are up')
      await tap(page, [1])
      check((await now(page)) === '2255|5066|2200|606|5|', `not as many as fit: ${await now(page)}`)
      check(!(await page.locator('[data-up]').count()), 'the rest has not gone back')
      await button(page, 'Крок назад').click()
      check((await now(page)) === '2255|506|2200|6066|5|', await now(page))
      await button(page, 'Крок назад').click()

      // The whole level, and all of it back again.
      const steps = [start]
      let several = 0
      for (let i = 0; i < 40; i++) {
        const [from, to] = await hinted(page)
        const before = steps.at(-1).split('|')
        const fits = Math.min(group(before[from]), 4 - before[to].length)
        check((await page.locator('.j-ghost').count()) === fits, 'the hint shows another number of sweets')
        if (fits > 1) several++
        await tap(page, [from])
        const wanted = before.map((k, jar) => (jar === Number(from) ? k.slice(0, -fits) : jar === Number(to) ? k + before[from].slice(-fits) : k)).join('|')
        if (wanted.split('|').every((k) => !k || /^(.)\1{3}$/.test(k))) break
        await tap(page, [to])
        check((await now(page)) === wanted, `${await now(page)} instead of ${wanted}`)
        steps.push(wanted)
      }
      check(several > 1, 'no group in the whole level')
      // The first one only puts down what is up.
      for (const step of [steps.at(-1), ...steps.toReversed().slice(1)]) {
        await button(page, 'Крок назад').click()
        check((await now(page)) === step, `a step back leads to ${await now(page)} instead of ${step}`)
      }
      await goHome(page, false)
      return errors
    },

    async 'steps back, starting again and what is not allowed'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openJars(page)
      const start = await now(page)
      const steps = [start]
      for (let i = 0; i < 3; i++) {
        await tap(page, await hinted(page))
        steps.push(await now(page))
      }
      check(new Set(steps).size === 4, `the hints led nowhere: ${steps}`)
      await button(page, 'Почати рівень спочатку').click()
      check((await now(page)) === start, 'starting again gives another level')
      for (const step of steps.toReversed()) {
        await button(page, 'Крок назад').click()
        check((await now(page)) === step, `a step back leads to ${await now(page)} instead of ${step}`)
      }
      // From full to full: the sweet stays up and nothing is lost.
      await tap(page, [0, 1])
      check((await now(page)) === start && (await page.locator('[data-up]').count()) === 2, 'a sweet went into a full jar')
      await tap(page, [0])
      check(!(await page.locator('[data-up]').count()), 'the sweet does not go back')
      return errors
    },

    async 'nothing leads on: it says so and shows the way back'({ address }) {
      const { open, errors } = await phone(address, () => localStorage.setItem('jars', '90'))
      const page = await open()
      await openJars(page)
      const advice = page.locator('.j-tools p')
      for (let i = 0; i < 80 && !(await page.locator('[data-advice=stuck]').count()); i++) await tap(page, carelessMove((await now(page)).split('|')))
      check((await advice.innerText()) === 'Ходів більше немає', await advice.innerText())
      let back = 0
      for (; back < 80 && (await advice.count()); back++) await button(page, 'Крок назад').click()
      check(back > 0 && !(await advice.count()), 'the way back never ends')
      await hinted(page)
      return errors
    },

    async 'a new version arrives during a level'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await stored(page)
      await openJars(page)
      await tap(page, await hinted(page))
      const before = await now(page)
      state.folder = nextVersion
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      await page.waitForTimeout(500)
      check((await now(page)) === before, `the level was disturbed: ${await now(page)}`)
      state.down = true
      await finish(page)
      await picturesAreThere(page)
      await page.close()
      const next = await open()
      check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
      await openJars(next)
      check((await sign(next)) === 'Рівень 2', `the new version starts with ${await sign(next)}`)
      return errors
    },

    async 'leaving does not ask when nothing would be lost'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const again = async (asks) => {
        await goHome(page, asks)
        await openJars(page)
      }
      await openJars(page)
      await again(false)
      await tap(page, [0])
      await again(false)
      await tap(page, await hinted(page))
      await button(page, 'Крок назад').click()
      await again(false)
      await tap(page, await hinted(page))
      await button(page, 'Почати рівень спочатку').click()
      await again(false)
      await tap(page, await hinted(page))
      await again(true)
      // Solved, and the end screen is still to come.
      for (let i = 0; i < 20 && !(await solved(page)); i++) await tap(page, await hinted(page))
      await again(false)
      check((await sign(page)) === 'Рівень 2', await sign(page))
      await finish(page)
      await button(page, 'Далі').click()
      await jarsArrived(page)
      await again(false)
      await finish(page)
      await button(page, 'Далі').click()
      await jarsArrived(page)
      await tap(page, await hinted(page))
      await again(true)
      return errors
    },

    async 'leaving asks first'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const question = page.getByRole('alertdialog')
      await openJars(page)
      await tap(page, await hinted(page))
      const before = await now(page)
      for (const leave of [() => button(page, 'До ігор').click(), () => page.goBack()]) {
        await leave()
        await question.waitFor()
        check(await page.evaluate(() => [...document.querySelectorAll('[data-jar]')].every((b) => b.closest('[inert]'))), 'a jar behind the question can be reached')
        await button(page, 'Граємо далі').click()
        await question.waitFor({ state: 'detached' })
        check((await now(page)) === before, 'the level changed')
      }
      return errors
    },

    async 'the sound button'({ address }) {
      const { open, errors } = await phone(address, () => {
        window.notes = 0
        const real = BaseAudioContext.prototype.createOscillator
        BaseAudioContext.prototype.createOscillator = function () {
          window.notes++
          return real.call(this)
        }
      })
      const page = await open()
      await openJars(page)
      const heard = async (jars) => {
        const before = await page.evaluate(() => window.notes)
        await tap(page, jars)
        await page.waitForTimeout(100)
        return (await page.evaluate(() => window.notes)) - before
      }
      check((await heard([0, 3])) > 0, 'nothing is heard')
      await button(page, 'Вимкнути звук').click()
      await page.waitForTimeout(300)
      check((await heard([1, 4])) === 0, 'heard although the sound is off')
      await button(page, 'Увімкнути звук').click()
      check((await heard([0])) > 0, 'nothing is heard after switching it on again')
      return errors
    },

    async 'a double tap on Далі leaves the new level alone, and the first jar answers'({ address }) {
      const { open, errors } = await phone(address, () => delete Navigator.prototype.serviceWorker)
      const page = await open()
      await openJars(page)
      await finish(page)
      await page.waitForTimeout(600)
      const { x, y, width, height } = await button(page, 'Далі').boundingBox()
      await page.mouse.dblclick(x + width / 2, y + height / 2, { delay: 40 })
      await jarsArrived(page)
      const at = await page.locator('[data-jar="0"]').boundingBox()
      await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2)
      check((await sign(page)) === 'Рівень 2', await sign(page))
      check(await page.locator('[data-jar="0"][data-lifted]').count(), 'the first jar did not answer')
      return errors
    },

    ...Object.fromEntries([150, 300, 450].map((ms) => [`fingers drum on the jars every ${ms} ms for 20 seconds`, async ({ address }) => {
      const { open, errors } = await phone(address, () => localStorage.setItem('jars', '50'))
      const page = await open()
      await openJars(page)
      await page.evaluate(() => {
        const all = () => [...document.querySelectorAll('[data-jar]')].map((j) => j.dataset.kinds).join('').split('').sort().join('')
        const wanted = all()
        const seen = (window.drummed = { wrong: [], moves: 0, last: '' })
        const look = () => {
          const ids = [...document.querySelectorAll('[data-sweet]')].map((s) => s.dataset.sweet)
          const position = [...document.querySelectorAll('[data-jar]')].map((j) => j.dataset.kinds).join('|')
          if (all() !== wanted || new Set(ids).size !== wanted.length || ids.length !== wanted.length) seen.wrong.push(position)
          if (position !== seen.last) seen.moves++
          seen.last = position
        }
        new MutationObserver(look).observe(document.querySelector('[data-board]'), { subtree: true, childList: true, attributes: true, attributeFilter: ['data-kinds', 'data-in'] })
      })
      const places = await page.$$eval('[data-jar]', (l) => l.map((b) => b.getBoundingClientRect()).map((r) => [r.x + r.width / 2, r.y + r.height / 2]))
      let n = ms
      const some = (count) => (n = (n * 16807) % 2147483647) % count
      const advice = page.locator('[data-advice]')
      let taps = 0
      for (const started = Date.now(); Date.now() - started < 20_000; taps++) {
        if (await advice.count()) await button(page, 'Крок назад').click()
        // Most of the taps hit a jar that takes what is up, or put it down again: otherwise hardly anything would move.
        const fits = some(4) ? await page.evaluate(() => {
          const up = document.querySelector('[data-lifted]')
          const light = [...document.querySelectorAll('.j-jar:not(.j-front)')].flatMap((jar, i) => (jar.dataset.light ? [i] : []))
          return up && !light.length ? [Number(up.dataset.jar)] : light
        }) : []
        await page.mouse.click(...places[fits.length ? fits[some(fits.length)] : some(places.length)])
        await new Promise((r) => setTimeout(r, Math.max(0, started + (taps + 1) * ms - Date.now())))
      }
      const { wrong, moves } = await page.evaluate(() => drummed)
      check(!wrong.length, `sweets lost or doubled: ${wrong[0]}`)
      check(taps > 12_000 / ms && moves > 8, `${taps} taps led to ${moves} moves`)
      // From wherever that has led, the level can still be played to its end.
      await button(page, 'Підказка').click({ timeout: 2000 }).catch(() => {})
      while (await advice.count()) await button(page, 'Крок назад').click()
      await finish(page)
      return errors
    }])),

    async 'with the keyboard and without seeing it'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const spoken = () => page.locator('[aria-live]').innerText()
      const says = async (wanted) => check(wanted.test(await spoken()), `"${await spoken()}" instead of ${wanted}`)
      await openJars(page)
      await says(/^Рівень 1$/)
      const labels = await page.$$eval('[data-jar]', (l) => l.map((b) => b.ariaLabel))
      check(labels.every((l, i) => new RegExp(`^Баночка ${i + 1}, (порожня|зверху вниз: ([а-яіїєґ]+(, )?){4})$`).test(l)), labels.join('; '))
      const reached = new Set()
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
        reached.add(await page.evaluate(() => document.activeElement.dataset.jar))
      }
      check([...reached].filter((j) => j !== undefined).length === 5, `the keyboard reaches ${[...reached]}`)
      const press = async (jar) => {
        await page.locator(`[data-jar="${jar}"]`).focus()
        await page.keyboard.press('Enter')
      }
      const [from, to] = await hinted(page)
      await says(/^Підказка: з баночки \d у баночку \d$/)
      await press(from)
      await says(/^Піднято: [а-яіїєґ]+(, разом \d)?, баночка \d$/)
      await press(to)
      await says(/^[а-яіїєґ]+(, разом \d)?: тепер у баночці \d/)
      for (let i = 0; i < 20 && !(await solved(page)); i++) for (const jar of await hinted(page)) await press(jar)
      await until('the end in words', async () => (await spoken()) === 'Виграє Пряник')
      await page.getByRole('heading', { name: 'Готово! Виграє Пряник', exact: true }).waitFor()
      return errors
    },
  }
}
