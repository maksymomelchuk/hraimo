import { expect, test } from 'vitest'
import { type Series, follow } from './doubleTaps'

/** Which taps count. Each is a time, the screen it meets, and how far it is from the first. */
const counted = (...taps: [at: number, screen: string, x?: number][]) => {
  let last: Series | undefined
  return taps.filter(([at, screen, x = 0]) => !(last = follow(last, { at, x, y: 0 }, screen)).held).map(([at]) => at)
}
const drum = (from: number, to: number, screen: string) => Array.from({ length: (to - from) / 100 }, (_, i): [number, string] => [from + i * 100, screen])

test('the second tap of a double tap does not count on the new screen', () => {
  expect(counted([0, 'a'], [200, 'b'])).toEqual([0])
  expect(counted([0, 'a'], [200, 'a'])).toEqual([0, 200])
})

test('a tap after a pause or at another place counts', () => {
  expect(counted([0, 'a'], [600, 'b'])).toEqual([0, 600])
  expect(counted([0, 'a'], [100, 'b', 80])).toEqual([0, 100])
})

test('fingers that never rest are held for a second', () => {
  expect(counted([0, 'a'], ...drum(100, 1400, 'b'))).toEqual([0, 1100, 1200, 1300])
})

test('each new screen holds them anew', () => {
  expect(counted([0, 'a'], ...drum(100, 900, 'b'), ...drum(900, 2100, 'c'))).toEqual([0, 1900, 2000])
})

test('a click whose finger came down in time is held too, but not a long press', () => {
  /** The first tap is at 0; these are the next finger and its click. */
  const held = (from: number, at: number) => !!follow(follow(undefined, { at: 0, x: 0, y: 0 }, 'a'), { at, x: 0, y: 0, from }, 'b').held
  expect(held(300, 400)).toBe(true)
  expect(held(450, 560)).toBe(true)
  expect(held(450, 1449)).toBe(true)
  expect(held(450, 1450)).toBe(false)
  expect(held(500, 560)).toBe(false)
})

test('a clock that jumps begins a new series', () => {
  expect(counted([90_000, 'a'], [100, 'b'], [300, 'b'])).toEqual([90_000, 100, 300])
})
