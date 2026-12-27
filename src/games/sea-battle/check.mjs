import { PAUSE_MS, boatsHere, bothHide, emptyOf, itsMe, lookAt, mayLook } from './layout.mjs'

export default ({ engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, fingers }) => {
  /** Up to the cover for passing the phone, or against the robot up to hiding. */
  const openSea = async (page, size = 6, level) => {
    await enter(page, 'Морський бій')
    await button(page, level ? 'З роботом' : 'Удвох').click()
    await button(page, `Море ${size} на ${size}`).click()
    await button(page, level ?? 'Грати').click()
    if (!level) return
    await page.locator('.sb-hide').waitFor()
    await page.waitForTimeout(PAUSE_MS)
  }
  const openTwoHiding = async (page) => {
    await openSea(page)
    await itsMe(page)
  }
  const openTwo = async (page, size) => {
    await openSea(page, size)
    const boats = await bothHide(page)
    await mayLook(page)
    return boats
  }
  /** The toy of this game comes to lie under the button, and a tap right after it would be the end of a double tap. */
  const leave = async (page) => {
    await page.locator('.o-leave-go').click()
    await page.waitForTimeout(PAUSE_MS)
  }
  const known = (page) => page.$$eval('[data-square]', (l) => l.map((x) => x.dataset.known?.[0] ?? '-').join(''))
  const onTurn = (page) => page.locator('.sb-sea').getAttribute('data-turn')
  const miss = async (page, cell) => {
    const before = await onTurn(page)
    await lookAt(page, cell)
    await until('the other player', async () => (await onTurn(page)) !== before)
    await mayLook(page)
  }
  const spoken = (page) => page.locator('[aria-live]').innerText()
  const score = (page) => page.$$eval('.sb-panel .spoken, .sb-ends .spoken', (l) => l.map((x) => x.textContent).join('; '))
  /** Boats that are drawn anywhere, large or on a map, although nobody has found them. */
  const hiddenShown = (page) => page.locator('.sb-boat:not([data-found]), .sb-map-boat:not([data-found])').count()

  /** Both have a turn, then the first player finds everything. */
  async function playTwo(page) {
    const { X, O } = await openTwo(page)
    await miss(page, emptyOf(O, 6)[0])
    await lookAt(page, X[0][0])
    check((await onTurn(page)) === 'O', 'whoever hits does not go again')
    await miss(page, emptyOf(X, 6)[0])
    for (const cell of O.flat()) await lookAt(page, cell)
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    check((await page.locator('.sb-ends .sb-map').count()) === 2, 'the end does not show both seas')
    check((await page.locator('.sb-ends [data-mark=X] .sb-map-boat:not([data-found])').count()) === X.length, 'the end hides the boats nobody has found')
    check((await score(page)) === 'Пряник: ще сховано корабликів: 4, перемог: 1; Пампух: ще сховано корабликів: 0, перемог: 0', await score(page))
  }

  /** A simple player: beside a hit, otherwise anywhere. Both may win. */
  async function playRobot(page, level) {
    await openSea(page, 6, level)
    const mine = (await boatsHere(page)).length
    await button(page, 'Готово').click()
    let robotSeen = false
    for (const started = Date.now(); !(await button(page, 'Ще раз').count()); ) {
      check(Date.now() - started < 150_000, `the game does not end: ${await known(page)}`)
      if ((await onTurn(page)) === 'O') {
        if (!robotSeen) check((await page.locator('.sb-boat').count()) === mine, 'the own boats are not there while the robot looks')
        robotSeen = true
        await page.waitForTimeout(150)
        continue
      }
      const next = await page.evaluate(() => {
        const cells = [...document.querySelectorAll('[data-square]')], open = cells.flatMap((c, i) => (c.dataset.known || c.ariaDisabled ? [] : [i]))
        const hits = cells.flatMap((c, i) => (c.dataset.known === 'hit' ? [i] : []))
        const beside = open.filter((i) => hits.some((h) => Math.abs((h % 6) - (i % 6)) + Math.abs(Math.floor(h / 6) - Math.floor(i / 6)) === 1))
        return (beside.length ? beside : open)[Math.floor(Math.random() * (beside.length || open.length))]
      })
      if (next === undefined) await page.waitForTimeout(100)
      else await lookAt(page, next).catch(() => {})
    }
    check(robotSeen, 'the robot was never on')
    await picturesAreThere(page)
    check((await page.locator('.sb-ends .sb-map').count()) === 2, 'the end does not show both seas')
  }

  return {
    async 'two players, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await playTwo(page)
      await stored(page)
      await playTwo(await offlineStart({ state, open, page }, 'Граймо!'))
      return errors
    },

    async 'against the robot, offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await stored(page)
      await playRobot(await offlineStart({ state, open, page }, 'Граймо!'), 'Важко')
      return errors
    },

    async 'hiding shows the boats only to whoever hides them'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const nothingBehind = async (when) => check((await page.locator('.sb-boat, .sb-map-boat').count()) === 0, `${when}: boats behind the cover`)
      await openSea(page)
      await nothingBehind('at the start')
      // A double tap on "Грати", and a tap beside the button.
      await page.touchscreen.tap(30, 500)
      check(await page.locator('.sb-pass').count(), 'a tap beside the button opens the sea')
      await itsMe(page)
      const first = JSON.stringify(await boatsHere(page))
      await leaveAndReturn(page)
      await page.locator('.sb-pass').waitFor()
      await nothingBehind('after the background')
      check((await page.locator('.sb-pass h2').innerText()) === 'Ховає Пряник', 'the cover names another player')
      await itsMe(page)
      check(JSON.stringify(await boatsHere(page)) === first, 'the boats have moved behind the cover')
      await button(page, 'Готово').click()
      await page.locator('.sb-pass').waitFor()
      await nothingBehind('between the players')
      check((await page.locator('.sb-pass h2').innerText()) === 'Ховає Пампух', 'the cover does not name the other player')
      check(await page.evaluate(() => [...document.querySelectorAll('.o-behind button')].every((b) => b.closest('[inert]'))), 'something behind the cover can be reached')
      await itsMe(page)
      check(JSON.stringify(await boatsHere(page)) !== first, 'the second player sees the boats of the first')
      await page.reload()
      await page.locator('.kit[data-view=shop]').waitFor()
      await nothingBehind('after a reload')
      check(!/boat|sea/.test(await page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))), 'boats are stored')
      return errors
    },

    async 'a double tap on «Це я!» leaves the boats alone'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openSea(page)
      await page.locator('.sb-pass').waitFor()
      await page.waitForTimeout(PAUSE_MS)
      const turned = await page.evaluate(async () => {
        // At once when the boats are there, however busy the computer is.
        const there = new Promise((done) => new MutationObserver(() => document.querySelector('.sb-hide') && done()).observe(document.body, { childList: true, subtree: true }))
        document.querySelector('.sb-pass .o-main').click()
        await there
        const names = () => [...document.querySelectorAll('.sb-hide .sb-boat')].map((b) => b.ariaLabel + b.style.cssText).join()
        const before = names(), boat = document.querySelector('.sb-hide .sb-boat'), { x, y, width, height } = boat.getBoundingClientRect()
        for (const type of ['pointerdown', 'pointerup']) boat.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', clientX: x + width / 2, clientY: y + height / 2 }))
        await new Promise((r) => setTimeout(r, 100))
        return names() !== before
      })
      check(!turned, 'the second tap has turned a boat')
      return errors
    },

    async 'fingers that drum on «Грати» get to the sea'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      for (const rhythm of [150, 300, 400]) {
        await enter(page, 'Морський бій')
        const { x, y, width, height } = await button(page, 'Грати').boundingBox()
        const started = Date.now()
        while (!(await page.locator('.sb-hide').count())) {
          check(Date.now() - started < 8000, `every ${rhythm} ms: the sea does not open`)
          await page.mouse.click(x + width / 2, y + height / 2)
          await page.waitForTimeout(rhythm)
        }
        await page.reload()
        await page.locator('h1').waitFor()
      }
      return errors
    },

    async 'the robot waits while the phone lies on its side'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openSea(page, 6, 'Легко')
      await button(page, 'Готово').click()
      await mayLook(page)
      await page.evaluate(async () => {
        while (document.querySelector('.sb-sea').dataset.turn === 'X') {
          document.querySelector('[data-square]:not([aria-disabled])')?.click()
          await new Promise((r) => setTimeout(r, 20))
        }
      })
      await page.setViewportSize({ width: 852, height: 393 })
      await page.locator('.turn-phone').waitFor()
      // The page may hear of it a moment after the style sheet.
      await page.waitForTimeout(300)
      const before = await known(page)
      await page.waitForTimeout(3000)
      check((await known(page)) === before && (await onTurn(page)) === 'O', 'the robot has played on')
      await page.setViewportSize({ width: 393, height: 852 })
      await until('the robot goes on', async () => (await known(page)) !== before)
      return errors
    },

    async 'a second finger does not take a boat out of the first one'({ address }) {
      // Fingers made by a script cannot be captured.
      const { open, errors } = await phone(address, () => (Element.prototype.setPointerCapture = () => {}))
      const page = await open()
      await openTwoHiding(page)
      const wrong = await page.evaluate(async () => {
        const grid = document.querySelector('.sb-hide'), box = grid.getBoundingClientRect(), boat = grid.querySelector('.sb-boat').getBoundingClientRect()
        const finger = async (type, pointerId, clientX, clientY) => {
          grid.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch', pointerId, clientX, clientY }))
          await new Promise(requestAnimationFrame)
        }
        const held = () => !!grid.querySelector('[data-held]'), [x, y] = [boat.left + 20, boat.top + 20]
        const across = boat.left < box.left + box.width / 2 ? box.right - 60 : box.left + 60, middle = box.top + box.height / 2
        await finger('pointerdown', 1, x, y)
        await finger('pointermove', 1, across, middle)
        if (!held()) return 'the first finger holds nothing'
        await finger('pointerdown', 2, box.right - 20, box.bottom - 20)
        await finger('pointerup', 2, box.right - 20, box.bottom - 20)
        if (!held()) return 'the boat has fallen'
        await finger('pointerup', 1, across, middle)
        return held() ? 'the boat hangs on' : null
      })
      check(!wrong, wrong)
      return errors
    },

    async 'a finger that rests on the sea does not stop the others'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openSea(page, 10)
      await itsMe(page)
      const HIDE = '.sb-hide'
      // One boat is held by a thumb, another one is taken by a finger.
      const boats = await boatsHere(page)
      const at = (cell) => [((cell % 10) + 0.5) / 10, (Math.floor(cell / 10) + 0.5) / 10]
      const before = JSON.stringify(boats)
      await fingers(page, HIDE, ['pointerdown', 1, ...at(boats[0][0]), 0], ['pointerup', 1, ...at(boats[0][0]), 3000])
      check(JSON.stringify(await boatsHere(page)) === before, 'a thumb that has only rested turns a boat')
      await fingers(page, HIDE, ['pointerdown', 2, ...at(boats[0][0]), 10_000], ['pointerdown', 3, ...at(boats[1][0]), 11_500], ['pointermove', 3, 0.5, 0.5, 11_600])
      check(await page.locator('.sb-hide [data-held]').count(), 'a thumb stops the finger that drags a boat')
      await fingers(page, HIDE, ['pointerup', 3, 0.5, 0.5, 11_700], ['pointerup', 2, ...at(boats[0][0]), 14_000])
      check(JSON.stringify((await boatsHere(page))[0]) === JSON.stringify(boats[0]), 'the thumb has turned its boat')
      await page.waitForTimeout(PAUSE_MS)
      await button(page, 'Готово').click()
      await itsMe(page)
      await button(page, 'Готово').click()
      await mayLook(page)
      const GRID = '.sb-grid[data-aimed]'
      const tap = (id, cell, ms) => [['pointerdown', id, ...at(cell), ms], ['pointerup', id, ...at(cell), ms + 80]]
      await fingers(page, GRID, ['pointerdown', 4, ...at(99), 30_000], ...tap(5, 44, 31_500))
      check(/^-+$/.test(await known(page)), 'the first tap beside a thumb looks')
      await fingers(page, GRID, ...tap(6, 44, 32_500), ['pointerup', 4, ...at(99), 33_000])
      const seen = await known(page)
      check(seen[44] !== '-' && seen[99] === '-', `the tap beside a thumb does not count: ${seen}`)
      return errors
    },

    async 'the late second half of a double tap on «Граємо далі» looks at nothing'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      // The question comes before the first touch of the sea.
      await openTwo(page, 10)
      await button(page, 'До ігор').click()
      const stay = page.locator('.o-leave-stay')
      await stay.waitFor()
      // The card grows as it comes. Measured on the way, the finger would come down in one place and be lifted in another.
      await page.waitForFunction(() => !document.querySelector('.o-leave-card').getAnimations().length)
      // The button and this square lie on the same place of the screen, as far as the taps can tell.
      const box = await page.locator('[data-square="44"]').boundingBox(), over = await stay.boundingBox()
      const place = [(box.x + box.width / 2 - over.x) / over.width, (box.y + box.height / 2 - over.y) / over.height]
      await fingers(page, '.o-leave-stay', ['pointerdown', 1, ...place, 0], ['pointerup', 1, ...place, 60], ['click', 1, ...place, 60])
      await stay.waitFor({ state: 'detached' })
      const again = (from, to) => fingers(page, '[data-square="44"]', ['pointerdown', 2, 0.5, 0.5, from], ['pointerup', 2, 0.5, 0.5, to], ['click', 2, 0.5, 0.5, to])
      await again(500, 620)
      check(/^-+$/.test(await known(page)), 'a square is looked at without aiming')
      await again(2000, 2100)
      check((await page.locator('.sb-aim').count()) && /^-+$/.test(await known(page)), 'the next tap does not aim')
      await again(3000, 3100)
      check(!/^-+$/.test(await known(page)), 'the tap after that does not look')
      return errors
    },

    async 'nothing in the page gives a hidden boat away'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const pages = [], fleets = []
      const look = async (when) => {
        check((await hiddenShown(page)) === 0, `${when}: a hidden boat is drawn`)
        // Every square nobody has looked at is the same as all others, but for its place.
        const kinds = await page.$$eval('[data-square]:not([data-known])', (l) => [...new Set(l.map((x) => x.outerHTML.replace(/\d+/g, '')))])
        check(kinds.length <= 1, `${when}: untouched squares differ: ${kinds.join(' | ')}`)
      }
      for (let i = 0; i < 2; i++) {
        const boats = await openTwo(page, 8)
        fleets.push(JSON.stringify(boats))
        // Two games that differ only in where the boats lie are the same page, to the last letter.
        await page.mouse.move(0, 0)
        pages.push(await page.evaluate(() => { document.activeElement.blur(); return document.querySelector('#root').outerHTML }))
        await look('at the start')
        if (i) {
          await miss(page, emptyOf(boats.O, 8)[0])
          await look('after a miss')
          await lookAt(page, boats.X[0][1])
          await look('after a hit')
          for (const cell of boats.X[0]) await lookAt(page, cell)
          await look('after a whole boat')
          check((await page.locator('.sb-sea .sb-boat').count()) === 1, 'the found boat is not there')
          await leaveAndReturn(page)
          check(!(await page.locator('.sb-pass').count()), 'a cover during the game')
          // The squares around the found boat are open already, wherever it lies.
          const seen = await known(page)
          await miss(page, emptyOf(boats.X, 8).findLast((cell) => seen[cell] === '-'))
          await look('back at the first sea')
        } else {
          await button(page, 'До ігор').click()
          await leave(page)
        }
      }
      check(fleets[0] !== fleets[1], 'the boats lie where they lay before')
      check(pages[0] === pages[1], 'the page depends on where the boats lie')
      return errors
    },

    async 'a tap for the last square does not count for the next player'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const { O } = await openTwo(page)
      const at = async (cell) => {
        const b = await page.locator(`[data-square="${cell}"]`).boundingBox()
        return [b.x + b.width / 2, b.y + b.height / 2]
      }
      const [first, second] = emptyOf(O, 6)
      const [one, two] = [await at(first), await at(second)]
      await page.touchscreen.tap(...one)
      // Impatient fingers for as long as the sea belongs to nobody. In the page, so that none of them comes later.
      await page.evaluate(async (cell) => {
        while (document.querySelector('.sb-sea[data-turn=X], .sb-turn')) {
          document.querySelector(`[data-square="${cell}"]`).click()
          await new Promise((r) => setTimeout(r, 20))
        }
      }, second)
      const early = await known(page)
      check((await onTurn(page)) === 'O' && /^-+$/.test(early), `the next player has already looked: ${early}`)
      await page.waitForTimeout(100)
      await page.touchscreen.tap(...two)
      await until('the first look of the next player', async () => /[hfm]/.test(await known(page)))
      await button(page, 'До ігор').click()
      await leave(page)

      // Against the robot no sign stands between the seas, but the first moment does not count either.
      await openSea(page, 6, 'Легко')
      await button(page, 'Готово').click()
      await mayLook(page)
      const fromBefore = await page.evaluate(async () => {
        const sea = () => document.querySelector('.sb-sea').dataset.turn
        const wait = (ms) => new Promise((r) => setTimeout(r, ms))
        while (sea() === 'X') {
          document.querySelectorAll('[data-square]:not([aria-disabled])')[0]?.click()
          await wait(20)
        }
        while (sea() === 'O') await wait(5)
        const looked = () => document.querySelectorAll('[data-known]').length
        const before = looked(), changed = performance.now()
        while (performance.now() - changed < 250) {
          document.querySelectorAll('[data-square]:not([data-known])')[0].click()
          await wait(20)
        }
        return looked() - before
      })
      check(fromBefore === 0, 'a tap from the turn of the robot counts')
      await button(page, 'До ігор').click()
      await leave(page)

      // Small squares: the first tap aims, the second one looks.
      await openTwo(page, 10)
      const spot = await at(44)
      await page.touchscreen.tap(...spot)
      await page.locator('.sb-aim').waitFor()
      check(/^-+$/.test(await known(page)), 'a small square is looked at with the first tap')
      await page.touchscreen.tap(...spot)
      await until('the look', async () => !/^-+$/.test(await known(page)))
      return errors
    },

    async 'drumming fingers do not take the turn of the next player'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openTwo(page)
      for (const rhythm of [150, 300, 450]) {
        const before = await onTurn(page)
        // In the page, so that a busy computer does not turn the rhythm into a pause.
        const wrong = await page.evaluate(async (rhythm) => {
          const turn = () => document.querySelector('.sb-sea').dataset.turn, looked = () => document.querySelectorAll('.sb-sea [data-known]').length
          const drum = async () => {
            const free = [...document.querySelectorAll('[data-square]:not([data-known])')], square = free[Math.floor(Math.random() * free.length)]
            square.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }))
            square.click()
            await new Promise((r) => setTimeout(r, rhythm))
          }
          const first = turn()
          while (turn() === first) await drum()
          const was = looked()
          for (const started = performance.now(); performance.now() - started < 1800; ) await drum()
          if (turn() === first) return 'the turn went back'
          if (looked() !== was) return 'somebody has looked for the next player'
          return document.querySelector('.sb-turn') ? null : 'the sign is gone too early'
        }, rhythm)
        check(!wrong, `every ${rhythm} ms: ${wrong}`)
        await mayLook(page)
        check((await onTurn(page)) !== before, 'the next player is not on')
      }
      // Fingers that never rest do not stop the game.
      const waited = await page.evaluate(async () => {
        const free = () => document.querySelectorAll('[data-square]:not([data-known])')
        while (!document.querySelector('.sb-turn')) (free()[0].click(), await new Promise((r) => setTimeout(r, 100)))
        const came = performance.now()
        while (document.querySelector('.sb-turn') && performance.now() - came < 6000) {
          free()[0].dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }))
          await new Promise((r) => setTimeout(r, 100))
        }
        return performance.now() - came
      })
      check(waited > 2500 && waited < 4000, `the sign stayed for ${Math.round(waited)} ms`)
      return errors
    },

    async 'a new version arrives during a game'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await stored(page)
      const { O } = await openTwo(page)
      await lookAt(page, O[0][0])
      const before = await known(page)
      state.folder = nextVersion
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      await page.waitForTimeout(500)
      check((await known(page)) === before && before.includes('h'), `the game was disturbed: ${before} ${await known(page)}`)
      state.down = true
      for (const cell of O.flat()) await lookAt(page, cell)
      await button(page, 'Ще раз').waitFor()
      await picturesAreThere(page)
      await page.close()
      const next = await open()
      check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
      await playTwo(next)
      return errors
    },

    async 'leaving asks first, then the score starts from zero'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const question = page.getByRole('alertdialog')
      await playTwo(page)
      await button(page, 'Ще раз').click()
      await page.locator('.sb-pass').waitFor()
      check((await page.locator('.sb-pass h2').innerText()) === 'Ховає Пампух', 'the same player begins again')
      const { X } = await bothHide(page)
      await mayLook(page)
      check((await onTurn(page)) === 'O', 'the same player looks first again')
      await lookAt(page, X[0][0])
      const before = await known(page)
      // The button in the app and the "back" of the phone.
      for (const leave of [() => button(page, 'До ігор').click(), () => page.goBack()]) {
        await leave()
        await question.waitFor()
        check(await page.evaluate(() => [...document.querySelectorAll('[data-square]')].every((b) => b.closest('[inert]'))), 'a square behind the question can be reached')
        await button(page, 'Граємо далі').click()
        await question.waitFor({ state: 'detached' })
        check((await known(page)) === before, `the game changed: ${await known(page)}`)
      }
      await button(page, 'До ігор').click()
      await leave(page)
      await openTwo(page)
      check((await score(page)) === 'Пряник: ще сховано корабликів: 4, перемог: 0; Пампух: ще сховано корабликів: 4, перемог: 0', await score(page))
      check(/^-+$/.test(await known(page)), 'the old sea is still there')
      await button(page, 'До ігор').click()
      await leave(page)

      // The question also comes over the cover, and the robot waits behind it.
      await openSea(page)
      await itsMe(page)
      await button(page, 'Готово').click()
      await page.locator('.sb-pass').waitFor()
      await page.goBack()
      await question.waitFor()
      await leave(page)
      await openSea(page, 6, 'Легко')
      await button(page, 'Готово').click()
      while ((await onTurn(page)) === 'X') {
        const free = await page.$$eval('[data-square]:not([aria-disabled])', (l) => l.map((x) => Number(x.dataset.square)))
        if (free.length) await lookAt(page, free[0]).catch(() => {})
        await page.waitForTimeout(100)
      }
      await button(page, 'До ігор').click()
      const waits = await known(page)
      await page.waitForTimeout(3000)
      check((await known(page)) === waits, 'the robot plays behind the question')
      await button(page, 'Граємо далі').click()
      await until('the robot', async () => (await known(page)) !== waits)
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
      const { O } = await openTwo(page)
      const notes = () => page.evaluate(() => window.notes)
      const before = await notes()
      await lookAt(page, O[0][0])
      await until('the sound of a cherry', async () => (await notes()) > before)
      await button(page, 'Вимкнути звук').click()
      await page.waitForTimeout(300)
      const quiet = await notes()
      await lookAt(page, O[0][1])
      await lookAt(page, O[0][2])
      await page.waitForTimeout(300)
      check((await notes()) === quiet, 'sound although it is off')
      await button(page, 'Увімкнути звук').click()
      await page.waitForTimeout(300)
      const again = await notes()
      await lookAt(page, O[1][0])
      await until('the sound of a cherry again', async () => (await notes()) > again)
      return errors
    },

    async 'with the keyboard and without seeing it'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const says = async (wanted) => check((await spoken(page)) === wanted, `"${await spoken(page)}" instead of "${wanted}"`)
      const label = (cell) => page.locator(`[data-square="${cell}"]`).getAttribute('aria-label')
      const place = (cell) => `Ряд ${Math.floor(cell / 6) + 1}, місце ${(cell % 6) + 1}`
      const focused = () => page.evaluate(() => document.activeElement.dataset.square)
      await openSea(page)
      await until('the focus on the cover', () => page.evaluate(() => document.activeElement.textContent === 'Це я!'))
      await page.waitForTimeout(PAUSE_MS)
      await page.keyboard.press('Enter')
      await page.locator('.sb-hide').waitFor()
      await says('Ховає Пряник')
      const labels = await page.$$eval('.sb-hide .sb-boat', (l) => l.map((b) => b.ariaLabel))
      check(labels.length === 4 && labels.every((l) => /^Кораблик на \d, (стоїть|лежить)\. Ряд \d, місце \d\./.test(l)), labels.join('; '))
      // Arrows move a boat, Enter turns it.
      const moved = async (key) => {
        const before = JSON.stringify(await boatsHere(page))
        await page.keyboard.press(key)
        return JSON.stringify(await boatsHere(page)) !== before
      }
      let answers = 0
      // One boat alone may lie in a corner, hemmed in by the others.
      for (const boat of [3, 2, 1, 0]) {
        await page.locator('.sb-hide .sb-boat').nth(boat).focus()
        for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']) if (await moved(key)) answers++
        if (answers >= 2) break
      }
      check(answers >= 2, 'the arrows do not move a boat')
      const X = await boatsHere(page)
      await page.waitForTimeout(PAUSE_MS)
      await button(page, 'Готово').press('Enter')
      await itsMe(page)
      const O = await boatsHere(page)
      await button(page, 'Готово').press('Enter')
      await mayLook(page)
      await says('Ходить Пряник')
      check(await page.evaluate(() => document.activeElement.matches('[data-board]')), 'the keyboard lost its place when the search began')
      check((await page.locator('[data-board]').getAttribute('aria-label')) === 'Море Пампуха', 'the sea does not say whose it is')
      check(await page.$$eval('[data-square]', (l) => l.every((x, i) => x.ariaLabel === `Ряд ${Math.floor(i / 6) + 1}, місце ${(i % 6) + 1}, ще не шукали`)), 'an untouched square does not say so')

      // Safari reaches buttons only with the option key.
      const reached = new Set()
      for (let i = 0; i < 36; i++) {
        await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
        reached.add(await focused())
      }
      check(reached.size === 36 && !reached.has(undefined), `the keyboard reaches ${[...reached]}`)
      await page.locator('[data-square="14"]').focus()
      for (const [key, cell] of [['ArrowRight', 15], ['ArrowDown', 21], ['ArrowLeft', 20], ['ArrowUp', 14]]) {
        await page.keyboard.press(key)
        check((await focused()) === `${cell}`, `${key} leads to ${await focused()}`)
      }

      await lookAt(page, O[0][0])
      await says(`Пряник: ${place(O[0][0])}, влучно`)
      check((await label(O[0][0])) === `${place(O[0][0])}, влучно`, await label(O[0][0]))
      for (const cell of O[0].slice(1)) await lookAt(page, cell)
      const end = O[0].at(-1)
      await says(`Пряник: ${place(end)}, знайдений кораблик`)
      const near = await page.locator('[data-known=near]').first().getAttribute('aria-label')
      check(near.endsWith('порожньо'), near)
      const known = await page.$$eval('[data-square]', (l) => l.flatMap((x, i) => (x.dataset.known ? [i] : [])))
      const empty = emptyOf(O, 6).find((cell) => !known.includes(cell))
      await lookAt(page, empty)
      await says(`Пряник: ${place(empty)}, порожньо`)
      await until('the other player', async () => (await onTurn(page)) === 'O')
      await says(`Пряник: ${place(empty)}, порожньо. Ходить Пампух`)
      await mayLook(page)
      check((await focused()) === `${empty}`, 'the keyboard lost its place with the change of the turn')
      check((await page.locator('[data-board]').getAttribute('aria-label')) === 'Море Пряника', 'the sea does not say whose it is')
      for (const cell of X.flat()) await lookAt(page, cell)
      await says(`Пампух: ${place(X.flat().at(-1))}, знайдений кораблик. Виграє Пампух`)
      await page.getByRole('heading', { name: 'Перемога! Виграє Пампух', exact: true }).waitFor()
      return errors
    },
  }
}
