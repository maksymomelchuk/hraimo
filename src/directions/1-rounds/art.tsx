import type { Level } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import type { GameId } from '../../games'
import type { HeroId, Mood } from '../../shell/types'

const BLUE = '#0024ce'
const NAVY = '#00104f'
const PINK = '#fdc1df'
const HOT = '#ff5c9f'
const SUN = '#ffc917'
const SKY = '#8fa8ff'
const ORANGE = '#ff8f2e'

/** Big eyes that follow the last move (see --look-x / --look-y in the styles). */
function Eyes({ mood, y = 50, gap = 16, r = 12.5, line = NAVY }: { mood: Mood; y?: number; gap?: number; r?: number; line?: string }) {
  const xs = [50 - gap, 50 + gap]
  if (mood === 'win' || mood === 'draw')
    return <path d={xs.map((x) => `M${x - 9} ${y + 3}q9-13 18 0`).join('')} fill="none" stroke={line} strokeWidth="5.5" strokeLinecap="round" />
  if (mood === 'wait')
    return <path d={xs.map((x) => `M${x - 9} ${y}q9 9 18 0`).join('')} fill="none" stroke={line} strokeWidth="5" strokeLinecap="round" />
  return (
    <g className="r-eyes">
      {xs.map((x) => (
        <g key={x}>
          <circle cx={x} cy={y} r={r} fill="#fff" />
          <g className="r-pupil">
            <circle cx={x} cy={y} r={r * 0.58} fill={NAVY} />
            <circle cx={x + 2.4} cy={y - 2.6} r={r * 0.2} fill="#fff" />
          </g>
        </g>
      ))}
    </g>
  )
}

const Mouth = ({ mood, y, line = NAVY }: { mood: Mood; y: number; line?: string }) =>
  mood === 'win' || mood === 'draw' ? (
    <path d={`M39 ${y - 2}h22q-1 14-11 14t-11-14z`} fill={line} stroke={line} strokeWidth="2" strokeLinejoin="round" />
  ) : (
    <path d={`M43 ${y}q7 ${mood === 'wait' ? 3 : 7} 14 0`} fill="none" stroke={line} strokeWidth="4" strokeLinecap="round" />
  )

const Ball = ({ fill }: { fill: string }) => <circle cx="50" cy="58" r="42" fill={fill} />

const Cat = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M12 46 15 9q1-6 6-3l26 17zM88 46 85 9q-1-6-6-3L53 23z" fill={SKY} />
    <path d="M19 30 21 16l12 8zM81 30 79 16l-12 8z" fill={HOT} />
    <Ball fill={SKY} />
    <path d="M45 26v9M50 24v12M55 26v9" stroke="#4a69e8" strokeWidth="3.5" strokeLinecap="round" />
    <Eyes mood={mood} />
    <path d="M45.5 65h9l-4.5 5z" fill={HOT} stroke={HOT} strokeWidth="3" strokeLinejoin="round" />
    <Mouth mood={mood} y={77} />
    <path d="M9 64l13 3M9 76l13-2M91 64l-13 3M91 76l-13-2" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
  </>
)

const Chick = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M50 22V6M50 22 39 9M50 22 61 9" stroke={HOT} strokeWidth="7" strokeLinecap="round" />
    <circle cx="8" cy="66" r="11" fill="#eaa800" />
    <circle cx="92" cy="66" r="11" fill="#eaa800" />
    <Ball fill={SUN} />
    <Eyes mood={mood} />
    <circle cx="22" cy="69" r="6" fill={HOT} opacity=".55" />
    <circle cx="78" cy="69" r="6" fill={HOT} opacity=".55" />
    {mood === 'win' || mood === 'draw' ? (
      <path d="M37 65q13-9 26 0l-13 4zM39 70l11 3 11-3q-3 14-11 14t-11-14z" fill={HOT} stroke={HOT} strokeWidth="3" strokeLinejoin="round" />
    ) : (
      <path d="M37 68q13-13 26 0q-13 12-26 0z" fill={HOT} stroke={HOT} strokeWidth="3" strokeLinejoin="round" />
    )}
  </>
)

const Rabbit = ({ mood }: { mood: Mood }) => (
  <>
    <g fill="#fff">
      <rect x="21" y="-16" width="20" height="58" rx="10" transform="rotate(-9 31 40)" />
      <rect x="59" y="-16" width="20" height="58" rx="10" transform="rotate(9 69 40)" />
    </g>
    <g fill={HOT}>
      <rect x="27" y="-8" width="8" height="38" rx="4" transform="rotate(-9 31 40)" />
      <rect x="65" y="-8" width="8" height="38" rx="4" transform="rotate(9 69 40)" />
    </g>
    <Ball fill="#fff" />
    <Eyes mood={mood} />
    <circle cx="20" cy="70" r="7" fill={PINK} />
    <circle cx="80" cy="70" r="7" fill={PINK} />
    <path d="M45.5 66h9l-4.5 5z" fill={HOT} stroke={HOT} strokeWidth="3" strokeLinejoin="round" />
    <Mouth mood={mood} y={77} />
  </>
)

const Bear = ({ mood }: { mood: Mood }) => (
  <>
    <circle cx="17" cy="21" r="16" fill={ORANGE} />
    <circle cx="83" cy="21" r="16" fill={ORANGE} />
    <circle cx="17" cy="21" r="8" fill={PINK} />
    <circle cx="83" cy="21" r="8" fill={PINK} />
    <Ball fill={ORANGE} />
    <Eyes mood={mood} y={47} />
    <ellipse cx="50" cy="75" rx="21" ry="17" fill="#ffe2bd" />
    <ellipse cx="50" cy="67" rx="7.5" ry="5.5" fill={NAVY} />
    <Mouth mood={mood} y={79} />
  </>
)

const Dragon = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M27 26Q14 16 17 2q12 4 20 17zM73 26q13-10 10-24-12 4-20 17z" fill={SUN} />
    <path d="M38 20 50 0l12 20z" fill={SUN} stroke={SUN} strokeWidth="4" strokeLinejoin="round" />
    <path d="M10 62-6 48q-3 18 8 28zM90 62l16-14q3 18-8 28z" fill={SUN} stroke={SUN} strokeWidth="3" strokeLinejoin="round" />
    <Ball fill={HOT} />
    <path d="M18 85q32-22 64 0-13 15-32 15T18 85z" fill="#ffd3e6" />
    <Eyes mood={mood} />
    <path d="M44 67h.1M56 67h.1" stroke={NAVY} strokeWidth="5" strokeLinecap="round" />
    <Mouth mood={mood} y={76} />
    {mood !== 'wait' && <path d="M57 77.5l3 6 2.5-7.5z" fill="#fff" />}
  </>
)

const LEVEL_EYES: Record<Level, string> = {
  easy: 'M27 55q7-9 14 0M59 55q7-9 14 0',
  medium: 'M34 48v8M66 48v8',
  hard: 'M27 47l13 5M73 47l-13 5M34 53v5M66 53v5',
}

export function Robot({ mood, level }: { mood: Mood; level?: Level }) {
  const eyes = level
    ? LEVEL_EYES[level]
    : mood === 'win' || mood === 'draw'
      ? LEVEL_EYES.easy
      : mood === 'wait'
        ? 'M28 53h12M60 53h12'
        : LEVEL_EYES.medium
  return (
    <>
      <path d="M50 18V6" stroke={NAVY} strokeWidth="6" />
      <circle cx="50" cy="3" r="8" fill={HOT} className="r-antenna" />
      <rect x="0" y="46" width="14" height="24" rx="6" fill={SUN} />
      <rect x="86" y="46" width="14" height="24" rx="6" fill={SUN} />
      <Ball fill="#eef1ff" />
      <rect x="17" y="35" width="66" height="35" rx="17.5" fill={NAVY} />
      <path d={eyes} fill="none" stroke={SUN} strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d={mood === 'win' || mood === 'draw' || level === 'easy' ? 'M38 78q12 12 24 0' : 'M40 81h20'} fill="none" stroke={NAVY} strokeWidth="5" strokeLinecap="round" />
    </>
  )
}

const HEROES = [Cat, Chick, Rabbit, Bear, Dragon]

export function Hero({ hero, mood, className = '' }: { hero: HeroId; mood: Mood; className?: string }) {
  const Art = hero === 'bot' ? Robot : HEROES[hero]!
  return (
    <svg viewBox="-4 -4 108 108" className={`r-hero r-${mood} ${className}`} aria-hidden>
      <Art mood={mood} />
    </svg>
  )
}

export const Piece = ({ mark }: { mark: Mark }) => (
  <svg viewBox="0 0 100 100" className="r-piece" aria-hidden>
    {mark === 'X' ? (
      <>
        <path d="M24 24 76 76" stroke={SUN} strokeWidth="25" strokeLinecap="round" />
        <path d="M76 24 24 76" stroke="#ffdf6b" strokeWidth="25" strokeLinecap="round" />
      </>
    ) : (
      <>
        <circle cx="50" cy="50" r="31" fill="none" stroke={PINK} strokeWidth="22" />
        <path d="M25 41a27 27 0 0 1 16-16" fill="none" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      </>
    )}
  </svg>
)

/** Shelf pictures of the next games. */
export const NextGame = ({ game }: { game: GameId }) => (
  <svg viewBox="0 0 100 60" className="r-next" aria-hidden>
    {game === 'pairs' ? (
      <>
        <circle cx="27" cy="30" r="24" fill={SUN} />
        <circle cx="73" cy="30" r="24" fill={SUN} />
        <path d="M27 18v24M15 30h24M73 18v24M61 30h24" stroke={BLUE} strokeWidth="9" strokeLinecap="round" />
      </>
    ) : (
      <>
        <path d="M6 38h88a30 22 0 0 1-30 22H36A30 22 0 0 1 6 38z" fill={BLUE} />
        <path d="M42 34V6L18 34z" fill={HOT} stroke={HOT} strokeWidth="4" strokeLinejoin="round" />
        <path d="M52 34V2l28 32z" fill={SUN} stroke={SUN} strokeWidth="4" strokeLinejoin="round" />
        <path d="M34 48h.1M50 48h.1M66 48h.1" stroke={PINK} strokeWidth="8" strokeLinecap="round" />
      </>
    )}
  </svg>
)

export const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <rect width="100" height="100" fill={PINK} />
    <circle cx="38" cy="66" r="50" fill={BLUE} />
    <circle cx="82" cy="20" r="26" fill={SUN} />
    <g>
      <circle cx="27" cy="55" r="14" fill="#fff" />
      <circle cx="59" cy="55" r="14" fill="#fff" />
      <circle cx="32" cy="51" r="8" fill={NAVY} />
      <circle cx="64" cy="51" r="8" fill={NAVY} />
      <circle cx="35" cy="48" r="2.6" fill="#fff" />
      <circle cx="67" cy="48" r="2.6" fill="#fff" />
    </g>
    <path d="M33 78q10 10 20 0" fill="none" stroke={PINK} strokeWidth="6" strokeLinecap="round" />
  </svg>
)
