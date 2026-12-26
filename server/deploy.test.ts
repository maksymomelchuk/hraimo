// deploy.sh against a local "origin", with a pnpm that only writes the files a build would.
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'

const PNPM = `#!/bin/sh
[ "$1" = build ] || exit 0
echo build >> "$TEST_DIR/builds"
[ -f "$TEST_DIR/broken" ] && { mkdir -p "$3"; echo half > "$3/index.html"; exit 1; }
mkdir -p "$3"; cp page "$3/index.html"
for f in sw.js sw-off.js manifest.webmanifest; do echo x > "$3/$f"; done
[ -f "$TEST_DIR/incomplete" ] && rm "$3/sw.js"
exit 0
`

let dir: string
const at = (...path: string[]) => join(dir, ...path)
const git = (cwd: string, ...args: string[]) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd, stdio: 'pipe' })

function push(page: string) {
  writeFileSync(at('work/page'), page)
  git(at('work'), 'add', '-A')
  git(at('work'), 'commit', '-qm', page)
  git(at('work'), 'push', '-q', 'origin', 'HEAD:main')
}
const deploy = () => spawnSync('bash', [at('server/server/deploy.sh')], { env: { ...process.env, PATH: `${at('bin')}:${process.env.PATH}`, TEST_DIR: dir, DEPLOY_BRANCH: '' }, encoding: 'utf8' })
const shown = (link = 'current') => readFileSync(at('server', link, 'index.html'), 'utf8')
const builds = () => (existsSync(at('builds')) ? readFileSync(at('builds'), 'utf8').trim().split('\n').length : 0)
const releases = () => readdirSync(at('server/releases')).length
const set = (name: string, on: boolean) => (on ? writeFileSync(at(name), '') : rmSync(at(name)))

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), 'deploy-'))
  mkdirSync(at('bin'))
  writeFileSync(at('bin/pnpm'), PNPM)
  chmodSync(at('bin/pnpm'), 0o755)
  git(dir, 'init', '-q', '--bare', '-b', 'main', 'origin')
  git(dir, 'init', '-q', '-b', 'main', 'work')
  git(at('work'), 'remote', 'add', 'origin', at('origin'))
  mkdirSync(at('work/server'))
  writeFileSync(at('work/server/deploy.sh'), readFileSync(new URL('deploy.sh', import.meta.url)))
  writeFileSync(at('work/.gitignore'), '/releases/\n/current\n/previous\n')
  push('one')
  git(dir, 'clone', '-q', 'origin', 'server')
})
afterEach(() => rmSync(dir, { recursive: true }))

it('builds a new commit once, keeps the version before and removes older ones', () => {
  expect(deploy().status).toBe(0)
  expect(shown()).toBe('one')
  expect(deploy().stdout).toBe('')
  expect(builds()).toBe(1)

  push('two')
  deploy()
  push('three')
  deploy()
  expect([shown(), shown('previous'), releases(), builds()]).toEqual(['three', 'two', 2, 3])
})

it('leaves the running version alone when a build fails, and waits before the next attempt', () => {
  deploy()
  const running = readlinkSync(at('server/current'))
  push('two')
  set('broken', true)
  expect(deploy().status).not.toBe(0)
  expect([shown(), readlinkSync(at('server/current')), releases()]).toEqual(['one', running, 1])

  set('broken', false)
  deploy()
  expect([shown(), builds()]).toEqual(['one', 2])

  const past = Date.now() / 1000 - 16 * 60
  utimesSync(at('server/.git/deploy-failed'), past, past)
  deploy()
  expect([shown(), shown('previous')]).toEqual(['two', 'one'])
})

it('tries at once when something new is pushed after a failure', () => {
  set('broken', true)
  deploy()
  set('broken', false)
  push('two')
  deploy()
  expect(shown()).toBe('two')
})

it('refuses a build without a service worker', () => {
  deploy()
  push('two')
  set('incomplete', true)
  expect(deploy().stdout).toContain('no sw.js')
  expect(shown()).toBe('one')
})

it('follows a branch whose history was rewritten', () => {
  deploy()
  git(at('work'), 'checkout', '-q', '--orphan', 'other')
  writeFileSync(at('work/page'), 'again')
  git(at('work'), 'add', '-A')
  git(at('work'), 'commit', '-qm', 'again')
  git(at('work'), 'push', '-q', '-f', 'origin', 'HEAD:main')
  expect(deploy().status).toBe(0)
  expect(shown()).toBe('again')
})

it.runIf(spawnSync('flock', ['--version']).status === 0)('does nothing while another run is building', () => {
  const lock = at('server/.git/deploy.lock')
  const result = spawnSync('flock', [lock, 'bash', at('server/server/deploy.sh')], { env: { ...process.env, PATH: `${at('bin')}:${process.env.PATH}`, TEST_DIR: dir } })
  expect(result.status).toBe(0)
  expect(builds()).toBe(0)
})
