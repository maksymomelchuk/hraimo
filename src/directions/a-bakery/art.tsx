import type { Level } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import type { GameId } from '../../games'
import type { HeroId, Mood } from '../../shell/types'

const PLUM = '#4a1235'
const HOT = '#f0598b'
const CORAL = '#ff6f59'
const CREAM = '#fff3e4'

/** Shared shading, drawn once at the root of the design. */
export const Shades = () => (
  <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
    <defs>
      {(
        [
          ['a-crust', '#ffd08c', '#d6742a'],
          ['a-pink', '#ffd0e0', '#ff8fb5'],
          ['a-coral', '#ff9a80', '#ee4f4a'],
          ['a-cream', '#fffdf8', '#ffdcb8'],
          ['a-steel', '#fff5f0', '#d9b3bd'],
          ['a-orange', '#ffb45c', '#ff8636'],
          ['a-choc', '#7d3450', '#4a1235'],
          ['a-glaze', '#ff86ae', '#e8447d'],
          ['a-gold', '#ffe28a', '#ffbf3a'],
          ['a-cup', '#fffdf9', '#ffe6d2'],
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

type Who = 'smirk' | 'diva' | 'shades' | 'chill' | 'dandy'

/** One set of features, five characters: the eyebrows, lids and mouths differ, not the drawing. */
function Face({ x = 50, y, mood, who, s = 1 }: { x?: number; y: number; mood: Mood; who: Who; s?: number }) {
  const line = { fill: 'none', stroke: PLUM, strokeWidth: 3.6, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  const bored = mood === 'wait'
  const shocked = mood === 'lost'
  const laughs = glad(mood)
  const lidded = who === 'chill' || who === 'dandy' || bored
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {who === 'shades' ? (
        <g transform={shocked ? 'translate(1 9) rotate(12)' : undefined}>
          {shocked && <path d="M-11-15h.1M9-19h.1" {...line} strokeWidth="6" />}
          <path d="M-25-9h50v4q-1 11-12 11-9 0-11-9h-4q-2 9-11 9-11 0-12-11z" fill={PLUM} />
          <path d="M-20-5l5 6M6-5l5 6" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".55" />
        </g>
      ) : laughs ? (
        <path d="M-19 1q6-9 12 0M7 1q6-9 12 0" {...line} />
      ) : shocked ? (
        <>
          <circle cx="-13" cy="-1" r="7.6" fill="#fff" />
          <circle cx="13" cy="-1" r="7.6" fill="#fff" />
          <circle cx="-12" cy="0" r="2.7" fill={PLUM} />
          <circle cx="12" cy="0" r="2.7" fill={PLUM} />
        </>
      ) : (
        <g className={bored ? undefined : 'a-eyes'}>
          {lidded ? (
            <>
              <path d="M-19-2h12a6 6 0 0 1-12 0zM7-2h12a6 6 0 0 1-12 0z" fill={PLUM} />
              <path d="M-20-2.500h14M6-2.500h14" {...line} strokeWidth="3" />
            </>
          ) : (
            <>
              <ellipse cx="-13" cy="-1" rx="5" ry="5.800" fill={PLUM} />
              <ellipse cx="13" cy="-1" rx="5" ry="5.800" fill={PLUM} />
              <circle cx="-14.500" cy="-3.500" r="1.800" fill="#fff" />
              <circle cx="11.500" cy="-3.500" r="1.800" fill="#fff" />
            </>
          )}
        </g>
      )}
      {who === 'diva' && !shocked && <path d="M-18-6l-5-4M-15-8l-3-5M18-6l5-4M15-8l3-5" {...line} strokeWidth="2.6" />}
      {who !== 'shades' && (who !== 'diva' || shocked) && (
        <path
          d={shocked ? 'M-18-14l9-2M9-16l9 2' : bored ? 'M-18-11h10M8-13h10' : who === 'smirk' && !laughs ? 'M-18-10l10 2M8-13l10-4' : who === 'dandy' ? 'M-18-14l10 3M8-11l10-3' : 'M-18-13h10M8-13h10'}
          {...line}
        />
      )}
      {who === 'dandy' && <path d="M0 5q-6-3-11 1-3 2-7-1 3 8 11 7 5-1 7-4 2 3 7 4 8 1 11-7-4 3-7 1-5-4-11-1z" fill={PLUM} />}
      <g transform={who === 'dandy' ? 'translate(0 5)' : undefined}>
        {laughs ? (
          <>
            <path d="M-10 6h20q-1 13-10 13T-10 6z" fill={PLUM} stroke={PLUM} strokeWidth="2" strokeLinejoin="round" />
            <path d="M-8 7h16l-1 3H-7z" fill="#fff" />
            <path d="M-5 16q5-4 10 0-4 4-10 0z" fill={HOT} />
          </>
        ) : shocked ? (
          <ellipse cx="0" cy="13" rx="3.600" ry="4.600" fill={PLUM} />
        ) : bored ? (
          <path d="M-5 10l11-2" {...line} strokeWidth="3.200" />
        ) : who === 'chill' || who === 'dandy' ? (
          <path d="M-6 8q6 5 12 0" {...line} strokeWidth="3.200" />
        ) : (
          <path d="M-6 9q9 5 14-3" {...line} strokeWidth="3.200" />
        )}
      </g>
    </g>
  )
}

const Shine = ({ d }: { d: string }) => <path d={d} fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" opacity=".75" />

const Cupcake = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M18 54h64l-8 38q-1 4-5 4H31q-4 0-5-4z" fill="url(#a-coral)" />
    <path d="M30 56l5 38M43 56l2 38M57 56l-2 38M70 56l-5 38" stroke="#fff" strokeWidth="2.5" opacity=".35" />
    <path d="M14 60c-10-4-7-20 6-20-2-12 10-17 16-14C36 14 46 8 54 12c12-2 16 6 14 14 10-2 16 6 12 14 14 0 16 16 6 20-6 5-10-1-16 3s-12-2-20 1-14-4-20-1-10 2-16-3z" fill="url(#a-pink)" />
    <Shine d="M24 46q3-5 9-5M42 26q3-6 10-6" />
    <circle cx="52" cy="8" r="9" fill="url(#a-coral)" />
    <path d="M53 0q3-8 10-9" fill="none" stroke={PLUM} strokeWidth="2.8" strokeLinecap="round" />
    <Face y={43} mood={mood} who="diva" />
  </>
)

const Strawberry = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M50 98C28 92 8 62 10 40c2-18 22-22 40-16 18-6 38-2 40 16 2 22-18 52-40 58z" fill="url(#a-coral)" />
    <path d="M22 60h.1M33 76h.1M50 72h.1M67 76h.1M78 60h.1M50 88h.1M21 36h.1M79 36h.1" stroke="#ffe0a3" strokeWidth="5" strokeLinecap="round" />
    <path d="M50 30C40 36 30 36 22 28c8-2 10-6 16-10-6-2-8-6-8-10 8 0 14 2 20 8 6-6 12-8 20-8 0 4-2 8-8 10 6 4 8 8 16 10-8 8-18 8-28 2z" fill="#5f9e3e" />
    <path d="M50 16q-2-10 5-16" fill="none" stroke="#5f9e3e" strokeWidth="5" strokeLinecap="round" />
    <Shine d="M18 46q-1-6 2-9" />
    <Face y={52} mood={mood} who="smirk" s={1.08} />
  </>
)

const Croissant = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M4 82C-6 44 18 12 50 12s56 32 46 70c-2 8-12 8-16 0-4-12-12-18-30-18s-26 6-30 18c-4 8-14 8-16 0z" fill="url(#a-crust)" />
    <path d="M8 58q14-2 20 12M22 28q14 8 12 38M78 28q-14 8-12 38M92 58q-14-2-20 12" fill="none" stroke="#b85f1f" strokeWidth="3.5" strokeLinecap="round" />
    <Shine d="M40 20q10-4 20 0M14 48q2-7 5-11" />
    <Face y={41} mood={mood} who="shades" />
  </>
)

const IceCream = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M24 56h52L54 98q-4 4-8 0z" fill="url(#a-crust)" />
    <path d="M32 72l22-16M40 88l30-26M68 72 46 56M60 88 30 62" stroke="#b85f1f" strokeWidth="2.5" opacity=".7" />
    <path d="M68 26 84-4q3-4 7-2t2 7L80 34z" fill="url(#a-choc)" />
    <path d="M16 56c-6-4-2-10-2-14C14 22 30 8 50 8s36 14 36 34c0 4 4 10-2 14-4 6-10 6-14 1-3 9-13 9-16 1-4 7-12 6-14-1-5 7-10 6-13 0-4 4-8 4-11-1z" fill="url(#a-cream)" />
    <Shine d="M24 34q4-12 14-16" />
    <Face y={38} mood={mood} who="chill" />
  </>
)

const Pancakes = ({ mood }: { mood: Mood }) => (
  <>
    <rect x="6" y="74" width="88" height="22" rx="11" fill="url(#a-crust)" />
    <rect x="10" y="30" width="80" height="50" rx="22" fill="url(#a-crust)" />
    <path d="M8 75q42 8 84 0" fill="none" stroke="#b85f1f" strokeWidth="3" opacity=".6" />
    <path d="M14 30c-6-14 14-20 36-20s42 6 36 20c-2 6-4 4-5 12s-9 8-10 0-6-6-9-4-3 6-8 5-3-7-8-6-5 3-7 13-10 6-10-2-3-6-6-6-7-6-9-12z" fill="url(#a-choc)" />
    <rect x="36" y="2" width="28" height="17" rx="5" fill="#ffe08a" transform="rotate(-6 50 10)" />
    <Shine d="M22 24q3-6 12-8" />
    <Face y={57} mood={mood} who="dandy" />
  </>
)

/** The toaster: slices jump out when it is glad. */
export function Robot({ mood, level }: { mood: Mood; level?: Level }) {
  const up = glad(mood) || level === 'easy' ? -8 : 0
  const face = level === 'easy' ? 'win' : mood
  return (
    <>
      <g transform={`translate(0 ${up})`} className="a-toast">
        <path d="M20 44V16q-4-14 10-14h8q14 0 10 14v28z" fill="url(#a-crust)" />
        <path d="M52 44V16q-4-14 10-14h8q14 0 10 14v28z" fill="url(#a-crust)" />
        <path d="M26 44V17q-2-9 5-9h6q7 0 5 9v27zM58 44V17q-2-9 5-9h6q7 0 5 9v27z" fill="#ffe6bf" />
      </g>
      <rect x="92" y="50" width="12" height="9" rx="4" fill={CORAL} />
      <path d="M4 92V50q0-20 20-20h52q20 0 20 20v42q0 4-4 4H8q-4 0-4-4z" fill="url(#a-steel)" />
      <rect x="16" y="32" width="68" height="6" rx="3" fill={PLUM} />
      <rect x="14" y="46" width="72" height="36" rx="16" fill={PLUM} />
      <g stroke="#ffc65c" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {level === 'hard' ? (
          <path d="M28 54l12 5M72 54l-12 5M42 72h16" />
        ) : glad(face) ? (
          <path d="M28 62q6-9 12 0M60 62q6-9 12 0M43 69q7 7 14 0" />
        ) : face === 'lost' ? (
          <path d="M29 57l9 9m0-9-9 9M62 57l9 9m0-9-9 9M43 74q7-6 14 0" />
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
    <svg viewBox="-6 -10 112 108" className={`a-hero a-${mood} ${className}`} aria-hidden>
      <Art mood={mood} />
    </svg>
  )
}

const Eclair = ({ angle }: { angle: number }) => (
  <g transform={`rotate(${angle} 50 50)`}>
    <rect x="1" y="36" width="98" height="28" rx="14" fill="url(#a-crust)" />
    <rect x="5" y="38" width="90" height="20" rx="10" fill="#5a1a3e" />
    <path d="M13 41h74" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" opacity=".28" />
    <path d="M15 52l7-8 7 8 7-8 7 8 7-8 7 8 7-8 7 8 7-8 6 7" fill="none" stroke="#ffd3df" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
  </g>
)

const SPRINKLES: readonly [number, number, number][] = [[50, 14, 20], [72, 20, 70], [86, 42, 10], [82, 66, 120], [62, 84, 50], [38, 84, 0], [18, 68, 80], [14, 42, 30], [28, 20, 130]]

/** X is two crossed eclairs, O is a doughnut. */
export const Piece = ({ mark }: { mark: Mark }) => (
  <svg viewBox="0 0 100 100" className={`a-piece a-piece-${mark}`} aria-hidden>
    {mark === 'X' ? (
      <>
        <Eclair angle={45} />
        <path d="M22 88 88 22" stroke={PLUM} strokeWidth="6" strokeLinecap="round" opacity="0" />
        <Eclair angle={-45} />
      </>
    ) : (
      <>
        <circle cx="50" cy="51.5" r="33" fill="none" stroke="url(#a-crust)" strokeWidth="29" />
        <circle cx="50" cy="49" r="33" fill="none" stroke="url(#a-glaze)" strokeWidth="23" />
        <path d="M50 60.500a11.500 11.500 0 0 1-11.500-11.500" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" opacity=".35" />
        <path d="M21 40q7-16 24-19" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".85" />
        {SPRINKLES.map(([x, y, a], i) => (
          <path key={i} d="M-3.5 0h7" transform={`translate(${x} ${y}) rotate(${a})`} stroke={['#fff', '#ffd45e', PLUM][i % 3]} strokeWidth="4.2" strokeLinecap="round" />
        ))}
      </>
    )}
  </svg>
)

/** Paper cup in every square of the box; it turns golden under the winning three. */
export const Cup = () => (
  <svg viewBox="-50 -50 100 100" className="a-cup" aria-hidden>
    <g className="a-cup-rim">
      {Array.from({ length: 20 }, (_, i) => (
        <circle key={i} cy="-41.500" r="7.500" transform={`rotate(${i * 18})`} />
      ))}
      <circle r="43" />
    </g>
    <circle r="36.500" className="a-cup-wall" />
    <circle r="35" cy="1.500" className="a-cup-floor" />
  </svg>
)

/** One, two or three layers: how strong the robot is. */
export const Cake = ({ tiers }: { tiers: number }) => (
  <svg viewBox={`-4 ${84 - tiers * 26 - 16} 128 ${tiers * 26 + 34}`} className="a-cake" aria-hidden>
    {Array.from({ length: tiers }, (_, i) => {
      const w = 104 - i * 28
      const y = 72 - i * 26
      return (
        <g key={i} transform={`translate(${60 - w / 2} ${y})`}>
          <rect y="0" width={w} height="28" rx="8" fill={['url(#a-coral)', 'url(#a-pink)', 'url(#a-orange)'][i]} />
          <path d={`M0 8q0-8 8-8h${w - 16}q8 0 8 8v3${`q-${w / 16} 9-${w / 8} 0`.repeat(8)}z`} fill={CREAM} />
          {i === tiers - 1 && <circle cx={w / 2} cy="-6" r="8" fill="url(#a-coral)" />}
        </g>
      )
    })}
    <rect x="0" y="99" width="120" height="6" rx="3" fill={CREAM} />
  </svg>
)

/** Shelf pictures of the next games. */
export const NextGame = ({ game }: { game: GameId }) => (
  <svg viewBox="0 0 100 60" className="a-next" aria-hidden>
    {game === 'pairs' ? (
      [26, 74].map((x) => (
        <g key={x} transform={`translate(${x} 36)`}>
          <rect x="-22" y="4" width="44" height="17" rx="8.5" fill="url(#a-pink)" />
          <rect x="-20" y="-3" width="40" height="9" rx="4" fill={CREAM} />
          <path d="M-22-2q0-22 22-22T22-2z" fill="url(#a-pink)" />
          <path d="M0-9c-7-5-5-10-2-10 1 0 2 1 2 2 0-1 1-2 2-2 3 0 5 5-2 10z" fill={HOT} />
        </g>
      ))
    ) : (
      <>
        <path d="M6 36h88L80 58H20z" fill="url(#a-crust)" />
        <path d="M10 39h80" stroke="#fff" strokeWidth="4" strokeDasharray="1 8" strokeLinecap="round" />
        <path d="M34 34V20h32v14zM44 18V6h12v12z" fill="url(#a-crust)" />
        <path d="M36 23h28M46 9h8" stroke={HOT} strokeWidth="5" strokeLinecap="round" />
        <path d="M34 48h.1M50 48h.1M66 48h.1" stroke={HOT} strokeWidth="7" strokeLinecap="round" />
      </>
    )}
  </svg>
)

export const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <Shades />
    <rect width="100" height="100" fill="url(#a-coral)" />
    <path d="M0 0h100v16q-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0-10 14-20 0z" fill={CREAM} />
    <svg x="10" y="17" width="80" height="80" viewBox="-6 -10 112 108">
      <Croissant mood="turn" />
    </svg>
  </svg>
)
