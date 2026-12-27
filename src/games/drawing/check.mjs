export default ({ engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, boardArrived, fingers, countNotes }) => {
  const toParcels = async (page, pace) => {
    await enter(page, 'Малюй глазур’ю!')
    if (pace) await button(page, pace).click()
    await button(page, 'Грати').click()
    await button(page, 'З малюнком').waitFor()
  }
  /** Opens a parcel, returns its word and begins. */
  const begin = async (page, parcel = 'З малюнком') => {
    await button(page, parcel).click()
    const word = await page.locator('.d-paper strong').innerText()
    await button(page, 'Малюю!').click()
    await boardArrived(page)
    return word
  }
  /** The gingerbread slides in for longer than the board needs to answer. */
  const gingerbreadLies = (page) => page.waitForFunction(() => document.querySelector('[data-draws]') && !document.querySelector('.d-place').getAnimations().length)
  /** The word itself or "Це …!" anywhere in the page. Letters inside another text do not count: "робот" is in "З роботом". */
  const tells = (page, word) =>
    page.evaluate((word) => {
      const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      while (texts.nextNode()) if (texts.currentNode.data.trim() === word || texts.currentNode.data.includes(`Це ${word}!`)) return true
      return false
    }, word)
  const line = async (page, points) => {
    const r = await page.locator('.d-field canvas').boundingBox()
    const at = (i) => [r.x + (points[i] / 100) * r.width, r.y + (points[i + 1] / 100) * r.height]
    await page.mouse.move(...at(0))
    await page.mouse.down()
    for (let i = 2; i < points.length; i += 2) await page.mouse.move(...at(i), { steps: 5 })
    await page.mouse.up()
  }
  /** Every pixel in one number; 0 is an empty gingerbread. */
  const icing = (page) =>
    page.evaluate(() => {
      const canvas = document.querySelector('.d-field canvas')
      const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
      let sum = 0
      for (let i = 0; i < data.length; i++) if (data[i]) sum = (sum * 31 + data[i] + i) % 1000000007
      return sum
    })
  const stars = (page) => page.locator('.d-score .spoken').first().textContent()

  async function forTwo(page) {
    await toParcels(page)
    const word = await begin(page)
    await line(page, [20, 20, 80, 50, 30, 80])
    check((await icing(page)) > 0, 'no icing on the gingerbread')
    check(!(await tells(page, word)), 'the word can be read while somebody draws')
    await button(page, 'Вгадано!').click()
    check((await page.locator('.d-word').innerText()) === `Це ${word}!`, 'the end does not say what it was')
    check(await tells(page, word), 'this test does not see the word at the end')
    await button(page, 'Міняємось!').waitFor()
    await picturesAreThere(page)
    check((await stars(page)) === 'Зірочок: 1', await stars(page))
    await button(page, 'Міняємось!').click()
    await page.getByText('Малює Пампух').waitFor()
    check((await begin(page, 'Тільки слово')) !== word, 'the same word again')
    check((await icing(page)) === 0, 'the old drawing is still there')
    await line(page, [20, 20, 80, 50])
    await button(page, 'Здаємось').click()
    await button(page, 'Міняємось!').waitFor()
    check((await stars(page)) === 'Зірочок: 1', 'a star although nobody has guessed it')
  }

  const openRobot = async (page, level = 'Легко') => {
    await enter(page, 'Малюй глазур’ю!')
    await button(page, 'З роботом').click()
    await button(page, level).click()
    await boardArrived(page)
  }
  async function withRobot(page, level) {
    await openRobot(page, level)
    await until('the first icing of the robot', async () => (await icing(page)) > 0)
    for (const answer of await page.locator('[data-word]').all()) if (!(await page.locator('[data-right]').count())) await answer.click()
    check((await page.locator('.d-word').innerText()) === `Це ${await page.locator('[data-right]').getAttribute('data-word')}!`, 'another word at the end')
    await button(page, 'Далі').waitFor()
    await picturesAreThere(page)
  }

  return {
    async 'two players, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await forTwo(page)
      await stored(page)
      await forTwo(await offlineStart({ state, open, page }, 'Граймо!'))
      return errors
    },

    async 'against the robot, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await withRobot(page)
      await stored(page)
      const again = await offlineStart({ state, open, page }, 'Граймо!')
      await withRobot(again, 'Важко')
      return errors
    },

    async 'a new version arrives while somebody draws'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await stored(page)
      await toParcels(page)
      await begin(page)
      await line(page, [20, 20, 80, 50, 30, 80])
      const before = await icing(page)
      state.folder = nextVersion
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      await page.waitForTimeout(500)
      check((await icing(page)) === before, 'the drawing was disturbed')
      state.down = true
      await line(page, [10, 90, 90, 90])
      check((await icing(page)) !== before, 'cannot go on drawing')
      await button(page, 'Вгадано!').click()
      await button(page, 'Міняємось!').waitFor()
      await picturesAreThere(page)
      await page.close()
      const next = await open()
      check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
      await forTwo(next)
      return errors
    },

    async 'steps back, looking at the word, a second finger, turning, leaving'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await toParcels(page)
      const word = await begin(page)
      await line(page, [20, 20, 80, 50])
      const one = await icing(page)
      await button(page, 'Рожева глазур').click()
      await button(page, 'Тонка лінія').click()
      await line(page, [30, 80, 80, 20])
      const two = await icing(page)
      check(one !== two, 'the second line is missing')
      await button(page, 'Крок назад').click()
      check((await icing(page)) === one, 'a step back leaves something behind')
      await button(page, 'Почати спочатку').click()
      check((await icing(page)) === 0, 'the gingerbread is not empty')
      await button(page, 'Крок назад').click()
      check((await icing(page)) === one, 'an empty gingerbread cannot be taken back')

      // A second finger, the palm, and a finger that is taken away by the phone.
      await page.evaluate(() => {
        const el = document.querySelector('.d-field canvas')
        const r = el.getBoundingClientRect()
        const fire = (type, id, x, y, size = 20) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, clientX: r.left + x, clientY: r.top + y, width: size, height: size, bubbles: true }))
        window.fire = fire
        fire('pointerdown', 11, 200, 200, 120)
        fire('pointermove', 11, 20, 220, 120)
        fire('pointerup', 11, 20, 220, 120)
      })
      check((await icing(page)) === one, 'the palm of the hand draws')
      const alone = await page.evaluate(() => (window.fire('pointerdown', 12, 50, 250), window.fire('pointermove', 12, 90, 260), window.fire('pointercancel', 12, 90, 260))).then(() => icing(page))
      await button(page, 'Крок назад').click()
      await page.evaluate(() => (window.fire('pointerdown', 13, 50, 250), window.fire('pointerdown', 14, 250, 20), window.fire('pointermove', 14, 20, 20), window.fire('pointermove', 13, 90, 260), window.fire('pointerup', 14, 20, 20), window.fire('pointercancel', 13, 90, 260)))
      check((await icing(page)) === alone, 'a second finger spoils the line')

      await button(page, 'Глянути на слово').click()
      check(!(await tells(page, word)), 'the word is there before the other one looks away')
      await button(page, 'Глянути').click()
      check((await page.locator('.d-paper strong').innerText()) === word, 'another word')
      check(await tells(page, word), 'this test does not see the word on its paper')
      await button(page, 'Малюю далі').click()
      check((await icing(page)) === alone, 'looking at the word has changed the drawing')

      await page.setViewportSize({ width: 852, height: 393 })
      await page.waitForTimeout(300)
      await page.setViewportSize({ width: 393, height: 852 })
      await page.waitForTimeout(300)
      check((await icing(page)) === alone, 'turning the phone has changed the drawing')
      await line(page, [15, 85, 85, 85])
      check((await icing(page)) !== alone, 'cannot go on drawing after turning the phone')
      await button(page, 'Крок назад').click()
      check((await icing(page)) === alone, 'a step back after turning the phone leaves something behind')

      const question = page.getByRole('alertdialog')
      await page.goBack()
      await question.waitFor()
      await line(page, [10, 10, 90, 10])
      await button(page, 'Граємо далі').click()
      check((await icing(page)) === alone, 'the drawing changed behind the question')
      await page.goBack()
      await page.locator('.o-leave-go').click()
      await toParcels(page)
      check((await stars(page).catch(() => 'Зірочок: 0')) === 'Зірочок: 0', 'the stars are still there')
      return errors
    },

    async 'a thumb or a palm that rests leaves nothing and does not stop the finger that draws'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await toParcels(page)
      await begin(page)
      const FIELD = '.d-field canvas'
      const undo = () => button(page, 'Крок назад').click()
      const line = (id, from) => [['pointerdown', id, 0.3, 0.3, from], ...[0.35, 0.45, 0.6, 0.7].map((x, i) => ['pointermove', id, x, 0.32, from + 40 * (i + 1)]), ['pointerup', id, 0.7, 0.32, from + 200]]
      await gingerbreadLies(page)
      await fingers(page, FIELD, ...line(1, 0))
      const wanted = await icing(page)
      check(wanted > 0, 'no line')
      await undo()
      let clock = 10_000
      for (const early of [120, 600, 4000]) {
        const what = `${early} ms after the palm`
        await fingers(page, FIELD, ['pointerdown', 2, 0.8, 0.85, clock], ['pointermove', 2, 0.805, 0.85, clock + 50])
        check((await icing(page)) === 0, `${what}: icing under it`)
        await fingers(page, FIELD, ...line(3, clock + early))
        check((await icing(page)) === wanted, `${what}: not the same line as without it`)
        await fingers(page, FIELD, ['pointermove', 2, 0.7, 0.8, clock + early + 500], ['pointerup', 2, 0.7, 0.8, clock + early + 600])
        check((await icing(page)) === wanted, `${what}: it leaves something when it moves on and is lifted`)
        await undo()
        clock += 10_000
      }
      // A tap still leaves its drop, also beside a thumb.
      await fingers(page, FIELD, ['pointerdown', 5, 0.8, 0.8, clock + 5000], ['pointerdown', 6, 0.4, 0.4, clock + 7000], ['pointerup', 6, 0.4, 0.4, clock + 7100])
      const drop = await icing(page)
      check(drop > 0, 'a tap beside a thumb leaves no drop')
      await fingers(page, FIELD, ['pointerup', 5, 0.8, 0.8, clock + 8000])
      check((await icing(page)) === drop, 'the thumb leaves a drop too')
      // A line that has come to rest gives way as well.
      await fingers(page, FIELD, ['pointerdown', 7, 0.1, 0.9, clock + 10_000], ['pointermove', 7, 0.3, 0.9, clock + 10_100])
      const smear = await icing(page)
      await fingers(page, FIELD, ...line(8, clock + 12_000), ['pointerup', 7, 0.3, 0.9, clock + 13_000])
      check((await icing(page)) !== smear, 'a finger that rests after its line stops the others')
      // Whoever has thought for a while before the line keeps it as well.
      await undo()
      const slow = (from, ...between) => [['pointerdown', 9, 0.1, 0.5, from], ['pointermove', 9, 0.3, 0.5, from + 2000], ...between, ['pointermove', 9, 0.6, 0.5, from + 2100], ['pointerup', 9, 0.6, 0.5, from + 2200]]
      await fingers(page, FIELD, ...slow(clock + 20_000))
      const whole = await icing(page)
      await undo()
      const [from, to] = [clock + 32_010, clock + 32_020]
      await fingers(page, FIELD, ...slow(clock + 30_000, ['pointerdown', 10, 0.7, 0.8, from], ['pointermove', 10, 0.8, 0.8, to]), ['pointerup', 10, 0.8, 0.8, clock + 32_300])
      check((await icing(page)) === whole, 'a line that has only just begun is taken away')
      // Whoever stops in the middle of a line and is interrupted goes on afterwards.
      await undo()
      const stop = [['pointerdown', 11, 0.2, 0.2, clock + 40_000], ['pointermove', 11, 0.4, 0.2, clock + 40_100]]
      const other = [['pointerdown', 12, 0.7, 0.8, clock + 42_000], ['pointermove', 12, 0.75, 0.8, clock + 42_050], ['pointerup', 12, 0.75, 0.8, clock + 42_100]]
      await fingers(page, FIELD, ...stop, ...other)
      const interrupted = await icing(page)
      await fingers(page, FIELD, ['pointermove', 11, 0.6, 0.2, clock + 43_000], ['pointerup', 11, 0.6, 0.2, clock + 43_100])
      check((await icing(page)) !== interrupted, 'the rest of an interrupted line is lost')
      return errors
    },

    async 'a slow dot and a small circle after a pause are drawn like quick ones'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await toParcels(page)
      await begin(page)
      await gingerbreadLies(page)
      const FIELD = '.d-field canvas'
      const covered = () => page.evaluate(() => {
        const canvas = document.querySelector('.d-field canvas')
        return canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.filter((v, i) => i % 4 === 3 && v).length
      })
      const width = (await page.locator(FIELD).boundingBox()).width
      const dot = (from, ms) => [['pointerdown', 1, 0.5, 0.5, from], ['pointerup', 1, 0.5, 0.5, from + ms]]
      const circle = (from, pause) => {
        const at = (i) => [0.5 + (10 / width) * Math.cos((i / 12) * 2 * Math.PI), 0.5 + (10 / width) * Math.sin((i / 12) * 2 * Math.PI)]
        return [['pointerdown', 1, ...at(0), from], ...Array.from({ length: 12 }, (_, i) => ['pointermove', 1, ...at(i + 1), from + pause + 30 * (i + 1)]), ['pointerup', 1, ...at(12), from + pause + 400]]
      }
      let clock = 0
      for (const [what, shape, slow] of [['dot', dot, [1100, 4000]], ['circle', circle, [1200, 4000]]]) {
        const sizes = []
        for (const ms of [50, ...slow]) {
          await fingers(page, FIELD, ...shape(clock, ms))
          sizes.push(await covered())
          if (sizes.at(-1)) await button(page, 'Крок назад').click()
          clock += 10_000
        }
        const [quick, ...others] = sizes
        check(quick > 0 && others.every((n) => Math.abs(n / quick - 1) < 0.1), `${what}: ${sizes} pixels, the first one is the quick one`)
      }
      return errors
    },

    async 'the first line sounds after the phone has been away'({ address }) {
      const { open, errors } = await phone(address, countNotes)
      const page = await open()
      await toParcels(page)
      await begin(page)
      const { x, y } = await page.locator('.d-field canvas').boundingBox()
      for (const row of [60, 120]) {
        await leaveAndReturn(page)
        const before = await page.evaluate(() => window.notes)
        await page.mouse.move(x + 60, y + row)
        await page.mouse.down()
        await page.mouse.move(x + 160, y + row, { steps: 4 })
        // The finger is still down.
        await until('the sound of the icing', async () => (await page.evaluate(() => window.notes)) > before)
        await page.mouse.up()
      }
      return errors
    },

    async 'drumming fingers and a whole hand'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await toParcels(page)
      await begin(page)
      const steps = () => page.locator('[aria-label="Крок назад"][aria-disabled]').count()
      // Real touches where that is possible: only they could scroll the page or make it larger.
      const touch = engine === 'chromium' ? await page.context().newCDPSession(page) : null
      const { x, y, width, height } = await page.locator('.d-field canvas').boundingBox()
      const finger = (id) => ({ id, x: x + Math.random() * width, y: y + Math.random() * height, radiusX: 9, radiusY: 9 })
      const send = (type, touchPoints) =>
        touch
          ? touch.send('Input.dispatchTouchEvent', { type: { down: 'touchStart', move: 'touchMove', up: 'touchEnd' }[type], touchPoints })
          : page.evaluate(
              ([type, points]) => {
                const now = (window.fingers ??= new Map())
                const fire = (type, { id, x, y }) => {
                  if (type === 'pointerdown') now.set(id, document.elementFromPoint(x, y))
                  now.get(id).dispatchEvent(new PointerEvent(type, { pointerId: id + 50, isPrimary: now.size === 1, clientX: x, clientY: y, width: 18, height: 18, bubbles: true }))
                }
                for (const p of points) fire(now.has(p.id) ? 'pointermove' : 'pointerdown', p)
                for (const id of [...now.keys()])
                  if (!points.some((p) => p.id === id)) {
                    fire('pointerup', { id, x: 0, y: 0 })
                    now.delete(id)
                  }
              },
              [type, touchPoints],
            )
      for (let i = 0; i < 40; i++) {
        await send('down', [finger(0)])
        await send('up', [])
      }
      check((await icing(page)) > 0, 'dots leave nothing')
      const three = [0, 1, 2]
      await send('down', [finger(0)])
      await send('down', [finger(0), finger(1)])
      await send('down', three.map(finger))
      for (let i = 0; i < 25; i++) await send('move', three.map(finger))
      // The first one goes, the others stay and move on.
      await send('up', [])

      const bag = await button(page, 'Рожева глазур').boundingBox()
      const undo = await button(page, 'Крок назад').boundingBox()
      const at = (box) => ({ id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2, radiusX: 9, radiusY: 9 })
      const before = await icing(page)
      await send('down', [finger(0)])
      await send('move', [finger(0)])
      for (const box of [bag, undo]) {
        await send('down', [finger(0), at(box)])
        await send('move', [finger(0), at(box)])
      }
      await send('up', [])
      // Taking a step back while a line is still being drawn takes back that line, and nothing below it is hurt.
      if ((await icing(page)) !== before) await button(page, 'Крок назад').click()
      check((await icing(page)) === before, 'a tap on the buttons while drawing has hurt the picture')
      await page.evaluate(() => {
        const el = document.querySelector('.d-field canvas')
        const r = el.getBoundingClientRect()
        window.fire = (type, id, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: id, isPrimary: true, clientX: r.left + x, clientY: r.top + y, width: 20, height: 20, bubbles: true }))
        window.fire('pointerdown', 91, 60, 60)
        window.fire('pointermove', 91, 160, 60)
        document.querySelector('[aria-label="Крок назад"]').click()
        window.fire('pointermove', 91, 200, 200)
      })
      check((await icing(page)) === before, 'a step back during a line leaves something behind')
      // The end of a line is never told: the next finger draws all the same.
      await page.evaluate(() => (window.fire('pointerdown', 92, 60, 60), window.fire('pointermove', 92, 160, 60)))
      const stuck = await icing(page)
      await line(page, [20, 80, 80, 80])
      check((await icing(page)) !== stuck, 'a stuck line')

      const still = await page.evaluate(() => [scrollX, scrollY, visualViewport.scale, visualViewport.offsetTop, document.scrollingElement.scrollHeight - innerHeight].join())
      check(still === '0,0,1,0,0', `the page has moved: ${still}`)
      for (let i = 0; i < 100 && !(await steps()); i++) await button(page, 'Крок назад').click()
      check((await icing(page)) === 0, 'not everything can be taken back')
      return errors
    },

    async 'a double tap on the button leaves no icing, a quick line does'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      // Here the button lies over the gingerbread.
      await page.setViewportSize({ width: 1180, height: 820 })
      // The shelf arranges its toys anew.
      await page.waitForTimeout(500)
      const spot = async () => {
        await button(page, 'З малюнком').click()
        // Until everything stands still, and a next tap is not one of the same series.
        await page.waitForTimeout(900)
        const b = await button(page, 'Малюю!').boundingBox()
        const field = await page.locator('.d-field canvas').boundingBox()
        const x = Math.min(b.x + b.width / 2, field.x + field.width - 30)
        check(x > b.x + 5 && b.y < field.y + field.height, 'the button is no longer over the gingerbread: another place has to be found for this test')
        return [x, b.y + b.height / 2]
      }
      await toParcels(page)
      const [x, y] = await spot()
      for (let i = 0; i < 4; i++) {
        await page.mouse.click(x + i, y)
        await page.waitForTimeout(120)
      }
      await page.locator('[data-draws]').waitFor()
      check((await icing(page)) === 0, 'the double tap has left icing')
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').click()
      await toParcels(page)
      await page.mouse.click(...(await spot()))
      await page.mouse.move(x - 5, y)
      await page.mouse.down()
      await page.mouse.move(x - 200, y - 100, { steps: 8 })
      await page.mouse.up()
      check((await icing(page)) > 0, 'the first line is swallowed')
      return errors
    },

    async 'the app goes to the background in the middle of a line; the sound button'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const hide = (hidden) =>
        page.evaluate((hidden) => {
          Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden })
          document.dispatchEvent(new Event('visibilitychange'))
        }, hidden)
      await toParcels(page, 'На час')
      await begin(page)
      const box = await page.locator('.d-field canvas').boundingBox()
      await page.mouse.move(box.x + 60, box.y + 60)
      await page.mouse.down()
      await page.mouse.move(box.x + 200, box.y + 160, { steps: 6 })
      await hide(true)
      const [drawn, time] = [await icing(page), await page.locator('.d-clock b').innerText()]
      // What a phone short of memory does.
      await page.evaluate(() => {
        const canvas = document.querySelector('.d-field canvas')
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
      })
      await page.waitForTimeout(2500)
      check((await page.locator('.d-clock b').innerText()) === time, 'the clock runs in the background')
      await hide(false)
      check((await icing(page)) === drawn, 'the drawing is gone')
      await page.mouse.move(box.x + 20, box.y + 300)
      check((await icing(page)) === drawn, 'the line goes on without a finger')
      await page.mouse.up()
      await until('the clock', async () => (await page.locator('.d-clock b').innerText()) !== time)

      await button(page, 'Вимкнути звук').click()
      await line(page, [20, 80, 80, 80])
      check((await icing(page)) !== drawn, 'cannot go on drawing')
      const more = await icing(page)
      await button(page, 'Увімкнути звук').click()
      check((await icing(page)) === more, 'the sound button has changed the drawing')
      return errors
    },

    async 'the clock waits for the first line and for every question'({ address }) {
      const { open, errors } = await phone(address, () => {
        // Ten times as fast, only for the clock.
        const real = window.setTimeout
        window.setTimeout = (f, ms, ...rest) => real(f, ms === 1000 ? 100 : ms, ...rest)
      })
      const page = await open()
      const time = () => page.locator('.d-clock b').innerText()
      await toParcels(page, 'На час')
      await begin(page)
      await page.waitForTimeout(500)
      check((await time()) === '1:30', `it runs before the first line: ${await time()}`)
      await line(page, [20, 20, 80, 50])
      await until('the clock', async () => (await time()) !== '1:30')
      for (const [ask, back] of [['Глянути на слово', 'Малюю далі'], ['До ігор', 'Граємо далі']]) {
        await button(page, ask).click()
        const before = await time()
        await page.waitForTimeout(500)
        check((await time()) === before, `it runs behind "${ask}"`)
        await button(page, back).click()
      }
      await page.locator('.d-last').waitFor()
      const before = await icing(page)
      await line(page, [20, 80, 80, 80])
      check((await icing(page)) === before, 'somebody draws after the time is up')
      await button(page, 'Вгадано!').click()
      await button(page, 'Міняємось!').waitFor()
      check((await stars(page)) === 'Зірочок: 1', 'the last guess does not count')
      return errors
    },

    async 'under "turn the phone" the clock and the robot wait'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const upright = { width: 393, height: 852 }
      /** Nothing of this may change while the phone lies on its side. */
      const waits = async (what, state) => {
        await page.setViewportSize({ width: 852, height: 393 })
        await page.locator('.turn-phone').waitFor()
        // The page may hear of it a moment after the style sheet.
        await page.waitForTimeout(300)
        const before = await state()
        await page.waitForTimeout(2500)
        check((await state()) === before, `${what} runs on`)
        await page.setViewportSize(upright)
        await until(`${what} goes on`, async () => (await state()) !== before)
      }
      await page.setViewportSize(upright)
      await toParcels(page, 'На час')
      await begin(page)
      await line(page, [20, 20, 80, 50])
      await waits('the clock', () => page.locator('.d-clock b').textContent())
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').click()
      await openRobot(page)
      await until('the first icing of the robot', async () => (await icing(page)) > 0)
      await waits('the robot', () => icing(page))
      return errors
    },

    async 'words that were there stay away after the app is closed; storage that is damaged or refused'({ address }) {
      const word = (page) => page.locator('.d-paper strong').innerText()
      const words = async (page, count) => {
        const seen = [await word(page)]
        while (seen.length < count) {
          await button(page, 'Інше слово').click()
          await page.waitForFunction((last) => document.querySelector('.d-paper strong').textContent !== last, seen.at(-1))
          seen.push(await word(page))
        }
        return seen
      }
      const openParcel = async (page) => {
        await toParcels(page)
        await button(page, 'З малюнком').click()
      }
      const kept = (page) => page.evaluate(() => ['drawing-parcels', 'drawing-robot'].map((key) => localStorage.getItem(key)?.split(',') ?? []))

      const { open, errors } = await phone(address)
      let page = await open()
      await openParcel(page)
      const first = await words(page, 40)
      check(new Set(first).size === 40, 'a word came twice')
      await page.close()
      page = await open()
      await openParcel(page)
      const second = await words(page, 40)
      check(!second.some((w) => first.includes(w)), 'a word from before the app was closed')
      check((await kept(page))[0].join() === [...first, ...second].join(), 'the phone remembers something else')
      await page.close()

      page = await open()
      await openRobot(page)
      const [parcels, robot] = await kept(page)
      check(parcels.length === 80 && robot.length === 1, 'the robot and the parcels share their words')
      await page.evaluate(() => {
        localStorage.setItem('drawing-parcels', '{"0":null},,кіт,кіт')
        localStorage.setItem('drawing-robot', '\u0000')
      })
      await page.close()
      page = await open()
      await openParcel(page)
      check(!(await words(page, 3)).includes('кіт'), 'the one good word is lost')
      await page.close()
      page = await open()
      await openRobot(page)

      const refused = await phone(address, () => {
        Object.defineProperty(window, 'localStorage', {
          get: () => {
            throw new DOMException('no', 'SecurityError')
          },
        })
      })
      page = await refused.open()
      await openParcel(page)
      check(new Set(await words(page, 10)).size === 10, 'a word came twice without storage')
      return [...errors, ...refused.errors]
    },

    async 'with the keyboard and without seeing it'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const press = async (name) => {
        await button(page, name).focus()
        await page.keyboard.press('Enter')
      }
      await toParcels(page)
      check(await page.evaluate(() => !!document.activeElement.closest('.o-cover')), 'the keyboard is behind the parcels')
      check((await page.locator('.d-who').innerText()).includes('Пампух не підглядає!'), 'nobody says who has to look away')
      await press('Тільки слово')
      await press('Малюю!')
      await boardArrived(page)
      check((await page.locator('[aria-live]').innerText()) === 'Малює Пряник. Пампух не підглядає!', await page.locator('[aria-live]').innerText())
      await press('Блакитна глазур')
      check((await button(page, 'Блакитна глазур').getAttribute('aria-pressed')) === 'true', 'the blue bag is not in the hand')
      await press('Вгадано!')
      await page.getByRole('heading', { name: 'Вгадано!' }).waitFor()
      await button(page, 'До ігор').click()

      await openRobot(page)
      check((await page.locator('[aria-live]').innerText()) === 'Малює Робот. Вгадуй!', await page.locator('[aria-live]').innerText())
      check(!(await page.locator('.o-pace, .d-pace').isVisible().catch(() => false)), 'a clock for the robot')
      return errors
    },
  }
}
