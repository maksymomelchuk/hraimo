import { describe, expect, it } from 'vitest'
import { SIZES } from './rules'
import { seeded } from './seeded'
import { play, share } from './simulate'

describe('levels', () => {
  it.concurrent.each(SIZES)('each level is stronger than the one before, and hard still loses: %i', (size) => {
    const [medium, hard] = [share('medium', 'easy', size, 200), share('hard', 'medium', size, 200)]
    console.log(`${size}x${size}: medium beats easy ${Math.round(medium * 100)} %, hard beats medium ${Math.round(hard * 100)} %`)
    expect(medium).toBeGreaterThan(0.6)
    expect(hard).toBeGreaterThan(0.55)
    expect(hard).toBeLessThan(0.97)
  }, 60_000)

  it.concurrent.each(SIZES)('how long a game of two attentive players is: %i', (size) => {
    const random = seeded(size)
    const games = Array.from({ length: 80 }, () => play(size, { X: 'medium', O: 'medium' }, 'X', random))
    const middle = (of: (g: (typeof games)[number]) => number) => games.map(of).sort((a, b) => a - b)[40]!
    console.log(`${size}x${size}: ${middle((g) => g.looks)} looks, ${middle((g) => g.passes)} changes of the turn`)
    expect(middle((g) => g.looks)).toBeLessThan({ 6: 60, 8: 95, 10: 150 }[size])
  }, 60_000)
})
