import type { Level } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import type { GameId } from '../../games'
import type { HeroId, Mood } from '../../shell/types'

const PLUM = '#4a1235'
const PINK = '#ffb3cd'
const HOT = '#f0598b'
const CORAL = '#ff6f59'
const CREAM = '#fff3e4'

/** Shared shading, drawn once at the root of the design. */
export const Shades = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
    <defs>
      {(
        [
          ['b-crust', '#ffc983', '#d97b2f'],
          ['b-pink', '#ffd0e0', '#ff8fb5'],
          ['b-coral', '#ff9a80', '#ee4f4a'],
          ['b-cream', '#fffdf8', '#ffdcb8'],
          ['b-steel', '#fff5f0', '#d9b3bd'],
          ['b-orange', '#ffb45c', '#ff8636'],
          ['b-choc', '#8a3d5c', '#5a1a3e'],
        ] as const
      ).map(([id, from, to]) => (
        <linearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      ))}
    </defs>
  </svg>
)

const glad = (mood: Mood) => mood === 'win' || mood === 'draw'

/** The same small face on every sweet: dot eyes, blush, a tiny mouth. */
function Face({ x = 50, y, mood, s = 1 }: { x?: number; y: number; mood: Mood; s?: number }) {
  const soft = { fill: 'none', stroke: PLUM, strokeWidth: 3.2, strokeLinecap: 'round' } as const
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="-22" cy="6" rx="6" ry="4" fill={HOT} opacity=".55" />
      <ellipse cx="22" cy="6" rx="6" ry="4" fill={HOT} opacity=".55" />
      {glad(mood) ? (
        <path d="M-18 0q5-8 10 0M8 0q5-8 10 0" {...soft} />
      ) : mood === 'wait' ? (
        <path d="M-18-1q5 5 10 0M8-1q5 5 10 0" {...soft} />
      ) : (
        <g className="b-eyes">
          <circle cx="-13" cy="-1" r="4.6" fill={PLUM} />
          <circle cx="13" cy="-1" r="4.6" fill={PLUM} />
          <circle cx="-11.5" cy="-2.8" r="1.6" fill="#fff" />
          <circle cx="14.5" cy="-2.8" r="1.6" fill="#fff" />
        </g>
      )}
      {glad(mood) ? <path d="M-7 5H7Q6 15 0 15T-7 5z" fill={PLUM} stroke={PLUM} strokeWidth="1.5" strokeLinejoin="round" /> : <path d="M-4.5 5q4.5 4.5 9 0" {...soft} strokeWidth="2.8" />}
    </g>
  )
}

const Shine = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" opacity=".75" />

const Cupcake = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M18 54h64l-8 38q-1 4-5 4H31q-4 0-5-4z" fill="url(#b-coral)" />
    <path d="M30 56l5 38M43 56l2 38M57 56l-2 38M70 56l-5 38" stroke="#fff" strokeWidth="2.5" opacity=".35" />
    <path d="M14 60c-10-4-7-20 6-20-2-12 10-17 16-14C36 14 46 8 54 12c12-2 16 6 14 14 10-2 16 6 12 14 14 0 16 16 6 20-6 5-10-1-16 3s-12-2-20 1-14-4-20-1-10 2-16-3z" fill="url(#b-pink)" />
    <Shine d="M24 46q3-5 9-5M42 26q3-6 10-6" />
    <circle cx="52" cy="8" r="9" fill="url(#b-coral)" />
    <path d="M53 0q3-8 10-9" fill="none" stroke={PLUM} strokeWidth="2.8" strokeLinecap="round" />
    <Face y={44} mood={mood} />
  </>
)

const Strawberry = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M50 98C28 92 8 62 10 40c2-18 22-22 40-16 18-6 38-2 40 16 2 22-18 52-40 58z" fill="url(#b-coral)" />
    <path d="M22 60h.1M33 76h.1M50 72h.1M67 76h.1M78 60h.1M50 88h.1M21 36h.1M79 36h.1" stroke="#ffe0a3" strokeWidth="5" strokeLinecap="round" />
    <path d="M50 30C40 36 30 36 22 28c8-2 10-6 16-10-6-2-8-6-8-10 8 0 14 2 20 8 6-6 12-8 20-8 0 4-2 8-8 10 6 4 8 8 16 10-8 8-18 8-28 2z" fill="#5f9e3e" />
    <path d="M50 16q-2-10 5-16" fill="none" stroke="#5f9e3e" strokeWidth="5" strokeLinecap="round" />
    <Shine d="M18 46q-1-6 2-9" />
    <Face y={52} mood={mood} />
  </>
)

const Croissant = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M4 82C-6 44 18 12 50 12s56 32 46 70c-2 8-12 8-16 0-4-12-12-18-30-18s-26 6-30 18c-4 8-14 8-16 0z" fill="url(#b-crust)" />
    <path d="M8 58q14-2 20 12M22 28q14 8 12 38M78 28q-14 8-12 38M92 58q-14-2-20 12" fill="none" stroke="#b85f1f" strokeWidth="3.5" strokeLinecap="round" />
    <Shine d="M40 20q10-4 20 0M14 48q2-7 5-11" />
    <Face y={41} mood={mood} s={0.95} />
  </>
)

const IceCream = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M24 56h52L54 98q-4 4-8 0z" fill="url(#b-crust)" />
    <path d="M32 72l22-16M40 88l30-26M68 72 46 56M60 88 30 62" stroke="#b85f1f" strokeWidth="2.5" opacity=".7" />
    <path d="M68 26 84-4q3-4 7-2t2 7L80 34z" fill="url(#b-choc)" />
    <path d="M16 56c-6-4-2-10-2-14C14 22 30 8 50 8s36 14 36 34c0 4 4 10-2 14-4 6-10 6-14 1-3 9-13 9-16 1-4 7-12 6-14-1-5 7-10 6-13 0-4 4-8 4-11-1z" fill="url(#b-cream)" />
    <Shine d="M24 34q4-12 14-16" />
    <Face y={38} mood={mood} />
  </>
)

const Pancakes = ({ mood }: { mood: Mood }) => (
  <>
    <rect x="6" y="74" width="88" height="22" rx="11" fill="url(#b-crust)" />
    <rect x="10" y="30" width="80" height="50" rx="22" fill="url(#b-crust)" />
    <path d="M8 75q42 8 84 0" fill="none" stroke="#b85f1f" strokeWidth="3" opacity=".6" />
    <path d="M14 30c-6-14 14-20 36-20s42 6 36 20c-2 6-4 4-5 12s-9 8-10 0-6-6-9-4-3 6-8 5-3-7-8-6-5 3-7 13-10 6-10-2-3-6-6-6-7-6-9-12z" fill="url(#b-choc)" />
    <rect x="36" y="2" width="28" height="17" rx="5" fill="#ffe08a" transform="rotate(-6 50 10)" />
    <Shine d="M22 24q3-6 12-8" />
    <Face y={58} mood={mood} />
  </>
)

/** The toaster: slices jump out when it is glad. */
export function Robot({ mood, level }: { mood: Mood; level?: Level }) {
  const up = glad(mood) || level === 'easy' ? -8 : 0
  const face = level === 'easy' ? 'win' : mood
  return (
    <>
      <g transform={`translate(0 ${up})`} className="b-toast">
        <path d="M20 44V16q-4-14 10-14h8q14 0 10 14v28z" fill="url(#b-crust)" />
        <path d="M52 44V16q-4-14 10-14h8q14 0 10 14v28z" fill="url(#b-crust)" />
        <path d="M26 44V17q-2-9 5-9h6q7 0 5 9v27zM58 44V17q-2-9 5-9h6q7 0 5 9v27z" fill="#ffe6bf" />
      </g>
      <rect x="92" y="50" width="12" height="9" rx="4" fill={CORAL} />
      <path d="M4 92V50q0-20 20-20h52q20 0 20 20v42q0 4-4 4H8q-4 0-4-4z" fill="url(#b-steel)" />
      <rect x="16" y="32" width="68" height="6" rx="3" fill={PLUM} />
      <rect x="14" y="46" width="72" height="36" rx="16" fill={PLUM} />
      <g stroke="#ffc65c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {level === 'hard' ? (
          <path d="M28 54l12 5M72 54l-12 5M42 72h16" />
        ) : glad(face) ? (
          <path d="M28 62q6-9 12 0M60 62q6-9 12 0M43 69q7 7 14 0" />
        ) : face === 'wait' ? (
          <path d="M28 61h11M61 61h11M46 72h8" />
        ) : (
          <path d="M34 57v6M66 57v6M44 71q6 4 12 0" />
        )}
      </g>
      <path d="M14 90h72" stroke={HOT} strokeWidth="5" strokeLinecap="round" />
    </>
  )
}

const HEROES = [Cupcake, Strawberry, Croissant, IceCream, Pancakes]

export function Hero({ hero, mood, className = '' }: { hero: HeroId; mood: Mood; className?: string }) {
  const Art = hero === 'bot' ? Robot : HEROES[hero]!
  return (
    <svg viewBox="-6 -10 112 108" className={`b-hero b-${mood} ${className}`} aria-hidden>
      <Art mood={mood} />
    </svg>
  )
}

const Eclair = ({ angle, icing }: { angle: number; icing: string }) => (
  <g transform={`rotate(${angle} 50 50)`}>
    <rect x="2" y="37" width="96" height="26" rx="13" fill="url(#b-crust)" />
    <rect x="6" y="38" width="88" height="17" rx="8.5" fill={icing} />
    <path d="M16 50l7-8 7 8 7-8 7 8 7-8 7 8 7-8 7 8 7-8 5 6" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
  </g>
)

const SPRINKLES: readonly [number, number, number][] = [[50, 14, 20], [72, 20, 70], [86, 42, 10], [82, 66, 120], [62, 84, 50], [38, 84, 0], [18, 68, 80], [14, 42, 30], [28, 20, 130]]

/** X is two crossed eclairs, O is a doughnut. */
export const Piece = ({ mark }: { mark: Mark }) => (
  <svg viewBox="0 0 100 100" className={`b-piece b-piece-${mark}`} aria-hidden>
    {mark === 'X' ? (
      <>
        <Eclair angle={45} icing="#6b2347" />
        <Eclair angle={-45} icing="#6b2347" />
      </>
    ) : (
      <>
        <circle cx="50" cy="52" r="33" fill="none" stroke="url(#b-crust)" strokeWidth="28" />
        <circle cx="50" cy="49" r="33" fill="none" stroke="#ff7fab" strokeWidth="22" />
        <path d="M22 38q6-14 20-18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".8" />
        {SPRINKLES.map(([x, y, a], i) => (
          <path key={i} d="M-3.5 0h7" transform={`translate(${x} ${y}) rotate(${a})`} stroke={['#fff', '#ffd45e', PLUM][i % 3]} strokeWidth="4" strokeLinecap="round" />
        ))}
      </>
    )}
  </svg>
)

/** Paper cup that lies in every square of the tray. */
export const Cup = () => (
  <svg viewBox="-50 -50 100 100" className="b-cup" aria-hidden>
    {Array.from({ length: 18 }, (_, i) => (
      <circle key={i} cy="-41" r="8.5" fill="#ffe3cc" transform={`rotate(${i * 20})`} />
    ))}
    <circle r="42" fill={CREAM} />
    <circle r="33" fill="#fffaf3" />
  </svg>
)

export const Cake = ({ tiers }: { tiers: number }) => (
  <svg viewBox={`0 ${110 - tiers * 30 - 14} 120 ${tiers * 30 + 18}`} className="b-cake" aria-hidden>
    {Array.from({ length: tiers }, (_, i) => {
      const w = 104 - i * 28
      const y = 78 - i * 30
      return (
        <g key={i} transform={`translate(${60 - w / 2} ${y})`}>
          <rect y="0" width={w} height="32" rx="7" fill={['url(#b-coral)', 'url(#b-pink)', 'url(#b-orange)'][i]} />
          <path d={`M0 7q0-7 7-7h${w - 14}q7 0 7 7v5${`q-${w / 16} 9-${w / 8} 0`.repeat(8)}z`} fill={CREAM} />
          {i === tiers - 1 && (
            <>
              <path d={`M${w / 2}-2v-10`} stroke={HOT} strokeWidth="5" />
              <path d={`M${w / 2}-14q-5-5 0-11 5 6 0 11z`} fill="#ffc03d" className="b-flame" />
            </>
          )}
        </g>
      )
    })}
  </svg>
)

/** Shelf pictures of the next games. */
export const NextGame = ({ game }: { game: GameId }) => (
  <svg viewBox="0 0 100 60" className="b-next" aria-hidden>
    {game === 'pairs' ? (
      [26, 74].map((x) => (
        <g key={x} transform={`translate(${x} 36)`}>
          <rect x="-22" y="4" width="44" height="17" rx="8.5" fill="url(#b-pink)" />
          <rect x="-20" y="-3" width="40" height="9" rx="4" fill={CREAM} />
          <path d="M-22-2q0-22 22-22T22-2z" fill="url(#b-pink)" />
          <path d="M0-9c-7-5-5-10-2-10 1 0 2 1 2 2 0-1 1-2 2-2 3 0 5 5-2 10z" fill={HOT} />
        </g>
      ))
    ) : (
      <>
        <path d="M6 36h88L80 58H20z" fill="url(#b-crust)" />
        <path d="M10 39h80" stroke="#fff" strokeWidth="4" strokeDasharray="1 8" strokeLinecap="round" />
        <path d="M34 34V20h32v14zM44 18V6h12v12z" fill="url(#b-crust)" />
        <path d="M36 23h28M46 9h8" stroke={HOT} strokeWidth="5" strokeLinecap="round" />
        <path d="M34 48h.1M50 48h.1M66 48h.1" stroke={HOT} strokeWidth="7" strokeLinecap="round" />
      </>
    )}
  </svg>
)

export const Awning = () => (
  <svg viewBox="0 0 400 100" preserveAspectRatio="none" className="b-awning" aria-hidden>
    {Array.from({ length: 10 }, (_, i) => (
      <path key={i} d={`M${i * 40} 0h40v78q0 20-20 20t-20-20z`} fill={i % 2 ? '#fff6ee' : '#ff7f6b'} />
    ))}
  </svg>
)

export const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <defs>
      <linearGradient id="bi-bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffb45c" />
        <stop offset="1" stopColor="#ff7a4d" />
      </linearGradient>
      <linearGradient id="bi-crust" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#ffd394" />
        <stop offset="1" stopColor="#c9692a" />
      </linearGradient>
    </defs>
    <rect width="100" height="100" fill="url(#bi-bg)" />
    <circle cx="50" cy="55" r="27" fill="none" stroke="url(#bi-crust)" strokeWidth="27" />
    <circle cx="50" cy="51" r="27" fill="none" stroke={PINK} strokeWidth="23" />
    <path d="M20 43q5-14 18-18" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    {SPRINKLES.map(([x, y, a], i) => (
      <path key={i} d="M-3 0h6" transform={`translate(${50 + (x - 50) * 0.82} ${51 + (y - 50) * 0.82}) rotate(${a})`} stroke={['#fff', '#ffd45e', PLUM][i % 3]} strokeWidth="4" strokeLinecap="round" />
    ))}
  </svg>
)
