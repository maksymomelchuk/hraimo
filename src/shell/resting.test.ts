import { expect, test } from 'vitest'
import { Touch, isPalm } from './resting'

const at = (timeStamp: number, clientX = 0, pointerType = 'touch') => ({ pointerId: 1, pointerType, clientX, clientY: 0, timeStamp })

test('a finger rests from its last real movement on', () => {
  const touch = new Touch(at(0))
  expect(touch.givesWay(at(999))).toBe(false)
  expect(touch.givesWay(at(1000))).toBe(true)
  expect(touch.moves(at(1100, 5))).toBe(false)
  expect(touch.givesWay(at(1200))).toBe(true)
  expect(touch.moves(at(1300, 9))).toBe(true)
  expect(touch.givesWay(at(2200))).toBe(false)
  expect(touch.givesWay(at(2300))).toBe(true)
})

test('a mouse and a pen never rest', () => {
  for (const kind of ['mouse', 'pen']) expect(new Touch(at(0, 0, kind)).givesWay(at(9000))).toBe(false)
})

test('a palm is wider than a finger', () => {
  expect(isPalm({ width: 40, height: 60 })).toBe(false)
  expect(isPalm({ width: 40, height: 90 })).toBe(true)
})
