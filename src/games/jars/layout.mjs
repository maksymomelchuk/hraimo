// What tools/measure-layout.mjs plays and measures in this game.

const NAME = 'Цукеркові баночки'
const jar = (page, i) => page.locator(`[data-jar="${i}"]`)
const kinds = (page) => page.$$eval('[data-jar]', (l) => l.map((x) => x.dataset.kinds))
const move = async (page, [from, to]) => { await jar(page, from).click(); await jar(page, to).click() }

/** Asks for a hint and does what it says. */
const follow = async (page, button) => {
  await button('Підказка').click()
  const next = await page.locator('.j-ghost').first().getAttribute('data-to')
  await move(page, [await page.locator('[data-next]').first().getAttribute('data-in'), next])
}
/** As many of each kind as fit into a jar. */
const roomIn = (jars) => jars.join('').length / new Set(jars.join('')).size
/** The jar with the most equal sweets on top, but not a finished one. */
const largest = async (page) => {
  const now = await kinds(page)
  const groups = now.map((k) => /(.)\1*$/.exec(k)?.[0].length ?? 0).map((n) => (n === roomIn(now) ? 0 : n))
  return groups.indexOf(Math.max(...groups))
}
const lift = async (page, brief, name) => { const i = await largest(page); await jar(page, i).click(); await brief(name); await jar(page, i).click() }
/** The first move that is allowed and changes something, until nothing leads on. */
const playBadly = async (page) => {
  for (let i = 0; i < 80 && !(await page.locator('[data-advice=stuck]').count()); i++) {
    const now = await kinds(page), room = roomIn(now), only = await page.$$eval('[data-jar]', (l) => l.map((x) => x.dataset.only))
    const same = (x) => new Set(x).size === 1
    const moves = now.flatMap((a, from) => now.flatMap((b, to) => (from !== to && a && (only[to] ?? a.at(-1)) === a.at(-1) && b.length < room && !(same(a) && (!b || a.length === room)) && (!b || a.at(-1) === b.at(-1)) ? [[from, to]] : [])))
    if (!moves.length) return
    await move(page, moves[0])
  }
}
/** The app as it is for somebody who has got this far. */
const reached = async (page, level) => {
  await page.evaluate((l) => localStorage.setItem('jars', l), String(level))
  const holes = await page.locator('.stage').getAttribute('style')
  await page.reload({ waitUntil: 'networkidle' })
  if (holes) await page.locator('.stage').evaluate((e, style) => e.setAttribute('style', style), holes)
}

/** The numbers of the levels stay inside their little jars, and no button lies on another one. */
const choiceFits = async (page, report) => {
  const wide = await page.$$eval('.j-level span', (jars) => jars.filter((jar) => {
    const text = document.createRange()
    text.selectNodeContents(jar)
    const [t, j] = [text, jar].map((x) => x.getBoundingClientRect())
    return t.left < j.left + 1 || t.right > j.right - 1
  }).map((jar) => jar.innerText))
  if (wide.length) report(`too wide for their jars: ${wide}`)
  const over = await page.$$eval('.j-levels button', (all) => {
    const boxes = all.map((b) => b.getBoundingClientRect())
    return all.filter((_, i) => boxes.some((b, k) => k < i && Math.min(b.right, boxes[i].right) - Math.max(b.left, boxes[i].left) > 0.5 && Math.min(b.bottom, boxes[i].bottom) - Math.max(b.top, boxes[i].top) > 0.5)).map((b) => b.ariaLabel)
  })
  if (over.length) report(`on top of another button: ${over}`)
}

/** One level from the choice to the end. */
const whole = (level) => async ({ page, open, button, start, check, brief, report }) => {
  await reached(page, level)
  await open(NAME); await check('2-heroes'); await choiceFits(page, report)
  await start('Грати'); await check('4-game')
  await lift(page, brief, '4-up')
  await follow(page, button)
  await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
  while (await page.locator('[data-jar]:not([data-done]):not([data-kinds=""])').count()) await follow(page, button)
  await button('Далі').waitFor(); await check('6-win')
}
/** Only the board, with sweets up in the middle of the level. */
const begun = (level) => async ({ page, open, button, start, check, brief }) => {
  await reached(page, level)
  await open(NAME); await start('Грати'); await check('4-game')
  for (let i = 0; i < 6; i++) await follow(page, button)
  await lift(page, brief, '4-up')
}
/** A level with many jars, until nothing leads on. */
const spoiled = (level) => async ({ page, open, button, start, check, brief }) => {
  await reached(page, level)
  await open(NAME); await check('2-heroes'); await start('Грати'); await check('4-game')
  await button('Підказка').click(); await brief('4-hint')
  await playBadly(page); await check('4-stuck')
}
const turned = (level) => ({
  begin: async ({ page, open, button, start }) => {
    await reached(page, level)
    await open(NAME); await start('Грати')
    // Level 1 needs only four.
    for (let i = 0; i < 2; i++) await follow(page, button)
  },
  state: async (page) => (await kinds(page)).join('|'),
  goOn: ({ page, button }) => follow(page, button),
})

export default {
  measure: ({ $, $$, W, wide, box, ink, add, centred, near, mid, bad }) => {
    centred('level', add('level', box($('.j-sign'))))
    ;[...$('.j-tools').children].forEach((e, i) => add(`tool ${i + 1}`, box(e)))
    const jars = $$('[data-jar]'), glass = jars.map((j) => ink(j.querySelector('img')))
    const shelves = $$('.j-shelves > i').filter((e) => e.offsetHeight).map(box)
    const lines = [...new Set(glass.map((g) => Math.round(g.b)))].sort((a, b) => a - b)
    if (lines.length !== (wide ? 1 : 2) || shelves.length !== lines.length) bad.push(`jars on ${lines.length} lines, ${shelves.length} shelves`)
    lines.forEach((line, i) => {
      const row = glass.filter((g) => Math.round(g.b) === line)
      near(`jars on shelf ${i + 1} not in the middle`, (Math.min(...row.map((g) => g.l)) + Math.max(...row.map((g) => g.r))) / 2, W / 2)
      if (!(line > shelves[i].t && line < shelves[i].t + (shelves[i].b - shelves[i].t) * 0.6)) bad.push(`jars do not stand on shelf ${i + 1}`)
    })
    glass.forEach((g, i) => {
      add(`jar ${i + 1}`, { l: g.l, r: g.r, t: g.t, b: g.b })
      const lid = jars[i].querySelector('.j-lid')
      if (lid) { const l = ink(lid); near(`lid ${i + 1}`, mid(l), mid(g)); add(`lid ${i + 1}`, l, [`jar ${i + 1}`, 'level']) }
      const inside = $$(`.j-sweet[data-in="${i}"]:not([data-up])`)
      const above = $$(`.j-sweet[data-up][data-in="${i}"]`)
      if (inside.length + above.length !== jars[i].dataset.kinds.length || !!above.length !== !!jars[i].dataset.lifted) bad.push(`sweets missing in jar ${i + 1}`)
      for (const s of above) near(`sweet over jar ${i + 1}`, mid(box(s)), mid(g))
      if (above.length && inside.length && !(Math.max(...above.map((s) => box(s).b)) < Math.min(...inside.map((s) => box(s).t)))) bad.push(`nothing shows how many sweets of jar ${i + 1} are up`)
      for (const s of inside) { const b = box(s); near(`sweet in jar ${i + 1}`, mid(b), mid(g)); if (b.t < g.t || b.b > g.b + 1) bad.push(`a sweet sticks out of jar ${i + 1}`) }
      const tap = jars[i].getBoundingClientRect(), hit = document.elementFromPoint(mid(g), (g.t + g.b) / 2)
      if (tap.width < 44) bad.push(`jar ${i + 1} is only ${tap.width.toFixed(0)} px wide to tap`)
      if (hit?.closest('[data-jar]') !== jars[i] && !hit?.closest('.o-leave')) bad.push(`something lies on jar ${i + 1}`)
    })
    const tags = $$('.j-tag'), own = jars.flatMap((jar, i) => (jar.dataset.only ? [i] : []))
    if (tags.length !== own.length) bad.push(`${tags.length} tags for ${own.length} jars`)
    tags.forEach((tag, i) => { const t = box(tag), g = glass[own[i]]; near(`tag ${i + 1}`, mid(t), mid(g)); add(`tag ${i + 1}`, t, [`jar ${own[i] + 1}`]); if (t.t < g.b - 3 || t.t > g.b + (g.r - g.l)) bad.push(`tag ${i + 1} is not below its jar`) })
    const up = $('.j-sweet[data-up="0"]')
    if (up) add('sweet that is up', box(up))
    const hero = ink($('[data-spot=play-X] .sprite'))
    if (hero.t < shelves.at(-1).b - 1) bad.push(`the shelf covers ${Math.round(shelves.at(-1).b - hero.t)} px of the hero`)
    return Math.round(jars[0].getBoundingClientRect().width)
  },
  plays: {
    '5 jars': whole(1), '6 jars': whole(40), '7 jars': begun(15), '8 jars': begun(30), '9 jars': spoiled(90),
    // Higher jars, and the most there are of them.
    '8 jars for 5': whole(121), '8 jars for 6': begun(257), '14 jars': begun(235), '8 jars for 7': begun(329),
    // With one tag, and with two.
    '11 jars, tag': whole(369), '14 jars for 7': spoiled(1008), '14 jars, tags': begun(993),
  },
  turned: { 5: turned(1), 9: turned(90), 14: turned(993) },
}
