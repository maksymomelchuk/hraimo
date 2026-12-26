import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GROUPS, KINDS, LEVELS, jarsOf, shortestOf } from './levels.ts'
import { type Jars, ROOM, canMove, canTake, deal, groupOf, isDone, isSolved, move } from './rules.ts'
import { isStuck, solve } from './solver.ts'

/** Jars from words: 'aab' is two a with a b on top. */
const jars = (...words: string[]): Jars => {
  let id = 0
  return words.map((word) => [...word].map((c) => ({ id: id++, kind: c.charCodeAt(0) - 97 })))
}
const words = (all: Jars) => all.map((jar) => jar.map((s) => String.fromCharCode(97 + s.kind)).join(''))

describe('rules', () => {
  it('a sweet lands only on the same one or in an empty jar, never in a full one', () => {
    const now = jars('abca', 'bba', 'cb', '', 'bbca')
    expect(canMove(now, { from: 0, to: 1 })).toBe(true)
    expect(canMove(now, { from: 0, to: 2 })).toBe(false)
    expect(canMove(now, { from: 0, to: 3 })).toBe(true)
    expect(canMove(now, { from: 1, to: 0 })).toBe(false)
    expect(canMove(now, { from: 1, to: 4 })).toBe(false)
    expect(canMove(now, { from: 0, to: 0 })).toBe(false)
    expect(canMove(now, { from: 3, to: 0 })).toBe(false)
  })

  it('equal sweets on top move together, the highest first, and nothing else changes', () => {
    const now = jars('abb', 'cb', '')
    const next = move(now, { from: 0, to: 1 })
    expect(words(next)).toEqual(['a', 'cbbb', ''])
    expect(words(now)).toEqual(['abb', 'cb', ''])
    expect(next[1]!.slice(2)).toEqual([now[0]![2], now[0]![1]])
    expect(words(move(now, { from: 0, to: 2 }))).toEqual(['a', 'cb', 'bb'])
    expect(jars('a', 'ab', 'abb', 'bbb', 'babb').map(groupOf)).toEqual([1, 1, 2, 3, 2])
  })

  it('as many as fit go along, the rest stays', () => {
    expect(words(move(jars('abb', 'ccb'), { from: 0, to: 1 }))).toEqual(['ab', 'ccbb'])
    expect(words(move(jars('bbb', 'acb'), { from: 0, to: 1 }))).toEqual(['bb', 'acbb'])
  })

  it('a finished jar stays shut', () => {
    const now = jars('aaaa', '', 'aab')
    expect(isDone(now[0]!)).toBe(true)
    expect(canTake(now, 0)).toBe(false)
    expect(canMove(now, { from: 0, to: 1 })).toBe(false)
    expect(isSolved(now)).toBe(false)
    expect(isSolved(jars('aaaa', '', 'bbbb'))).toBe(true)
    expect(isSolved(jars('aaa', 'a'))).toBe(false)
  })
})

describe('solver', () => {
  /** The slow and certain way: every single move, one after the other. */
  const byHand = (start: Jars): number | null => {
    const name = (now: Jars) => words(now).sort().join()
    const seen = new Set([name(start)])
    let list = [start]
    for (let moves = 0; list.length; moves++) {
      if (list.some(isSolved)) return moves
      const next: Jars[] = []
      for (const now of list)
        now.forEach((_, from) => now.forEach((_, to) => {
          if (!canMove(now, { from, to })) return
          const after = move(now, { from, to })
          if (!seen.has(name(after))) seen.add(name(after)), next.push(after)
        }))
      list = next
    }
    return null
  }

  it('finds the way with the fewest moves, and says so when there is none', () => {
    const answers = { way: 0, none: 0 }
    for (const [kinds, empty] of [[3, 1], [3, 2], [4, 1]] as const)
      for (let seed = 1; seed <= 8; seed++) {
        const start = deal([...Array(kinds).keys()], empty, seed)
        const answer = solve(start)
        const right = byHand(start)
        expect(answer.kind === 'way' ? answer.moves : null).toBe(right)
        answers[right === null ? 'none' : 'way']++
      }
    expect(answers.way).toBeGreaterThan(5)
    expect(answers.none).toBeGreaterThan(2)
  })

  it('knows when nothing leads on', () => {
    expect(isStuck(jars('abab', 'baba'))).toBe(true)
    // Something can still be moved, but only to and fro.
    expect(isStuck(jars('caba', 'bca', 'bcbc'))).toBe(true)
    expect(isStuck(jars('abab', 'baba', ''))).toBe(false)
    expect(isStuck(jars('aaab', 'bbba', ''))).toBe(false)
    expect(isStuck(jars('aaaa', 'bbbb', ''))).toBe(false)
  })
})

describe('levels', () => {
  it('start with every sweet four times, nothing finished, and always the same', () => {
    for (let level = 1; level <= LEVELS; level++) {
      const now = jarsOf(level)
      expect(now.length).toBeLessThanOrEqual(9)
      const count = new Map<number, number>()
      for (const { kind } of now.flat()) count.set(kind, (count.get(kind) ?? 0) + 1)
      expect([...count.values()].every((n) => n === ROOM)).toBe(true)
      expect([...count.keys()].every((k) => k >= 0 && k < KINDS)).toBe(true)
      expect(now.some(isDone)).toBe(false)
      expect(jarsOf(level)).toEqual(now)
    }
    expect(LEVELS).toBe(GROUPS.reduce((n, g) => n + g.deals.length, 0))
  })

  it('can all be solved: whoever follows the hints gets there in the fewest moves', () => {
    for (let level = 1; level <= LEVELS; level++) {
      let now = jarsOf(level)
      for (let left = shortestOf(level); left > 0; left--) {
        const answer = solve(now)
        if (answer.kind !== 'way') throw new Error(`level ${level}: ${answer.kind}, ${left} moves before the end`)
        expect(answer.moves).toBe(left)
        expect(canMove(now, answer.first!)).toBe(true)
        now = move(now, answer.first!)
      }
      expect(isSolved(now)).toBe(true)
    }
  })

  it('the hint finds an answer from anywhere, however somebody has played', () => {
    let seed = 1
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const answers = { way: 0, none: 0, unknown: 0 }
    for (let level = 1; level <= LEVELS; level++) {
      let now = jarsOf(level)
      for (let i = 0; i < 40 && !isSolved(now); i++) {
        const moves = now.flatMap((_, from) => now.flatMap((_, to) => (canMove(now, { from, to }) ? [{ from, to }] : [])))
        if (!moves.length) break
        now = move(now, moves[Math.floor(next() * moves.length)]!)
        const answer = solve(now)
        answers[answer.kind]++
        if (isStuck(now)) expect(answer.kind).toBe('none')
      }
    }
    expect(answers.unknown).toBe(0)
    expect(answers.none).toBeGreaterThan(100)
  })

  it('get longer little by little', () => {
    const average = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => shortestOf(from + i)).reduce((a, b) => a + b) / (to - from)
    expect(shortestOf(1)).toBeLessThanOrEqual(6)
    for (let from = 1; from + 32 <= LEVELS; from += 16) expect(average(from + 16, from + 32)).toBeGreaterThan(average(from, from + 16))
  })
})

describe('progress', () => {
  const phone = (stored: string | null, works = true) => {
    const kept = new Map(stored === null ? [] : [['jars', stored]])
    const refuse = () => { throw new Error('refused') }
    vi.stubGlobal('localStorage', works ? { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) } : { getItem: refuse, setItem: refuse })
    vi.resetModules()
    return kept
  }
  beforeEach(() => void vi.unstubAllGlobals())

  it('is kept on the phone and never goes back', async () => {
    const kept = phone(null)
    const { isBehind, reach, reached } = await import('./progress.ts')
    expect(reached()).toBe(1)
    reach(5)
    reach(2)
    expect(reached()).toBe(5)
    expect(kept.get('jars')).toBe('5')
    reach(LEVELS + 1)
    expect(reached()).toBe(LEVELS)
    expect(isBehind(LEVELS)).toBe(true)
  })

  it('the last level is behind only once it is solved', async () => {
    phone(`${LEVELS}`)
    const { isBehind, reach, reached } = await import('./progress.ts')
    expect(isBehind(LEVELS)).toBe(false)
    reach(LEVELS + 1)
    expect(isBehind(LEVELS)).toBe(true)
    expect(reached()).toBe(LEVELS)
  })

  it('another window that got further is not put back', async () => {
    const kept = phone('3')
    const { reach, reached } = await import('./progress.ts')
    kept.set('jars', '7')
    reach(4)
    expect(kept.get('jars')).toBe('7')
    expect(reached()).toBe(7)
  })

  it('survives nonsense and a phone that refuses to remember', async () => {
    for (const [stored, level] of [['7', 7], ['x', 1], ['-3', 1], ['9999', LEVELS]] as const) {
      phone(stored)
      expect((await import('./progress.ts')).reached()).toBe(level)
    }
    phone(null, false)
    const { reach, reached } = await import('./progress.ts')
    reach(3)
    expect(reached()).toBe(3)
  })
})
