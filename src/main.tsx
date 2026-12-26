import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'

// Without a touch listener Safari does not show the pressed state of buttons.
document.addEventListener('touchstart', () => {}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
