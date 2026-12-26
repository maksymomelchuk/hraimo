import { useCallback, useEffect, useRef, useState } from 'react'
import { Kitchen } from './kitchen/Kitchen'
import { SOUNDS } from './kitchen/sounds'
import { TurnPhone } from './shell/TurnPhone'
import { playSound, type SoundName } from './shell/sound'
import { useApp } from './shell/useApp'
import './shell/base.css'
import './shell/kit.css'
import './shell/sprite.css'

const SOUND_KEY = 'sound'

/** While the window changes its size everything jumps straight to its new place instead of flying there. */
function useStillWhileResizing() {
  const stage = useRef<HTMLElement>(null)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    const onResize = () => {
      stage.current?.setAttribute('data-still', '')
      clearTimeout(timer)
      timer = setTimeout(() => stage.current?.removeAttribute('data-still'), 200)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      clearTimeout(timer)
    }
  }, [])
  return stage
}

export function App() {
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem(SOUND_KEY) !== 'off')
  const sounding = useRef(soundOn)
  sounding.current = soundOn
  const play = useCallback((name: SoundName) => {
    if (sounding.current) playSound(SOUNDS[name])
  }, [])

  const state = useApp(play)
  const toggle = () => {
    localStorage.setItem(SOUND_KEY, soundOn ? 'off' : 'on')
    setSoundOn(!soundOn)
    if (!soundOn) playSound(SOUNDS.tap)
  }

  return (
    <main className="stage" ref={useStillWhileResizing()}>
      <Kitchen app={{ ...state, sound: { on: soundOn, toggle } }} />
      <TurnPhone />
    </main>
  )
}
