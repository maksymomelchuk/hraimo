import type { ReactNode } from 'react'
import { T } from '../texts'
import { HomeIcon, PlayIcon } from './icons'
import type { App } from './useApp'

/** Asks before a running game is left. Staying is the big, easy answer. */
export function LeaveDialog({ app, art }: { app: App; art: ReactNode }) {
  if (!app.leaving) return null
  return (
    <div className="o-leave" role="alertdialog" aria-modal aria-label={T.leaveQuestion} onKeyDown={(e) => e.key === 'Escape' && app.stay()}>
      <div className="o-leave-card">
        {art}
        <p>{T.leaveQuestion}</p>
        <button type="button" className="o-leave-stay" onClick={app.stay} autoFocus>
          <PlayIcon />
          {T.stay}
        </button>
        <button type="button" className="o-leave-go" onClick={app.leave}>
          <HomeIcon />
          {T.leave}
        </button>
      </div>
    </div>
  )
}
