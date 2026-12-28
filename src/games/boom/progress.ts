import { recall, remember } from '../../shell/memory'
import { FIRST_ONES, MOST, type Stock, TOOLS, type Tool, reward } from './tools.ts'
import { NOVELTIES, type Novelty } from './novelties.ts'
import { type Action, type Board, signOf } from './rules.ts'
import { bakedBy } from './window.ts'

interface Progress {
  /** The furthest level that may be opened. All before it are solved. */
  level: number
  /** One figure for each solved level. */
  stars: string
  tools: Stock
  /** What has been introduced on this phone. */
  known: string[]
}
const KEY = 'boom'

const whole = (value: unknown, least: number, most = Number.MAX_SAFE_INTEGER) => (typeof value === 'number' && Number.isSafeInteger(value) && value >= least ? Math.min(value, most) : least)

function stored(): Progress {
  let there: Partial<Progress> = {}
  try {
    there = JSON.parse(recall(KEY) ?? '{}') ?? {}
  } catch {
    // Somebody else has written there. Then from the beginning.
  }
  const level = whole(there.level, 1)
  const stars = typeof there.stars === 'string' && /^[0-3]*$/.test(there.stars) ? there.stars : ''
  const tools: Stock = {}
  for (const { id } of TOOLS) if (there.tools?.[id] !== undefined) tools[id] = whole(there.tools[id], 0, MOST)
  const known = Array.isArray(there.known) ? there.known.filter((id) => typeof id === 'string') : NOVELTIES.flatMap((n) => (n.level < level ? n.id : []))
  return { level, stars, tools, known }
}

/** For phones that refuse to remember: then it lasts as long as the app is open. */
let now = stored()
/** What was written there when we last looked. */
let seen = recall(KEY)

function change(next: (p: Progress) => Progress) {
  // Another window may have got further meanwhile, or used something up.
  const there = stored()
  const written = recall(KEY)
  const before = there.level > now.level || (there.level === now.level && written && written !== seen) ? there : now
  now = next(before)
  remember(KEY, JSON.stringify(now))
  // A full phone refuses, and then the old words still stand there.
  seen = recall(KEY)
}

export const reached = () => now.level
export const starsOf = (level: number) => Number(now.stars[level - 1] ?? 0)

export const isKnown = (id: Novelty['id']) => now.known.includes(id)
export function learn(id: Novelty['id']) {
  if (!isKnown(id)) change((p) => ({ ...p, known: [...p.known, id] }))
}

/** How many of a superpower there are. A new one lies ready. */
export const stockOf = (tool: Tool) => now.tools[tool] ?? FIRST_ONES
const fullStock = (p: Progress): Stock => Object.fromEntries(TOOLS.map(({ id }) => [id, p.tools[id] ?? FIRST_ONES]))

export function spend(tool: Tool) {
  change((p) => ({ ...p, tools: { ...p.tools, [tool]: Math.max(0, (p.tools[tool] ?? FIRST_ONES) - 1) } }))
}

/** A level is solved. Says which superpower comes for it, and which baked thing: another window may have won that already. */
export function solve(level: number, stars: number): { gift: Tool | null; baked: number | null } {
  let gift: Tool | null = null
  let baked: number | null = null
  change((p) => {
    const tools = fullStock(p)
    gift = reward(tools, Math.max(p.level, level + 1))
    if (gift) tools[gift] = (tools[gift] ?? 0) + 1
    const row = p.stars.padEnd(level, '0')
    const further = Math.max(p.level, level + 1)
    baked = bakedBy(further) > bakedBy(p.level) ? bakedBy(p.level) : null
    return { level: further, stars: row.slice(0, level - 1) + Math.max(Number(row[level - 1]), stars) + row.slice(level), tools, known: p.known }
  })
  return { gift, baked }
}

/*
 * The level that is being played: its number, the try, and what was done. The same moves always lead to the same board,
 * so a phone that closed the app in between can go on where it was. The sign says how the board was then: when a new version
 * of the app deals, falls or counts in another way, the same moves lead elsewhere, and the level begins anew.
 */
const OPEN = 'boom-open'
export interface Begun {
  level: number
  attempt: number
  actions: Action[]
  sign: number
}
export const keepOpen = (begun: (Omit<Begun, 'sign'> & { board: Board }) | null) => {
  if (!begun?.actions.length) return remember(OPEN, '')
  const { board, ...rest } = begun
  remember(OPEN, JSON.stringify({ ...rest, sign: signOf(board) }))
}
export function begun(): Begun | null {
  try {
    const there = JSON.parse(recall(OPEN) || 'null')
    return Array.isArray(there?.actions) && there.actions.every((a: Action | null) => a?.do) && whole(there.level, 0) >= 1 && there.level <= now.level ? { level: there.level, attempt: whole(there.attempt, 0), actions: there.actions, sign: there.sign } : null
  } catch {
    return null
  }
}

/** How often a level was begun since the app is open: each time something else falls. */
const attempts = new Map<number, number>()
export function nextAttempt(level: number) {
  const attempt = attempts.get(level) ?? 0
  attempts.set(level, attempt + 1)
  return attempt
}
