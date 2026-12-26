import { useCallback, useRef, useState } from 'react'
import { DIRECTIONS } from '../directions'
import { TurnPhone } from '../shell/TurnPhone'
import { playSound, type SoundName } from '../shell/sound'
import type { DirectionId } from '../shell/types'
import { useApp } from '../shell/useApp'
import { T } from '../texts'
import '../shell/kit.css'
import '../shell/sprite.css'
import './preview.css'

const SOUND_KEY = 'sound'

const fromAddress = () => {
  const n = Number(location.hash.slice(1))
  return DIRECTIONS[n - 1] ?? DIRECTIONS[0]!
}

/** The app in one of the bakeries, and below it the bar that switches them. */
export function Preview() {
  const [direction, setDirection] = useState(fromAddress)
  const [icons, setIcons] = useState(false)
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off')

  const now = useRef({ direction, soundOn })
  now.current = { direction, soundOn }
  const play = useCallback((name: SoundName) => {
    if (now.current.soundOn) playSound(now.current.direction.sounds[name])
  }, [])

  const state = useApp(play, direction)
  const toggle = () => {
    localStorage.setItem(SOUND_KEY, soundOn ? 'off' : 'on')
    setSoundOn(!soundOn)
    if (!soundOn) playSound(direction.sounds.tap)
  }

  const show = (id: DirectionId) => {
    const i = DIRECTIONS.findIndex((d) => d.id === id)
    history.replaceState(history.state, '', `#${i + 1}`)
    setDirection(DIRECTIONS[i]!)
    setIcons(false)
  }

  return (
    <div className="preview">
      <main className="stage">
        <direction.Component key={direction.id} app={{ ...state, sound: { on: soundOn, toggle } }} />
        <TurnPhone />
      </main>

      {icons && (
        <section className="preview-icons" aria-label={T.iconsTitle}>
          <h2>{T.iconsTitle}</h2>
          <div className="preview-phone">
            {DIRECTIONS.map((d) => (
              <button type="button" key={d.id} onClick={() => show(d.id)}>
                <span className="preview-icon">
                  <d.Icon />
                </span>
                <b>{T.appName}</b>
                <small>{T.directions[d.id]}</small>
              </button>
            ))}
          </div>
          <button type="button" className="preview-close" onClick={() => setIcons(false)}>
            {T.close}
          </button>
        </section>
      )}

      <nav className="preview-bar" aria-label={T.preview}>
        {DIRECTIONS.map((d) => (
          <button type="button" key={d.id} aria-pressed={d === direction && !icons} onClick={() => show(d.id)}>
            <b>{d.letter}</b>
            <span>{T.directions[d.id]}</span>
          </button>
        ))}
        <button type="button" className="preview-more" aria-pressed={icons} aria-label={T.icons} onClick={() => setIcons(!icons)}>
          <i />
          <i />
          <i />
          <i />
        </button>
      </nav>
    </div>
  )
}
