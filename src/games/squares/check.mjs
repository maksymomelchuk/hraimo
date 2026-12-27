export default ({ engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, boardArrived, fingers, countNotes }) => {
  const NAME = 'Солодкі квадратики'
  const openSquares = async (page, side = 3, level) => {
    await enter(page, NAME)
    if (level) await button(page, 'З роботом').click()
    await button(page, `Поле ${side} на ${side}`).click()
    await button(page, level ?? 'Грати').click()
    await boardArrived(page)
  }
  const line = (page, i) => page.locator(`[data-line-no="${i}"]`)
  const drawAll = async (page, lines) => {
    for (const i of lines) await line(page, i).click()
  }
  /** Who has drawn each line: those that lie, row by row, then those that stand. */
  const linesNow = (page) => page.$$eval('[data-line-no]', (l) => l.map((x) => x.dataset.mark ?? '-').join(''))
  const drawn = async (page) => [...(await linesNow(page))].flatMap((mark, i) => (mark === '-' ? [] : [i])).join()
  const free = async (page) => [...(await linesNow(page))].flatMap((mark, i) => (mark === '-' ? [i] : []))
  const hasTurn = async (page, mark) => (await page.locator(`.q-turn[data-mark="${mark}"]`).count()) > 0
  const squaresScore = (page) => page.$$eval('.q-score .spoken', (l) => l.map((x) => x.textContent).join('; '))
  const spoken = (page) => page.locator('[aria-live]').innerText()
  const says = async (page, wanted) => check((await spoken(page)) === wanted, `"${await spoken(page)}" instead of "${wanted}"`)

  async function squaresForTwo(page) {
    await openSquares(page)
    // Three lines around the first square, the fourth closes it.
    await drawAll(page, [0, 3, 12])
    check(await hasTurn(page, 'O'), 'a line without a square does not pass the turn')
    await drawAll(page, [13])
    check(await hasTurn(page, 'O'), 'whoever closes a square does not go again')
    check((await linesNow(page)).startsWith('X--O'), await linesNow(page))
    check((await page.locator('[data-spot="play-O"] [data-is="glad"]').evaluate((e) => getComputedStyle(e).opacity)) === '1', 'nobody is glad about a square')
    await drawAll(page, await free(page))
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    check((await squaresScore(page)) === 'Пряник: квадратиків 3, перемог 0; Пампух: квадратиків 6, перемог 1', await squaresScore(page))
  }

  async function squaresWithRobot(page, level) {
    await openSquares(page, 3, level)
    const over = async () => (await page.locator('[data-over], [data-view=party]').count()) > 0
    for (;;) {
      await until(`the robot, ${level}`, async () => (await over()) || (await hasTurn(page, 'X')))
      if (await over()) break
      const lines = await free(page)
      await line(page, lines[Math.floor(lines.length / 2)]).click()
    }
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    const [mine, robots] = (await squaresScore(page)).match(/(?<=квадратиків )\d+/g).map(Number)
    check(mine + robots === 9, await squaresScore(page))
    await button(page, 'До ігор').click()
  }

  /** A finger on the board, by places counted in squares from the first pearl. Only Chromium can be sent real touches that move, elsewhere it is the mouse. */
  async function fingerOn(page, side) {
    const box = await page.locator('.q-grid').boundingBox()
    const at = ([x, y]) => [box.x + (x * box.width) / side, box.y + (y * box.height) / side]
    const devtools = engine === 'chromium' && (await page.context().newCDPSession(page))
    const touch = (type, ...places) => devtools.send('Input.dispatchTouchEvent', { type, touchPoints: places.map(at).map(([x, y], id) => ({ x, y, id })) })
    const down = async (...place) => {
      if (devtools) return touch('touchStart', place)
      await page.mouse.move(...at(place))
      await page.mouse.down()
    }
    const move = (...place) => (devtools ? touch('touchMove', place) : page.mouse.move(...at(place), { steps: 4 }))
    const up = () => (devtools ? touch('touchEnd') : page.mouse.up())
    return {
      down,
      move,
      up,
      tap: (...place) => page.touchscreen.tap(...at(place)),
      /** Comes down while the first one stays where it is. */
      second: ([...first], [...place]) =>
        devtools
          ? touch('touchStart', first, place)
          : page.evaluate(([x, y]) => {
              const press = (type) => document.querySelector('.q-board').dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 77, pointerType: 'touch', button: 0, buttons: 1, clientX: x, clientY: y }))
              press('pointerdown')
              press('pointermove')
              press('pointerup')
            }, at(place)),
      shows: (wanted) => until(`line ${wanted} under the finger`, async () => (await page.$$eval('[data-shown]', (l) => l.map((x) => x.dataset.lineNo).join())) === wanted),
    }
  }

  return {
    async 'two players, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await squaresForTwo(page)
      await stored(page)
      await squaresForTwo(await offlineStart({ state, open, page }, 'Граймо!'))
      return errors
    },

    async 'against the robot on every level, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const everyLevel = () => Promise.all(['Легко', 'Середньо', 'Важко'].map(async (level) => {
        const page = await open()
        await squaresWithRobot(page, level)
        await stored(page)
      }))
      await everyLevel()
      state.down = true
      await everyLevel()
      return errors
    },

    async 'a new version arrives during a game'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await stored(page)
      await openSquares(page, 4)
      await drawAll(page, [0, 4, 20, 21])
      const before = await linesNow(page)
      state.folder = nextVersion
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      await page.waitForTimeout(500)
      check((await linesNow(page)) === before && (await drawn(page)) === '0,4,20,21', `the game was disturbed: ${before} ${await linesNow(page)}`)
      check(await hasTurn(page, 'O'), 'the turn has changed')
      state.down = true
      await drawAll(page, await free(page))
      await button(page, 'Ще раз').waitFor()
      await picturesAreThere(page)
      await page.close()
      const next = await open()
      check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
      await squaresForTwo(next)
      return errors
    },

    async 'leaving asks first, then the score starts from zero'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const question = page.getByRole('alertdialog')
      await squaresForTwo(page)
      await button(page, 'Ще раз').click()
      await boardArrived(page)
      check((await squaresScore(page)) === 'Пряник: квадратиків 0, перемог 0; Пампух: квадратиків 0, перемог 1', await squaresScore(page))
      check(await hasTurn(page, 'O'), 'the same player starts again')
      await drawAll(page, [5])
      // The button in the app and the "back" of the phone.
      for (const leave of [() => button(page, 'До ігор').click(), () => page.goBack()]) {
        await leave()
        await question.waitFor()
        check(await page.evaluate(() => [...document.querySelectorAll('[data-line-no]')].every((b) => b.closest('[inert]'))), 'a line behind the question can be reached')
        await button(page, 'Граємо далі').click()
        await question.waitFor({ state: 'detached' })
        check((await drawn(page)) === '5', `the game changed: ${await drawn(page)}`)
      }
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').click()
      await openSquares(page)
      check((await squaresScore(page)) === 'Пряник: квадратиків 0, перемог 0; Пампух: квадратиків 0, перемог 0', await squaresScore(page))
      check((await drawn(page)) === '', 'the old lines are still there')
      await button(page, 'До ігор').click()

      // The robot waits as long as the question is open.
      await openSquares(page, 4, 'Важко')
      // In one go: the robot does not wait for a slow computer.
      const early = await page.evaluate(async () => {
        const line = (i) => document.querySelector(`[data-line-no="${i}"]`)
        line(1).click()
        await new Promise(requestAnimationFrame)
        line(9).click()
        await new Promise(requestAnimationFrame)
        document.querySelector('.o-knob').click()
        return [line(1), line(9)].map((l) => l.dataset.mark ?? '-').join('')
      })
      check(early === 'X-', `a line in the turn of the robot: ${early}`)
      await question.waitFor()
      await page.waitForTimeout(2500)
      check((await drawn(page)) === '1', 'the robot plays behind the question')
      await button(page, 'Граємо далі').click()
      await until('the robot', () => hasTurn(page, 'X'))
      check((await drawn(page)).split(',').length === 2, await drawn(page))
      return errors
    },

    async 'drawing with the finger: the nearest line shows itself, and lifting draws it'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openSquares(page, 5)
      const finger = await fingerOn(page, 5)
      const has = async (what, wanted) => {
        // Longer than a double tap, so the next touch counts.
        await page.waitForTimeout(500)
        check((await drawn(page)) === wanted, `${what}: ${await drawn(page)} instead of ${wanted}`)
      }
      await finger.tap(1.5, 0.3)
      await has('a tap beside a line', '1')
      await finger.tap(2.5, 2.5)
      await has('a tap into the middle of an open square', '1')
      await finger.tap(3, 3)
      await has('a tap on a pearl', '1')
      await finger.tap(1.5, 0.02)
      await has('a tap on a drawn line', '1')

      await finger.down(2.5, 2.1)
      await finger.shows('12')
      await finger.move(2.5, 2.6)
      await finger.shows('12')
      await finger.move(2.5, 2.85)
      await finger.shows('17')
      check((await drawn(page)) === '1', 'a line before the finger is lifted')
      await finger.up()
      await has('sliding to another line', '1,17')

      await finger.down(0.5, 4.9)
      await finger.shows('25')
      await finger.move(0.5, 6.2)
      await finger.shows('')
      await finger.up()
      await has('sliding off the board', '1,17')

      await finger.down(1, 1)
      for (const x of [1.2, 1.5, 1.8, 2.05]) await finger.move(x, 1.04)
      await finger.up()
      await has('from pearl to pearl', '1,6,17')

      await finger.down(4.5, 3.9)
      await finger.shows('24')
      await finger.second([4.5, 3.9], [0.5, 2])
      await finger.shows('24')
      await finger.up()
      await has('a second finger', '1,6,17,24')

      await finger.tap(3.5, 0.3)
      await finger.tap(3.5, 0.3)
      await finger.tap(3.6, 0.4)
      await has('three quick taps', '1,3,6,17,24')

      // Lines 1 and 6 are above and below the second square: with the left one only the right one is missing.
      await finger.tap(1, 0.5)
      await has('the third side', '1,3,6,17,24,31')
      await finger.tap(1.45, 0.5)
      await has('a tap inside a square with one missing line', '1,3,6,17,24,31,32')
      check(await page.locator('.q-square').nth(1).getAttribute('data-owner'), 'the square is not closed')

      // Long ways in every direction: nothing scrolls, nothing goes back, and off the board nothing is drawn.
      const before = await drawn(page)
      for (const [from, to] of [[[0.1, 2.5], [5.3, 2.5]], [[4.9, 2.5], [-0.3, 2.5]], [[2.5, 0.4], [2.5, 6.5]], [[2.5, 4.6], [2.5, -1.5]]]) {
        await finger.down(...from)
        for (let i = 1; i <= 8; i++) await finger.move(from[0] + ((to[0] - from[0]) * i) / 8, from[1] + ((to[1] - from[1]) * i) / 8)
        const place = await page.evaluate(() => [scrollX, scrollY, document.querySelector('.kit').scrollTop, visualViewport.offsetTop, visualViewport.scale].join())
        check(place === '0,0,0,0,1', `the page has moved: ${place}`)
        // A phone has no room beside the board, so whoever wants no line leaves it above or below.
        if (to[1] === 2.5) await finger.move(to[0], 6.2)
        await finger.up()
        await page.waitForTimeout(100)
      }
      await has('long ways off the board', before)
      check(await page.locator('[data-view=tray]').count(), 'the finger has left the game')
      check(!(await page.getByRole('alertdialog').count()), 'the finger has gone back')
      return errors
    },

    async 'a thumb or a palm that rests draws nothing and does not stop the finger that taps'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openSquares(page, 5)
      const place = (x, y) => [x / 5, y / 5]
      const GRID = '.q-grid'
      const tap = (id, x, y, ms) => [['pointerdown', id, ...place(x, y), ms], ['pointerup', id, ...place(x, y), ms + 80]]
      const has = async (what, wanted) => check((await drawn(page)) === wanted, `${what}: ${await drawn(page)} instead of ${wanted}`)
      await fingers(page, GRID, ['pointerdown', 1, ...place(4.5, 4.9), 0], ...tap(2, 0.5, 0, 1500))
      await has('a tap beside a thumb', '0')
      await fingers(page, GRID, ['pointermove', 1, ...place(4.3, 4.9), 2000], ...tap(3, 1.5, 0, 3000), ['pointerup', 1, ...place(4.3, 4.9), 4000])
      await has('the next one, and then the thumb is lifted', '0,1')
      await fingers(page, GRID, ['pointerdown', 4, ...place(3.5, 2), 10_000], ['pointerup', 4, ...place(3.5, 2), 13_000])
      await has('a thumb that rested alone', '0,1')
      await fingers(page, GRID, ['pointerdown', 5, ...place(3.5, 2), 20_000, 90], ['pointerup', 5, ...place(3.5, 2), 20_100, 90])
      await has('a wide palm', '0,1')
      // Two at once: the first one counts, as ever.
      await fingers(page, GRID, ['pointerdown', 6, ...place(2.5, 0), 30_000], ...tap(7, 2.5, 5, 30_100), ['pointerup', 6, ...place(2.5, 0), 30_300])
      await has('two fingers at once', '0,1,2')
      // What rests does not show a line for ever.
      await fingers(page, GRID, ['pointerdown', 8, ...place(3.5, 2), 40_000])
      check((await page.locator('[data-shown]').count()) === 1, 'no line shows itself under the finger')
      await page.locator('[data-shown]').waitFor({ state: 'detached' })
      return errors
    },

    async 'a double tap on the button before a board draws nothing, and the first line after it counts'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      /** Says whether the computer was quick enough for a double tap. */
      const start = async (name) => {
        const { early, late, tapped } = await page.evaluate(async (name) => {
          const until = (ms) => new Promise((done) => setTimeout(done, ms - performance.now()))
          const tap = () => {
            const board = document.querySelector('.q-board')
            const line = document.querySelector('[data-line-no="1"]').getBoundingClientRect()
            // Made by hand, so there is no real pointer to capture.
            board.setPointerCapture = () => {}
            for (const type of ['pointerdown', 'pointerup']) board.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 5, pointerType: 'touch', button: 0, clientX: line.left + line.width / 2, clientY: line.top + line.height / 2 }))
          }
          const drawn = () => new Promise(requestAnimationFrame).then(() => document.querySelectorAll('.q-line[data-mark]').length)
          const button = [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === name && !b.closest('[inert]'))
          button.click()
          const at = performance.now()
          let tapped = 0
          for (const ms of [150, 300, 440]) {
            await until(at + ms)
            // A busy computer may be too late for this one.
            if (performance.now() - at < 480) {
              tap()
              tapped++
            }
          }
          const early = await drawn()
          await until(at + 700)
          tap()
          return { early, late: await drawn(), tapped }
        }, name)
        check(early === 0, `${name}: a line after a double tap`)
        check(late === 1, `${name}: the first line is lost`)
        return tapped > 0
      }
      for (let tries = 0; tries < 4; tries++) {
        await enter(page, NAME)
        const first = await start('Грати')
        await drawAll(page, await free(page))
        await button(page, 'Ще раз').waitFor()
        const second = await start('Ще раз')
        if (first && second) return errors
        await page.reload()
        await page.locator('h1').waitFor()
      }
      throw new Error('the computer was never quick enough for a double tap')
    },

    async 'fingers that drum on the lines until the round ends'({ address }) {
      const { open, errors } = await phone(address)
      const drum = async (every, level) => {
        const page = await open()
        await openSquares(page, 3, level)
        const places = await page.$$eval('[data-line-no]', (l) => l.map((x) => x.getBoundingClientRect()).map((r) => [r.left + r.width / 2, r.top + r.height / 2]))
        const started = Date.now()
        // Every fifth line: far away from the one before, so no tap is taken for the second half of a double tap.
        for (let i = 0; !(await page.locator('[data-over]').count()); i++) {
          check(Date.now() - started < 60_000, `the round does not end, a tap every ${every} ms`)
          const next = new Promise((r) => setTimeout(r, every))
          await page.touchscreen.tap(...places[(i * 5) % places.length])
          await next
        }
        check(!(await linesNow(page)).includes('-'), `the round is over with free lines: ${await linesNow(page)}`)
        await button(page, 'Ще раз').waitFor()
        const [x, o] = (await squaresScore(page)).match(/(?<=квадратиків )\d+/g).map(Number)
        check(x + o === 9, await squaresScore(page))
      }
      await Promise.all([drum(150), drum(300), drum(450), drum(150, 'Легко')])
      return errors
    },

    async 'a tap and a slide sound at once after the phone has been away'({ address }) {
      const { open, errors } = await phone(address, countNotes)
      const page = await open()
      await openSquares(page)
      const finger = await fingerOn(page, 3)
      const lineSounds = async (how, draw) => {
        await leaveAndReturn(page)
        const [before, lines] = [await page.evaluate(() => window.notes), (await free(page)).length]
        await draw()
        await until(`a line by a ${how}`, async () => (await free(page)).length === lines - 1)
        await until(`the sound of the first ${how}`, async () => (await page.evaluate(() => window.notes)) > before)
      }
      await lineSounds('tap', () => finger.tap(0.5, 0))
      for (const row of [1, 2]) {
        await lineSounds('slide', async () => {
          await finger.down(1.5, row + 0.4)
          await finger.move(1.5, row)
          await finger.up()
        })
      }
      return errors
    },

    async 'the sound button'({ address }) {
      const { open, errors } = await phone(address, countNotes)
      const page = await open()
      await openSquares(page)
      const notes = () => page.evaluate(() => window.notes)
      const before = await notes()
      await drawAll(page, [0])
      await until('the sound of icing', async () => (await notes()) === before + 1)
      await button(page, 'Вимкнути звук').click()
      await page.waitForTimeout(200)
      const quiet = await notes()
      await drawAll(page, [3, 12, 13])
      await page.waitForTimeout(300)
      check((await notes()) === quiet, 'sound although it is off')
      await button(page, 'Увімкнути звук').click()
      await page.waitForTimeout(200)
      const again = await notes()
      await drawAll(page, [1])
      await until('the sound of icing again', async () => (await notes()) > again)
      return errors
    },

    async 'with the keyboard and without seeing it'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await enter(page, NAME)
      const heroes = await page.$$eval('button.o-guest', (l) => l.map((b) => b.ariaLabel).join('; '))
      check(heroes === 'Пряник, хрестик; Пампух, нулик; Круасан; Печиво; Вафля', heroes)
      await button(page, 'Грати').click()
      await boardArrived(page)
      await says(page, 'Ходить Пряник')

      // Safari reaches buttons only with the option key.
      const reached = new Set()
      for (let i = 0; i < 32; i++) {
        await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
        reached.add(await page.evaluate(() => document.activeElement.dataset.lineNo))
      }
      check([...reached].filter((l) => l !== undefined).length === 24, `the keyboard reaches ${[...reached]}`)

      const press = async (i, key = 'Enter') => {
        await line(page, i).focus()
        await page.keyboard.press(key)
      }
      const label = async (i, wanted) => {
        const label = await line(page, i).getAttribute('aria-label')
        check(label === wanted, `"${label}" instead of "${wanted}"`)
      }
      await label(0, 'Лінія впоперек, ряд 1, місце 1, вільна')
      await press(0)
      await label(0, 'Лінія впоперек, ряд 1, місце 1, намальована')
      await says(page, 'Ходить Пампух')
      await press(0)
      await says(page, 'Ходить Пампух')
      await press(3, ' ')
      for (const i of [1, 4, 12]) await press(i)
      await label(13, 'Лінія вниз, ряд 1, місце 2, вільна, закриє квадратик')
      await press(14)
      await label(13, 'Лінія вниз, ряд 1, місце 2, вільна, закриє два квадратики')
      await says(page, 'Ходить Пряник')
      await press(13)
      await says(page, 'Пряник: є квадратик! За цей хід: 2. Ходить Пряник')
      check((await squaresScore(page)).startsWith('Пряник: квадратиків 2,'), await squaresScore(page))
      check(await page.evaluate(() => document.activeElement.dataset.lineNo === '13'), 'the keyboard lost its place')
      for (const i of await free(page)) await press(i)
      const end = await spoken(page)
      const winner = /: є квадратик! За цей хід: \d+\. Виграє (Пряник|Пампух)$/.exec(end)?.[1]
      check(winner, `the end is not told: ${end}`)
      await page.getByRole('heading', { name: `Перемога! Виграє ${winner}`, exact: true }).waitFor()
      await button(page, 'До ігор').click()

      await openSquares(page, 3, 'Важко')
      await press(0)
      await says(page, 'Ходить Робот')
      await until('the line of the robot', async () => /^Робот: Лінія (впоперек|вниз), ряд \d, місце \d\. Ходить Пряник$/.test(await spoken(page)))
      return errors
    },
  }
}
