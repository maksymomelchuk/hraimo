import { T } from '../texts'
import type { App } from './useApp'
import { SoundIcon } from './icons'

export const SoundButton = ({ app, className }: { app: App; className: string }) => (
  <button type="button" className={className} onClick={app.sound.toggle} aria-label={app.sound.on ? T.soundOff : T.soundOn}>
    <SoundIcon on={app.sound.on} />
  </button>
)
