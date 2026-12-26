/** Both run in the page before the app: the peppers are always in the last three cupcakes, and the robot keeps its luck. */
const peppersLast = () => {
  const luck = Math.random
  // A tray is filled before it is shown: then there is no board, only that of the round before, or the old tray is leaving.
  Math.random = () => (document.querySelector('.c-board:not([data-away], [data-moment=clear])') ? luck() : 0.999)
}
/** Waiting is three times shorter. */
const hurry = () => {
  const wait = window.setTimeout
  window.setTimeout = (what, ms, ...more) => wait(what, ms / 3, ...more)
}
const prepare = `(${peppersLast})(); (${hurry})()`
const GOOD = [0, 1, 2, 3, 4, 5, 6, 7, 8]

export default ({ engine, nextVersion, phone, enter, button, picturesAreThere, until, check, stored, settled, lookForUpdate, leaveAndReturn, offlineStart, title, boardArrived }) => {
  const openChili = async (page, level) => {
    await enter(page, 'Перчинка')
    if (level) await button(page, 'З роботом').click()
    await button(page, level ?? 'Грати').click()
    await boardArrived(page)
  }
  /** Everything that can be seen: c closed, g good, p pepper. */
  const now = (page) =>
    page.evaluate(() => ({
      moment: document.querySelector('.c-board').dataset.moment,
      turn: document.querySelector('.o-guest[data-mood=turn][data-spot^=play]')?.dataset.owner,
      cells: [...document.querySelectorAll('[data-cupcake]')].map((c) => c.dataset.state[0]).join(''),
      dish: document.querySelectorAll('.c-cherries > i').length,
      jars: [...document.querySelectorAll('.c-jar b')].map((b) => b.textContent).join(':'),
      ended: !!document.querySelector('[data-view=party]'),
    }))
  const inBrief = async (page) => {
    const { turn, cells, dish, jars } = await now(page)
    return `${turn} ${cells} ${dish} ${jars}`
  }
  const cupcake = (page, i) => page.locator(`[data-cupcake="${i}"]`)
  const at = (page, moment) => page.waitForFunction((m) => document.querySelector('.c-board').dataset.moment === m, moment, { polling: 20 })
  const lastTurn = new WeakMap()
  /** After a change of turns the board does not answer for a moment. */
  const ready = async (page) => {
    await at(page, 'choose')
    // Only waiting is shorter here, not the way of a new tray to its place.
    await page.waitForFunction(() => !document.querySelector('.c-tray').getAnimations().length)
    const { turn } = await now(page)
    if (lastTurn.get(page) !== turn) await page.waitForTimeout(420)
    lastTurn.set(page, turn)
  }
  const eat = async (page, cupcakes) => {
    for (const i of cupcakes) {
      await ready(page)
      const before = (await now(page)).cells
      await cupcake(page, i).click()
      await until(`the end of cupcake ${i + 1}`, async () => {
        const { moment, cells } = await now(page)
        return moment !== 'bite' && cells !== before
      })
    }
  }
  const stop = async (page) => {
    await ready(page)
    await button(page, 'Досить!').click()
    await until('the turn of the other one', async () => (await now(page)).moment === 'choose')
  }
  const is = async (page, wanted) => check((await inBrief(page)) === wanted, `"${await inBrief(page)}" instead of "${wanted}"`)
  const score = (page) => page.$$eval('.c-score .spoken', (l) => l.map((x) => x.textContent).join('; '))
  const hears = async (page, wanted) => check((await score(page)) === wanted, `"${await score(page)}" instead of "${wanted}"`)

  async function forTwo(page) {
    await openChili(page)
    await is(page, 'X cccccccccccc 0 0:0')
    await eat(page, [0, 1, 2])
    await stop(page)
    await is(page, 'O gggccccccccc 0 3:0')
    // A pepper takes what is on the dish.
    await eat(page, [3, 4, 11])
    await ready(page)
    await is(page, 'X gggggccccccp 0 3:0')
    await eat(page, [5, 6, 7])
    await stop(page)
    // Only peppers are left: a new tray, and the turn goes on with what is on the dish.
    await eat(page, [8])
    await at(page, 'tray')
    await ready(page)
    await is(page, 'O cccccccccccc 1 6:0')
    await eat(page, [0, 1])
    await stop(page)
    await is(page, 'X ggcccccccccc 0 6:3')
    // The tenth cherry ends the round by itself.
    await eat(page, [2, 3, 4, 5])
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    check(await page.getByText('Перемога!').count(), 'nobody has won')
    await hears(page, 'Пряник: у банці 10 з 10, перемог 1; Пампух: у банці 3 з 10, перемог 0')
  }

  async function withRobot(page, level) {
    await openChili(page, level)
    /** Whether the player can go on. */
    const myTurn = () =>
      until('the turn of the player', async () => {
        const { moment, turn, ended } = await now(page)
        lastTurn.set(page, turn === 'O' ? turn : lastTurn.get(page))
        return ended || (turn === 'X' && moment === 'choose')
      })
    for (await myTurn(); !(await now(page)).ended; await myTurn()) {
      const { cells, dish } = await now(page)
      if (dish >= 5) {
        await stop(page)
        await myTurn()
        const after = await now(page)
        check(after.ended || after.cells !== cells, 'the robot has taken no cupcake')
      } else await eat(page, [GOOD.find((i) => cells[i] === 'c')])
    }
    await button(page, 'Ще раз').waitFor()
    await picturesAreThere(page)
    const won = (await page.getByText('Перемога!').count()) > 0
    check(new RegExp(won ? '^Пряник: у банці 10 ' : '; Робот: у банці 10 ').test(await score(page)), await score(page))
  }

  const robotAt = (level) =>
    async function ({ state, address }) {
      const { open, errors } = await phone(address, prepare)
      const page = await open()
      await withRobot(page, level)
      await stored(page)
      await withRobot(await offlineStart({ state, open, page }, 'Граймо!'), level)
      return errors
    }

  return {
    async 'two players, then the same offline'({ state, address }) {
      const { open, errors } = await phone(address, prepare)
      const page = await open()
      await forTwo(page)
      await stored(page)
      await forTwo(await offlineStart({ state, open, page }, 'Граймо!'))
      return errors
    },
    'against the robot, easy, then the same offline': robotAt('Легко'),
    'against the robot, medium, then the same offline': robotAt('Середньо'),
    'against the robot, hard, then the same offline': robotAt('Важко'),

    async 'nothing in the page gives the peppers away'({ address }) {
      // Two tables, everything the same but the peppers: in the first three cupcakes, and in the last three.
      const tables = await Promise.all([0, 0.999].map((place) => phone(address, `Math.random = () => ${place}`)))
      const pages = await Promise.all(tables.map((t) => t.open()))
      const all = (go) => Promise.all(pages.map(go))
      const seen = (page) => page.evaluate(() => document.querySelector('.kit').outerHTML)
      const same = async (when) => {
        const [a, b] = await all(seen)
        const [one, two] = await all((page) => page.evaluate(() => [...new Set(performance.getEntriesByType('resource').map((r) => r.name.split('/').at(-1)))].sort().join()))
        check(one === two, `${when} other files were fetched: ${one} | ${two}`)
        const from = [...a].findIndex((c, i) => c !== b[i])
        check(a === b, `${when} the page differs: ${a.slice(from - 60, from + 40)} | ${b.slice(from - 60, from + 40)}`)
      }
      await all((page) => openChili(page))
      await same('at the start')
      for (const i of [3, 4, 5]) {
        await all((page) => eat(page, [i]))
        await all(ready)
        await same(`after cupcake ${i + 1}`)
      }
      await all((page) => cupcake(page, 0).click())
      check((await all(now)).every((n) => n.moment === 'bite'), 'measured too late')
      await same('with the cupcake at the mouth')
      await all((page) => until('the end of the bite', async () => (await now(page)).moment !== 'bite'))
      const [a, b] = await all(async (page) => (await now(page)).cells)
      check(a === 'pccgggcccccc' && b === 'gccgggcccccc', `the peppers were not where they should be: ${a} ${b}`)
      return tables.flatMap((t) => t.errors)
    },

    async 'hasty fingers cause no second bite and lose no turn'({ address }) {
      const { open, errors } = await phone(address, prepare)
      const page = await open()
      /** Ten taps a second, on every one of these after the other, and none later than that: a busy computer may stop for a second. */
      const drum = (what, ms) =>
        page.evaluate(
          async ([what, ms]) => {
            const all = [...document.querySelectorAll(what)], began = performance.now()
            for (let n = 0; performance.now() < began + ms; n++) {
              all[n % all.length].click()
              while (performance.now() < Math.min(began + ms, began + (n + 1) * 100)) await new Promise((r) => setTimeout(r, 10))
            }
          },
          [what, ms],
        )
      const eaten = async () => (await now(page)).cells.replace(/c/g, '').length
      const TRAY = '[data-cupcake="0"], [data-cupcake="1"], [data-cupcake="2"]'
      await openChili(page)
      await drum(TRAY, 300)
      await ready(page)
      check((await eaten()) === 1, `${await eaten()} bites instead of one`)
      await drum('.c-stop', 1500)
      await is(page, 'O gccccccccccc 0 1:0')
      await page.waitForTimeout(420)

      // «Досить!» and the next cupcake in one moment: only the first of them counts.
      await eat(page, [3])
      await ready(page)
      await page.evaluate(() => {
        document.querySelector('[data-cupcake="4"]').click()
        document.querySelector('.c-stop').click()
      })
      await ready(page)
      await is(page, 'O gccggccccccc 2 1:0')

      // The fingers go on while the turn changes: the other one loses nothing by that.
      await button(page, 'Досить!').click()
      await drum(`${TRAY}, .c-stop`, 450)
      await ready(page)
      await is(page, 'X gccggccccccc 0 1:2')

      // «Досить!» again and again while the cupcake is still at the mouth: it counts as soon as it can.
      await cupcake(page, 5).click()
      await drum('.c-stop', 1500)
      await is(page, 'O gccgggcccccc 0 2:2')
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').click()

      await openChili(page, 'Важко')
      await eat(page, [0])
      await stop(page)
      await until('the turn of the robot', async () => (await now(page)).turn === 'O')
      const plan = await page.evaluate(async () => {
        const board = document.querySelector('.c-board')
        const of = (mark) => document.querySelector(`[data-spot="play-${mark}"]`).dataset.mood
        const bites = []
        while (of('O') === 'turn') {
          for (const cell of document.querySelectorAll('[data-cupcake]')) cell.click()
          document.querySelector('.c-stop').click()
          const mouth = document.querySelector('[data-gone]')?.dataset.cupcake
          if (board.dataset.moment === 'bite' && bites.at(-1) !== mouth) bites.push(mouth)
          await new Promise((r) => requestAnimationFrame(r))
        }
        return bites
      })
      const after = await now(page)
      check(plan.length === (await eaten()) - 1, `the robot took ${plan}, eaten are ${after.cells}`)
      check(after.jars === `1:${/p/.test(after.cells) ? 0 : plan.length}` && after.turn === 'X' && after.dish === 0, `the turn of the robot was disturbed: ${await inBrief(page)}`)
      return errors
    },

    async 'the game goes on for whoever never stops tapping'({ address }) {
      const paces = [150, 300, 450]
      const tables = await Promise.all(paces.map(() => phone(address, peppersLast)))
      const played = await Promise.all(
        tables.map(async ({ open }, n) => {
          const page = await open()
          await openChili(page)
          return page.evaluate(async (pace) => {
            const board = document.querySelector('.c-board')
            const bites = []
            const watch = new MutationObserver(() => {
              const mouth = board.dataset.moment === 'bite' && document.querySelector('[data-gone]').dataset.cupcake
              if (mouth && bites.at(-1)?.mouth !== mouth) bites.push({ mouth, at: performance.now() })
            })
            watch.observe(board, { attributes: true, subtree: true })
            // What flies over the tray must not take the tap from the cupcake below it.
            const inTheWay = new Set()
            const began = performance.now()
            const look = () => {
              for (const c of ['choose', 'bite', 'yum'].includes(board.dataset.moment) ? document.querySelectorAll('[data-state=closed]:not([data-gone])') : []) {
                const { x, y, width, height } = c.getBoundingClientRect()
                const top = document.elementFromPoint(x + width / 2, y + height / 2)
                if (board.contains(top) && !c.contains(top)) inTheWay.add(top.parentElement.className)
              }
              if (performance.now() < began + 20_000) requestAnimationFrame(look)
            }
            look()
            for (let n = 0; n * pace < 20_000; n++) {
              await new Promise((r) => setTimeout(r, began + n * pace - performance.now()))
              // Peppers come in between, so that the turn changes too.
              const cupcake = [0, 1, 2, 11, 3, 4, 10, 5, 6, 7, 8, 9].map((i) => document.querySelector(`[data-cupcake="${i}"]`)).find((c) => c.dataset.state === 'closed' && !('gone' in c.dataset))
              cupcake.click()
            }
            return { inTheWay: [...inTheWay], bites: bites.length, shortest: Math.min(...bites.slice(1).map((b, i) => b.at - bites[i].at)) }
          }, paces[n])
        }),
      )
      const all = paces.map((pace, n) => `${pace} ms: ${played[n].bites} cupcakes, at least ${Math.round(played[n].shortest)} ms each`).join('; ')
      if (process.env.TELL) console.log(all)
      check(played.every((p) => p.bites >= 7), `the game stands still. ${all}`)
      const over = played.flatMap((p) => p.inTheWay)
      check(!over.length, `over a closed cupcake lies ${over}`)
      check(played.every((p) => p.shortest > 900), `a second bite in the same moment. ${all}`)
      return tables.flatMap((t) => t.errors)
    },

    async 'a phone that was locked goes on at once, whatever its clocks say'({ address }) {
      const MINUTE = 60_000
      const moves = [['events', MINUTE], ['events', -MINUTE], ['page', MINUTE], ['page', -MINUTE]]
      const { open, errors } = await phone(address, `(${peppersLast})(); (${() => {
        window.moved = { events: 0, page: 0 }
        const now = performance.now.bind(performance), { get } = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp')
        performance.now = () => now() + window.moved.page
        Object.defineProperty(Event.prototype, 'timeStamp', { get() { return get.call(this) + window.moved.events } })
      }})()`)
      const page = await open()
      await openChili(page)
      for (const [n, [clock, ms]] of moves.entries()) {
        const what = `the clock of the ${clock} is ${ms / 1000} s off`
        await eat(page, [2 * n])
        await stop(page)
        // The phone is locked right after the change of the turn, and the clock goes on from there.
        await page.evaluate(([clock, ms]) => (window.moved = { events: 0, page: 0, [clock]: ms }), [clock, ms])
        await page.waitForTimeout(450)
        await cupcake(page, 2 * n + 1).click()
        check((await now(page)).moment === 'bite', `${what}: the tap did nothing`)
        await at(page, 'choose')
        check((await now(page)).dish === 1, `${what}: not one cherry but ${(await now(page)).dish}`)
        await button(page, 'Досить!').click()
        await until('the next turn', async () => (await now(page)).moment === 'choose' && (await now(page)).dish === 0)
        lastTurn.delete(page)
      }
      return errors
    },

    async 'a new version arrives during a game'({ state, address }) {
      const { open, errors } = await phone(address, prepare)
      const page = await open()
      await stored(page)
      await openChili(page)
      await eat(page, [0, 1])
      await stop(page)
      await eat(page, [2])
      state.folder = nextVersion
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      await page.waitForTimeout(500)
      await is(page, 'O gggccccccccc 1 2:0')
      state.down = true
      await eat(page, [11])
      await ready(page)
      await eat(page, [3, 4, 5, 6, 7])
      await stop(page)
      await eat(page, [10])
      await ready(page)
      // The first player has seven of ten; the last cupcake but the pepper brings a new tray.
      await eat(page, [8])
      await at(page, 'tray')
      await eat(page, [0, 1])
      await button(page, 'Ще раз').waitFor()
      await picturesAreThere(page)
      await page.close()
      const next = await open()
      check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
      await forTwo(next)
      return errors
    },

    async 'leaving asks first, then the score starts from zero'({ address }) {
      const { open, errors } = await phone(address, prepare)
      const page = await open()
      const question = page.getByRole('alertdialog')
      await openChili(page)
      await eat(page, GOOD)
      await at(page, 'tray')
      await eat(page, [0])
      await button(page, 'Ще раз').click()
      await boardArrived(page)
      await hears(page, 'Пряник: у банці 0 з 10, перемог 1; Пампух: у банці 0 з 10, перемог 0')
      check((await now(page)).turn === 'O', 'the same player starts again')
      await eat(page, [0])
      await ready(page)
      const before = await inBrief(page)
      // The button in the app and the "back" of the phone.
      for (const leave of [() => button(page, 'До ігор').click(), () => page.goBack()]) {
        await leave()
        await question.waitFor()
        check(await page.evaluate(() => [...document.querySelectorAll('[data-cupcake], .c-stop')].every((b) => b.closest('[inert]'))), 'a cupcake behind the question can be reached')
        await button(page, 'Граємо далі').click()
        await question.waitFor({ state: 'detached' })
        await is(page, before)
      }
      // With the cupcake at the mouth: everybody waits until the question is gone.
      await cupcake(page, 1).click()
      await button(page, 'До ігор').click()
      await page.waitForTimeout(1500)
      check((await now(page)).moment === 'bite', 'the bite goes on behind the question')
      await button(page, 'Граємо далі').click()
      await ready(page)
      await is(page, 'O gg'.padEnd(14, 'c') + ' 2 0:0')
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').click()
      await openChili(page)
      await hears(page, 'Пряник: у банці 0 з 10, перемог 0; Пампух: у банці 0 з 10, перемог 0')
      await is(page, 'X cccccccccccc 0 0:0')
      await button(page, 'До ігор').click()

      await openChili(page, 'Важко')
      await eat(page, [0])
      await stop(page)
      await button(page, 'До ігор').click()
      const waits = await inBrief(page)
      await page.waitForTimeout(2000)
      await is(page, waits)
      await button(page, 'Граємо далі').click()
      await until('the robot', async () => (await inBrief(page)) !== waits)
      return errors
    },

    async 'the sound button'({ address }) {
      const { open, errors } = await phone(address, `${prepare}; (${() => {
        window.notes = 0
        const real = BaseAudioContext.prototype.createOscillator
        BaseAudioContext.prototype.createOscillator = function () {
          window.notes++
          return real.call(this)
        }
      }})()`)
      const page = await open()
      const notes = () => page.evaluate(() => window.notes)
      await openChili(page)
      const before = await notes()
      await eat(page, [0])
      await until('the sound of a bite', async () => (await notes()) > before + 10)
      await button(page, 'Вимкнути звук').click()
      await page.waitForTimeout(300)
      const quiet = await notes()
      await eat(page, [1])
      await stop(page)
      await eat(page, [11])
      await ready(page)
      check((await notes()) === quiet, 'sound although it is off')
      await button(page, 'Увімкнути звук').click()
      await page.waitForTimeout(300)
      const again = await notes()
      await eat(page, [2])
      await until('the sound of a bite again', async () => (await notes()) > again + 10)
      return errors
    },

    async 'with the keyboard and without seeing it'({ address }) {
      const { open, errors } = await phone(address, prepare)
      const page = await open()
      const spoken = () => page.locator('[aria-live]').innerText()
      const says = async (wanted) => check((await spoken()) === wanted, `"${await spoken()}" instead of "${wanted}"`)
      /** Everything that is said until the next choice. */
      const heard = async (go) => {
        await ready(page)
        await page.evaluate(() => {
          const live = document.querySelector('[aria-live]')
          window.heard = []
          window.listening?.disconnect()
          window.listening = new MutationObserver(() => window.heard.push(live.textContent))
          window.listening.observe(live, { childList: true, characterData: true, subtree: true })
        })
        await go()
        await until('the next choice', async () => (await now(page)).ended || (await now(page)).moment === 'choose')
        return (await page.evaluate(() => window.heard)).join(' | ')
      }
      const hearsOf = async (go, wanted) => {
        const all = await heard(go)
        check(all === wanted, `"${all}" instead of "${wanted}"`)
      }
      const label = (i) => cupcake(page, i).getAttribute('aria-label')
      const press = async (locator) => {
        await ready(page)
        await locator.focus()
        await page.keyboard.press('Enter')
        check((await now(page)).moment !== 'choose', 'the keyboard did nothing')
      }
      await openChili(page)
      await says('Ходить Пряник. Сховано перчинок: 3')
      check(await page.$$eval('[data-cupcake]', (l) => l.every((c, i) => c.ariaLabel === `Кексик ${i + 1}, цілий` && !c.innerText && [...c.querySelectorAll('img')].every((x) => x.alt === ''))), 'the label of a closed cupcake')
      check(await page.getByRole('group', { name: 'На тарілці вишень: 0', exact: true }).count(), 'the dish has no name')

      // Safari reaches buttons only with the option key.
      const reached = new Set()
      for (let i = 0; i < 16; i++) {
        await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab')
        reached.add(await page.evaluate(() => document.activeElement.dataset.cupcake ?? (document.activeElement.matches('.c-stop') ? 'stop' : '')))
      }
      reached.delete('')
      check(reached.size === 13, `the keyboard reaches ${[...reached]}`)

      await hearsOf(() => press(cupcake(page, 0)), 'Кексик 1. Ням! На тарілці вишень: 1 | Ходить Пряник. На тарілці вишень: 1')
      check((await label(0)) === "Кексик 1, з'їдений", await label(0))
      check(await page.getByRole('group', { name: 'На тарілці вишень: 1', exact: true }).count(), 'the dish does not say what lies on it')
      check(await page.evaluate(() => document.activeElement.dataset.cupcake === '0'), 'the keyboard lost its place on the tray')
      await hearsOf(() => press(button(page, 'Досить!')), 'Пряник: у банці 1 з 10 | Ходить Пампух')
      check(await page.evaluate(() => document.activeElement.matches('.c-stop[aria-disabled=true]')), 'the keyboard lost its place on the button')
      await hears(page, 'Пряник: у банці 1 з 10, перемог 0; Пампух: у банці 0 з 10, перемог 0')

      await press(cupcake(page, 1))
      await hearsOf(() => press(cupcake(page, 11)), 'Кексик 12. Перчинка! Вишні з тарілки пропали. Сховано перчинок: 2 | Ходить Пряник')
      check((await label(11)) === 'Кексик 12, тут була перчинка', await label(11))
      await hearsOf(() => press(cupcake(page, 10)), 'Кексик 11. Перчинка! Сховано перчинок: 1 | Ходить Пампух')
      for (const i of [2, 3, 4, 5, 6, 7]) await press(cupcake(page, i))
      const change = await heard(() => press(cupcake(page, 8)))
      check(change === 'Кексик 9. Ням! На тарілці вишень: 7 | Нова таця! | Ходить Пампух. На тарілці вишень: 7', change)
      check(await page.evaluate(() => document.activeElement.dataset.cupcake === '0'), 'the keyboard lost its place with the old tray')
      await press(cupcake(page, 0))
      await press(cupcake(page, 1))
      const end = await heard(async () => {
        await press(cupcake(page, 2))
        await page.locator('[data-view=party]').waitFor()
      })
      check(end.startsWith('Кексик 3. Ням! На тарілці вишень: 10 | Пампух: у банці 10 з 10 | Виграє Пампух'), end)
      await page.getByRole('heading', { name: 'Перемога! Виграє Пампух', exact: true }).waitFor()
      await button(page, 'До ігор').click()

      await openChili(page, 'Легко')
      await eat(page, [0])
      await stop(page)
      await until('a cupcake of the robot', async () => /^Робот\. Кексик \d+\. (Ням! На тарілці вишень: 1|Перчинка! Сховано перчинок: 2)$/.test(await spoken()))
      return errors
    },
  }
}
