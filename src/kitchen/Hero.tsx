import { RenderedHero, byName } from '../shell/Sprite'
import type { HeroId, Level, Mark, Mood } from '../shell/types'

export const PICTURES = byName(import.meta.glob<string>('./img/*.webp', { eager: true, import: 'default' }))
const NAMES = ['ginger', 'pampushka', 'croissant', 'cookie', 'waffle']

export const Hero = ({ hero, ...rest }: { hero: HeroId | null; mood: Mood; level?: Level }) => hero !== null && <RenderedHero pictures={PICTURES} names={NAMES} hero={hero} {...rest} />

/** First and second player, for the time of choosing. */
export const PlayerBadge = ({ mark }: { mark: Mark }) => (
  <span className="o-badge" data-mark={mark}>
    {mark === 'X' ? 1 : 2}
  </span>
)
