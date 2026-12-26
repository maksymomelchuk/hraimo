import { describe, expect, it } from 'vitest'
import { type Level, botMove } from './bot'
import { NO_SCORE, addResult } from './score'
import { type Board, type Cell, type Mark, EMPTY_BOARD, freeCells, getResult, getTurn, other, place } from './ticTacToe'

const board = (s: string): Board => [...s.replace(/\s/g, '')].map((c): Cell => (c === '.' ? null : (c as Mark)))

/** Repeatable random numbers, so a failure can be reproduced. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}

describe('rules', () => {
  it('finds a win with its line', () => {
    expect(getResult(board('XXX OO. ...'))).toEqual({ kind: 'win', winner: 'X', line: [0, 1, 2] })
    expect(getResult(board('XXO XO. O..'))).toEqual({ kind: 'win', winner: 'O', line: [2, 4, 6] })
  })

  it('calls a win on the last cell a win, not a draw', () => {
    expect(getResult(board('XOX OXO OXX'))?.kind).toBe('win')
  })

  it('knows a draw and an unfinished game', () => {
    expect(getResult(board('XOX XOO OXX'))).toEqual({ kind: 'draw' })
    expect(getResult(EMPTY_BOARD)).toBeNull()
  })

  it('does not change a taken cell or a finished board', () => {
    const taken = board('X.. ... ...')
    expect(place(taken, 0, 'O')).toBe(taken)
    const over = board('XXX OO. ...')
    expect(place(over, 8, 'O')).toBe(over)
  })

  it('alternates turns from whoever started', () => {
    expect(getTurn(EMPTY_BOARD, 'O')).toBe('O')
    expect(getTurn(board('O.. ... ...'), 'O')).toBe('X')
  })
})

describe('score', () => {
  it('counts wins and leaves a draw alone', () => {
    const one = addResult(NO_SCORE, { kind: 'win', winner: 'O', line: [0, 1, 2] })
    expect(one).toEqual({ X: 0, O: 1 })
    expect(addResult(one, { kind: 'draw' })).toBe(one)
  })
})

describe('bot', () => {
  it('hard never loses, whatever the other player does and whoever starts', () => {
    let games = 0
    const walk = (b: Board, starter: Mark, random: () => number): void => {
      const result = getResult(b)
      if (result) {
        games++
        expect(result.kind === 'win' && result.winner === 'X').toBe(false)
        return
      }
      if (getTurn(b, starter) === 'O') walk(place(b, botMove('hard', b, 'O', random), 'O'), starter, random)
      else for (const cell of freeCells(b)) walk(place(b, cell, 'X'), starter, random)
    }
    for (let seed = 1; seed <= 10; seed++) {
      walk(EMPTY_BOARD, 'X', seeded(seed))
      walk(EMPTY_BOARD, 'O', seeded(seed))
    }
    expect(games).toBeGreaterThan(1000)
  })

  /** Share of games won by a player who only taps free cells at random. */
  const randomPlayerWins = (level: Level) => {
    const random = seeded(7)
    let wins = 0
    for (let i = 0; i < 2000; i++) {
      const starter: Mark = i % 2 ? 'X' : 'O'
      let b = EMPTY_BOARD
      while (!getResult(b)) {
        const turn = getTurn(b, starter)
        const free = freeCells(b)
        const cell = turn === 'O' ? botMove(level, b, 'O', random) : free[Math.floor(random() * free.length)]!
        b = place(b, cell, turn)
      }
      const result = getResult(b)
      if (result?.kind === 'win' && result.winner === 'X') wins++
    }
    return wins / 2000
  }

  it('gets harder: a random player wins more than half on easy, hardly any on medium, none on hard', () => {
    const [easy, medium, hard] = [randomPlayerWins('easy'), randomPlayerWins('medium'), randomPlayerWins('hard')]
    expect(easy).toBeGreaterThan(0.5)
    expect(medium).toBeLessThan(0.12)
    expect(medium).toBeGreaterThan(0)
    expect(hard).toBe(0)
  })

  it('medium can be beaten by somebody who plays well', () => {
    const random = seeded(11)
    let wins = 0
    for (let i = 0; i < 400; i++) {
      let b = EMPTY_BOARD
      while (!getResult(b)) b = getTurn(b, 'X') === 'X' ? place(b, botMove('hard', b, 'X', random), 'X') : place(b, botMove('medium', b, 'O', random), 'O')
      const result = getResult(b)
      if (result?.kind === 'win' && result.winner === 'X') wins++
    }
    expect(wins / 400).toBeGreaterThan(0.15)
    expect(wins / 400).toBeLessThan(0.7)
  })

  it('medium takes its own win', () => {
    expect(botMove('medium', board('OO. XX. ...'), 'O', () => 0.99)).toBe(2)
  })

  it('easy still moves when only a winning cell is left', () => {
    const b = board('OOX XXO OX.')
    expect(botMove('easy', b, other('X'))).toBe(8)
  })
})
