/** Repeatable random numbers for the tests, so a failure can be reproduced. */
export const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
