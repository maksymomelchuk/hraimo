import { describe, expect, it } from 'vitest'
import { LEVELS } from '../../shell/types'
import { Drawing, EDGE, Hand } from './drawing'
import { Icing, THICK, THIN, squeeze } from './icing'
import { PICTURES } from './pictures'
import { APART, LEVEL, answersFor, clock, pickNew, starsLeft } from './rules'
import { lengthOf, strokesOf } from './strokes'
import { WITH_PICTURE, WORD_ONLY } from './words'

describe('words', () => {
  const all = [...WITH_PICTURE, ...WORD_ONLY]

  it('are many, and none is there twice, not even in another spelling', () => {
    expect(all.length).toBeGreaterThanOrEqual(150)
    const plain = all.map((w) => w.toLowerCase().replace(/[^а-яіїєґ]/g, ''))
    expect(plain.filter((w, i) => plain.indexOf(w) !== i)).toEqual([])
  })

  it('have only Ukrainian letters', () => {
    expect(all.filter((w) => !/^[абвгґдеєжзиіїйклмнопрстуфхцчшщьюя' ]+$/.test(w) || w !== w.trim())).toEqual([])
  })

  it('do not come back before all of them were there', () => {
    const used = new Set<string>()
    const seen = Array.from({ length: WORD_ONLY.length }, () => pickNew(WORD_ONLY, used))
    expect(new Set(seen).size).toBe(WORD_ONLY.length)
    expect(pickNew(WORD_ONLY, used)).not.toBe(seen.at(-1))
  })
})

describe('pictures', () => {
  it.each(PICTURES.map((p) => [p.word, p] as const))('%s lies on the gingerbread and is neither empty nor endless', (_, { strokes }) => {
    const list = strokesOf(strokes)
    for (const { points } of list) {
      for (let i = 0; i < points.length; i += 3) {
        const [x, y, r] = [points[i]!, points[i + 1]!, points[i + 2]!]
        expect([r <= x + 0.5, x + r <= 100.5, r <= y + 0.5, y + r <= 100.5], `${x}, ${y}`).toEqual([true, true, true, true])
      }
    }
    const length = list.reduce((sum, s) => sum + lengthOf(s), 0)
    // At the speed of the robot not longer than half a minute.
    expect(length).toBeGreaterThan(130)
    expect(length).toBeLessThan(1150)
  })

  it('refuses what it cannot read', () => {
    expect(() => strokesOf('X~1,2')).toThrow()
    expect(() => strokesOf('w~1,2,3')).toThrow()
  })
})

describe('the answers of the robot', () => {
  it.each(LEVELS)('%s: the right one is always among them, none is there twice', (level) => {
    for (const right of PICTURES) {
      const answers = answersFor(right, level, PICTURES)
      expect(answers).toHaveLength(LEVEL[level].answers)
      expect(new Set(answers.map((a) => a.word)).size).toBe(answers.length)
      expect(answers).toContain(right)
      const alike = answers.filter((a) => a.kind === right.kind).length - 1
      // Of the five things that go, a car and a bus never stand together.
      expect(alike).toBe(right.kind === 'going' ? Math.min(LEVEL[level].alike, 3) : LEVEL[level].alike)
      if (level === 'easy') expect(new Set(answers.map((a) => a.kind)).size).toBe(answers.length)
    }
  })

  it('never have two that could both be right, whatever the word', () => {
    const known = PICTURES.map((p) => p.word)
    expect(APART.flat().filter((word) => !known.includes(word))).toEqual([])
    const together = new Set<string>()
    for (const level of LEVELS)
      for (const right of PICTURES)
        for (let i = 0; i < 100; i++) {
          const words = answersFor(right, level, PICTURES).map((a) => a.word)
          for (const pair of APART) if (pair.every((word) => words.includes(word))) together.add(`${level}: ${pair}`)
        }
    expect([...together]).toEqual([])
  })

  it('cost stars when they are wrong or late, on easy only when wrong', () => {
    expect([0, 0.5, 1].map((drawn) => starsLeft('easy', drawn, 0))).toEqual([3, 3, 3])
    expect([0, 0.5, 1].map((drawn) => starsLeft('medium', drawn, 0))).toEqual([3, 3, 2])
    expect([0, 0.5, 1].map((drawn) => starsLeft('hard', drawn, 0))).toEqual([3, 2, 1])
    expect(starsLeft('easy', 1, 2)).toBe(1)
    expect(starsLeft('hard', 1, 5)).toBe(0)
  })
})

it('tells the time', () => {
  expect([90, 60, 9, 0].map(clock)).toEqual(['1:30', '1:00', '0:09', '0:00'])
})

describe('icing', () => {
  const at = (icing: Icing, x: number, y: number) => Array.from(icing.pixels.subarray((Math.floor((y / 100) * icing.side) * icing.side + Math.floor((x / 100) * icing.side)) * 4).subarray(0, 4))
  const line = { colour: 'blue', points: [20, 50, THICK, 80, 50, THICK] } as const
  const across = { colour: 'yellow', points: [50, 20, THICK, 50, 80, THICK] } as const

  it('covers the line, throws a shadow and leaves the rest alone', () => {
    const icing = new Icing(200)
    squeeze(icing, line)
    expect(at(icing, 50, 50)[3]).toBe(255)
    const shadow = at(icing, 50, 54.5)[3]!
    expect(shadow > 20 && shadow < 200).toBe(true)
    expect(at(icing, 50, 70)).toEqual([0, 0, 0, 0])
    expect(at(icing, 50, 40)).toEqual([0, 0, 0, 0])
  })

  const same = (a: Uint8ClampedArray, b: Uint8ClampedArray) => Buffer.compare(new Uint8Array(a), new Uint8Array(b)) === 0
  const scribble = (seed: number) => ({ colour: 'pink', points: Array.from({ length: 40 }, (_, k) => [5 + ((k * 37 + seed * 11) % 90), 5 + ((k * 53 + seed * 29) % 90), THIN]).flat() }) as const

  it('takes a line back without a trace, also a crossing one and an empty gingerbread', () => {
    const drawing = new Drawing()
    const icing = (drawing.icing = new Icing(200))
    squeeze(icing, line)
    const one = icing.pixels.slice()
    squeeze(icing, across)
    const two = icing.pixels.slice()
    expect(same(one, two)).toBe(false)
    expect(drawing.step('clear')).toBe(true)
    expect(icing.pixels.some((v) => v > 0)).toBe(false)
    expect(drawing.isEmpty).toBe(true)
    expect(drawing.step('clear')).toBe(false)
    drawing.step('undo')
    expect(same(icing.pixels, two)).toBe(true)
    expect(drawing.isEmpty).toBe(false)
    drawing.step('undo')
    expect(same(icing.pixels, one)).toBe(true)
    drawing.step('undo')
    expect(icing.pixels.some((v) => v > 0)).toBe(false)
    expect([drawing.isEmpty, drawing.canUndo, drawing.step('undo')]).toEqual([true, false, false])
  })

  it('forgets the oldest steps instead of growing, and takes back all the others', () => {
    // Room for ten scribbles over the whole gingerbread.
    const icing = new Icing(128, 10 * 128 * 128 * 4)
    const pictures: Uint8ClampedArray[] = []
    for (let i = 0; i < 25; i++) {
      pictures.push(icing.pixels.slice())
      squeeze(icing, scribble(i))
    }
    for (let i = 24; i >= 15; i--) {
      icing.undo()
      expect(same(icing.pixels, pictures[i]!)).toBe(true)
    }
    expect([icing.canUndo, icing.isEmpty]).toEqual([false, false])
  })

  it('stays on the gingerbread, however far the finger goes', () => {
    const icing = new Icing(200)
    const hand = new Hand(icing, 'red', THICK, -20, 50, 0)
    hand.to(140, 160, 50)
    hand.to(140, -60, 100)
    hand.up()
    for (let y = 0; y < 200; y++)
      for (let x = 0; x < 200; x++) if (Math.min(x, y) < EDGE * 2 - 1 || Math.max(x, y) > 200 - EDGE * 2 + 1) expect(icing.pixels[(y * 200 + x) * 4 + 3]! < 200).toBe(true)
  })
})
