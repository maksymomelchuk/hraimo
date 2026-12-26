/** Playing Tic-Tac-Toe. The scenarios for the whole app play it too. */
export const player = ({ enter, button, picturesAreThere, until, check, boardArrived }) => {
  const tap = async (page, cells) => {
    for (const cell of cells) await page.locator(`[data-cell="${cell}"]`).click()
  }
  const marks = (page) => page.$$eval('[data-cell]', (l) => l.map((x) => x.dataset.mark ?? '-').join(''))
  const openGame = async (page) => {
    await enter(page, 'Хрестики-нулики')
    await button(page, 'Грати').click()
    await boardArrived(page)
  }

  async function playForTwo(page) {
    await openGame(page)
    await tap(page, [0, 3, 1, 4, 2])
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    check(await page.getByText('Перемога!').count(), 'nobody has won')
  }

  async function playWithRobot(page) {
    await enter(page, 'Хрестики-нулики')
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
  return { openGame, tap, marks, playForTwo, playWithRobot }
}

export default (kit) => {
  const { phone, enter, button, until, check, BOARD_ARRIVES_MS, boardArrived } = kit
  const { openGame, tap, marks } = player(kit)
  return {
    async 'a double tap on a button places no mark, a quick first move does'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await page.setViewportSize({ width: 820, height: 1180 })
      for (const mode of ['Грати', 'Легко']) {
        await enter(page, 'Хрестики-нулики')
        if (mode === 'Легко') await button(page, 'З роботом').click()
        const early = await page.evaluate(async ([name, arrives]) => {
          const wait = (ms) => new Promise((r) => setTimeout(r, ms))
          const cells = () => [...document.querySelectorAll('[data-cell]')]
          const started = performance.now()
          ;[...document.querySelectorAll('button')].find((b) => b.innerText.trim() === name).click()
          const seen = []
          let came
          await wait(50)
          // By the clock: on a busy machine every wait takes longer.
          while (performance.now() - started < arrives - 100) {
            if (cells()[4]) came ??= performance.now()
            cells()[4]?.click()
            await wait(50)
            seen.push(cells().filter((c) => c.dataset.mark).length)
          }
          // The board counts from its own beginning, and that may be long after the tap.
          while (!cells()[4]) await wait(10)
          came ??= performance.now()
          while (performance.now() - came < arrives) await wait(20)
          cells()[4].click()
          for (let i = 0; i < 20 && !cells()[4].dataset.mark; i++) await wait(50)
          return { early: Math.max(0, ...seen), first: cells()[4].dataset.mark }
        }, [mode, BOARD_ARRIVES_MS])
        check(early.early === 0, `${mode}: a mark after a double tap`)
        check(early.first === 'X', `${mode}: a move after half a second is lost`)
        await button(page, 'До ігор').click()
        await page.locator('.o-leave-go').click()
      }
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

      await enter(page, 'Хрестики-нулики')
      await button(page, 'З роботом').click()
      await button(page, 'Важко').click()
      await boardArrived(page)
      await tap(page, [0])
      check((await spoken()) === 'Ходить Робот', await spoken())
      await until('the move of the robot', async () => (await marks(page)).includes('O'))
      check((await spoken()) === `Робот: клітинка ${(await marks(page)).indexOf('O') + 1}. Ходить Пряник`, await spoken())
      return errors
    },
  }
}
