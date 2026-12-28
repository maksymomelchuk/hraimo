import { describe, expect, it } from 'vitest'
import { BAKED, IN_WINDOW, PLATES, bakedAt, bakedBy, windowOf, untilNext } from './window.ts'

describe('the shop window', () => {
  it('gets one thing for every eight levels that are passed, and what was passed before counts', () => {
    expect([1, 8, 9, 16, 17, 41].map(bakedBy)).toEqual([0, 0, 1, 1, 2, 5])
    expect([1, 2, 8, 9, 10].map(untilNext)).toEqual([8, 7, 1, 8, 7])
  })
  it('about a hundred levels fill a window, and there is no last one', () => {
    expect(windowOf(bakedBy(96))).toBe(0)
    expect(windowOf(bakedBy(97))).toBe(1)
    expect(IN_WINDOW * 8).toBe(96)
    expect(BAKED).toContain(bakedAt(bakedBy(Number.MAX_SAFE_INTEGER - 1)).what)
  })
  it('two that stand side by side never look alike, and the same thing comes back on another plate', () => {
    expect(new Set(BAKED).size).toBeGreaterThanOrEqual(24)
    for (let place = 0; place < BAKED.length * PLATES * 2; place++) {
      // Beside it, and above it on a board of three, four or six.
      for (const far of [1, 3, 4, 6]) expect(bakedAt(place).what).not.toBe(bakedAt(place + far).what)
      expect(bakedAt(place).plate).not.toBe(bakedAt(place + BAKED.length).plate)
    }
  })
})
