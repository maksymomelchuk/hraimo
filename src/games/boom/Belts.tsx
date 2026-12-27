import type { CSSProperties } from 'react'
import { neighbours, xOf, yOf } from './rules.ts'
import type { Frame } from './stage.ts'

/** Which way a square carries on: to the right, down, to the left, up. */
const wayOf = (from: number, to: number) => (to === from + 1 ? 0 : to === from - 1 ? 2 : to > from ? 1 : 3)

/** The conveyors lie under the sweets. The arrows only move together with what they carry, see `roll` in stage.ts. */
export const Belts = ({ belts, frame }: { belts: readonly (readonly number[])[]; frame: Frame }) => (
  <div className="b-belts" aria-hidden>
    {belts.flatMap((belt) =>
      belt.map((cell, i) => {
        // At the end of a row it goes on in the same direction, out of sight.
        const next = belt[i + 1] ?? belt[0]!
        const [from, to] = neighbours(cell).includes(next) ? [cell, next] : [belt[i - 1]!, cell]
        const place: CSSProperties = { left: `${((xOf(cell) - frame.left) * 100) / frame.cols}%`, top: `${((yOf(cell) - frame.top) * 100) / frame.rows}%` }
        return (
          <span key={cell} style={{ ...place, rotate: `${wayOf(from, to) * 90}deg` }}>
            <i />
          </span>
        )
      }),
    )}
  </div>
)

export const BeltSign = () => (
  <svg viewBox="0 0 64 64" aria-hidden>
    <rect x="3" y="9" width="58" height="46" rx="10" fill="#5c7084" />
    <rect x="3" y="15" width="58" height="34" fill="#93a7b8" />
    <path d="M13 20 25 32 13 44M27 20 39 32 27 44M41 20 53 32 41 44" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
