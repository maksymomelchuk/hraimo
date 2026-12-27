import { FIRST } from './endless.ts'
import { CHOSEN } from './found.ts'
import { jarsOf } from './levels.ts'

/*
 * To find a level takes an old phone a moment. So it is found beforehand and beside the game, where nobody who pours
 * notices it. Where that does not work, or is not finished yet, it is found when it is needed.
 */
let helper: Worker | undefined
/** Without a turn: asked for. */
const found = new Map<number, number | undefined>()

export function prepare(level: number) {
  if (level < FIRST + CHOSEN.length || found.has(level)) return
  found.set(level, undefined)
  try {
    if (!helper) {
      helper = new Worker(new URL('./ahead.worker.ts', import.meta.url), { type: 'module' })
      helper.onmessage = ({ data }: MessageEvent<{ level: number; turn: number }>) => found.set(data.level, data.turn)
    }
    helper.postMessage(level)
  } catch {
    // No helper on this phone.
  }
}

export const jarsNow = (level: number) => jarsOf(level, found.get(level))
