import type { ReactNode } from 'react'
import type { Level } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import type { GameId } from '../../games'
import type { HeroId, Mood } from '../../shell/types'

const INK = '#2b1a3a'
const RED = '#e2322f'
const SKY = '#1a86cf'
const YELLOW = '#ffd43b'
const PINK = '#ff9ec6'

/** Everything here is cut with scissors: straight cuts, a white sticker edge around. */
const Sticker = ({ box, className = '', children }: { box: string; className?: string; children: ReactNode }) => (
  <svg viewBox={box} className={`s-sticker ${className}`} aria-hidden>
    <g className="s-edge">{children}</g>
    <g>{children}</g>
  </svg>
)

/** Googly eyes: the pupils roll when the hero is glad. */
function Eyes({ mood, lid, at, r = 11 }: { mood: Mood; lid: string; at: readonly [number, number][]; r?: number }) {
  return at.map(([x, y], i) => (
    <g key={i} transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#fff" stroke="#c9c3d1" strokeWidth="1.5" />
      <g className="s-pupil">
        <circle cx={mood === 'turn' ? 0 : 1} cy={mood === 'win' || mood === 'draw' ? -r * 0.35 : r * 0.32} r={r * 0.55} fill="#1d1226" />
      </g>
      {mood === 'wait' && (
        <>
          <circle r={r + 0.5} fill={lid} />
          <path d={`M${-r * 0.8} 0Q0 ${r * 0.95} ${r * 0.8} 0`} fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
    </g>
  ))
}

const Mouth = ({ mood, x = 50, y, w = 9 }: { mood: Mood; x?: number; y: number; w?: number }) =>
  mood === 'win' || mood === 'draw' ? (
    <path d={`M${x - w - 2} ${y - 2}L${x + w + 2} ${y - 3} ${x + w - 3} ${y + 10} ${x - w + 4} ${y + 11}z`} fill="#8e1535" />
  ) : (
    <path d={`M${x - w} ${y}l${w} 4.5 ${w}-5`} fill="none" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" />
  )

const Dino = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M18 34 6 24l18-6L22 4l16 8 8-14 10 13 15-7-1 15 17-1-6 14z" fill={RED} />
    <path d="M22 98 10 74 14 44 24 20 50 10 77 19 87 44 90 73 79 98z" fill="#4fbf86" />
    <path d="M36 98 28 76 50 64 73 75 65 98z" fill={YELLOW} />
    <path d="M34 80l31-2M35 89l30-2" stroke="#e0a800" strokeWidth="3.5" />
    <path d="M10 62-3 70 4 82 16 78zM90 61l13 7-6 13-13-3z" fill="#39a56d" />
    <Eyes mood={mood} lid="#4fbf86" at={[[34, 36], [66, 35]]} r={12} />
    <Mouth mood={mood} y={56} w={12} />
  </>
)

const Fox = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M10 44 8-2 40 18zM91 43 93-3 61 17z" fill="#f07a24" />
    <path d="M16 30 15 10l15 9zM85 29 86 9l-15 9z" fill={INK} />
    <path d="M50 97 8 58 12 30 32 14 69 13 89 29 93 57z" fill="#ff8f35" />
    <path d="M50 97 8 58 30 55 48 72zM50 97 93 57 71 55 53 72z" fill="#fff8ee" />
    <path d="M42 80h17L50 92z" fill={INK} />
    <Eyes mood={mood} lid="#ff8f35" at={[[33, 42], [68, 41]]} />
    <Mouth mood={mood} y={64} w={8} />
  </>
)

const Octopus = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M18 56 2 74 6 92l12-4 2-14 6 2-2 21 14 1 3-20 6 1 1 20h13l1-20 6-1 3 20 13-2-3-20 6-2 4 13 13 2 1-18-15-17z" fill="#8f57d6" />
    <path d="M16 66 12 34 28 8 52 0 76 9 89 34 84 66z" fill="#a56bea" />
    <path d="M30 14l10-5 4 8-10 5zM60 7l10 4-4 8-9-4zM74 26l8 5-5 7-8-5z" fill={PINK} />
    <Eyes mood={mood} lid="#a56bea" at={[[34, 38], [66, 37]]} r={12.5} />
    <Mouth mood={mood} y={58} w={9} />
  </>
)

const Unicorn = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M44 14 52-14l9 27z" fill={YELLOW} />
    <path d="M47 5l10-3M45 11l13-4" stroke="#e0a800" strokeWidth="2.5" />
    <path d="M20 30 16 4 38 14zM82 29 85 3 64 14z" fill="#e9dcff" />
    <path d="M24 96 14 60 18 26 38 11 66 10 84 26 87 58 78 96 52 100z" fill="#f4ecff" />
    <path d="M30 96 26 74 50 66 75 73 71 96 51 100z" fill="#ffc9de" />
    <path d="M36 13 48 8l-4 20-13 7z" fill={PINK} />
    <path d="M22 22l15-9-6 24-13 14-9-2z" fill={SKY} />
    <path d="M18 46 6 70l4 20 9-14 3-22z" fill={RED} />
    <Eyes mood={mood} lid="#f4ecff" at={[[37, 48], [68, 47]]} />
    <path d="M42 77v6M60 76v6" stroke="#d9689b" strokeWidth="4" strokeLinecap="round" />
    <Mouth mood={mood} x={51} y={87} w={7} />
  </>
)

const Whale = ({ mood }: { mood: Mood }) => (
  <>
    <path d="M44 20 40 2 28-2l3-9 15 6 5 10 6-11 14-4 2 9-12 3-5 17z" fill="#8bd3ff" />
    <path d="M80 52 88 26 76 14l16-4 8 8 9-6 2 16-14 9-4 28z" fill="#1f86c9" />
    <path d="M6 88-2 60 8 32 32 18 62 19 84 38 92 58 88 82 70 96 24 97z" fill={SKY} />
    <path d="M6 88 1 70 40 78 89 74 88 82 70 96 24 97z" fill="#fff8ee" />
    <path d="M18 78l3 17M34 80l1 16M52 80v16M69 79l-2 16" stroke="#8bc4e8" strokeWidth="3" />
    <Eyes mood={mood} lid={SKY} at={[[25, 46], [57, 45]]} r={11.5} />
    <Mouth mood={mood} x={41} y={63} w={10} />
  </>
)

/** Made of a cardboard box, bottle tops and buttons. */
export function Robot({ mood, level }: { mood: Mood; level?: Level }) {
  const m = level === 'easy' ? 'win' : mood
  return (
    <>
      <path d="M46 14 44-6h6l2 20z" fill={INK} />
      <path d="M38-14l18-3 3 14-19 2z" fill={RED} />
      <path d="M-4 42l14-3 2 22-14 2zM104 39l-14-2-2 23 14 1z" fill={SKY} />
      <path d="M8 14 90 11 93 64 10 67z" fill="#dda566" />
      <path d="M8 14 90 11l-8 10-66 3z" fill="#c4863f" />
      <path d="M20 69l61-3 4 32-68 1z" fill="#dda566" />
      <path d="M44 20h13v11l-13 1z" fill="#fff3c4" opacity=".7" />
      <circle cx="35" cy="83" r="6" fill={RED} />
      <circle cx="51" cy="82.5" r="6" fill={YELLOW} />
      <circle cx="67" cy="82" r="6" fill={SKY} />
      <Eyes mood={m} lid="#dda566" at={[[31, 40], [70, 39]]} r={12} />
      {level === 'hard' && <path d="M17 22l27 8-2 6-27-8zM84 21l-27 8 2 6 27-8z" fill={INK} />}
      {level === 'hard' ? <path d="M36 57l30-1" stroke={INK} strokeWidth="4" strokeLinecap="round" /> : <Mouth mood={m} y={54} w={11} />}
    </>
  )
}

const HEROES = [Dino, Fox, Octopus, Unicorn, Whale]

export function Hero({ hero, mood, level }: { hero: HeroId; mood: Mood; level?: Level }) {
  const Art = hero === 'bot' ? Robot : HEROES[hero]!
  return (
    <Sticker box="-12 -24 128 130" className={`s-hero s-${mood}`}>
      {hero === 'bot' ? <Robot mood={mood} level={level} /> : <Art mood={mood} />}
    </Sticker>
  )
}

export const Piece = ({ mark }: { mark: Mark }) => (
  <Sticker box="-6 -6 112 112" className={`s-piece s-piece-${mark}`}>
    {mark === 'X' ? (
      <>
        <path d="M4 22 10 15 12 8 20 9 25 3 98 77 92 83 91 91 83 91 77 98z" fill="#b91f2c" />
        <path d="M95 21 90 14 88 7 80 9 74 3 3 78 9 84 10 91 18 90 24 97z" fill={RED} />
        <path d="M84 17l-7-6M71 31l-8-7M57 45l-8-7M43 59l-7-7M30 73l-8-7M17 86l-7-6" stroke="#fff" strokeWidth="5" />
      </>
    ) : (
      <>
        <path fillRule="evenodd" d="M36 3 66 2 91 21 99 51 90 80 65 97 35 98 9 80 1 50 10 20zM42 30 30 42 29 58 41 70 58 71 71 59 71 42 59 30z" fill={SKY} />
        <path d="M27 17l9-3 2 8-9 3zM63 12l9 3-3 9-8-4zM80 36l9 2-2 9-9-2zM79 63l8 4-4 8-8-5zM56 80l9-1 1 9-10 1zM28 78l8 3-3 8-8-4zM10 56l9-1 1 9-9 1zM12 33l8 3-3 8-8-3z" fill={YELLOW} />
      </>
    )}
  </Sticker>
)

/** Shelf pictures of the next games. */
export const NextGame = ({ game }: { game: GameId }) => (
  <svg viewBox="0 0 100 64" className="s-next" aria-hidden>
    {game === 'pairs' ? (
      <>
        <path d="M8 10 44 4l8 52-37 5zM58 5l36 5-6 52-37-5z" fill="#fff" />
        <path d="M30 18l4 9 9 1-6 7 2 10-9-4-8 6 1-10-8-6 10-3zM73 19l4 9 9 2-7 6 2 10-9-5-9 5 2-10-7-7 10-1z" fill={RED} />
      </>
    ) : (
      <>
        <path d="M49 4 52 36 20 37z" fill={YELLOW} />
        <path d="M54 9 82 36H56z" fill={RED} />
        <path d="M4 40 96 38 80 60 22 62z" fill={SKY} />
        <path d="M34 50h.1M50 49.5h.1M66 49h.1" stroke="#fff" strokeWidth="7" strokeLinecap="round" />
      </>
    )}
  </svg>
)

export const Star = () => (
  <svg viewBox="-2 -2 104 102" className="s-star" aria-hidden>
    <path d="M52 3 64 34 97 37 72 58 81 92 51 74 22 93 29 59 3 38 37 34z" fill={YELLOW} stroke="#fff" strokeWidth="8" strokeLinejoin="round" paintOrder="stroke" />
  </svg>
)

/** The big arrow on a pin that turns to the player whose move it is. */
export const Arrow = () => (
  <svg viewBox="0 0 100 60" className="s-arrow" aria-hidden>
    <path d="M4 20 58 17 57 3 97 30 59 58V43L5 41 14 30z" fill={RED} stroke="#fff" strokeWidth="7" strokeLinejoin="round" paintOrder="stroke" />
    <circle cx="42" cy="30" r="7" fill={YELLOW} />
    <circle cx="40" cy="28" r="2.5" fill="#fff" />
  </svg>
)

/** Two lines down, two across, drawn with a marker. */
export const MarkerGrid = () => (
  <svg viewBox="0 0 300 300" className="s-grid" aria-hidden>
    <path d="M100 8C98 90 104 200 99 293M201 6c3 90-4 190 1 288M7 101c90-4 190 3 287-2M6 200c100 4 190-3 288 1" fill="none" stroke={INK} strokeWidth="7" strokeLinecap="round" />
  </svg>
)

/** A pencil ring around the chosen one. */
export const Ring = () => (
  <svg viewBox="0 0 100 100" className="s-ring" aria-hidden>
    <path d="M62 5C30-2 3 20 4 52c1 30 24 46 50 44 27-2 45-22 42-50C93 20 72 4 44 8" fill="none" stroke={RED} strokeWidth="4.5" strokeLinecap="round" pathLength="1" />
  </svg>
)

export const Rosette = () => (
  <svg viewBox="0 0 200 230" className="s-rosette" aria-hidden>
    <path d="M62 130 34 222 62 206 78 228 100 150zM138 130l28 92-28-16-16 22-22-78z" fill={RED} />
    <path d="M62 130 46 214 62 206 84 140zM138 130l16 84-16-8-22-66z" fill="#b91f2c" />
    <path
      d={`M${Array.from({ length: 40 }, (_, i) => {
        const a = (i / 40) * Math.PI * 2
        const r = i % 2 ? 84 : 98
        return `${(100 + r * Math.sin(a)).toFixed(1)} ${(96 - r * Math.cos(a)).toFixed(1)}`
      }).join('L')}z`}
      fill={PINK}
      stroke="#fff"
      strokeWidth="5"
      strokeLinejoin="round"
    />
    <circle cx="100" cy="96" r="70" fill="#fffaf0" />
  </svg>
)

export const Icon = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <rect width="100" height="100" fill={YELLOW} />
    <path d="M0 62 30 55 62 60 100 50v50H0z" fill={PINK} />
    <g strokeLinejoin="round" transform="rotate(-6 50 50) translate(15 13) scale(.72)">
      {[true, false].map((edge) => (
        <g key={String(edge)} {...(edge ? { stroke: '#fff', strokeWidth: 15 } : {})}>
          <path d="M4 22 10 15 12 8 20 9 25 3 98 77 92 83 91 91 83 91 77 98z" fill="#b91f2c" />
          <path d="M95 21 90 14 88 7 80 9 74 3 3 78 9 84 10 91 18 90 24 97z" fill={RED} />
        </g>
      ))}
      <circle cx="35" cy="36" r="15" fill="#fff" />
      <circle cx="67" cy="35" r="15" fill="#fff" />
      <circle cx="37" cy="40" r="8" fill="#1d1226" />
      <circle cx="65" cy="39" r="8" fill="#1d1226" />
    </g>
  </svg>
)
