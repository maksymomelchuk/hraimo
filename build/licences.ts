import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'

/** Writes licenses.txt: the licence of every package that has something in the published files. */
export function licences(): Plugin {
  return {
    name: 'licences',
    apply: 'build',
    transformIndexHtml: () => [{ tag: 'link', attrs: { rel: 'license', href: '/licenses.txt' }, injectTo: 'head' }],
    generateBundle(_, bundle) {
      const sources = Object.values(bundle).flatMap((file) => (file.type === 'chunk' ? Object.keys(file.modules) : file.originalFileNames))
      const folders = new Map(
        sources.flatMap((source) => {
          const [folder, name] = /^.*\/node_modules\/((?:@[^/]+\/)?[^/]+)(?=\/)/.exec(resolve(source)) ?? []
          return folder && name ? [[name, folder] as const] : []
        }),
      )
      const texts = [...folders].sort().map(([name, folder]) => {
        const file = ['LICENSE', 'LICENSE.md', 'LICENSE.txt', 'license'].map((n) => join(folder, n)).find(existsSync)
        if (!file) return this.error(`${name} has no licence file: add its text to licenses.txt in another way`)
        const { version } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
        return `${name} ${version}\n\n${readFileSync(file, 'utf8').trim()}\n`
      })
      this.emitFile({ type: 'asset', fileName: 'licenses.txt', source: texts.join(`\n${'-'.repeat(78)}\n\n`) })
    },
  }
}
