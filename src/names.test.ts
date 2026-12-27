import { execFileSync } from 'node:child_process'
import { expect, it } from 'vitest'

it('no two files differ only in capital letters: a Mac and Windows take them for one', () => {
  const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' }).split('\n').filter(Boolean)
  const met = new Map<string, string>()
  const pairs = files.flatMap((file) => {
    // `import './Levels'` finds levels.ts too, but never levels.css.
    const name = file.replace(/\.(ts|tsx|js|jsx|mjs)$/, '')
    const other = met.get(name.toLowerCase())
    met.set(name.toLowerCase(), name)
    return other && other !== name ? `${other} ${name}` : []
  })
  expect(pairs).toEqual([])
})
