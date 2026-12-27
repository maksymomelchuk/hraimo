export default ({ engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, boardArrived, countNotes }) => {
  const NAME = 'Лови однакове!'
  const openSame = async (page, { count = 6, level } = {}) => {
    await enter(page, NAME)
    if (level) await button(page, 'З роботом').click()
    await button(page, `${count} солодощів`).click()
    await button(page, level ?? 'Грати').click()
    await boardArrived(page)
    await watch(page)
  }

  /** Writes down everything the board shows, so that nothing short is missed on a slow computer. */
  const watch = (page) =>
    page.evaluate(() => {
      window.stopWatching?.()
      window.shown = []
      const look = () => {
        const board = document.querySelector('.m-board')
        if (!board) return
        const now = {
          phase: board.dataset.phase,
          creamed: board.dataset.creamed ?? '',
          points: [...document.querySelectorAll('.m-signs b')].map((b) => b.textContent).join(':'),
          reaches: !!document.querySelector('.m-glass[data-found]'),
          spoken: document.querySelector('[aria-live]').textContent,
        }
        if (JSON.stringify(now) !== JSON.stringify(window.shown.at(-1))) window.shown.push(now)
      }
      const observer = new MutationObserver(look)
      observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true })
      window.stopWatching = () => observer.disconnect()
      look()
    })
  const shown = (page) => page.evaluate(() => window.shown)
  const now = async (page) => (await shown(page)).at(-1)
  const plates = (page) => page.$$eval('.m-board [data-kind]', (l) => l.map((x) => x.dataset.kind).join())
  const points = (page, wanted) => until(`the points ${wanted}`, async () => (await now(page)).points === wanted)
  const score = (page) => page.$$eval('.m-score .spoken', (l) => l.map((x) => x.textContent).join('; '))

  /** The plates are open, and a touch no longer counts as one that was made before. */
  const open = async (page) => {
    await page.locator('.m-board[data-phase=search]').waitFor()
    // The clock of the game starts just after the plates are drawn: two frames later it surely runs.
    await page.evaluate(async () => {
      for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
      await new Promise((r) => setTimeout(r, 300))
    })
  }
  /** The middle of a sweet: of the same one, or of the largest other one. */
  const placeOf = (page, plate, right = true) =>
    page.evaluate(
      ([plate, right]) => {
        const on = (p) => [...document.querySelectorAll(`[data-plate=${p}] [data-kind]`)]
        const other = on(plate === 'X' ? 'O' : 'X').map((e) => e.dataset.kind)
        const boxes = on(plate).filter((e) => other.includes(e.dataset.kind) === right).map((e) => e.getBoundingClientRect())
        const box = boxes.sort((a, b) => b.width - a.width)[0]
        return [box.left + box.width / 2, box.top + box.height / 2]
      },
      [plate, right],
    )
  const tap = async (page, plate, right = true) => page.touchscreen.tap(...(await placeOf(page, plate, right)))
  /** Everything in one go, with a clock of its own. Each step is [type, finger, plate, the right one?, ms, width]. */
  const touch = (page, ...steps) =>
    page.evaluate((steps) => {
      const board = document.querySelector('.m-board')
      const from = performance.now()
      for (const [type, pointerId, plate, right, ms, width = 24] of steps) {
        const on = (p) => [...document.querySelectorAll(`[data-plate=${p}] [data-kind]`)]
        const other = on(plate === 'X' ? 'O' : 'X').map((e) => e.dataset.kind)
        const box = on(plate).find((e) => other.includes(e.dataset.kind) === right).getBoundingClientRect()
        const event = new PointerEvent(type, { bubbles: true, pointerId, pointerType: 'touch', button: 0, clientX: box.left + box.width / 2, clientY: box.top + box.height / 2, width, height: width })
        Object.defineProperty(event, 'timeStamp', { value: from + ms })
        board.dispatchEvent(event)
      }
    }, steps)

  async function sameForTwo(page, options) {
    await openSame(page, options)
    for (const [i, mark] of [...'XOXXOXXXX'].entries()) {
      await open(page)
      await tap(page, mark)
      if (i < 8) await points(page, ['1:0', '1:1', '2:1', '3:1', '3:2', '4:2', '5:2', '6:2'][i])
    }
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    check((await score(page)) === 'Пряник: 7, перемог 1; Пампух: 2, перемог 0', await score(page))
  }

  async function sameWithRobot(page) {
    await openSame(page, { level: 'Легко' })
    const again = button(page, 'Ще раз')
    // On a slow computer the robot may be the first now and then.
    while (!(await again.count())) {
      await page.locator('.m-board[data-phase=search], [data-view=party]').first().waitFor()
      if (await page.locator('.m-board[data-phase=search]').count()) await tap(page, 'X').catch(() => {})
    }
    await picturesAreThere(page)
    const result = (await score(page)).match(/(?<=: )\d+/g).map(Number)
    check(Math.max(...result) === 7 && Math.min(...result) < 7, await score(page))
  }

  return {
    async 'two players, then the same offline'({ state, address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await sameForTwo(page)
      await stored(page)
      await sameForTwo(await offlineStart({ state, open: start, page }, 'Граймо!'), { count: 10 })
      return errors
    },

    async 'against the robot, then the same offline'({ state, address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await sameWithRobot(page)
      await stored(page)
      await sameWithRobot(await offlineStart({ state, open: start, page }, 'Граймо!'))
      return errors
    },

    async 'the robot shows where it reaches before it takes the sweet, and nobody can touch its plate'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await openSame(page, { level: 'Важко' })
      await open(page)
      await touch(page, ['pointerdown', 1, 'O', true, 0], ['pointerup', 1, 'O', true, 50], ['pointerdown', 1, 'O', false, 100], ['pointerup', 1, 'O', false, 150])
      await until('a point of the robot', async () => (await now(page)).points === '0:1')
      const all = await shown(page)
      const first = all.findIndex((s) => s.points === '0:1')
      check(all.slice(0, first).some((s) => s.reaches), 'the robot takes a sweet without having looked at it')
      check(all.every((s) => !s.creamed), 'cream on a plate that nobody may touch')
      return errors
    },

    async 'both touch almost at once: the time of the touch decides, not who is told first'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await openSame(page)
      const both = async (first, second, wanted) => {
        await open(page)
        await touch(page, ['pointerdown', 1, first[0], true, first[1]], ['pointerdown', 2, second[0], true, second[1]])
        await points(page, wanted)
      }
      await both(['X', 0], ['O', 3], '1:0')
      await both(['X', 0], ['O', -12], '1:1')
      await both(['O', 0], ['X', -1], '2:1')
      await both(['O', 5], ['X', 5], '3:2')
      check((await page.locator('[data-plate][data-first]').count()) === 2, 'not both plates shine')
      for (const wanted of ['4:3', '5:4', '6:5']) await both(['X', 0], ['O', 0], wanted)
      await both(['O', 0], ['X', 9], '6:6')
      await open(page)
      await touch(page, ['pointerdown', 1, 'X', true, 0], ['pointerdown', 2, 'O', true, 0])
      await button(page, 'Ще раз').waitFor()
      check((await score(page)) === 'Пряник: 7, перемог 0; Пампух: 7, перемог 0', await score(page))
      return errors
    },

    async 'a wrong touch: cream on this plate only, and it runs off by itself'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await openSame(page, { count: 8 })
      await open(page)
      const wrong = (mark) => [['pointerdown', 1, mark, false, 0], ['pointerup', 1, mark, false, 60]]
      await touch(page, ...wrong('X'), ['pointerdown', 2, 'X', true, 80])
      await until('the cream', async () => (await shown(page)).some((s) => s.creamed === 'X'))
      await until('no cream', async () => (await now(page)).creamed === '')
      check((await now(page)).points === '0:0', 'a touch through the cream counts')
      await touch(page, ['pointerdown', 3, 'X', true, 0])
      await points(page, '1:0')
      await open(page)
      await touch(page, ...wrong('X'), ['pointerdown', 4, 'O', true, 70])
      await points(page, '1:1')
      check(!(await shown(page)).some((s) => s.creamed.includes('O')), 'cream on the plate of the other one')
      return errors
    },

    async 'thumbs and palms that rest do no harm, and do not stop the finger that taps'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await openSame(page)
      await open(page)
      await touch(page, ['pointerdown', 1, 'X', true, 0, 110], ['pointerup', 1, 'X', true, 50, 110])
      await touch(page, ['pointerdown', 2, 'X', false, 0], ['pointerdown', 3, 'O', true, 100])
      await points(page, '0:1')
      await open(page)
      await touch(page, ['pointerup', 2, 'X', false, 0], ['pointerdown', 4, 'X', false, 0], ['pointerdown', 5, 'X', true, 900])
      await points(page, '1:1')
      await touch(page, ['pointerup', 4, 'X', false, 2000])
      await open(page)
      // The phone takes a finger away for a gesture of its own.
      await touch(page, ['pointerdown', 6, 'O', false, 0], ['pointercancel', 6, 'O', false, 50], ['pointerup', 6, 'O', false, 60])
      await touch(page, ['pointerdown', 7, 'O', true, 100])
      await points(page, '1:2')
      check((await shown(page)).every((s) => !s.creamed), 'cream because of a hand that rests')

      if (engine !== 'chromium') return errors
      // Only here a real thumb can lie on the glass while another finger comes down.
      const devtools = await page.context().newCDPSession(page)
      const send = (type, ...touches) => devtools.send('Input.dispatchTouchEvent', { type, touchPoints: touches.map(([id, [x, y]]) => ({ id, x, y })) })
      await open(page)
      const thumb = [1, await placeOf(page, 'X', false)]
      await send('touchStart', thumb)
      await page.waitForTimeout(800)
      const finger = [2, await placeOf(page, 'X')]
      await send('touchStart', thumb, finger)
      await points(page, '2:2')
      await send('touchEnd', finger)
      await send('touchEnd', thumb)
      await open(page)
      await send('touchStart', [3, await placeOf(page, 'X')], [4, await placeOf(page, 'O')])
      await points(page, '3:3')
      await send('touchEnd')
      check((await shown(page)).every((s) => !s.creamed), 'cream because of a real thumb')
      return errors
    },

    async 'pressing slowly from sweet to sweet is forgiven once, then it brings cream'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await openSame(page)
      const press = (finger, from) => [['pointerdown', finger, 'X', false, from], ['pointerup', finger, 'X', false, from + 750]]
      // With the next plates it begins anew.
      for (const wanted of ['0:1', '0:2']) {
        await open(page)
        const before = (await shown(page)).length
        await touch(page, ...press(1, 0))
        await page.waitForTimeout(300)
        check((await shown(page)).slice(before).every((s) => !s.creamed), 'cream after the first slow press')
        await touch(page, ...press(2, 1000))
        await until('the cream after the second one', async () => (await shown(page)).slice(before).some((s) => s.creamed === 'X'))
        await touch(page, ['pointerdown', 3, 'O', true, 0])
        await points(page, wanted)
      }
      return errors
    },

    async 'a wrong tap just after the other one has found it is too late for cream'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await openSame(page)
      await open(page)
      await touch(page, ['pointerdown', 1, 'X', false, 0], ['pointerdown', 2, 'O', true, 40], ['pointerup', 1, 'X', false, 50])
      await points(page, '0:1')
      check((await shown(page)).every((s) => !s.creamed), 'cream although it was found')
      return errors
    },

    async 'whoever stops the game sees nothing longer than the other: the plates are covered, then there are new ones'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      const question = page.getByRole('alertdialog')
      await openSame(page)
      await open(page)
      await tap(page, 'X')
      await points(page, '1:0')
      const hide = (hidden) =>
        page.evaluate((hidden) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
          document.dispatchEvent(new Event('visibilitychange'))
        }, hidden)
      const goOn = async () => {
        await button(page, 'Граємо далі').click()
        await question.waitFor({ state: 'detached' })
      }
      const ways = {
        'До ігор': [() => button(page, 'До ігор').click(), goOn, question],
        'the back of the phone': [() => page.goBack(), goOn, question],
        'the phone turned': [() => page.setViewportSize({ width: 852, height: 393 }), () => page.setViewportSize({ width: 393, height: 852 })],
        'the app in the background': [() => hide(true), () => hide(false)],
      }
      for (const [what, [stop, goBack, sign]] of Object.entries(ways)) {
        await open(page)
        const before = await plates(page)
        await stop()
        await sign?.waitFor()
        await until(`covered plates: ${what}`, () => page.locator('.m-board:not([data-phase=search])').count())
        await page.waitForTimeout(1200)
        check((await now(page)).phase !== 'search', `the search goes on: ${what}`)
        await goBack()
        await open(page)
        check((await plates(page)) !== before, `the same plates again: ${what}`)
        check((await now(page)).points === '1:0', `the points have changed: ${what}`)
      }
      return errors
    },

    async 'the robot waits while the question is open, and after leaving the score starts from zero'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await sameForTwo(page)
      await button(page, 'Ще раз').click()
      await page.locator('.m-signs').waitFor({ state: 'attached' })
      const wins = () => page.$$eval('.m-signs .spoken', (l) => l.map((x) => x.textContent).join('; '))
      check((await wins()) === 'Пряник: 0, перемог 1; Пампух: 0, перемог 0', await wins())
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').click()
      await openSame(page, { level: 'Важко' })
      check((await wins()) === 'Пряник: 0, перемог 0; Робот: 0, перемог 0', await wins())
      await until('a point', async () => (await now(page)).points !== '0:0')
      await open(page)
      await button(page, 'До ігор').click()
      await page.getByRole('alertdialog').waitFor()
      const before = (await now(page)).points
      // The robot needs three seconds at this level.
      await page.waitForTimeout(4000)
      check((await now(page)).points === before, 'the robot plays behind the question')
      return errors
    },

    async 'a new version arrives during a game'({ state, address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await stored(page)
      await openSame(page)
      for (const wanted of ['1:0', '2:0']) {
        await open(page)
        await tap(page, 'X')
        await points(page, wanted)
      }
      state.folder = nextVersion
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      state.down = true
      for (const wanted of ['3:0', '4:0', '5:0', '6:0']) {
        await open(page)
        await tap(page, 'X')
        await points(page, wanted)
      }
      await open(page)
      await tap(page, 'X')
      await button(page, 'Ще раз').waitFor()
      await picturesAreThere(page)
      await page.close()
      const next = await start()
      check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
      await sameForTwo(next)
      return errors
    },

    async 'the sound button'({ address }) {
      const { open: start, errors } = await phone(address, countNotes)
      const page = await start()
      await openSame(page)
      const notes = () => page.evaluate(() => window.notes)
      const point = async (wanted) => {
        await open(page)
        const before = await notes()
        await tap(page, 'X')
        await points(page, wanted)
        return before
      }
      const before = await point('1:0')
      await until('the sound of a point', async () => (await notes()) > before)
      await button(page, 'Вимкнути звук').click()
      const quiet = await point('2:0')
      await open(page)
      check((await notes()) === quiet, 'sound although it is off')
      await button(page, 'Увімкнути звук').click()
      const again = await point('3:0')
      await until('the sound of a point again', async () => (await notes()) > again)
      return errors
    },

    async 'with the keyboard and without seeing it'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      await openSame(page)
      await open(page)
      check((await now(page)).spoken === 'Шукайте однакове!', `at the start: ${(await now(page)).spoken}`)
      const focused = () => page.evaluate(() => [document.activeElement.closest('[data-plate]')?.dataset.plate, document.activeElement.dataset.kind].join())
      const reached = new Set()
      for (let i = 0; i < 24; i++) {
        // Safari reaches buttons only with the option key.
        await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
        const at = await focused()
        if (at !== ',') reached.add(at)
      }
      check(reached.size === 12, `the keyboard reaches ${[...reached].join(' ')}`)
      const press = (plate, right) =>
        page.evaluate(
          ([plate, right]) => {
            const on = (p) => [...document.querySelectorAll(`[data-plate=${p}] [data-kind]`)]
            const other = on(plate === 'X' ? 'O' : 'X').map((e) => e.dataset.kind)
            const sweet = on(plate).find((e) => other.includes(e.dataset.kind) === right)
            sweet.focus()
            return sweet.ariaLabel
          },
          [plate, right],
        )
      await press('O', false)
      await page.keyboard.press('Enter')
      await until('the wrong one is told', async () => (await shown(page)).some((s) => s.spoken === 'Пампух: не те'))
      await until('the keyboard back on its plate', async () => (await focused()).startsWith('O,'))
      const name = await press('X', true)
      await page.keyboard.press(' ')
      await until('the point is told', async () => (await shown(page)).some((s) => s.spoken === `${name}! Пряник 1, Пампух 0`))
      await open(page)
      check((await focused()).startsWith('X,'), `the keyboard has lost its plate: ${await focused()}`)
      check((await page.getByRole('group', { name: 'Тарілка: Пампух', exact: true }).count()) === 1, 'the plates have no names')
      return errors
    },

    async 'when nobody finds it, the same one nods on both plates, or shines where nothing may move'({ address }) {
      const { open: start, errors } = await phone(address)
      const page = await start()
      const ring = () => page.locator('[data-plate=X] [data-nods]').evaluate((e) => getComputedStyle(e).boxShadow)
      await openSame(page)
      await page.locator('[data-plate=O] [data-nods]').waitFor()
      const kinds = await page.$$eval('[data-nods]', (l) => l.map((x) => x.dataset.kind))
      check(kinds.length === 2 && kinds[0] === kinds[1], `these nod: ${kinds}`)
      check((await ring()) === 'none', 'a ring although it nods')
      await page.emulateMedia({ reducedMotion: 'reduce' })
      check((await ring()) !== 'none', 'nothing instead of the nod')
      return errors
    },
  }
}
