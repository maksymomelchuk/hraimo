// Builds the app with up to twenty games on its shelf, to see how the shelf copes with games that do not exist yet.
// localStorage 'ready' says how many of them can be played: all the same one, under other names. Without it all is as it is.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build, preview } from 'vite'

const NAMES = ['Цукеркові будиночки', 'Чай', 'Десята гра', 'Хто перший тут', 'Пряникове місто', 'Вареники', 'Пір’я-невидимка', 'Де моя ложка?', 'Лимонадна крамничка', 'Булочки', 'Медові стільники', 'Крихти']
const pretend = {
  name: 'more-games',
  enforce: 'pre',
  transform: (code, id) =>
    id.endsWith('src/games/index.ts')
      ? code.replace('export const GAMES', 'const REAL').concat(`
const wanted = Number(localStorage.getItem('ready'))
const all = [...REAL].sort((a, b) => Number(!!b.load) - Number(!!a.load)).concat(${JSON.stringify(NAMES)}.map((name, i) => ({ id: 'pretended-' + i, name, toy: pairs.toy })))
export const GAMES: readonly Entry[] = wanted ? all.slice(0, Math.max(wanted, REAL.length)).map((game, i) => (i < wanted ? { ...game, load: game.load ?? ticTacToe.load } : { ...game, load: undefined })) : REAL
`)
      : null,
}

/** The folder of that build. */
export async function buildMoreGames() {
  const outDir = mkdtempSync(join(tmpdir(), 'more-games-'))
  await build({ logLevel: 'error', build: { outDir, emptyOutDir: true }, plugins: [pretend] })
  return outDir
}

export async function serveMoreGames() {
  const outDir = await buildMoreGames()
  const server = await preview({ logLevel: 'error', build: { outDir }, preview: { port: 0, host: 'localhost', open: false } })
  return { address: server.resolvedUrls.local[0], close: async () => (await server.close(), rmSync(outDir, { recursive: true })) }
}
