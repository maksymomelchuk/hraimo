import { expect, it } from 'vitest'
import { NO_SCORE, addResult } from './score'

it('counts wins and leaves a draw alone', () => {
  const one = addResult(NO_SCORE, { kind: 'win', winner: 'O' })
  expect(one).toEqual({ X: 0, O: 1 })
  expect(addResult(one, { kind: 'draw' })).toBe(one)
})
