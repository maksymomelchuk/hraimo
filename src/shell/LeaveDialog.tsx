import type { ReactNode } from 'react'
import { T } from '../texts'
import { HomeIcon, PlayIcon } from './icons'
import type { App } from './useApp'

/** Asks before a running game is left. Staying is the big, easy answer. Styled by each design. */
export function LeaveDialog({ app, prefix, art, play = <PlayIcon />, home = <HomeIcon /> }: {
  app: App
  prefix: string
  art: ReactNode
  play?: ReactNode
  home?: ReactNode
}) {
  if (!app.leaving) return null
  return (
    <div className={`${prefix}-leave`} role="alertdialog" aria-modal aria-label={T.leaveQuestion} onKeyDown={(e) => e.key === 'Escape' && app.stay()}>
      <div className={`${prefix}-leave-card`}>
        {art}
        <p>{T.leaveQuestion}</p>
        <button type="button" className={`${prefix}-leave-stay`} onClick={app.stay} autoFocus>
          {play}
          {T.stay}
        </button>
        <button type="button" className={`${prefix}-leave-go`} onClick={app.leave}>
          {home}
          {T.leave}
        </button>
      </div>
    </div>
  )
}
