import type { ComponentType } from 'react'
import type { App } from './useApp'
import type { SoundKit } from './sound'

export type DirectionId = 'rounds' | 'pond' | 'bakery' | 'night' | 'stickers'

/** Every design draws its own five heroes; the numbers keep the choice when the design is switched. */
export const HEROES = [0, 1, 2, 3, 4] as const
export type HeroId = (typeof HEROES)[number] | 'bot'

/** How a hero feels right now. */
export type Mood = 'turn' | 'wait' | 'win' | 'lost' | 'draw'

export interface Direction {
  id: DirectionId
  Component: ComponentType<{ app: App }>
  /** App icon: a full square, the phone rounds the corners. */
  Icon: ComponentType
  sounds: SoundKit
}
