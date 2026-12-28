import type { CSSProperties } from 'react'
import { xOf, yOf } from './rules.ts'
import type { Frame } from './stage.ts'

/** Which two belong together shows their colour: into the first one at its lower edge, out of the second one at its upper edge. */
export const Holes = ({ holes, frame }: { holes: readonly (readonly [number, number])[]; frame: Frame }) => (
  <div className="b-holes" aria-hidden>
    {holes.flatMap((pair, i) =>
      pair.map((cell, end) => {
        const place: CSSProperties = { left: `${((xOf(cell) - frame.left) * 100) / frame.cols}%`, top: `${((yOf(cell) - frame.top) * 100) / frame.rows}%` }
        return <span key={cell} style={place} data-pair={i} data-end={end ? 'out' : 'in'} />
      }),
    )}
  </div>
)

export const HolesSign = () => (
  <svg viewBox="0 0 64 64" aria-hidden>
    <ellipse cx="18" cy="48" rx="15" ry="9" fill="#2a1030" stroke="#3f8fea" strokeWidth="5" />
    <ellipse cx="46" cy="15" rx="15" ry="9" fill="#2a1030" stroke="#3f8fea" strokeWidth="5" />
    <path d="M18 8v24M9.5 23 18 32l8.5-9M46 26v24M37.5 41 46 50l8.5-9" fill="none" stroke="#e2203c" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
