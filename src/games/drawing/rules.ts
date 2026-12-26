import type { Level } from '../../shell/types'
import type { Picture } from './pictures'

/** Of `all`, one that was not there before. Only when all have been there it starts again, and even then not with the last one. */
export function pickNew<T>(all: readonly T[], used: Set<T>, random: () => number = Math.random): T {
  let free = all.filter((x) => !used.has(x))
  if (free.length === 0) {
    const last = [...used].filter((x) => all.includes(x)).at(-1)
    for (const x of all) used.delete(x)
    free = all.filter((x) => x !== last)
  }
  const chosen = free[Math.floor(random() * free.length)]!
  used.add(chosen)
  return chosen
}

export function shuffled<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(random() * (i + 1))
    ;[out[i], out[k]] = [out[k]!, out[i]!]
  }
  return out
}

/** How many answers the robot offers, how many of them are of the same kind as the right one, and whether they are shown as pictures. */
export const LEVEL: Record<Level, { answers: number; alike: number; pictures: boolean; starsGoAt: readonly number[] }> = {
  // Nothing is lost by waiting; only a wrong answer costs a star.
  easy: { answers: 3, alike: 0, pictures: true, starsGoAt: [] },
  medium: { answers: 4, alike: 2, pictures: true, starsGoAt: [0.65] },
  // Six words: whoever plays here can read.
  hard: { answers: 6, alike: 4, pictures: false, starsGoAt: [0.35, 0.7] },
}

/**
 * Never together among the answers. Either both would be right, a pine is a tree as well, or one of them
 * begins like the other, or, "кит" and "кіт", whoever has just learned to read mixes them up.
 */
export const APART: readonly (readonly string[])[] = [
  ['пташка', 'сова'],
  ['пташка', 'пінгвін'],
  ['пташка', 'курча'],
  ['рибка', 'кит'],
  ['дерево', 'ялинка'],
  ['квітка', 'тюльпан'],
  ['квітка', 'соняшник'],
  ['цукерка', 'льодяник'],
  ['торт', 'кекс'],
  ['машинка', 'автобус'],
  ['кулька', "м'яч"],
  // They look alike, at least until the last lines.
  ['хмаринка', 'дощик'],
  ['сонце', 'соняшник'],
  ['місяць', 'банан'],
  ['лампочка', 'груша'],
  ['серце', 'полуниця'],
  ['піца', 'сир'],
  ['торт', 'подарунок'],
  ['чашка', 'відро'],
  ['окуляри', 'велосипед'],
  ['шкарпетка', 'чобіт'],
  ['кіт', 'кит'],
]
const apart = (a: Picture, b: Picture) => APART.some((pair) => pair.includes(a.word) && pair.includes(b.word))

/** The right answer among others, in any order. On easy they are all of different kinds. */
export function answersFor(right: Picture, level: Level, all: readonly Picture[], random: () => number = Math.random): Picture[] {
  const { answers, alike } = LEVEL[level]
  const others = shuffled(all.filter((p) => p.word !== right.word), random)
  const chosen: Picture[] = [right]
  const fill = (from: readonly Picture[], upTo: number) => {
    for (const p of from) if (chosen.length < upTo && !chosen.some((c) => apart(c, p) || (level === 'easy' && c.kind === p.kind))) chosen.push(p)
  }
  fill(others.filter((p) => p.kind === right.kind), 1 + alike)
  fill(others.filter((p) => p.kind !== right.kind), answers)
  return shuffled(chosen, random)
}

export const STARS = 3
/** Stars that are left: some go while the robot draws, one goes with every wrong answer. `drawn` runs from 0 to 1. */
export const starsLeft = (level: Level, drawn: number, wrong: number): number => Math.max(0, STARS - wrong - LEVEL[level].starsGoAt.filter((at) => drawn >= at).length)

/** For a drawing with the clock, in seconds. Enough to finish something that can be recognised. */
export const SECONDS = 90
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
