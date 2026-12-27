import { describe, expect, it } from 'vitest'
import { FOOT, arrange } from './arrange'

/** Room under the title: small and large phones, tablets both ways, laptop, monitor. */
const ROOMS = [[307, 485], [380, 755], [410, 820], [760, 880], [980, 1180], [1120, 640], [1450, 600], [1850, 900], [2500, 1200]] as const
const each = (what: (ready: number, soon: number, w: number, h: number) => void) => {
  for (const [w, h] of ROOMS) for (let ready = 2; ready <= 12; ready++) for (const soon of [0, 1, 5]) what(ready, soon, w, h)
}

describe('the shelves', () => {
  it('hold every game, and no shelf is much emptier than another', () =>
    each((ready, soon, w, h) => {
      const { rows } = arrange(ready, soon, w, h)
      expect(rows.reduce((a, b) => a + b)).toBe(ready)
      expect(Math.max(...rows) - Math.min(...rows)).toBeLessThanOrEqual(1)
    }))

  it('have toys that a small finger hits and that do not touch', () =>
    each((ready, soon, w, h) => {
      const s = arrange(ready, soon, w, h)
      expect(s.toy).toBeGreaterThanOrEqual(65)
      expect(s.toy).toBeLessThan(s.place)
      expect(s.letters).toBeGreaterThanOrEqual(13)
      expect(Math.max(...s.rows) * s.place).toBeLessThanOrEqual(w + 0.1)
      if (soon) expect(s.soonToy * soon).toBeLessThan(w)
    }))

  it('fit without scrolling, or a toy is cut in the middle by the board with the arrow', () =>
    each((ready, soon, w, h) => {
      const s = arrange(ready, soon, w, h)
      const all = s.rows.length * s.row + s.soonRow
      if (!s.scrolls) return expect(all).toBeLessThanOrEqual(h + 1)
      const seen = ((h - FOOT) / s.row) % 1
      if (h - FOOT < s.rows.length * s.row) expect(seen).toBeCloseTo(0.45, 1)
    }))

  it('need no scrolling for twelve games on any phone', () => {
    // 320x568, 360x560, 375x548, 360x740 with its own buttons, 393x852 and 430x932 with a notch
    for (const [w, h] of [[320, 486], [360, 474], [375, 467], [360, 578], [393, 672], [430, 743]] as const)
      for (let ready = 1; ready <= 12; ready++) expect(arrange(ready, 0, w, h).scrolls).toBe(false)
  })

  it('have large toys and three columns for nine games on a phone', () => {
    const s = arrange(9, 0, 360, 578)
    expect(s.rows).toEqual([3, 3, 3])
    expect(s.toy).toBeGreaterThan(100)
  })

  it('need no scrolling for ten games on a tablet or a laptop', () => {
    for (const [w, h] of ROOMS.slice(3)) expect(arrange(10, 0, w, h).scrolls).toBe(false)
  })
})
