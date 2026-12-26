import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { loadGamesSoon } from './games'
import { listenForInstall } from './shell/install'
import { keepSoundAlive } from './shell/sound'
import { keepUpToDate } from './shell/updates'

// Without a touch listener Safari does not show the pressed state of buttons.
document.addEventListener('touchstart', () => {}, { passive: true })
// No menu of the browser under a finger that stays too long. A mouse keeps its right button.
document.addEventListener('contextmenu', (event) => (event as PointerEvent).pointerType !== 'mouse' && event.preventDefault())

listenForInstall()
keepSoundAlive()
// The name of this file changes with every version, also when only a game has changed.
keepUpToDate(import.meta.url)
loadGamesSoon()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
