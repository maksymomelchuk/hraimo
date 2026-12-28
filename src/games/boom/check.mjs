import { HARD, NAME, closeNew, idle, levelOf, lying, middle, movesLeft, playOn, playToTheEnd, progress, rested, slide, swaps, wasteMoves } from './hands.mjs'
import { planOf } from './levels.ts'
import { bring } from './lists.ts'
import { NOVELTIES } from './novelties.ts'
import { act, begin } from './rules.ts'

/** A level far behind the one that introduces jam, with jam in it. */
const withJam = Array.from({ length: 200 }, (_, i) => HARD + i).find((n) => n !== levelOf('jam') && planOf(n).things.some((t) => t.what === 'jam'))

export default ({ phone, enter, button, picturesAreThere, check, stored, offlineStart, boardArrived, fingers, until, nextVersion, settled, lookForUpdate, leaveAndReturn, title }) => {
  /** Up to the board, where something new may still lie in front of it. */
  const start = async (page) => {
    await enter(page, NAME)
    await button(page, 'Грати').click()
    await boardArrived(page)
  }
  const openBoom = async (page) => {
    await start(page)
    await closeNew(page)
  }
  /** A phone on which somebody has got this far, and what it remembers after that is its own. */
  const phoneAt = async (address, level, tools, prepare) => {
    const it = await phone(address, prepare)
    await it.context.addInitScript((p) => localStorage.getItem('boom') ?? localStorage.setItem('boom', p), progress(level, tools))
    return it
  }
  const leave = async (page) => {
    await button(page, 'До ігор').click()
    // Nothing is asked where nothing has been done.
    if (await page.locator('.o-leave-go').count()) await page.locator('.o-leave-go').click()
  }
  const isNew = (page) => page.locator('.b-go').count()
  const tool = (page, id) => page.locator(`[data-tool=${id}]`)
  const countOf = (page, id) => tool(page, id).locator('u[data-on]').count()
  const at = async (page, cell) => page.touchscreen.tap(...(await middle(page, cell)))
  const board = async (page) => JSON.stringify([await movesLeft(page), await lying(page)])
  const sign = (page) => page.locator('.b-sign').innerText()

  /** Plays a few moves in a level with each of these, and compares what lies on the screen with what the rules say. */
  const showsTheRules = async (address, has) => {
    const wrong = []
    for (const [id, there] of Object.entries(has)) {
      const level = Array.from({ length: 100 }, (_, i) => levelOf(id) + 1 + i).find((n) => planOf(n).moves > 15 && there(planOf(n)))
      const { context, open, errors } = await phoneAt(address, level)
      const page = await open()
      await openBoom(page)
      for (let i = 0; i < 6; i++) {
        await playOn(page)
        const begun = await page.evaluate(() => JSON.parse(localStorage.getItem('boom-open') || 'null'))
        // Won or lost.
        if (!begun) break
        const tray = begin(planOf(level), begun.attempt)
        for (const action of begun.actions) act(tray, action)
        const wanted = tray.cells.flatMap((p, cell) => {
          const all = [p && `${p.what === 'sweet' ? p.kind : p.what}${p.what === 'pie' || p.what === 'basket' ? ` ${p.layers}` : ''}`, tray.chocolate[cell] && 'chocolate', tray.cloud[cell] && 'cloud'].filter(Boolean)
          return all.length ? `${cell} ${all.join(' ')}` : []
        })
        // An animation that is over still counts until the browser has drawn its end, and a busy one is late with that.
        await page.waitForFunction(() => [...document.querySelectorAll('.b-pieces :is(.b-piece, .b-cloud, .b-chocolate)')].every((el) => !el.getAnimations().length))
        const seen = await page.evaluate(() => {
          const on = (e, name) => {
            const c = e.getBoundingClientRect()
            return [...document.querySelectorAll(`.b-pieces ${name}`)].filter((el) => {
              const r = el.getBoundingClientRect()
              return Math.abs(r.x + r.width / 2 - c.x - c.width / 2) < 2 && Math.abs(r.y + r.height / 2 - c.y - c.height / 2) < 2
            })
          }
          // Below something that stands fast a square may stay empty.
          return [...document.querySelectorAll('.b-cell')].flatMap((e) => {
            const all = [...on(e, '.b-piece').map((el) => `${el.dataset.what === 'sweet' ? e.dataset.holds : el.dataset.what}${el.innerText ? ` ${el.innerText}` : ''}`), ...on(e, '.b-chocolate').map(() => 'chocolate'), ...on(e, '.b-cloud').map(() => 'cloud')]
            return all.length ? `${e.dataset.cell} ${all.join(' ')}` : []
          })
        })
        check(seen.join() === wanted.join(), `${id}, level ${level}, move ${i + 1}: ${seen.filter((s) => !wanted.includes(s))} instead of ${wanted.filter((s) => !seen.includes(s))}`)
      }
      wrong.push(...errors)
      await context.close()
    }
    return wrong
  }

  return {
    async 'a sweet level to its end, and the next one offline'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openBoom(page)
      check((await sign(page)) === 'Рівень 1', await sign(page))
      await playToTheEnd(page)
      await button(page, 'Далі').waitFor()
      await picturesAreThere(page)
      await stored(page)
      const next = await offlineStart({ state, open, page }, 'Граймо!')
      await openBoom(next)
      check((await sign(next)) === 'Рівень 2', `after a new start: ${await sign(next)}`)
      await playOn(next)
      return errors
    },

    async 'a swap that does nothing costs nothing, every other one costs one move'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('pot') + 2)
      const page = await open()
      await openBoom(page)
      const before = await board(page)
      await slide(page, await idle(page))
      await rested(page)
      check((await board(page)) === before, 'something changed')
      const [{ a, b }] = await swaps(page)
      const moves = await movesLeft(page)
      for (const cell of [a, b]) await page.touchscreen.tap(...(await middle(page, cell)))
      await page.waitForFunction((n) => +document.querySelector('.b-moves b').textContent === n, moves - 1)
      await rested(page)
      check((await movesLeft(page)) === moves - 1, `${await movesLeft(page)} left of ${moves}`)
      return errors
    },

    async 'a level goes on after the phone has closed the app, and not after leaving it'({ address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await openBoom(page)
      await playOn(page)
      await playOn(page)
      const before = await board(page)
      await page.close()
      const again = await open()
      await openBoom(again)
      check((await board(again)) === before, 'another board')
      await button(again, 'До ігор').click()
      await again.locator('.o-leave-go').click()
      await openBoom(again)
      check((await movesLeft(again)) > JSON.parse(before)[0], 'it goes on although it was left')
      return errors
    },

    async 'what lands on a goal after the board has come to rest is not counted twice'({ address }) {
      // With slow clocks the order in which things happen no longer depends on how busy the computer is.
      const { open, errors } = await phoneAt(address, 2, undefined, () => {
        const { setTimeout } = window
        window.setTimeout = (run, ms = 0, ...rest) => setTimeout(run, ms * 3, ...rest)
      })
      const page = await open()
      await openBoom(page)
      await page.evaluate(() => {
        window.risen = []
        for (const goal of document.querySelectorAll('.b-orders li')) {
          let before = parseInt(goal.innerText)
          new MutationObserver(() => {
            const now = parseInt(goal.innerText) || 0
            if (now > before) window.risen.push(`${before} -> ${now}`)
            before = now
          }).observe(goal, { subtree: true, childList: true, characterData: true })
        }
      })
      for (let i = 0; i < 5; i++) {
        // At the top, where the fall is short and over before the flight.
        const [highest] = (await swaps(page)).sort((one, two) => one.b - two.b)
        await slide(page, highest)
        await page.locator('.b-board[data-moves]').waitFor()
        await rested(page)
        await page.waitForTimeout(1500)
      }
      const risen = await page.evaluate(() => window.risen)
      check(!risen.length, `a goal went up: ${risen}`)
      return errors
    },

    async 'the glove costs nothing on two that look the same, and one on others'({ address }) {
      const { open, errors } = await phoneAt(address, HARD, { glove: 2 })
      const page = await open()
      await openBoom(page)
      const loose = (await lying(page)).filter((s) => !s.held && /^\d$/.test(s.holds))
      const [one] = loose
      const twin = loose.find((s) => s !== one && s.holds === one.holds)
      const other = loose.findLast((s) => s.holds !== one.holds)
      const before = await board(page)
      await tool(page, 'glove').click()
      await slide(page, { a: one.cell, b: twin.cell })
      await page.locator('[data-tool=glove][aria-pressed=false]').waitFor()
      await rested(page)
      check((await board(page)) === before && (await countOf(page, 'glove')) === 2, `${await countOf(page, 'glove')} gloves left of 2`)
      await tool(page, 'glove').click()
      for (const { cell } of [one, other]) await at(page, cell)
      await until('the glove to be used', async () => (await countOf(page, 'glove')) === 1)
      await rested(page)
      check((await movesLeft(page)) === JSON.parse(before)[0], 'the glove has cost a move')
      check((await board(page)) !== before, 'the glove has done nothing')
      return errors
    },

    async 'each superpower does its work, costs no move, and an empty one nothing at all'({ address }) {
      const { open, errors } = await phoneAt(address, HARD, { spoon: 1, whisk: 1, glove: 0, timer: 1, magnet: 1 })
      const page = await open()
      await openBoom(page)
      const moves = await movesLeft(page)
      // Low down: what falls from above into the highest row may be the same again.
      const sweet = async () => (await lying(page)).findLast((s) => !s.held && /^\d$/.test(s.holds)).cell
      const from = await board(page)
      await tool(page, 'spoon').click()
      await at(page, await sweet())
      await until('the spoon to be used', async () => !(await countOf(page, 'spoon')))
      await rested(page)
      const spooned = await board(page)
      check(spooned !== from, 'the spoon has done nothing')
      await tool(page, 'whisk').click()
      await until('the whisk to be used', async () => !(await countOf(page, 'whisk')))
      await rested(page)
      check((await board(page)) !== spooned, 'the whisk has done nothing')
      const before = await board(page)
      await tool(page, 'magnet').click()
      await at(page, await sweet())
      await until('the magnet to be used', async () => !(await countOf(page, 'magnet')))
      await rested(page)
      const mixed = await board(page)
      check(mixed !== before, 'the magnet has done nothing')
      check((await movesLeft(page)) === moves, 'a superpower has cost a move')
      for (const id of ['spoon', 'whisk', 'glove']) await tool(page, id).click({ force: true })
      check(!(await page.locator('.b-tool[aria-pressed=true]').count()) && (await board(page)) === mixed, 'an empty superpower was taken')
      await tool(page, 'timer').click()
      await until('five more moves', async () => (await movesLeft(page)) === moves + 5)
      // And all of that is still so after the phone has closed the app.
      await rested(page)
      const last = await board(page)
      await page.close()
      const again = await open()
      await openBoom(again)
      check((await board(again)) === last, 'another board')
      check(!(await countOf(again, 'timer')), 'the timer has come back')
      return errors
    },

    async 'something new shows itself once, not again after «Ще раз»'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('jam'))
      const page = await open()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await start(page)
      check(await isNew(page), 'nothing shows what is new')
      await closeNew(page)
      await wasteMoves(page)
      await button(page, 'Ще раз').click()
      await boardArrived(page)
      check(!(await isNew(page)), 'it is shown again after «Ще раз»')
      await leave(page)
      await start(page)
      check(!(await isNew(page)), 'it is shown again after leaving the game')
      await page.close()
      const later = await open()
      await start(later)
      check(await isNew(later), 'whoever opens the app anew cannot see it again')
      return errors
    },

    async 'out of moves with a timer: it waits as long as somebody likes, and goes on'({ address }) {
      const { open, errors } = await phoneAt(address, HARD, { timer: 2 })
      let page = await open()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openBoom(page)
      await wasteMoves(page)
      await page.locator('.b-board[data-out]').waitFor()
      await page.waitForTimeout(3000)
      check(await page.locator('.kit[data-view=tray] .b-board[data-out]').count(), 'it was over by itself')
      const before = await board(page)
      // Closed in just this moment.
      await page.close()
      page = await open()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openBoom(page)
      check((await board(page)) === before, 'another board')
      await page.locator('.b-board[data-out]').waitFor()
      await tool(page, 'timer').click()
      await until('five more moves', async () => (await movesLeft(page)) === 5)
      check(!(await page.locator('.b-board[data-out]').count()), 'it still waits')
      await playOn(page)
      check((await movesLeft(page)) === 4, 'it does not go on')
      await wasteMoves(page)
      await page.locator('.b-board[data-out]').waitFor()
      await at(page, (await lying(page))[0].cell)
      await button(page, 'Ще раз').waitFor()
      check((await page.locator('h2').innerText()).includes('Майже!'), await page.locator('h2').innerText())
      check((await page.evaluate(() => JSON.parse(localStorage.getItem('boom')).tools.timer)) === 1, 'giving up has cost a timer')
      return errors
    },

    async 'out of moves without a timer it is over by itself'({ address }) {
      const { open, errors } = await phoneAt(address, HARD, { timer: 0 })
      const page = await open()
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openBoom(page)
      await wasteMoves(page)
      await button(page, 'Ще раз').click()
      await boardArrived(page)
      check((await movesLeft(page)) > 5 && (await sign(page)) === `Рівень ${HARD}`, 'not the same level from the beginning')
      return errors
    },

    async 'a level that is solved brings stars and a superpower at once, and an old one may be chosen again'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('spoon'), { spoon: 0 })
      const page = await open()
      await enter(page, NAME)
      while (await page.locator('.b-turn').first().isEnabled()) await page.locator('.b-turn').first().click()
      await page.locator('.b-level').first().click()
      await button(page, 'Грати').click()
      await boardArrived(page)
      await closeNew(page)
      check((await sign(page)) === 'Рівень 1', await sign(page))
      const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('boom')))
      await until('the end of the level', async () => {
        const [best] = await swaps(page)
        if (best && !(await page.locator('.b-board[data-moves]').count())) await slide(page, best)
        return (await kept()).tools?.spoon
      })
      // The sweets still cheer.
      await page.close()
      const again = await open()
      await enter(again, NAME)
      check((await again.evaluate(() => JSON.parse(localStorage.getItem('boom')).level)) === levelOf('spoon'), 'an old level has changed how far one has got')
      const chosen = again.locator('.b-level[aria-pressed=true]')
      check((await chosen.innerText()).trim() === `${levelOf('spoon')}`, `chosen: ${await chosen.innerText()}`)
      const levels = await again.$$eval('.b-level', (l) => l.map((b) => [+b.innerText, b.disabled]))
      check(levels.every(([n, locked]) => locked === n > levelOf('spoon')), `locked: ${JSON.stringify(levels)}`)
      return errors
    },

    async 'whoever is quicker than the sweets is not forgotten'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('pot') + 2, undefined, () => {
        const { setTimeout } = window
        window.setTimeout = (run, ms = 0, ...rest) => setTimeout(run, ms * 3, ...rest)
      })
      const page = await open()
      await openBoom(page)
      const moves = await movesLeft(page)
      const all = await swaps(page)
      // What bursts at the top does not move what lies far below.
      const first = all.reduce((x, y) => (y.b < x.b ? y : x))
      const second = all.reduce((x, y) => (y.a > x.a ? y : x))
      check(second.a > first.b + 14, `no two swaps that are far enough from each other: ${JSON.stringify(all)}`)
      await slide(page, first)
      await page.locator('.b-board[data-moves]').waitFor()
      await slide(page, second)
      await page.locator('.b-mark[data-is=waits]').waitFor()
      await until('both swaps', async () => (await movesLeft(page)) === moves - 2)
      return errors
    },

    async 'a thumb that rests on the tray and a palm stop nobody'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('pot') + 2)
      const page = await open()
      await openBoom(page)
      const moves = await movesLeft(page)
      const [{ a, b }] = await swaps(page)
      const cell = (n) => `[data-cell="${n}"]`
      const thumb = cell((await lying(page)).at(-1).cell)
      await fingers(page, thumb, ['pointerdown', 1, 0.5, 0.5, 0])
      await fingers(page, cell(b), ['pointerdown', 3, 0.5, 0.5, 10, 120], ['pointerup', 3, 0.5, 0.5, 60, 120])
      check(!(await page.locator('.b-mark').count()), 'a palm has chosen something')
      const [x, y] = b === a + 1 ? [1.5, 0.5] : [0.5, 1.5]
      await fingers(page, cell(a), ['pointerdown', 2, 0.5, 0.5, 100], ['pointermove', 2, x, y, 160], ['pointerup', 2, x, y, 200])
      await until('the move', async () => (await movesLeft(page)) === moves - 1)
      await rested(page)
      await fingers(page, thumb, ['pointerup', 1, 0.5, 0.5, 6000])
      check(!(await page.locator('.b-mark').count()), 'the thumb has chosen something')
      return errors
    },

    async 'a new version arrives during a level'({ state, address }) {
      const { open, errors } = await phone(address)
      const page = await open()
      await stored(page)
      await openBoom(page)
      await playOn(page)
      const before = await board(page)
      state.folder = nextVersion
      await lookForUpdate(page)
      await stored(page, 2)
      await settled(page)
      await leaveAndReturn(page)
      await page.waitForTimeout(500)
      check((await board(page)) === before, 'the level was disturbed')
      state.down = true
      await playOn(page)
      await picturesAreThere(page)
      const last = await board(page)
      await page.close()
      const next = await open()
      check((await title(next)) === 'Граймо! 2', 'the next start still has the old version')
      await openBoom(next)
      check((await board(next)) === last, 'the new version does not go on with the level')
      return errors
    },

    async 'a level begun under other rules begins anew, whole and without a word'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('jam') + 3)
      const page = await open()
      await openBoom(page)
      const first = await board(page)
      await playOn(page)
      const begun = await page.evaluate(() => JSON.parse(localStorage.getItem('boom-open')))
      await page.close()
      // As if the same moves had led to another board, or were no moves at all; and as the very first version wrote it.
      const others = [{ ...begun, sign: begun.sign + 1 }, { ...begun, actions: [{ do: 'swap', a: 0, b: 40 }] }, { ...begun, actions: [{ do: 'fire', cell: 900 }, null] }, { ...begun, sign: undefined, rules: 1 }]
      for (const other of others) {
        const again = await open()
        await again.evaluate((o) => localStorage.setItem('boom-open', JSON.stringify(o)), other)
        await again.reload()
        await openBoom(again)
        check((await board(again)) === first, `not the level from its beginning after ${JSON.stringify(other)}`)
        await playOn(again)
        await again.close()
      }
      return errors
    },

    async 'whoever was already further meets something new where it lies'({ address }) {
      const { context, open, errors } = await phone(address)
      const known = NOVELTIES.map((n) => n.id).filter((id) => id !== 'jam' && id !== 'glove')
      await context.addInitScript((p) => localStorage.getItem('boom') ?? localStorage.setItem('boom', p), JSON.stringify({ ...JSON.parse(progress(withJam)), known }))
      const page = await open()
      await start(page)
      const names = []
      while (await isNew(page)) {
        names.push(await page.locator('.b-new-card p').innerText())
        await page.locator('.b-go').click()
        // Two taps at the same place within half a second would be one.
        await page.waitForTimeout(600)
      }
      check(names.join() === 'Рукавичка,Варення тікає', `introduced: ${names}`)
      await page.close()
      const again = await open()
      await start(again)
      check(!(await isNew(again)), 'it is introduced once more')
      return errors
    },

    async 'what lives on the board does on the screen what the rules say'({ address }) {
      return showsTheRules(address, {
        mouse: (p) => p.things.some((t) => t.what === 'mouse'),
        belt: (p) => p.belts,
        pie: (p) => p.fuse,
        fountain: (p) => p.things.some((t) => t.what === 'fountain'),
      })
    },

    async 'jars, baskets, holes, giant biscuits and flour do on the screen what the rules say'({ address }) {
      return showsTheRules(address, {
        jar: (p) => p.goals.some((g) => g.what === 'jar'),
        basket: (p) => p.goals.some((g) => g.what === 'basket'),
        holes: (p) => p.holes,
        giant: (p) => p.goals.some((g) => g.what === 'giant'),
        cloud: (p) => p.cloud,
      })
    },

    async 'nobody can slide what lies under the flour, and its name is not told'({ address }) {
      const level = levelOf('cloud')
      const { open, errors } = await phoneAt(address, level)
      const page = await open()
      await openBoom(page)
      const { cloud, floor } = planOf(level)
      const hidden = cloud.findIndex((is, cell) => is && cell % 7 < 6 && floor[cell + 1])
      check((await page.locator(`[data-cell="${hidden}"]`).getAttribute('aria-label')).includes('під борошном'), await page.locator(`[data-cell="${hidden}"]`).getAttribute('aria-label'))
      const before = await board(page)
      await slide(page, { a: hidden, b: hidden + 1 })
      await page.waitForTimeout(400)
      check((await board(page)) === before, 'something changed')
      return errors
    },

    async 'far behind the first piece of the list the levels go on'({ address }) {
      const { open, errors } = await phoneAt(address, 1700)
      const page = await open()
      await openBoom(page)
      await bring(1700)
      check((await sign(page)) === 'Рівень 1700', await sign(page))
      check((await movesLeft(page)) === planOf(1700).moves, `${await movesLeft(page)} moves instead of ${planOf(1700).moves}`)
      return errors
    },

    async 'the shop window opens from the book, and "back" leads there again'({ address, state }) {
      // Before the window there was only the level: what is passed counts at once.
      const { open, errors } = await phoneAt(address, 41)
      const page = await open()
      await enter(page, NAME)
      const way = page.locator('.b-to-window')
      const inWindow = () => page.locator('.b-window ul button')
      check((await way.getAttribute('aria-label')) === 'Вітрина, випічки: 5', await way.getAttribute('aria-label'))
      await way.click()
      await page.getByRole('dialog', { name: 'Вітрина' }).waitFor()
      const names = await inWindow().evaluateAll((l) => l.map((b) => b.ariaLabel))
      check(names.join() === 'Капкейк,Крендель,Тарталетка,Сердечко,Еклер', `${names}`)
      await picturesAreThere(page)
      check((await page.locator('.b-window footer p').innerText()) === 'Ще 8 рівнів до нової випічки', await page.locator('.b-window footer p').innerText())
      await inWindow().nth(1).click()
      check((await page.locator('.b-window footer p').innerText()) === 'Крендель', 'a touched thing does not say its name')
      // After a swipe the finger's own click does not count, but the keyboard's does.
      const { x, y } = await inWindow().nth(0).boundingBox()
      await page.mouse.move(x + 10, y + 10)
      await page.mouse.down()
      await page.mouse.move(x + 90, y + 10, { steps: 4 })
      await page.mouse.up()
      await inWindow().nth(2).focus()
      await page.keyboard.press('Enter')
      check((await page.locator('.b-window footer p').innerText()) === 'Тарталетка', 'the keyboard does nothing after a swipe')
      await page.goBack()
      await page.locator('.b-window').waitFor({ state: 'detached' })
      check(await page.locator('.kit[data-view=counter]').count(), '"back" led somewhere else')
      await until('the keyboard to be where it was', () => way.evaluate((e) => e === document.activeElement))
      await page.keyboard.press('Enter')
      await page.locator('.b-window').waitFor()
      await page.keyboard.press('Escape')
      await page.locator('.b-window').waitFor({ state: 'detached' })
      await stored(page)
      const next = await offlineStart({ state, open, page }, 'Граймо!')
      await enter(next, NAME)
      await next.locator('.b-to-window').click()
      await picturesAreThere(next)
      check((await next.locator('.b-window ul button').count()) === 5, 'something is missing without a network')
      return errors
    },

    async 'the eighth level brings something new, and only the first time'({ address }) {
      const { open, errors } = await phoneAt(address, 8)
      const page = await open()
      await openBoom(page)
      const isWon = async () => {
        await playToTheEnd(page)
        await page.locator('.kit[data-view=party] .o-controls[data-shown] .o-main').waitFor()
        return (await sign(page)) && !!(await button(page, 'Далі').count())
      }
      for (let tries = 0; !(await isWon()); tries++) {
        check(tries < 5, 'level 8 is never won')
        check(!(await page.locator('.b-fresh').count()), 'something new for a level that was lost')
        await page.locator('.o-main').last().click()
        await boardArrived(page)
      }
      const fresh = page.locator('.b-fresh')
      check((await fresh.getAttribute('aria-label')) === 'Нова випічка: Капкейк. До вітрини', await fresh.getAttribute('aria-label'))
      await fresh.click()
      await page.locator('.b-window').waitFor()
      check((await page.locator('.b-window ul button').count()) === 1, 'it does not stand in the window')
      await page.goBack()
      await page.locator('.b-window').waitFor({ state: 'detached' })
      check(await page.locator('.kit[data-view=party]').count(), '"back" led somewhere else')
      // One tap, and it goes on.
      await button(page, 'Далі').click()
      await boardArrived(page)
      check((await sign(page)) === 'Рівень 9', await sign(page))
      return errors
    },

    async 'a level waits when its list does not come'({ address, state }) {
      const level = 1700
      const { context, open, errors } = await phoneAt(address, level)
      const page = await open()
      await openBoom(page)
      await playOn(page)
      const left = await movesLeft(page)
      const kept = await page.evaluate(() => ({ ...localStorage }))
      check(kept['boom-open'], 'nothing was remembered')
      await context.close()

      const later = await phone(address, `localStorage.getItem('boom') ?? Object.assign(localStorage, ${JSON.stringify(kept)})`)
      state.change = (path, body) => (/\/assets\/2-[^/]+\.js$/.test(path) ? null : body)
      const again = await later.open()
      await openBoom(again)
      check((await sign(again)) === `Рівень ${level}`, await sign(again))
      check((await swaps(again)).length, 'nothing to play meanwhile')
      await playOn(again)
      const open2 = await again.evaluate(() => localStorage.getItem('boom-open'))
      check(open2 === kept['boom-open'], `what was begun is gone: ${open2}`)
      state.change = (path, body) => body
      await again.reload()
      await openBoom(again)
      check((await movesLeft(again)) === left, `${await movesLeft(again)} moves instead of ${left}`)
      return [...errors, ...later.errors.filter((e) => !/2-[^/]+\.js|Failed to load|network/i.test(e))]
    },

    async 'a network that hangs does not keep the game closed'({ address, state }) {
      const { open, errors } = await phoneAt(address, 1700)
      state.wait = (path) => (/\/assets\/2-[^/]+\.js$/.test(path) ? new Promise(() => {}) : undefined)
      const page = await open()
      await openBoom(page)
      check(state.asked.some((path) => /\/assets\/2-/.test(path)), 'the list was not asked for')
      check((await swaps(page)).length, 'nothing to play')
      await playOn(page)
      state.wait = () => {}
      return errors
    },

    async 'what is played can also be heard'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('jam') + 3)
      const page = await open()
      await openBoom(page)
      const spoken = () => page.locator('[aria-live]').innerText()
      const says = (wanted) => until(`the words ${wanted}`, async () => wanted.test(await spoken()))
      const moves = await movesLeft(page)
      await says(new RegExp(`^Рівень ${levelOf('jam') + 3}\\. Лишилось ходів: ${moves}\\. .+: ще \\d+`))
      await playOn(page)
      await says(new RegExp(`Лишилось ходів: ${moves - 1}\\.`))
      const names = await page.$$eval('.b-cell', (l) => l.map((b) => b.ariaLabel))
      check(names.every((n) => /^Рядок \d, місце \d: .+/.test(n)), `squares without a name: ${names.filter((n) => !/: .+/.test(n))}`)
      return errors
    },

    async 'the way back asks from the very first swap on, and what was done stays'({ address }) {
      const { open, errors } = await phoneAt(address, levelOf('pot') + 2)
      const page = await open()
      await openBoom(page)
      const moves = await movesLeft(page)
      await slide(page, (await swaps(page))[0])
      await page.locator('.b-board[data-moves]').waitFor()
      await button(page, 'До ігор').click()
      await page.locator('.o-leave-go').waitFor()
      await button(page, 'Граємо далі').click()
      await rested(page)
      check((await movesLeft(page)) === moves - 1, `${await movesLeft(page)} moves instead of ${moves - 1}`)
      return errors
    },

    async 'a superpower that is touched while the sweets fall is taken, and works when they lie'({ address }) {
      const { open, errors } = await phoneAt(address, HARD, { spoon: 2, whisk: 2, glove: 2, timer: 2 })
      const page = await open()
      await openBoom(page)
      const falling = async (id) => {
        await slide(page, (await swaps(page))[0])
        // In the page itself: on a busy computer they would lie still again before a click from here arrives.
        const pressed = await page.waitForFunction(async (id) => {
          if (!document.querySelector('.b-board[data-moves]')) return false
          const button = document.querySelector(`[data-tool=${id}]`)
          button.click()
          await new Promise((done) => setTimeout(done))
          return button.ariaPressed
        }, id)
        check((await pressed.jsonValue()) === 'true', `the ${id} was not taken`)
      }
      const moves = await movesLeft(page)
      await falling('timer')
      await until('the moves of the timer', async () => (await movesLeft(page)) === moves - 1 + 5)
      await until('the timer to be put away', async () => (await tool(page, 'timer').getAttribute('aria-pressed')) === 'false')
      check((await countOf(page, 'timer')) === 1, 'the timer was not used up')
      await rested(page)
      await falling('spoon')
      await rested(page)
      check((await countOf(page, 'spoon')) === 2, 'the spoon was used without a square')
      await at(page, (await lying(page)).find((s) => !s.held && /^\d$/.test(s.holds)).cell)
      await until('the spoon', async () => (await countOf(page, 'spoon')) === 1)
      return errors
    },

    async 'a swap and a superpower that both wait are both done, one after the other'({ address }) {
      const { open, errors } = await phoneAt(address, HARD, { spoon: 2, whisk: 2, glove: 2, timer: 2 })
      const page = await open()
      await openBoom(page)
      for (const [id, gives] of [['timer', 5], ['whisk', 0]]) {
        const moves = await movesLeft(page)
        const [first] = await swaps(page)
        await slide(page, first)
        // While they fall: another swap, and the superpower. Together, so that they really have to wait.
        await page.waitForFunction(() => document.querySelector('.b-board[data-moves]'))
        const far = (await swaps(page)).findLast((s) => ![s.a, s.b].some((c) => c === first.a || c === first.b))
        check(!!far, 'no second swap to be had')
        await slide(page, far)
        await tool(page, id).click()
        await until(`the ${id}`, async () => (await countOf(page, id)) === 1)
        await rested(page)
        const spent = moves + gives - (await movesLeft(page))
        check(spent === 1 || spent === 2, `${spent} moves spent with the ${id}`)
      }
      return errors
    },

    async 'the keyboard alone is enough'({ address }) {
      const { open, errors } = await phoneAt(address, 2)
      const page = await open()
      await openBoom(page)
      const moves = await movesLeft(page)
      const [{ a, b }] = await swaps(page)
      await page.locator('.b-cell[tabindex="0"]').focus()
      const on = () => page.evaluate(() => +document.activeElement.dataset.cell)
      const go = async (to) => {
        for (let i = 0; i < 20 && (await on()) !== to; i++) {
          const here = await on()
          const [down, across] = [Math.floor(to / 7) - Math.floor(here / 7), (to % 7) - (here % 7)]
          await page.keyboard.press(down ? (down > 0 ? 'ArrowDown' : 'ArrowUp') : across > 0 ? 'ArrowRight' : 'ArrowLeft')
        }
        check((await on()) === to, `the focus is on ${await on()} and not on ${to}`)
        await page.keyboard.press('Enter')
      }
      await go(a)
      await page.locator('.b-mark[data-is=chosen]').waitFor()
      await go(b)
      await until('the move', async () => (await movesLeft(page)) === moves - 1)
      return errors
    },

    async 'a storage with nonsense in it or none at all: it can be played all the same'({ address }) {
      for (const nonsense of ['{', 'null', '[]', '{"level":"x","stars":7,"tools":5}', '{"level":-3,"stars":"9","tools":{"spoon":-1}}']) {
        const { open, errors } = await phone(address, `localStorage.setItem('boom', '${nonsense}'); localStorage.setItem('boom-open', '{"level":1,"attempt":0,"actions":[null,{"do":"swap"}]}')`)
        const page = await open()
        await openBoom(page)
        check((await sign(page)) === 'Рівень 1', `${nonsense}: ${await sign(page)}`)
        check(!errors.length, `${nonsense}: ${errors}`)
        await page.context().close()
      }
      const { open, errors } = await phone(address, () => {
        Object.defineProperty(window, 'localStorage', { get: () => { throw new DOMException('no', 'SecurityError') } })
      })
      const page = await open()
      await openBoom(page)
      await playToTheEnd(page)
      await button(page, 'Далі').click()
      await boardArrived(page)
      await leave(page)
      await openBoom(page)
      check((await sign(page)) === 'Рівень 2', 'the level is forgotten while the app is still open')
      return errors
    },
  }
}
