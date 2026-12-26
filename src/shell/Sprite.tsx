import type { Level } from '../engine/bot'
import type { HeroId, Mood } from './types'

/** Pictures of one design by file name, without the folder and the ending. */
export type Pictures = Record<string, string>

export const byName = (files: Record<string, string>): Pictures =>
  Object.fromEntries(Object.entries(files).map(([path, url]) => [path.replace(/^.*\/|\.webp$/g, ''), url]))

const FACE: Record<Mood, string> = { turn: 'awake', wait: 'bored', win: 'glad', lost: 'shocked', draw: 'glad' }

/** A rendered hero. All its faces lie on top of each other, so a change of mood never flickers. */
export function RenderedHero({ pictures, names, hero, mood, level }: {
  pictures: Pictures
  names: readonly string[]
  hero: HeroId
  mood: Mood
  level?: Level
}) {
  const name = hero === 'bot' ? 'robot' : names[hero]!
  const face = level === 'hard' && FACE[mood] === 'awake' ? 'stern' : level === 'easy' && FACE[mood] === 'awake' ? 'glad' : FACE[mood]
  const faces = hero === 'bot' ? ['awake', 'glad', 'bored', 'shocked', 'stern'] : ['awake', 'glad', 'bored', 'shocked']
  return (
    <span className="sprite" data-name={name} data-face={face} aria-hidden>
      {faces.map((f) => (
        <img key={f} src={pictures[`${name}-${f}`]} alt="" data-is={f} draggable={false} />
      ))}
    </span>
  )
}
