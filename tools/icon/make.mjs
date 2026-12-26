// The app icon: the cookie on the pink of the kitchen wall. Writes public/icons/*.png.
// PLAYWRIGHT=<folder with playwright> CHROME=<browser> node tools/icon/make.mjs
import fs from 'node:fs'
import { createRequire } from 'node:module'
const here = new URL('.', import.meta.url).pathname
const out = process.env.OUT ?? `${here}../../public/icons/`
const { chromium } = createRequire(`${process.env.PLAYWRIGHT ?? here}/`)('playwright')
const cookie = `data:image/webp;base64,${fs.readFileSync(`${here}cookie.webp`).toString('base64')}`
// The drawing fills 89 % of its picture and its middle lies a little right of the picture's: 51 %, 49.6 %.
const page = (size, share) => {
  const w = (share * size) / 0.893
  return `<body style="margin:0"><div style="position:relative;width:${size}px;height:${size}px;overflow:hidden;
    background:radial-gradient(circle at 46% 42%, #fff0dcf2 0, #fde0d099 34%, #fde0d000 60%), linear-gradient(150deg, #f4c5be 0%, #eeadb1 58%, #e08d98 100%)">
    <i style="position:absolute;left:${size * (0.5 - share * 0.4)}px;top:${size * (0.5 + share * 0.405)}px;width:${size * share * 0.86}px;height:${size * share * 0.17}px;border-radius:50%;background:radial-gradient(closest-side,#7a2634a8,#7a263400)"></i>
    <img src="${cookie}" style="position:absolute;width:${w}px;left:${size / 2 - 0.5105 * w}px;top:${size * 0.49 - 0.4965 * w}px;filter:drop-shadow(${size * 0.006}px ${size * 0.016}px ${size * 0.018}px #7a2634a0)">
  </div>`
}
fs.mkdirSync(out, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME })
for (const [name, size, share] of [['icon-180', 180, 0.84], ['icon-192', 192, 0.84], ['icon-512', 512, 0.84], ['icon-maskable-512', 512, 0.74]]) {
  // Drawn at 1024 and made smaller in one step, so the small ones stay sharp.
  const p = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
  await p.setContent(page(1024, share)); await p.evaluate(() => document.images[0].decode())
  const big = (await p.screenshot()).toString('base64')
  const png = await p.evaluate(async ({ big, size }) => {
    const i = new Image(); i.src = `data:image/png;base64,${big}`; await i.decode()
    const c = document.createElement('canvas'); c.width = c.height = size
    const x = c.getContext('2d', { alpha: false }); x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, size, size)
    return c.toDataURL('image/png').split(',')[1]
  }, { big, size })
  fs.writeFileSync(`${out}${name}.png`, Buffer.from(png, 'base64')); await p.close()
}
await browser.close()
