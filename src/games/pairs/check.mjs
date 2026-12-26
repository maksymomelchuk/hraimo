export default ({ engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, boardArrived }) => {
  const openPairs = async (page, cards = 12, level) => {
    await enter(page, 'Знайди пару')
    if (level) await button(page, 'З роботом').click()
    await button(page, `${cards} карток`).click()
    await button(page, level ?? 'Грати').click()
    await boardArrived(page)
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

  return {
    async 'two players, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await pairsForTwo(page)
      await stored(page)
      await pairsForTwo(await offlineStart({ state, open, page }, 'Граймо!'))
      return errors
    },

    async 'against the robot, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await pairsWithRobot(page)
      await stored(page)
      await pairsWithRobot(await offlineStart({ state, open, page }, 'Граймо!'))
      return errors
    },

    async 'a new version arrives during a game'({ state, address }) {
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

    async 'leaving asks first, then the score starts from zero'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const question = page.getByRole('alertdialog')
      await openPairs(page)
      await findAll(page)
      await button(page, 'Ще раз').click()
      await boardArrived(page)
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

    async 'the sound button'({ address }) {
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

    async 'with the keyboard and without seeing it'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      const spoken = () => page.locator('[aria-live]').innerText()
      const says = async (wanted) => check((await spoken()) === wanted, `"${await spoken()}" instead of "${wanted}"`)
      const label = (card) => page.locator(`[data-card="${card}"]`).getAttribute('aria-label')
      await enter(page, 'Знайди пару')
      const heroes = await page.$$eval('button.o-guest', (l) => l.map((b) => b.ariaLabel).join('; '))
      check(heroes === 'Пряник, перший гравець; Пампух, другий гравець; Круасан; Печиво; Вафля', heroes)
      await button(page, 'Грати').click()
      await boardArrived(page)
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
  }
}
