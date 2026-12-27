// What tools/measure-layout.mjs plays and measures in this game.
import { HARD, NAME, closeNew, levelOf, lying, middle, movesLeft, playOn, playToTheEnd, progress, swaps } from './hands.mjs'
import { planOf } from './levels.ts'
import { MEASURED, bring } from './lists.ts'

/** The level whose goals need the most room: most of them, and then the longest numbers. New things find their way here by themselves. */
const roomFor = (level) => { const { goals } = planOf(level); return goals.length * 100 + goals.reduce((sum, g) => sum + `${g.count}`.length, 0) }
await bring(MEASURED)
const WIDEST = Array.from({ length: MEASURED + 600 }, (_, i) => i + 1).reduce((most, level) => (roomFor(level) > roomFor(most) ? level : most))

/** The app as it is for somebody who has got this far. */
const reached = async (page, level) => {
  await page.evaluate((p) => localStorage.setItem('boom', p), progress(level))
  const holes = await page.locator('.stage').getAttribute('style')
  await page.reload({ waitUntil: 'networkidle' })
  if (holes) await page.locator('.stage').evaluate((e, style) => e.setAttribute('style', style), holes)
}
const choose = async (page) => {
  const [{ a }] = await swaps(page)
  await page.mouse.click(...(await middle(page, a)))
}

const whole = (level) => async ({ page, open, button, start, check, brief }) => {
  await reached(page, level)
  await open(NAME); await check('2-heroes')
  await start('Грати')
  if (await page.locator('.b-go').count()) await check('5-new')
  await closeNew(page); await check('4-game')
  await choose(page); await brief('4-chosen')
  await playOn(page); await check('4-played')
  await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
  await playToTheEnd(page)
  await page.locator('.kit[data-view=party] .o-controls[data-shown] .o-main').waitFor(); await check('6-end')
}
/** Only the board. */
const begun = (level) => async ({ page, open, start, check }) => {
  await reached(page, level)
  await open(NAME); await check('2-heroes')
  await start('Грати')
  if (await page.locator('.b-go').count()) await check('5-new')
  await closeNew(page); await check('4-game')
}
const turned = (level) => ({
  begin: async ({ page, open, start }) => {
    await reached(page, level)
    await open(NAME); await start('Грати'); await closeNew(page)
    await playOn(page)
  },
  state: async (page) => `${await movesLeft(page)} ${(await lying(page)).map((s) => s.holds).join(' ')}`,
  goOn: ({ page }) => playOn(page),
})

export default {
  measure: ({ $, $$, W, wide, box, ink, add, centred, near, mid, join, bad }) => {
    if ($('.b-new')) {
      // It lies in front of everything, and the hero is not needed yet.
      const card = add('card', box($('.b-new-card')), [/([a-z]+)-awake/.exec($('[data-spot=play-X] img').src)[1]])
      centred('card', card)
      for (const e of $$('.b-new-card > *').map(box)) if (e.l < card.l || e.r > card.r || e.t < card.t || e.b > card.b) bad.push('what is new does not fit on its card')
      if ($('.b-new-tray .b-squares i').getBoundingClientRect().width < 28) bad.push('the tray on the card is too small')
      return 0
    }
    add('level', box($('.b-sign'))); add('moves', box($('.b-moves'))); add('goals', box($('.b-orders ul')))
    if (!wide) { centred('level', box($('.b-sign'))); centred('what is wanted', box($('.b-orders'))) }
    $$('.b-tool').forEach((e, i) => add(`tool ${i + 1}`, join([box(e), box(e.querySelector('strong'))])))
    const field = box($('.b-field')), cells = $$('.b-cell'), tray = add('tray', join($$('.b-squares b').map(box)))
    centred('tray', tray)
    near('squares and tray', join(cells.map(box)).l, field.l)
    const pieces = $$('.b-piece').map(box)
    if (pieces.length !== cells.length) bad.push(`${pieces.length} sweets on ${cells.length} squares`)
    for (const cell of cells) {
      const c = box(cell), on = pieces.filter((p) => Math.abs(mid(p) - mid(c)) < 1 && Math.abs(p.t - c.t) < 1)
      if (on.length !== 1) bad.push(`${on.length} sweets on square ${cell.dataset.cell}`)
      const hit = document.elementFromPoint(mid(c), (c.t + c.b) / 2)
      if (hit !== cell && !hit?.closest('.o-leave')) bad.push(`something lies on square ${cell.dataset.cell}`)
    }
    for (const li of $$('.b-orders li')) {
      const all = box(li.parentElement), one = box(li)
      if (one.l < all.l + 2 || one.r > all.r - 2 || one.b > all.b || one.t < all.t) bad.push('a goal sticks out of its sign')
    }
    const hero = ink($('[data-spot=play-X] .sprite'))
    if (hero.t < tray.b && hero.r > tray.l && hero.l < tray.r) bad.push('the tray covers the hero')
    return Math.round(box(cells[0]).r - box(cells[0]).l)
  },
  plays: { first: whole(1), 'something new': whole(levelOf('jam')), 'all tools': begun(HARD), 'far away': begun(1234), pairs: begun(levelOf('pairs')), 'most goals': begun(WIDEST), 'last thing': begun(levelOf('timer')), bee: begun(levelOf('bee')), mouse: begun(levelOf('mouse')), belt: begun(levelOf('belt')), pie: begun(levelOf('pie')) },
  turned: { early: turned(2), late: turned(HARD) },
}
