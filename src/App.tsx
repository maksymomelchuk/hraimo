import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Kitchen } from './kitchen/Kitchen'
import { SOUNDS } from './kitchen/sounds'
import { keepAboveButtonRow } from './shell/buttonRow'
import { TurnPhone } from './shell/TurnPhone'
import { type SoundName, isSoundOn, playSound, setSoundOn } from './shell/sound'
import { setBusy } from './shell/updates'
import { useApp } from './shell/useApp'
import './shell/base.css'
import './shell/kit.css'
import './shell/sprite.css'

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
  const [soundOn, showSoundOn] = useState(isSoundOn)
  const play = useCallback((name: SoundName) => playSound(SOUNDS[name]), [])

  const stage = useStillWhileResizing()
  useLayoutEffect(() => keepAboveButtonRow(stage.current!), [stage])

  const state = useApp(play)
  const toggle = () => {
    setSoundOn(!soundOn)
    showSoundOn(!soundOn)
    play('tap')
  }

  useEffect(() => setBusy(state.away), [state.away])

  return (
    <main className="stage" ref={stage}>
      <Kitchen app={{ ...state, sound: { on: soundOn, toggle } }} />
      <TurnPhone />
    </main>
  )
}
