import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'

/** Writes sw.js with the list of everything the app needs without internet. */
export function serviceWorker(): Plugin {
  return {
    name: 'service-worker',
    apply: 'build',
    writeBundle({ dir }) {
      const files = ['index.html', ...readdirSync(join(dir!, 'assets')).map((name) => `assets/${name}`)].map((file) => [
        file === 'index.html' ? '/' : `/${file}`,
        `sha256-${createHash('sha256').update(readFileSync(join(dir!, file))).digest('base64')}`,
      ])
      const list = JSON.stringify(files)
      const source = readFileSync('src/service-worker.js', 'utf8')
      const version = createHash('sha256').update(source).update(list).digest('hex').slice(0, 12)
      writeFileSync(join(dir!, 'sw.js'), source.replace('__FILES__', () => list).replace('__VERSION__', version))
    },
  }
}
