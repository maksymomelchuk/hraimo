// The smallest circle round the drawing in each picture, as parts of the width: x and y of its middle, and its radius.
// node tools/pastry/circles.mjs <pictures...>; the numbers go into src/games/same/sweets.ts whenever a picture there changes.
import fs from 'node:fs'
import { basename } from 'node:path'
import { chromium } from 'playwright'

const browser = await chromium.launch({ executablePath: process.env.CHROME })
const page = await browser.newPage()
for (const file of process.argv.slice(2)) {
  const [x, y, r] = await page.evaluate(async (data) => {
    const img = new Image()
    img.src = `data:image/webp;base64,${data}`
    await img.decode()
    const n = img.naturalWidth
    const c = new OffscreenCanvas(n, n).getContext('2d')
    c.drawImage(img, 0, 0)
    const pixels = c.getImageData(0, 0, n, n).data
    /** Only the first and the last one of each row can lie on the circle. */
    const edge = []
    for (let y = 0; y < n; y++) {
      const row = []
      for (let x = 0; x < n; x++) if (pixels[(y * n + x) * 4 + 3] > 100) row.push(x)
      if (row.length) edge.push([row[0], y + 0.5], [row.at(-1) + 1, y + 0.5])
    }
    // Walks towards the furthest point with shorter and shorter steps.
    let [cx, cy] = [n / 2, n / 2]
    const furthest = () => edge.reduce((best, p) => (Math.hypot(p[0] - cx, p[1] - cy) > Math.hypot(best[0] - cx, best[1] - cy) ? p : best))
    for (let i = 1; i < 6000; i++) {
      const p = furthest()
      cx += (p[0] - cx) / (i + 1)
      cy += (p[1] - cy) / (i + 1)
    }
    const p = furthest()
    return [cx / n, cy / n, Math.hypot(p[0] - cx, p[1] - cy) / n]
  }, fs.readFileSync(file).toString('base64'))
  console.log(`${basename(file, '.webp')} ${x.toFixed(3)} ${y.toFixed(3)} ${r.toFixed(3)}`)
}
await browser.close()
