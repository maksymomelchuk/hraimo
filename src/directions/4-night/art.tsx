import type { Level } from '../../engine/bot'
import type { Mark } from '../../engine/ticTacToe'
import type { GameId } from '../../games'
import type { HeroId, Mood } from '../../shell/types'
import { PixelIcon, Pixels, mirror } from './pixels'

/*
 * Pictures are left halves of 16×16. Besides colours they use:
 * a b / c d – the eye (outer/inner, upper/lower), m – mouth, M – mouth open when glad.
 */
interface Sprite {
  body: string
  eye?: string
  rows: readonly string[]
}

const DRAGON: Sprite = {
  body: 'L',
  rows: [
    '...P...H',
    '...PP..H',
    '...LLLLL',
    '..LLLLLL',
    '..LLabLL',
    '..LLcdLL',
    '..LLLLLL',
    '..PPLLGL',
    '...LLmmm',
    'V...LLMM',
    'VV.LLLLL',
    'VVVLLYYY',
    'VV.LLYYY',
    'V..LLYYY',
    '...LLLYY',
    '...GGG..',
  ],
}

const GHOST: Sprite = {
  body: 'W',
  rows: [
    '......WW',
    '....WWWW',
    '...WWWWW',
    '..WWWWWW',
    '..WWWWWW',
    '..WWabWW',
    '..WWcdWW',
    '..PPWWWW',
    'W.WWWWmm',
    'WWWWWWMM',
    '.WWWWWWW',
    '..WWWWWW',
    '..WWWWWW',
    '..SWWWWS',
    '..SSSWSS',
    '..S..SS.',
  ],
}

const CAT: Sprite = {
  body: 'O',
  rows: [
    '..O.....',
    '..OO....',
    '..OPO...',
    '..OOOOOO',
    '..OOOBOB',
    '..OOOOOO',
    '..OOabOO',
    '..OOcdOO',
    'W.OOOOOH',
    '..PPOOmO',
    'W..OOOMM',
    '....OOOO',
    '...OOOWW',
    '...OOWWW',
    '...OOWWW',
    '...WW.OO',
  ],
}

const OWL: Sprite = {
  body: 'Y',
  rows: [
    '..V.....',
    '..VV..VV',
    '..VVVVVV',
    '..VYYYVV',
    '.VYYYYYV',
    '.VYYabYV',
    '.VYYcdYO',
    '.VVYYYVO',
    '..VVVVVV',
    '.DVVSSSS',
    '.DDVSVSV',
    '.DDVSSSS',
    '.DDVSVSV',
    '..DVSSSS',
    '...VVVVV',
    '....OO..',
  ],
}

const BAT: Sprite = {
  body: 'H',
  rows: [
    '........',
    '...H....',
    '...HH...',
    '...HHHHH',
    'H..HHHHH',
    'HH.HabHH',
    'HHHHcdHH',
    'HHHHHHHH',
    'HRHHPHmm',
    'R.RHHHWM',
    '...HHHHH',
    '....HPPP',
    '....HPPP',
    '.....HHH',
    '.....R..',
    '........',
  ],
}

const ROBOT: Sprite = {
  body: 'K',
  eye: 'L',
  rows: [
    '.......H',
    '.......S',
    '...SSSSS',
    '..SSSSSS',
    '..SKKKKK',
    '..SKabKK',
    'V.SKcdKK',
    'V.SKKKKK',
    'V.SKKKLL',
    '..SSSSSS',
    '....VVVV',
    '..SSSSSS',
    '.SSSHSYS',
    '.S.SSSSS',
    '...SSSSS',
    '...VVV..',
  ],
}

const EYES: Record<Mood | 'angry', string> = { turn: 'abcd', wait: 'cd', win: 'ab', draw: 'ab', lost: 'abcd', angry: 'acd' }

function draw({ body, eye = 'K', rows }: Sprite, mood: Mood | 'angry') {
  const glad = mood === 'win' || mood === 'draw'
  return mirror(rows.map((row) => row.replace(/[abcdmM]/g, (c) => (c === 'm' ? 'K' : c === 'M' ? (glad ? 'R' : body) : EYES[mood].includes(c) ? eye : body))))
}

const HEROES = [DRAGON, GHOST, CAT, OWL, BAT]

export const Hero = ({ hero, mood }: { hero: HeroId; mood: Mood }) => (
  <Pixels rows={draw(hero === 'bot' ? ROBOT : HEROES[hero]!, mood)} className={`n-hero n-${mood}`} edge />
)

const ROBOT_FACE = { easy: 'win', medium: 'turn', hard: 'angry' } as const
export const Robot = ({ level }: { level: Level }) => <Pixels rows={draw(ROBOT, ROBOT_FACE[level])} className="n-hero" edge />

const X = ['LL......LL', 'LLL....LLL', '.LLL..LLL.', '..LLLLLL..', '...LLLL...', '...LLLL...', '..LLLLLL..', '.GGL..LGG.', 'GGG....GGG', 'GG......GG']
const O = ['..PPPPPP..', '.PWWPPPPP.', 'PWWP..PPPP', 'PWP....PPP', 'PP......PP', 'PP......PP', 'PPP....PPP', 'HPPP..PPPH', '.HHPPPPHH.', '..HHHHHH..']
export const Piece = ({ mark }: { mark: Mark }) => <Pixels rows={mark === 'X' ? X : O} className={`n-piece n-piece-${mark}`} edge />

const MOONS = ['.YYY....YYY.', 'YY.....YY...', 'Y......Y....', 'Y......Y....', 'YY.....YY...', '.YYY....YYY.']
const SHIP = ['.....S........', '.....SHH......', '.....SHHH.....', '.....S........', '...VVVVVVV....', '...VYVYVYV....', 'SSSSSSSSSSSSSS', '.SSDSSDSSDSSS.', '..SSSSSSSSSS..']
export const NextGame = ({ game }: { game: GameId }) => <Pixels rows={game === 'pairs' ? MOONS : SHIP} className="n-next" />

export const Stars = () => (
  <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className="n-stars" aria-hidden>
    <path d="M58 72h.8v.8h-.8zM60 58h.8v.8h-.8zM66 76h.8v.8h-.8zM25 24h.8v.8h-.8zM81 79h.8v.8h-.8zM24 13h.8v.8h-.8zM58 39h.8v.8h-.8zM69 89h.8v.8h-.8zM82 6h.8v.8h-.8zM77 51h.8v.8h-.8zM58 84h.8v.8h-.8zM95 79h.8v.8h-.8zM84 21h.8v.8h-.8zM68 9h.8v.8h-.8zM8 5h.8v.8h-.8zM26 67h.8v.8h-.8zM30 82h.8v.8h-.8zM38 64h.8v.8h-.8zM1 85h.8v.8h-.8zM11 59h.8v.8h-.8zM84 36h.8v.8h-.8zM11 91h.8v.8h-.8zM33 41h.8v.8h-.8zM98 30h.8v.8h-.8zM66 37h.8v.8h-.8zM73 14h.8v.8h-.8zM52 14h.8v.8h-.8zM38 50h.8v.8h-.8zM88 1h.8v.8h-.8zM49 91h.8v.8h-.8z" fill="#8f7ad6" />
    <path d="M51 54h.8v.8h-.8zM10 73h.8v.8h-.8zM44 12h.8v.8h-.8zM2 53h.8v.8h-.8zM98 16h.8v.8h-.8zM18 32h.8v.8h-.8zM91 13h.8v.8h-.8zM23 88h.8v.8h-.8zM72 25h.8v.8h-.8zM17 54h.8v.8h-.8zM54 28h.8v.8h-.8zM1 35h.8v.8h-.8zM76 39h.8v.8h-.8zM3 27h.8v.8h-.8zM24 51h.8v.8h-.8zM6 19h.8v.8h-.8z" fill="#ffc6e1" className="n-twinkle" />
  </svg>
)

/** The font's zero has a dot inside and reads as 8, so the score has its own digits. */
const DIGITS = ['###|#.#|#.#|#.#|###', '.#.|##.|.#.|.#.|###', '###|..#|###|#..|###', '###|..#|.##|..#|###', '#.#|#.#|###|..#|..#', '###|#..|###|..#|###', '###|#..|###|#.#|###', '###|..#|..#|.#.|.#.', '###|#.#|###|#.#|###', '###|#.#|###|..#|###']
export const Score = ({ value }: { value: number }) => {
  const digits = [...String(value)].map((d) => DIGITS[Number(d)]!.split('|'))
  return (
    <span className="n-digits" role="img" aria-label={String(value)}>
      <PixelIcon rows={[0, 1, 2, 3, 4].map((y) => digits.map((d) => d[y]).join('.'))} />
    </span>
  )
}

const ICONS = {
  home: ['....##....', '...####...', '..######..', '.########.', '##########', '.########.', '.###..###.', '.###..###.', '.###..###.'],
  back: ['....##', '...###', '..###.', '.###..', '###...', '.###..', '..###.', '...###', '....##'],
  next: ['##....', '###...', '.###..', '..###.', '...###', '..###.', '.###..', '###...', '##....'],
  play: ['##......', '####....', '######..', '########', '########', '######..', '####....', '##......'],
  again: ['...####.##', '..########', '.##...####', '##...#####', '##........', '##......##', '.##....##.', '..######..', '...####...'],
  loud: ['...##......', '..###...#..', '#####.#..#.', '#####..#.#.', '#####..#.#.', '#####.#..#.', '..###...#..', '...##......'],
  mute: ['...##......', '..###......', '#####.#...#', '#####..#.#.', '#####...#..', '#####..#.#.', '..###.#...#', '...##......'],
  arrow: ['..###..', '..###..', '#######', '.#####.', '..###..', '...#...'],
  sleep: ['####.....', '..#......', '.#...###.', '####...#.', '......#..', '.....###.'],
}
export const NightIcon = ({ name, className }: { name: keyof typeof ICONS; className?: string }) => <PixelIcon rows={ICONS[name]} className={className} />

export const Icon = () => (
  <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden>
    <rect width="24" height="24" fill="#2a1463" />
    <path d="M3 3h1v1H3zM19 2h1v1h-1zM21 7h1v1h-1zM8 2h1v1H8z" fill="#ffa3d1" />
    <path d="M11 4h2v2h2v2h2v2h2v2h2v12H3V12h2v-2h2V8h2V6h2z" fill="#7a4be0" />
    <rect x="6" y="11" width="5" height="5" fill="#c8f53c" />
    <rect x="13" y="11" width="5" height="5" fill="#ff7fbd" />
    <rect x="6" y="18" width="5" height="6" fill="#160a33" />
    <rect x="13" y="18" width="5" height="4" fill="#160a33" />
    <path d="M7 12h1v2H7zM9 12h1v2H9zM14 12h1v2h-1zM16 12h1v2h-1z" fill="#160a33" />
    <path d="M13 18h5v4h-5z" fill="#ffe066" />
    <path d="M15 18h1v4h-1z" fill="#7a4be0" />
  </svg>
)
