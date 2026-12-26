import { describe, expect, it } from 'vitest'
import { LEVELS, type Level } from '../../shell/types'
import { type Pairs, PICTURES, SIZES, type Size, deal, isPair, openCard, pairsOf, pairsResult, robotMove, seenBy, settle } from './rules'

/** Repeatable random numbers, so a failure can be reproduced. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
const table = (cards: number[]): Pairs => ({ cards, owner: cards.map(() => null), open: [], turn: 'X', run: 0, shown: [] })
const turnOf = (game: Pairs, a: number, b: number) => settle(openCard(openCard(game, a), b))

describe('rules', () => {
  it('deals every picture twice, and differently each time', () => {
    for (const size of SIZES) {
      const { cards } = deal(size, 'X', seeded(size))
      expect(cards).toHaveLength(size)
      const count = new Map<number, number>()
      for (const c of cards) count.set(c, (count.get(c) ?? 0) + 1)
      expect([...count.values()].every((n) => n === 2)).toBe(true)
      expect([...count.keys()].every((c) => c >= 0 && c < PICTURES)).toBe(true)
      expect(deal(size, 'X', seeded(99)).cards).not.toEqual(cards)
    }
  })

  it('a pair is kept and the same player goes again', () => {
    const next = turnOf(table([0, 1, 0, 1]), 0, 2)
    expect(next.owner).toEqual(['X', null, 'X', null])
    expect(next).toMatchObject({ turn: 'X', open: [] })
    expect(pairsOf(next, 'X')).toBe(1)
  })

  it('whoever keeps finding keeps going, up to the last pair', () => {
    let game = table([0, 1, 2, 3, 4, 5, 6, 0, 1, 2, 3, 4, 5, 6])
    for (let i = 0; i < 7; i++) {
      expect(game).toMatchObject({ turn: 'X', run: i })
      game = turnOf(game, i, i + 7)
    }
    expect(pairsOf(game, 'X')).toBe(7)
    expect(turnOf(turnOf(table([0, 1, 2, 0, 1, 2]), 0, 3), 1, 2)).toMatchObject({ turn: 'O', run: 0 })
  })

  it('two different cards close and the other player goes', () => {
    const next = turnOf(table([0, 1, 0, 1]), 0, 1)
    expect(next.owner).toEqual([null, null, null, null])
    expect(next).toMatchObject({ turn: 'O', open: [] })
  })

  it('does not open an open card, a third one or one that is gone', () => {
    const one = openCard(table([0, 1, 0, 1]), 0)
    expect(openCard(one, 0)).toBe(one)
    const two = openCard(one, 1)
    expect(openCard(two, 2)).toBe(two)
    const taken = turnOf(table([0, 1, 0, 1]), 0, 2)
    expect(openCard(taken, 0)).toBe(taken)
  })

  it('most pairs wins, equal is a draw, and nothing is decided before the last pair', () => {
    const one = turnOf(table([0, 1, 0, 1]), 0, 2)
    expect(pairsResult(one)).toBeNull()
    expect(pairsResult(turnOf(one, 1, 3))).toEqual({ kind: 'win', winner: 'X' })
    expect(pairsResult(turnOf({ ...one, turn: 'O' }, 1, 3))).toEqual({ kind: 'draw' })
  })
})

const robotTurn = (level: Level, game: Pairs, random: () => number) => {
  const one = openCard(game, robotMove(level, seenBy(game), random).card)
  return openCard(one, robotMove(level, seenBy(one), random).card)
}

/** Plays to the end; `levels` are the memories of the two players. */
function play(size: Size, levels: Record<'X' | 'O', Level>, starter: 'X' | 'O', random: () => number, watch?: (g: Pairs) => void) {
  let game = deal(size, starter, random)
  for (let turns = 0; !pairsResult(game); turns++) {
    expect(turns).toBeLessThan(2000)
    const one = openCard(game, robotMove(levels[game.turn], seenBy(game), random).card)
    const two = openCard(one, robotMove(levels[game.turn], seenBy(one), random).card)
    watch?.(game)
    watch?.(one)
    expect(two.open).toHaveLength(2)
    game = settle(two)
  }
  return game
}

describe('robot', () => {
  it('never uses a card nobody opened: exchanging those changes nothing it does', () => {
    let compared = 0
    for (const level of LEVELS) {
      for (let seed = 1; seed <= 12; seed++) {
        play(20, { X: level, O: level }, 'X', seeded(seed), (game) => {
          const hidden = game.cards.flatMap((_, i) => (game.shown.includes(i) ? [] : [i]))
          const cards = [...game.cards]
          hidden.forEach((card, i) => (cards[card] = game.cards[hidden[(i + 1) % hidden.length]!]!))
          if (hidden.length > 1) compared++
          expect(robotMove(level, seenBy({ ...game, cards }), seeded(5))).toEqual(robotMove(level, seenBy(game), seeded(5)))
        })
      }
    }
    expect(compared).toBeGreaterThan(300)
  })

  it('is told only about cards that were opened', () => {
    const game = openCard(turnOf(table([0, 1, 2, 0, 1, 2]), 0, 1), 4)
    expect(seenBy(game).shown).toEqual([{ card: 0, picture: 0 }, { card: 1, picture: 1 }, { card: 4, picture: 1 }])
  })

  it('finds a first pair only as often as luck allows', () => {
    const random = seeded(3)
    let lucky = 0
    for (let i = 0; i < 6000; i++) if (isPair(robotTurn('hard', deal(12, 'O', random), random))) lucky++
    expect(lucky / 6000).toBeGreaterThan(1 / 11 - 0.02)
    expect(lucky / 6000).toBeLessThan(1 / 11 + 0.02)
  })

  it('is sure only of a pair it has seen', () => {
    const start = table([0, 1, 2, 0, 1, 2])
    expect(robotMove('hard', seenBy(start)).sure).toBe(false)
    const seen = turnOf(turnOf(start, 0, 1), 2, 3)
    const first = robotMove('hard', seenBy(seen))
    expect(first.sure).toBe(true)
    expect([0, 3]).toContain(first.card)
    expect(robotMove('hard', seenBy(openCard(seen, first.card)))).toEqual({ card: 3 - first.card, sure: true })
  })

  it('hard takes every pair it has seen, easy has forgotten an old one', () => {
    // 0 and 5 are a pair; four other cards were opened afterwards.
    const old = [[0, 1], [5, 2], [3, 4], [6, 7]].reduce((g, [a, b]) => turnOf(g, a!, b!), table([0, 1, 2, 3, 4, 0, 5, 6, 1, 2, 3, 4, 5, 6]))
    for (let seed = 1; seed < 30; seed++) expect(isPair(robotTurn('hard', old, seeded(seed)))).toBe(true)
    const easy = Array.from({ length: 200 }, (_, seed) => isPair(robotTurn('easy', old, seeded(seed + 1)))).filter(Boolean).length
    expect(easy).toBeLessThan(60)
  })

  /** Share of games won by the first of two memories; a draw counts half. */
  const share = (me: Level, against: Level, size: Size, games = 300) => {
    const random = seeded(size + 1)
    let won = 0
    for (let i = 0; i < games; i++) {
      const result = pairsResult(play(size, { X: me, O: against }, i % 2 ? 'X' : 'O', random))!
      won += result.kind === 'draw' ? 0.5 : result.winner === 'X' ? 1 : 0
    }
    return won / games
  }

  it.each(SIZES)('each level is stronger than the one before, and hard still loses: %i cards', (size) => {
    expect(share('medium', 'easy', size)).toBeGreaterThan(0.7)
    const hard = share('hard', 'medium', size)
    expect(hard).toBeGreaterThan(0.6)
    expect(hard).toBeLessThan(0.95)
  })
})
