import type { ReactNode } from 'react'
import { T } from '../texts'
import type { App } from './useApp'
import { SoundIcon } from './icons'

export const SoundButton = ({ app, className, icon }: { app: App; className: string; icon?: ReactNode }) => (
  <button type="button" className={className} onClick={app.sound.toggle} aria-label={app.sound.on ? T.soundOff : T.soundOn}>
    {icon ?? <SoundIcon on={app.sound.on} />}
  </button>
)
