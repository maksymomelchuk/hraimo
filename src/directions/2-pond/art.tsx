import type { Level } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import type { GameId } from '../../games'
import type { HeroId, Mood } from '../../shell/types'

const INK = '#123c37'
const PINK = '#ff9cc4'
const DEEP_PINK = '#e8528f'
const BLUSH = '#ffb9d2'
const LEAF = '#8fd16a'
const LEAF_DARK = '#63b04a'

const line = { fill: 'none', stroke: INK, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
const glad = (mood: Mood) => mood === 'win' || mood === 'draw'

const Eye = ({ x, y, mood, r = 4.6 }: { x: number; y: number; mood: Mood; r?: number }) => {
  if (glad(mood)) return <path d={`M${x - r} ${y + 1.5}q${r}-${r * 1.8} ${r * 2} 0`} {...line} strokeWidth="3" />
  if (mood === 'wait') return <path d={`M${x - r} ${y}q${r} ${r * 0.9} ${r * 2} 0`} {...line} strokeWidth="2.6" />
  return (
    <g className="p-eye">
      <ellipse cx={x} cy={y} rx={r} ry={r * 1.15} fill={INK} />
      <circle cx={x + r * 0.35} cy={y - r * 0.4} r={r * 0.36} fill="#fff" />
    </g>
  )
}

const Smile = ({ x = 50, y, mood, w = 7 }: { x?: number; y: number; mood: Mood; w?: number }) =>
  glad(mood) ? (
    <path d={`M${x - w} ${y}h${w * 2}q-1 ${w * 1.5}-${w} ${w * 1.5}t-${w}-${w * 1.5}z`} fill="#a62a5c" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
  ) : (
    <path d={`M${x - w} ${y}q${w} ${w * 0.8} ${w * 2} 0`} {...line} strokeWidth="2.6" />
  )

const Frog = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M22 92C10 92 8 80 18 74l12-4M78 92c12 0 14-12 4-18l-12-4" fill={LEAF_DARK} />
    <path d="M50 94c-22 0-32-10-32-24 0-12 8-20 14-24h36c6 4 14 12 14 24 0 14-10 24-32 24z" fill={LEAF} />
    <path d="M50 94c-13 0-20-7-20-15 0-9 9-15 20-15s20 6 20 15c0 8-7 15-20 15z" fill="#e4f5c5" />
    <circle cx="30" cy="22" r="13" fill={LEAF} />
    <circle cx="70" cy="22" r="13" fill={LEAF} />
    <path d="M50 66C26 66 12 56 12 42 12 28 28 20 50 20s38 8 38 22c0 14-14 24-38 24z" fill={LEAF} />
    <circle cx="30" cy="22" r="8.5" fill="#fff" />
    <circle cx="70" cy="22" r="8.5" fill="#fff" />
    <Eye x={31} y={22.5} mood={mood} />
    <Eye x={69} y={22.5} mood={mood} />
    <path d="M45 37h.1M55 37h.1" {...line} strokeWidth="3" />
    {glad(mood) ? (
      <path d="M28 44q22 9 44 0-4 17-22 17T28 44z" fill="#a62a5c" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
    ) : (
      <path d="M26 45q24 14 48 0" {...line} strokeWidth="3" />
    )}
    <ellipse cx="20" cy="46" rx="5.5" ry="4" fill={BLUSH} />
    <ellipse cx="80" cy="46" rx="5.5" ry="4" fill={BLUSH} />
    <path d="M20 93c4-6 10-6 13 0M67 93c4-6 10-6 13 0" fill={LEAF_DARK} />
  </>
)

const Duck = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M84 66c12-4 14 4 8 12-6 9-20 16-42 16S14 84 14 72c0-10 10-16 20-17h34c8 0 12 5 16 11z" fill="#ffd968" />
    <path d="M40 70c10-6 26-4 32 6-6 12-26 12-32-6z" fill="#f4bd3a" />
    <path d="M42 12c-3-8 4-11 6-5 2-7 10-4 6 4z" fill="#f4bd3a" />
    <circle cx="46" cy="36" r="27" fill="#ffe28a" />
    <Eye x={35} y={31} mood={mood} />
    <Eye x={57} y={31} mood={mood} />
    <ellipse cx="26" cy="42" rx="5" ry="3.8" fill={BLUSH} />
    <ellipse cx="66" cy="42" rx="5" ry="3.8" fill={BLUSH} />
    {glad(mood) ? (
      <path d="M33 41q13-9 26 0-3 14-13 14T33 41z" fill="#ff8a3c" stroke="#c9551a" strokeWidth="2" strokeLinejoin="round" />
    ) : (
      <path d="M32 43c4-7 24-7 28 0-4 8-24 8-28 0z" fill="#ff8a3c" />
    )}
    {!glad(mood) && <path d="M34 43.5q12 3 24 0" fill="none" stroke="#c9551a" strokeWidth="2" strokeLinecap="round" />}
  </>
)

const Snail = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M10 92c-4-6 2-11 9-11h50c5 0 8-3 8-9V52c0-10 18-10 18 2 0 24-8 38-26 38z" fill="#ffe0b8" />
    <path d="M78 48 72 26M90 47l5-21" stroke="#ffe0b8" strokeWidth="6" strokeLinecap="round" />
    <circle cx="71" cy="23" r="9" fill="#fff" />
    <circle cx="95" cy="23" r="9" fill="#fff" />
    <Eye x={71} y={23} mood={mood} r={4.2} />
    <Eye x={95} y={23} mood={mood} r={4.2} />
    <circle cx="42" cy="54" r="34" fill={PINK} />
    <path d="M42 54c0-5 8-5 8 1 0 9-17 9-17-2 0-15 27-16 27 2 0 20-38 21-38-1" fill="none" stroke={DEEP_PINK} strokeWidth="6" strokeLinecap="round" />
    <ellipse cx="78" cy="63" rx="4" ry="3" fill={BLUSH} />
    <Smile x={87} y={61} w={5} mood={mood} />
  </>
)

const Fish = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M18 52C2 34-2 30 2 26c8-4 22 6 26 14zM18 60C2 76-2 82 4 86c8 3 20-8 24-16z" fill="#ff8d5c" />
    <path d="M42 28c6-16 24-18 32-10-2 8-8 12-12 14zM46 86c4 12 18 14 26 6-2-7-8-9-14-10z" fill="#ff8d5c" />
    <ellipse cx="56" cy="57" rx="40" ry="33" fill="#ffb27a" />
    <path d="M40 27.5c-9 18-9 41 0 59M27 34c-6 14-6 32 0 46" fill="none" stroke="#fff3e2" strokeWidth="6" strokeLinecap="round" />
    <path d="M34 60c-8 2-12 10-8 18 8-1 14-6 16-14z" fill="#ff8d5c" />
    <circle cx="58" cy="48" r="9.5" fill="#fff" />
    <circle cx="82" cy="48" r="9.5" fill="#fff" />
    <Eye x={60} y={48.5} mood={mood} />
    <Eye x={82} y={48.5} mood={mood} />
    <ellipse cx="52" cy="65" rx="5" ry="3.8" fill={DEEP_PINK} opacity=".5" />
    <Smile x={71} y={65} w={7} mood={mood} />
  </>
)

const Turtle = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M14 90c-4-8 4-14 14-14h44c10 0 18 6 14 14-6 6-14 4-18-2H32c-4 6-12 8-18 2z" fill="#4fb3a0" />
    <path d="M8 78C8 52 26 38 50 38s42 14 42 40c0 6-84 6-84 0z" fill="#2b8a76" />
    <path d="M38 46h24l7 15-7 16H38l-7-16zM31 61H10M69 61h21M38 46l-7-7M62 46l7-7" fill="none" stroke="#7fd0bb" strokeWidth="4" strokeLinejoin="round" />
    <circle cx="50" cy="34" r="25" fill="#6fcab6" />
    <path d="M32 16c6-12 30-12 36 0-8-3-28-3-36 0z" fill={DEEP_PINK} />
    <circle cx="50" cy="6" r="5" fill={PINK} />
    <Eye x={40} y={32} mood={mood} />
    <Eye x={60} y={32} mood={mood} />
    <ellipse cx="32" cy="41" rx="4.5" ry="3.4" fill={BLUSH} />
    <ellipse cx="68" cy="41" rx="4.5" ry="3.4" fill={BLUSH} />
    <Smile y={42} mood={mood} />
  </>
)

/** A little tin submarine with a periscope. */
export function Robot({ mood, level }: { mood: Mood; level?: Level }) {
  return (
    <>
      <path d="M62 34V12q0-5 6-5h10" fill="none" stroke="#5d7f86" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="82" cy="7" r="7" fill={DEEP_PINK} />
      <path d="M36 38q0-12 14-12h12q12 0 12 12z" fill="#8fb0b5" />
      <path d="M8 46-6 36v44l14-10z" fill={DEEP_PINK} />
      <rect x="4" y="34" width="92" height="56" rx="28" fill="#c3d9db" />
      <path d="M6 70q44 14 88 0-6 20-26 20H32Q12 90 6 70z" fill="#8fb0b5" />
      <circle cx="58" cy="58" r="22" fill="#5d7f86" />
      <circle cx="58" cy="58" r="17" fill="#d8fff2" />
      {level === 'hard' ? (
        <>
          <path d="M46 48l9 4M70 48l-9 4" {...line} strokeWidth="3.5" />
          <ellipse cx="52" cy="57" rx="3" ry="3.5" fill={INK} />
          <ellipse cx="64" cy="57" rx="3" ry="3.5" fill={INK} />
        </>
      ) : (
        <>
          <Eye x={51} y={55} mood={level === 'easy' ? 'win' : mood} r={3.8} />
          <Eye x={65} y={55} mood={level === 'easy' ? 'win' : mood} r={3.8} />
        </>
      )}
      <Smile x={58} y={level === 'hard' ? 66 : 64} w={level === 'hard' ? 4 : 5} mood={level === 'easy' ? 'win' : mood} />
      <path d="M18 50h.1M18 62h.1M88 50h.1M88 62h.1" stroke="#5d7f86" strokeWidth="5" strokeLinecap="round" />
    </>
  )
}

const HEROES = [Frog, Duck, Snail, Fish, Turtle]

export function Hero({ hero, mood, className = '' }: { hero: HeroId; mood: Mood; className?: string }) {
  const Art = hero === 'bot' ? Robot : HEROES[hero]!
  return (
    <svg viewBox="-6 -2 112 100" className={`p-hero p-${mood} ${className}`} aria-hidden>
      <Art mood={mood} />
    </svg>
  )
}

/** X is a dragonfly from above, O is a lotus from above. */
export const Piece = ({ mark }: { mark: Mark }) => (
  <svg viewBox="0 0 100 100" className={`p-piece p-piece-${mark}`} aria-hidden>
    {mark === 'X' ? (
      <>
        {[45, 135, 225, 315].map((a) => (
          <g key={a} transform={`rotate(${a} 50 50)`}>
            <path d="M50 50C36 34 37 4 50 2c13 2 14 32 0 48z" fill="#fff7ec" />
            <path d="M50 44V14M50 30l-5-6M50 30l5-6" fill="none" stroke="#8fcdbf" strokeWidth="2.2" strokeLinecap="round" />
          </g>
        ))}
        <path d="M50 38v42" stroke={INK} strokeWidth="10" strokeLinecap="round" />
        <path d="M46 60h8M46 69h8" stroke="#8fcdbf" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="50" cy="32" r="8.5" fill={INK} />
        <circle cx="44.5" cy="28.5" r="4" fill={PINK} />
        <circle cx="55.5" cy="28.5" r="4" fill={PINK} />
      </>
    ) : (
      <>
        {Array.from({ length: 10 }, (_, i) => (
          <path key={i} d="M50 27C37 20 41 6 50 1c9 5 13 19 0 26z" fill={i % 2 ? '#ff8fbd' : '#ffb3d2'} transform={`rotate(${i * 36} 50 50)`} />
        ))}
        <circle cx="50" cy="50" r="25" fill="none" stroke="#ffd8e8" strokeWidth="8" />
      </>
    )}
  </svg>
)

/** A lily pad with its notch turned by `turn` degrees. */
export const Pad = ({ turn = 0, fill = '#1d8a68', vein = '#3aa883' }: { turn?: number; fill?: string; vein?: string }) => (
  <svg viewBox="0 0 100 100" className="p-pad" aria-hidden>
    <g transform={`rotate(${turn} 50 50)`}>
      <path d="M50 50 62 3.5C83 9 98 28 97 51c-1 26-22 46-47 46S3 76 3 50 23 2 49 3z" fill={fill} />
      <path d="M50 50 22 22M50 50 12 58M50 50 34 86M50 50l20 34M50 50l39 8" stroke={vein} strokeWidth="2.6" strokeLinecap="round" />
    </g>
  </svg>
)

export const Bud = ({ open = false }: { open?: boolean }) => (
  <svg viewBox="0 0 60 60" className="p-bud" aria-hidden>
    {open ? (
      <>
        <path d="M30 50C10 50 2 38 2 28c12 0 20 6 28 22 8-16 16-22 28-22 0 10-8 22-28 22z" fill="#ff8fbd" />
        <path d="M30 50C16 46 10 30 14 16c10 4 15 14 16 34 1-20 6-30 16-34 4 14-2 30-16 34z" fill="#ffb3d2" />
        <path d="M30 50C20 38 21 18 30 8c9 10 10 30 0 42z" fill="#ffd8e8" />
      </>
    ) : (
      <>
        <path d="M30 52C14 48 14 26 30 8c16 18 16 40 0 44z" fill="#ff8fbd" />
        <path d="M30 52c-7-8-7-30 0-44 7 14 7 36 0 44z" fill="#ffb3d2" />
        <path d="M30 54c-10 0-15-8-15-16 8 2 12 6 15 12 3-6 7-10 15-12 0 8-5 16-15 16z" fill="#2b8a5f" />
      </>
    )}
  </svg>
)

/** Shelf pictures of the next games. */
export const NextGame = ({ game }: { game: GameId }) => (
  <svg viewBox="0 0 100 60" className="p-next" aria-hidden>
    {game === 'pairs' ? (
      [25, 75].map((x) => (
        <g key={x} transform={`translate(${x} 30)`}>
          {[0, 72, 144, 216, 288].map((a) => (
            <ellipse key={a} cy="-14" rx="9.5" ry="12" fill="#ff8fbd" transform={`rotate(${a})`} />
          ))}
          <circle r="8" fill="#ffe28a" />
        </g>
      ))
    ) : (
      <>
        <path d="M52 34V2l30 30zM47 34V8L22 34z" fill="#fff" />
        <path d="M6 38h88L80 58H20z" fill={DEEP_PINK} />
        <path d="M6 38h88l-4 6H10z" fill="#ffb3d2" />
      </>
    )}
  </svg>
)

export const Reeds = ({ className = '' }: { className?: string }) => (
  <svg viewBox="0 0 90 160" className={`p-reeds ${className}`} aria-hidden>
    <path d="M20 160Q16 90 22 30M44 160Q46 80 40 12M66 160q2-60 0-96" fill="none" stroke="#2f8c66" strokeWidth="5" strokeLinecap="round" />
    <path d="M30 160Q28 100 2 74q20 52 18 86zM54 160q0-70 32-104-14 54-20 104z" fill="#4aa87d" />
    <rect x="15" y="8" width="13" height="38" rx="6.5" fill="#9c4a6a" />
    <rect x="33" y="-8" width="13" height="42" rx="6.5" fill="#9c4a6a" />
    <rect x="60" y="44" width="12" height="32" rx="6" fill="#9c4a6a" />
  </svg>
)

export const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <rect width="100" height="100" fill="#a9e3d6" />
    <path d="M0 78q25-10 50 0t50 0v22H0z" fill="#7fd0c0" />
    <g transform="translate(4 18) scale(.92)">
      <path d="M50 88 90 78C96 60 78 50 50 50S4 60 8 80c3 14 20 18 42 18 18 0 32-4 38-12z" fill="#1d8a68" />
    </g>
    <g transform="translate(17 4) scale(.66)">
      <Frog mood="turn" />
    </g>
    <g transform="translate(60 56) scale(.62)">
      <path d="M30 50C10 50 2 38 2 28c12 0 20 6 28 22 8-16 16-22 28-22 0 10-8 22-28 22z" fill={DEEP_PINK} />
      <path d="M30 50C16 46 10 30 14 16c10 4 15 14 16 34 1-20 6-30 16-34 4 14-2 30-16 34z" fill={PINK} />
      <path d="M30 50C20 38 21 18 30 8c9 10 10 30 0 42z" fill="#ffd8e8" />
    </g>
  </svg>
)
