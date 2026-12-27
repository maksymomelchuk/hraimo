import type { Level } from '../../shell/types'
import type { Picture } from './pictures'

/** So much of a list has to come before a word may come back. The rest is what chance chooses from. */
const RESTS = 7 / 8

/** One of `all`, and never one of the latest in `seen`, which holds words in the order in which they were last there. */
export function pickNew(all: readonly string[], seen: Set<string>, random: () => number = Math.random): string {
  const listed = new Set(all)
  const before = [...seen].filter((word) => listed.has(word))
  const resting = new Set(before.slice(Math.max(0, before.length - Math.floor(all.length * RESTS))))
  const free = all.filter((word) => !resting.has(word))
  const chosen = free[Math.floor(random() * free.length)]!
  seen.delete(chosen)
  seen.add(chosen)
  return chosen
}

/** Never two harder words in a row, and so many in between that both lists are through at the same time. */
export function pickMixed(easy: readonly string[], harder: readonly string[], seen: Set<string>, random: () => number = Math.random): string {
  const afterHarder = harder.includes([...seen].at(-1) ?? '')
  return pickNew(!afterHarder && random() < harder.length / easy.length ? harder : easy, seen, random)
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
 * Never two of a line together among the answers. Either both would be right, a pine is a tree as well, or one of them
 * begins like the other, or, "кит" and "кіт", whoever has just learned to read mixes them up.
 */
export const APART: readonly (readonly string[])[] = [
  ['пташка', 'сова', 'пінгвін', 'курча', 'качечка', 'лебідь', 'фламінго', 'півник', 'кажан'],
  ['рибка', 'кит', 'акула', 'дельфін'],
  ['дерево', 'ялинка', 'пальма'],
  ['квітка', 'тюльпан', 'соняшник', 'кульбаба'],
  ['цукерка', 'льодяник'],
  ['торт', 'кекс', 'млинці'],
  ['машинка', 'автобус', 'вантажівка', 'швидка', 'трактор'],
  ['автобус', 'трамвай', 'потяг'],
  ['трактор', 'екскаватор'],
  ['велосипед', 'мотоцикл', 'самокат', 'скейтборд'],
  ['кулька', "м'яч"],
  ['кулька', 'повітряна куля', 'парашут'],
  ['капелюх', 'шапка', 'кепка'],
  ['чобіт', 'туфелька', 'шкарпетка'],
  ['змія', 'гусінь'],
  // They look alike, at least until the last lines.
  ['хмаринка', 'дощик', 'блискавка'],
  ['хмаринка', 'овечка', 'яєчня'],
  ['сонце', 'соняшник', 'лев', 'кульбаба'],
  ['кульбаба', 'сніжинка'],
  ['місяць', 'банан', 'круасан'],
  ['лампочка', 'груша', 'повітряна куля'],
  ['груша', 'цибуля', 'гарбуз'],
  ['серце', 'полуниця', 'помідор', 'яблуко'],
  ['вишні', 'яблуко', 'помідор'],
  ['піца', 'сир'],
  ['торт', 'подарунок'],
  ['пончик', 'печиво'],
  ['кекс', 'попкорн', 'картопля фрі'],
  ['чашка', 'відро', 'каструля', 'чайник', 'лійка', 'кубок'],
  ['відро', 'кошик', 'гніздо'],
  ['окуляри', 'велосипед', 'мотоцикл'],
  ['ложка', 'льодяник', 'дзеркало', 'лопатка'],
  ['граблі', 'виделка', 'гребінець'],
  ['мітла', 'пензлик', 'олівець'],
  ['двері', 'телефон', 'вікно'],
  ['телевізор', 'камера'],
  ['парасолька', 'парашут', 'медуза', 'гриб'],
  ['медуза', 'восьминіг', 'павук', 'краб'],
  ['павук', 'мурашка'],
  ['гори', 'вулкан', 'намет', 'ялинка'],
  ['глобус', 'планета', 'годинник'],
  ['планета', 'летюча тарілка'],
  ['маяк', 'вітряк'],
  ['метелик', 'бантик', 'цукерка', 'краватка'],
  ['ведмедик', 'мавпочка', 'собака'],
  ['кіт', 'лев', 'лисичка', 'білочка'],
  ['корова', 'свинка', 'конячка'],
  ['жираф', 'верблюд', 'конячка', 'динозавр'],
  ['крокодил', 'динозавр', 'змія'],
  ['санчата', 'скейтборд'],
  ['маяк', 'драбина'],
  ['морква', 'піца', 'морозиво'],
  ['мікрофон', 'ложка', 'дзеркало'],
  ['кіт', 'свинка'],
  ['ведмедик', 'сова'],
  ['кулька', 'лампочка'],
  ['гніздо', 'кораблик'],
  ['мурашка', 'окуляри'],
  ['ключ', 'каблучка'],
  // Read alike.
  ['кіт', 'кит'],
  ['стіл', 'стілець'],
  ['ложка', 'ліжко'],
  ['корова', 'корона'],
  ['мишка', 'машинка'],
  ['чашка', 'шапка'],
  ['кубики', 'кубок'],
  ['кулька', 'кульбаба'],
  ['телефон', 'телевізор'],
  ['змія', 'повітряний змій'],
  ['повітряна куля', 'повітряний змій'],
]
const apart = (a: Picture, b: Picture) => APART.some((line) => line.includes(a.word) && line.includes(b.word))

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
