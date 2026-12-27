import { createHash } from 'node:crypto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FIRST, SHAPES, WAVE, highestOf } from './endless.ts'
import { CHOSEN } from './found.ts'
import { GROUPS, LISTED, jarsOf, shortestOf } from './levels.ts'
import { type Jars, ROOM, canMove, canTake, deal, groupOf, isDone, isSolved, move, numbers, onlyFor } from './rules.ts'
import { isStuck, lengthOf, solve } from './solver.ts'

/** Jars from words: 'aab' is two a with a b on top. */
const jars = (...words: string[]): Jars => jarsFor(ROOM, ...words)
/** The same for jars that hold more. */
const jarsFor = (room: number, ...words: string[]): Jars => {
  let id = 0
  return words.map((word) => [...word].map((c) => ({ id: id++, kind: c.charCodeAt(0) - 97, of: room })))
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

  it('a higher jar takes more, and is finished only when it is full', () => {
    const now = jarsFor(6, 'aaaa', 'baaaaa', 'bbbbb', '')
    expect(isDone(now[0]!)).toBe(false)
    expect(isSolved(now)).toBe(false)
    expect(words(move(now, { from: 1, to: 0 }))).toEqual(['aaaaaa', 'baaa', 'bbbbb', ''])
    expect(canMove(now, { from: 0, to: 1 })).toBe(false)
    expect(isSolved(jarsFor(5, 'aaaaa', '', 'bbbbb'))).toBe(true)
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

  it('finds some way, or knows for certain that there is none, without looking for the shortest', () => {
    const answers = { way: 0, none: 0 }
    for (const [kinds, empty, room] of [[3, 1, 4], [4, 1, 4], [3, 1, 5], [6, 1, 4], [7, 1, 4]] as const)
      for (let seed = 100; seed < 130; seed++) {
        const start = deal([...Array(kinds).keys()], empty, seed, room)
        const quick = lengthOf(start, Infinity)
        const answer = solve(start, Infinity)
        expect(quick === null).toBe(answer.kind === 'none')
        if (answer.kind === 'way') expect(answer.moves).toBeGreaterThanOrEqual(quick!)
        answers[answer.kind]++
      }
    expect(answers.way).toBeGreaterThan(20)
    expect(answers.none).toBeGreaterThan(20)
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

describe('a jar with a tag', () => {
  /** Two kinds have a jar of their own, the last two. */
  const tagged = (room: number, own: number[], ...words: string[]): Jars => jarsFor(room, ...words).map((jar) => jar.map((sweet) => ({ ...sweet, own })))

  it('takes only what is on it', () => {
    const now = tagged(4, [0, 1], 'aab', 'bba', '', '', '')
    expect([2, 3, 4].map((to) => canMove(now, { from: 0, to }))).toEqual([true, false, true])
    expect([2, 3, 4].map((to) => canMove(now, { from: 1, to }))).toEqual([true, true, false])
    expect(words(move(now, { from: 1, to: 3 }))).toEqual(['aab', 'bb', '', 'a', ''])
  })

  it('the solver knows it: the same answer as a search that leaves nothing out', () => {
    /** Every position that can be reached, without any shortcut. */
    const canEnd = (start: Jars) => {
      const name = (now: Jars) => words(now).join()
      const seen = new Set([name(start)])
      for (const list = [start]; list.length; ) {
        const now = list.pop()!
        if (isSolved(now)) return true
        for (let from = 0; from < now.length; from++)
          for (let to = 0; to < now.length; to++) {
            if (!canMove(now, { from, to })) continue
            const next = move(now, { from, to })
            if (!seen.has(name(next))) list.push(next)
            seen.add(name(next))
          }
      }
      return false
    }
    const next = numbers(3)
    const count = { way: 0, none: 0 }
    for (let seed = 1; seed <= 40; seed++) {
      let now = deal([0, 1, 2, 3, 4], 1, seed, 3, 1)
      for (let i = 0; i < 25; i++) {
        // Both searches: the one for the shortest way, and the one for any.
        const kinds = [solve(now, 0).kind, solve(now, Infinity).kind]
        expect(kinds).toEqual(Array(2).fill(canEnd(now) ? 'way' : 'none'))
        count[kinds[0]!]++
        const moves = now.flatMap((_, from) => now.flatMap((_, to) => (canMove(now, { from, to }) ? [{ from, to }] : [])))
        if (!moves.length) break
        now = move(now, moves[Math.floor(next() * moves.length)]!)
      }
    }
    expect(Math.min(count.way, count.none)).toBeGreaterThan(30)
  }, 30_000)
})

describe('levels', () => {
  it('start with every sweet four times, nothing finished, and always the same', () => {
    for (let level = 1; level <= LISTED; level++) {
      const now = jarsOf(level)
      expect(now.length).toBeLessThanOrEqual(9)
      const count = new Map<number, number>()
      for (const { kind } of now.flat()) count.set(kind, (count.get(kind) ?? 0) + 1)
      expect([...count.values()].every((n) => n === ROOM)).toBe(true)
      expect([...count.keys()].every((k) => k >= 0 && k < 8)).toBe(true)
      expect(now.some(isDone)).toBe(false)
      expect(jarsOf(level)).toEqual(now)
    }
    expect(LISTED).toBe(GROUPS.reduce((n, g) => n + g.deals.length, 0))
  })

  it('can all be solved: whoever follows the hints gets there in the fewest moves', () => {
    for (let level = 1; level <= LISTED; level++) {
      let now = jarsOf(level)
      for (let left = shortestOf(level); left > 0; left--) {
        const answer = solve(now)
        if (answer.kind !== 'way') throw new Error(`level ${level}: ${answer.kind}, ${left} moves before the end`)
        expect([answer.moves, answer.fewest]).toEqual([left, true])
        expect(canMove(now, answer.first!)).toBe(true)
        now = move(now, answer.first!)
      }
      expect(isSolved(now)).toBe(true)
    }
  })

  it('the hint finds an answer from anywhere, however somebody has played', () => {
    let seed = 1
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    const answers = { way: 0, none: 0 }
    for (let level = 1; level <= LISTED; level++) {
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
    expect(answers.none).toBeGreaterThan(100)
  })

  it('get longer little by little', () => {
    const average = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => shortestOf(from + i)).reduce((a, b) => a + b) / (to - from)
    expect(shortestOf(1)).toBeLessThanOrEqual(6)
    for (let from = 1; from + 32 <= LISTED; from += 16) expect(average(from + 16, from + 32)).toBeGreaterThan(average(from, from + 16))
  })
})

describe('levels without end', () => {
  const spelled = (level: number) => {
    const now = jarsOf(level)
    const tags = now.map((_, i) => onlyFor(now, i)).filter((kind) => kind !== undefined)
    return [...words(now), ...(tags.length ? [`only ${tags}`] : [])].join(' ')
  }
  const BEHIND = FIRST + CHOSEN.length

  it('stay as they are published: two people talk about the same one', () => {
    expect([96, FIRST, 153, 250, 600, 1000, BEHIND, 10_000, 123_456_789].map((level) => `${level}: ${spelled(level)}`)).toMatchInlineSnapshot(`
      [
        "96: dfhc agfc bfde aebc dbag dhgh haeb ecfg ",
        "97: ehdh bgfd dfcb fiii eabe hbgg gfcc iaae dach  ",
        "153: ieei jbcj gjee fggb fjbc cbdd ifid fcgd  ",
        "250: dkhgf jkhef kbjjh gbgbd agajk fjbka afehg eaded dehfb ",
        "600: iflfakk fkjhgaf alhiabk aedbhdl dgidlbe heiejgk hjikdhj lljgbea dejajeh kigfdfb giglbbf  ",
        "1000: gafagki agjicbj fafdali dikhhel clajkkb feihlcb edbhkje beefgjh ckfaljl dgchdlg jidcbgh cidekbf  ",
        "1417: cjlfgc chlaja jfeaki lkidhg fdeagf aceahd lgighk hddlfk kjcile jfjidh kcegie    only 4,3",
        "10000: hkllkgj bglegjk gbdcdck ebjdaad kccbklf fgjjlai cbeilaf kdibgie edeahfb hgfcjaf hcadlih hijeihf  ",
        "123456789: ilhkahc jejgbgj cddkhfl kahjikj ekbbfil diljfce ecfccgb bagiafh difeklg fjaakai decldhe hgdbgbl   only 6",
      ]
    `)
    const hash = (from: number, count: number) => createHash('sha256').update(Array.from({ length: count }, (_, i) => spelled(from + i)).join('\n')).digest('hex')
    // Since these two were published, levels up to there have been played.
    expect(hash(1, LISTED)).toBe('071dfd6a4b8fb25162fbefdb9bc409dd5acdedcd77118dc8ed5263e32a3a8873')
    expect(hash(1, 200)).toBe('d8c01d2bf45f39a42279d7722aad17130a7135ce068ac4c4540d76c82ada95fa')
    expect(hash(FIRST, CHOSEN.length)).toMatchInlineSnapshot(`"7289303841c6adebfb2fb083e17e0ad74971453abb5ccc66d4b1120ad247e061"`)
    // These hang on the order in which solver.ts searches.
    expect(hash(BEHIND, 128)).toMatchInlineSnapshot(`"b98b8a1a89b7a36e656a83105c5afe5f59e7cffa2a6958a14b4eee49efdb526d"`)
    expect(hash(1_000_001, 32)).toMatchInlineSnapshot(`"1e3e7d153d96ffb9e62128f9cdeb2e2fdc58f04e8105cd2b35981d8462e8d929"`)
  }, 120_000)

  it('are all different, and every one can be solved', () => {
    const seen = new Set<string>()
    for (let level = FIRST; level < BEHIND; level++) {
      const now = jarsOf(level)
      const [kinds, empty, room, own = 0] = SHAPES[CHOSEN[level - FIRST]!.shape]!
      expect([now.length, now.filter((jar) => !jar.length).length, now[0]!.length]).toEqual([kinds + empty + own, empty + own, room])
      expect(now.filter((_, i) => onlyFor(now, i) !== undefined).length).toBe(own)
      expect(new Set(now.flat().map((s) => s.kind)).size).toBe(kinds)
      expect(now.some(isDone)).toBe(false)
      if (lengthOf(now, Infinity) === null) throw new Error(`level ${level} cannot be solved`)
      seen.add(spelled(level))
    }
    expect(seen.size).toBe(CHOSEN.length)
  }, 60_000)

  it('whatever is new comes with the level that begins a wave, and nothing comes unannounced', () => {
    /** Kinds, how many fit into a jar, jars with a tag. */
    let known = [8, 4, 0]
    for (let level = FIRST; level < BEHIND; level++) {
      const sweets = jarsOf(level).flat()
      const most = [Math.max(...sweets.map((s) => s.kind)) + 1, sweets[0]!.of, sweets[0]!.own?.length ?? 0].map((n, i) => Math.max(n, known[i]!))
      const more = most.map((n, i) => n - known[i]!).filter(Boolean)
      if (more.length) expect([level, more, (level - FIRST) % WAVE]).toEqual([level, [1], 0])
      known = most
    }
    expect(known).toEqual([12, 7, 2])
  })

  it('the hint leads from anywhere to the end and never round in circles', () => {
    const next = numbers(1)
    let dead = 0
    for (let level = FIRST; level < BEHIND + WAVE; level += 37) {
      let now = jarsOf(level)
      for (let i = 0; i < 12; i++) {
        const moves = now.flatMap((_, from) => now.flatMap((_, to) => (canMove(now, { from, to }) ? [{ from, to }] : [])))
        const after = moves.length ? move(now, moves[Math.floor(next() * moves.length)]!) : now
        if (solve(after).kind === 'way') now = after
        else dead++
      }
      for (let left = Infinity; !isSolved(now); ) {
        const answer = solve(now)
        if (answer.kind !== 'way') throw new Error(`level ${level}: the hint has led to a dead end`)
        expect(answer.moves).toBeLessThan(left)
        left = answer.moves
        now = move(now, answer.first!)
      }
    }
    expect(dead).toBeGreaterThan(10)
  }, 60_000)

  it('the hint says how many moves its way has, also after a shorter end was found', () => {
    let longer = 0
    for (let level = 900; level < 1000; level += 9) {
      const start = jarsOf(level)
      const first = solve(start)
      const follow = (patience?: number) => {
        let count = 0
        for (let now = start; !isSolved(now); count++) {
          const answer = solve(now, patience)
          now = move(now, answer.kind === 'way' ? answer.first! : { from: 0, to: 0 })
        }
        return count
      }
      follow()
      const later = solve(start, 0)
      expect(later).toEqual({ ...first, moves: follow(0) })
      if (later.kind === 'way' && first.kind === 'way' && later.moves < first.moves) longer++
    }
    expect(longer).toBeGreaterThan(0)
  }, 30_000)

  it('behind the chosen ones they are found by their number, as high as it gets', () => {
    expect(FIRST).toBe(LISTED + 1)
    expect(LISTED % WAVE).toBe(0)
    expect(CHOSEN.length % WAVE).toBe(0)
    for (const from of [BEHIND, 1_000_001])
      for (let level = from; level < from + 2 * WAVE; level++) expect(lengthOf(jarsOf(level), Infinity)).toBeGreaterThanOrEqual(highestOf(level)[1])
  }, 60_000)
})

describe('finding a level beforehand', () => {
  const UNKNOWN = FIRST + CHOSEN.length
  const start = async (Helper: unknown) => {
    vi.stubGlobal('Worker', Helper)
    vi.resetModules()
    return import('./ahead.ts')
  }
  beforeEach(() => void vi.unstubAllGlobals())

  it('asks once, takes what the helper has found, and does without it where there is none', async () => {
    const asked: number[] = []
    let answer: (level: number, turn: number) => void = () => {}
    const { prepare, jarsNow } = await start(class {
      onmessage = (_: unknown) => {}
      postMessage(level: number) {
        asked.push(level)
        answer = (level, turn) => this.onmessage({ data: { level, turn } })
      }
    })
    for (const level of [1, UNKNOWN - 1, UNKNOWN, UNKNOWN + 1, UNKNOWN]) prepare(level)
    expect(asked).toEqual([UNKNOWN, UNKNOWN + 1])
    // Another one than it would find itself, so it has listened.
    answer(UNKNOWN + 1, 12_345)
    expect(jarsNow(UNKNOWN + 1)).toEqual(jarsOf(UNKNOWN + 1, 12_345))
    expect(jarsNow(UNKNOWN + 1)).not.toEqual(jarsOf(UNKNOWN + 1))
    expect(jarsNow(UNKNOWN)).toEqual(jarsOf(UNKNOWN))

    const alone = await start(class { constructor() { throw new Error('refused') } })
    alone.prepare(UNKNOWN)
    expect(alone.jarsNow(UNKNOWN)).toEqual(jarsOf(UNKNOWN))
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
    const { reach, reached } = await import('./progress.ts')
    expect(reached()).toBe(1)
    reach(5)
    reach(2)
    expect(reached()).toBe(5)
    expect(kept.get('jars')).toBe('5')
  })

  it('goes on behind the list, also for whoever finished it when it was the end', async () => {
    const kept = phone('97')
    const { reach, reached } = await import('./progress.ts')
    expect(reached()).toBe(97)
    reach(98)
    expect(kept.get('jars')).toBe('98')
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
    for (const [stored, level] of [['7', 7], ['9999', 9999], ['x', 1], ['', 1], ['-3', 1], ['1e300', 1], ['Infinity', 1], ['5.5', 1]] as const) {
      phone(stored)
      expect((await import('./progress.ts')).reached()).toBe(level)
    }
    phone(null, false)
    const { reach, reached } = await import('./progress.ts')
    reach(3)
    expect(reached()).toBe(3)
  })
})
