import { type Action, type Board, CELLS, act, begin, belowOf, copyOf, isWon, movesOf, neighbours, yOf } from './rules.ts'
import type { Plan } from './rules.ts'
import type { Random } from './random.ts'
import { THINGS, isPin } from './things.ts'

/*
 * Two that play every level a few hundred times, so that the number of moves is fair. Neither of them knows what will
 * fall, and neither uses superpowers.
 */
export type Player = (b: Board, random: Random) => Action

/** What a board is worth, seen from the goal. */
function worth(b: Board): number {
  let sum = 0
  b.plan.goals.forEach((goal, i) => {
    // The less is left of one goal, the more its last pieces count.
    const left = b.wanted[i]!
    const each = goal.what === 'sweet' ? 10 : goal.what === 'chocolate' ? 14 : goal.what === 'cake' ? 120 : goal.what === 'oven' || goal.what === 'mouse' || goal.what === 'pie' || goal.what === 'jar' || goal.what === 'basket' ? 45 : goal.what === 'giant' ? 70 : 26
    sum -= left * each + (left > 0 ? 25 : 0)
  })
  for (let cell = 0; cell < CELLS; cell++) {
    if (b.net[cell]) sum -= 8
    const layers = b.chocolate[cell]!
    if (layers > 1) sum -= (layers - 1) * 13
    const piece = b.cells[cell]
    if (!piece) continue
    if (piece.what === 'box') sum -= (piece.layers - 1) * 20
    else if (piece.what === 'oven') sum -= piece.layers * 13
    else if (isPin(piece.what)) sum += 24
    else if (piece.what === 'pot') sum += 34
    else if (piece.what === 'ring') sum += 60
    else if (piece.what === 'bee') sum += 30
    else if (piece.what === 'jar' || piece.what === 'lid') sum -= (piece.layers - 1) * 20
    else if (piece.what === 'basket') {
      sum -= piece.layers * 16
      // It helps to have the right sweet beside it before anything bursts.
      for (const c of neighbours(cell)) if (b.cells[c]?.kind === piece.likes) sum += 7
    }
    else if (piece.what === 'giant') sum -= piece.layers * 30
    // Better emptied just before it runs over.
    else if (piece.what === 'fountain') sum += Math.min(piece.layers, 3) * 9
    else if (piece.what === 'coal') sum -= piece.layers * 12
    // The sooner it burns, the more it is in the way.
    else if (piece.what === 'pie') sum -= 30 / piece.layers
    else if (THINGS[piece.what].sinks) {
      // How far it still has to go once everything has fallen.
      for (let c = belowOf(b.plan, cell); c >= 0; c = belowOf(b.plan, c)) if (b.cells[c]) sum -= 17
    }
  }
  return sum
}

/** What each move does at once, the best for the goal first. */
function ranked(b: Board, random: Random, moves: readonly Action[] = movesOf(b)): { move: Action; value: number }[] {
  return moves
    .map((move) => {
      const next = copyOf(b)
      act(next, move, true)
      // Lower down more of the board moves, and that is more often lucky.
      const low = move.do === 'swap' ? yOf(move.b) : 0
      return { move, value: isWon(next) ? 1e6 : worth(next) + low * 1.2 + random() * 2 }
    })
    .sort((one, two) => two.value - one.value)
}
/** Sees three of the moves there are and takes the one that looks best, without thinking further. */
export const child: Player = (b, random) => {
  const moves = movesOf(b)
  const seen = Array.from({ length: 3 }, () => moves[Math.floor(random() * moves.length)]!)
  return ranked(b, random, seen)[0]!.move
}

/** Only imagines what falls: nobody knows it. */
function imagined(b: Board, random: Random): Board {
  const next = copyOf(b)
  next.falling = next.falling.map(() => Math.floor(random() * 2 ** 32))
  next.chance = Math.floor(random() * 2 ** 32)
  return next
}
/** So many of them are looked at more closely: what could come after them? */
const CLOSER = 5
/** Thinks one move ahead. */
export const good: Player = (b, random) => {
  const best = ranked(b, random)
  let choice = best[0]!
  if (choice.value >= 1e6) return choice.move
  let most = -Infinity
  for (const one of best.slice(0, CLOSER)) {
    const next = imagined(b, random)
    act(next, one.move)
    const value = isWon(next) ? 1e5 : one.value * 0.4 + (ranked(next, random)[0]?.value ?? -1e4) * 0.6
    if (value > most) [most, choice] = [value, one]
  }
  return choice.move
}

/** Thinks two moves ahead, and imagines each of them twice. */
export const wise: Player = (b, random) => {
  const best = ranked(b, random)
  let choice = best[0]!
  if (choice.value >= 1e6) return choice.move
  let most = -Infinity
  for (const one of best.slice(0, CLOSER)) {
    let sum = 0
    for (let time = 0; time < 2; time++) {
      const next = imagined(b, random)
      act(next, one.move)
      if (isWon(next)) {
        sum += 2e5
        continue
      }
      let after = -Infinity
      for (const two of ranked(next, random).slice(0, 3)) {
        const last = imagined(next, random)
        act(last, two.move)
        after = Math.max(after, isWon(last) ? 1e5 : two.value * 0.3 + (ranked(last, random)[0]?.value ?? -1e4) * 0.7)
      }
      sum += after
    }
    const value = sum / 2 + one.value * 0.25
    if (value > most) [most, choice] = [value, one]
  }
  return choice.move
}

/** Nobody plays longer than this. */
export const ENOUGH = 90
/** How many moves this one needs for the goal; ENOUGH + 1 if that was not enough. */
export function movesNeeded(plan: Plan, player: Player, attempt: number, random: Random): number {
  const b = begin(plan, attempt)
  for (let n = 1; n <= ENOUGH; n++) {
    act(b, player(b, random))
    if (isWon(b)) return n
  }
  return ENOUGH + 1
}
