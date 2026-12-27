// What tools/measure-layout.mjs plays and measures in this game.
import { runnerImport } from 'vite'

const { EASY, HARDER, WITH_PICTURE, WORD_ONLY } = (await runnerImport(new URL('./words.ts', import.meta.url).pathname)).module

/** Lines on the gingerbread, as parts of a hundred. */
const draw = async (page, lines) => {
  const r = await page.locator('.d-field canvas').boundingBox()
  for (const line of lines) {
    const at = (i) => [r.x + (line[i] / 100) * r.width, r.y + (line[i + 1] / 100) * r.height]
    await page.mouse.move(...at(0)); await page.mouse.down()
    for (let i = 2; i < line.length; i += 2) await page.mouse.move(...at(i), { steps: 6 })
    await page.mouse.up()
  }
}
const FACE = [[50, 15, 85, 50, 50, 85, 15, 50, 50, 15], [38, 42, 39, 43], [62, 42, 61, 43], [36, 62, 50, 70, 64, 62]]
/** Up to the empty gingerbread. The word comes from the parcel of this name. */
const toDraw = async ({ button, page }, parcel) => {
  await button(parcel).click(); await button('Малюю!').click(); await page.waitForFunction(() => document.querySelector('[data-draws]') && document.querySelector('.d-place').getAnimations().length === 0)
}

/** The widest of these words as they are drawn, which is not always the one with the most letters. */
const widest = (page, words) => page.evaluate((words) => {
  const pen = new OffscreenCanvas(1, 1).getContext('2d')
  pen.font = `800 100px ${getComputedStyle(document.querySelector('.o-root')).fontFamily}`
  const width = (word) => pen.measureText(word).width
  return words.reduce((a, b) => (width(b) > width(a) ? b : a))
}, words)
/** Runs `act` while chance gives these numbers, one after the other. */
const withChance = async (page, numbers, act) => {
  await page.evaluate((numbers) => { window.chance = Math.random; Math.random = () => (numbers.length > 1 ? numbers.shift() : numbers[0]) }, numbers)
  await act()
  await page.evaluate(() => { Math.random = window.chance })
}
const placeIn = (list, word) => (list.indexOf(word) + 0.5) / list.length

/** Opens this parcel at its widest word: it is the one that is drawn and named at the end. */
const openWidest = async ({ button, page, report }, parcel) => {
  const pictures = parcel === 'З малюнком', word = await widest(page, pictures ? WITH_PICTURE : WORD_ONLY)
  // Without pictures the first number chooses between the harder words and the easy ones.
  const numbers = pictures ? [placeIn(WITH_PICTURE, word)] : HARDER.includes(word) ? [0, placeIn(HARDER, word)] : [0.999, placeIn(EASY, word)]
  await withChance(page, numbers, () => button(parcel).click())
  const came = await page.locator('.d-paper strong').innerText()
  if (came !== word) report(`${came} came instead of ${word}`)
}

/** Writes every one of these words on the open paper, in the size the game would give it, and looks at each. */
const everyWord = async ({ page, report }, words) => {
  const bad = await page.evaluate((words) => {
    const box = (e) => e.getBoundingClientRect(), bad = [], strong = document.querySelector('.d-paper strong')
    const before = [strong.firstChild.data, strong.style.getPropertyValue('--letters')]
    const write = (word, letters) => { strong.firstChild.data = word; strong.style.setProperty('--letters', letters) }
    const longest = (word) => Math.max(...word.split(' ').map((part) => part.length))
    if (`${longest(before[0])}` !== before[1]) bad.push(`the game writes ${before[0]} in another size`)
    document.querySelector('.d-paper').getAnimations({ subtree: true }).forEach((a) => a.finish())
    const paper = box(strong.parentElement), picture = strong.parentElement.querySelector('.d-small'), margin = paper.width * 0.04
    const heroes = [...document.querySelectorAll('.d-who span, .d-who i, .d-who p')].map((hero) => [hero, box(hero)])
    for (const word of words) {
      write(word, longest(word))
      const text = document.createRange()
      text.selectNodeContents(strong)
      const lines = [...text.getClientRects()]
      const l = Math.min(...lines.map((r) => r.left)), r = Math.max(...lines.map((r) => r.right)), { top, bottom } = box(strong)
      const room = Math.min(l - paper.left, paper.right - r, top - (picture ? box(picture).bottom : paper.top) + (picture ? margin : 0), paper.bottom - bottom)
      if (room < margin) bad.push(`${word}: ${room.toFixed(1)} px to the edge of its paper, ${margin.toFixed(1)} wanted`)
      if (l < margin || r > innerWidth - margin) bad.push(`${word}: too near to the edge of the screen`)
      for (const [hero, h] of heroes) if (h.right > l && h.left < r && h.bottom > top && h.top < bottom) bad.push(`${word} runs into ${hero.className || 'the sign'}`)
    }
    write(...before)
    return bad
  }, words)
  for (const b of new Set(bad)) report(`4-every-word: ${b}`)
}

const two = (pace, parcel) => async (hands) => {
  const { page, open, button, start, check, brief } = hands
  await open('Малюй глазур’ю!'); await button(pace).click()
  if (pace === 'Спокійно') { await check('2-heroes'); await button('З роботом').click(); await check('3-robot'); await button('Удвох').click() }
  await start('Грати'); await check('4-parcels')
  await openWidest(hands, parcel); await check('4-longest-word')
  await everyWord(hands, parcel === 'З малюнком' ? WITH_PICTURE : WORD_ONLY)
  await button('Малюю!').click(); await page.waitForTimeout(500)
  await draw(page, FACE); await check('4-drawing')
  await button('Глянути на слово').click(); await check('4-look'); await button('Глянути').click(); await check('4-word-again'); await button('Малюю далі').click()
  await button('До ігор').click(); await check('9-leave'); await button('Граємо далі').click()
  await button(pace === 'Спокійно' ? 'Вгадано!' : 'Здаємось').click(); await page.waitForTimeout(800); await brief('5-named')
  await button('Міняємось!').waitFor(); await check('6-end')
  await start('Міняємось!'); await check('4-second-round')
}

/** The robot draws the widest of these words: chance is held still until the board is there. */
const robot = (level, words) => async ({ page, open, button, start, check, brief, report }) => {
  await open('Малюй глазур’ю!'); await button('З роботом').click()
  const word = await widest(page, words)
  await withChance(page, [placeIn(WITH_PICTURE, word)], () => start(level)); await check('4-robot')
  if (!(await page.locator(`[data-word="${word}"]`).count())) report(`the robot does not draw ${word}`)
  // Any word can stand on any button.
  for (const b of await page.evaluate((words) => [...document.querySelectorAll('.d-answers button')].flatMap((button, i) => {
    const span = button.querySelector('span'), own = span.textContent, b = button.getBoundingClientRect()
    const bad = words.filter((word) => { span.textContent = word; const t = span.getBoundingClientRect(); return t.left < b.left + 3 || t.right > b.right - 3 || t.top < b.top || t.bottom > b.bottom })
    span.textContent = own
    return bad.map((word) => `${word} does not fit on button ${i + 1}`)
  }), WITH_PICTURE)) report(b)
  for (const [i, answer] of (await page.locator('[data-word]').all()).entries()) {
    if (await page.locator('[data-right]').count()) break
    await answer.click()
    if (!i) { await page.waitForTimeout(700); await brief('4-answered') }
  }
  await button('Далі').waitFor(); await check('7-end')
}

export default {
  measure: ({ $, $$, box, add, mid, centred, near, bad }) => {
    const bread = add('gingerbread', box($('.d-gingerbread')), ['word'])
    centred('gingerbread', bread)
    near('the gingerbread is no square', bread.r - bread.l, bread.b - bread.t)
    const field = box($('.d-field canvas'))
    near('left and right of the field', field.l - bread.l, bread.r - field.r)
    if (field.r - field.l < 230) bad.push(`only ${Math.round(field.r - field.l)} px to draw on`)
    const word = $('.d-word')
    if (word) { centred('the word', add('word', box(word))); return Math.round(field.r - field.l) }
    for (const bag of $$('.d-bags button')) near(`${bag.ariaLabel} in the middle of its light`, mid(box(bag.querySelector('img'))), mid(box(bag)))
    for (const b of $$('.d-hands button, .d-last')) add(b.innerText || b.ariaLabel, box(b))
    for (const text of $$('.d-answers span')) {
      const t = box(text), b = box(text.closest('button'))
      if (t.l < b.l + 1 || t.r > b.r - 1 || t.t < b.t || t.b > b.b) bad.push(`${text.innerText} does not fit on its button`)
    }
    return Math.round(field.r - field.l)
  },
  /** What it was: free of the heroes, the score and the edges of the screen. */
  measureEnd: ({ $, box, add, centred }) => centred('the word', add('word', box($('.d-word')), ['stand'])),
  plays: { calm: two('Спокійно', 'З малюнком'), clock: two('На час', 'Тільки слово'), easy: robot('Легко', WITH_PICTURE), medium: robot('Середньо', WITH_PICTURE.filter((word) => !word.includes(' '))), hard: robot('Важко', WITH_PICTURE) },
  turned: {
    drawing: {
      begin: async (hands) => {
        await hands.open('Малюй глазур’ю!'); await hands.start('Грати'); await toDraw(hands, 'З малюнком'); await draw(hands.page, FACE)
      },
      // Every pixel of the icing in one number: in another size it is the same picture, only shown larger or smaller.
      state: (page) => page.evaluate(() => {
        const canvas = document.querySelector('.d-field canvas')
        const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height)
        return `${data.length} ${data.reduce((sum, v, i) => (v ? (sum * 31 + v + i) % 1000000007 : sum), 0)}`
      }),
      goOn: ({ page }) => draw(page, [[10, 92, 90, 92]]),
    },
  },
}
