import { build, recipeOf } from './levels.ts'

/** How a level looks, and how it looks in a mirror. Whether cherries or stars are wanted does not make it another level. */
export const looksOf = (level: number, salt: number) =>
  [false, true].map((mirrored) => {
    const { floor, things, chocolate, net, belts, holes, cloud, goals } = build(level, recipeOf(level, salt), 0, mirrored)
    return JSON.stringify([floor, things.map((t) => [t.cell, t.what, t.layers]).sort(), chocolate, net, belts, holes, cloud, goals.map((g) => [g.what, g.count])])
  })

/** The levels that look like an earlier one. */
export function twinsOf(levels: readonly { level: number; salt: number }[]): number[] {
  const met = new Set<string>()
  return levels.flatMap(({ level, salt }) => {
    const looks = looksOf(level, salt)
    if (looks.some((look) => met.has(look))) return level
    for (const look of looks) met.add(look)
    return []
  })
}
