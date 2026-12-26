import { T } from '../texts'
import './turn-phone.css'

/** A phone lying on its side is too low for big squares: ask to turn it, the game waits underneath. */
export const TurnPhone = () => (
  <div className="turn-phone">
    <svg viewBox="0 0 100 100" aria-hidden>
      <rect x="30" y="12" width="40" height="76" rx="9" />
      <path d="M46 79h8" />
    </svg>
    <p>{T.turnPhone}</p>
  </div>
)
