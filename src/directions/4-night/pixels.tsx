const COLOURS: Record<string, string> = {
  K: '#160a33',
  W: '#ffffff',
  S: '#cdb8ff',
  P: '#ffa3d1',
  H: '#ff4fa0',
  R: '#b3246b',
  L: '#c8f53c',
  G: '#7fae12',
  V: '#9a6bff',
  D: '#5f35c9',
  Y: '#ffe066',
  O: '#ff9b4a',
  B: '#c9641f',
}

/** Pixels of one colour as a single path; neighbours in a row are joined. */
function paths(rows: readonly string[]) {
  const byColour = new Map<string, string>()
  rows.forEach((row, y) => {
    for (const run of row.matchAll(/([^.])\1*/g)) {
      const colour = COLOURS[run[1]!]!
      const n = run[0].length
      byColour.set(colour, `${byColour.get(colour) ?? ''}M${run.index} ${y}h${n}v1h-${n}z`)
    }
  })
  return [...byColour]
}

/** One dark pixel around the picture keeps it readable on lit windows. */
function outline(rows: readonly string[]): string[] {
  const w = rows[0]!.length
  const at = (x: number, y: number) => rows[y - 1]?.[x - 1] ?? '.'
  return Array.from({ length: rows.length + 2 }, (_, y) =>
    Array.from({ length: w + 2 }, (_, x) => {
      if (at(x, y) !== '.') return at(x, y)
      return [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((c) => c !== '.') ? 'K' : '.'
    }).join(''),
  )
}

/** Left halves are enough for symmetric pictures. */
export const mirror = (half: readonly string[]) => half.map((row) => row + [...row].reverse().join(''))

export function Pixels({ rows, className, edge = false }: { rows: readonly string[]; className?: string; edge?: boolean }) {
  const art = edge ? outline(rows) : rows
  return (
    <svg viewBox={`0 0 ${art[0]!.length} ${art.length}`} shapeRendering="crispEdges" className={className} aria-hidden>
      {paths(art).map(([colour, d]) => (
        <path key={colour} d={d} fill={colour} />
      ))}
    </svg>
  )
}

/** Same, but in one colour that follows the text. */
export const PixelIcon = ({ rows, className = 'n-icon' }: { rows: readonly string[]; className?: string }) => (
  <svg viewBox={`0 0 ${rows[0]!.length} ${rows.length}`} shapeRendering="crispEdges" className={className} fill="currentColor" aria-hidden>
    <path d={rows.flatMap((row, y) => [...row.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join('')} />
  </svg>
)

export function PixelDisc({ size, className }: { size: number; className: string }) {
  const r = size / 2
  let d = ''
  for (let y = 0; y < size; y++) {
    const half = Math.round(Math.sqrt(r * r - (y + 0.5 - r) ** 2))
    d += `M${r - half} ${y}h${half * 2}v1h-${half * 2}z`
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className={className} aria-hidden>
      <path d={d} fill="#ffe3f1" />
      <path d={`M${r - 7} 6h4v3h-4zM${r + 4} 9h5v4h-5zM${r - 10} ${size - 12}h5v4h-5zM${r + 3} ${size - 8}h3v2h-3z`} fill="#ffc6e1" />
    </svg>
  )
}
