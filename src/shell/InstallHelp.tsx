import { type ReactNode, useEffect } from 'react'
import { T } from '../texts'
import { DotsIcon, DownIcon, InstallIcon, PlusSquareIcon, ShareIcon } from './icons'
import { type Way, askToInstall, neverHelpAgain, useInstallWay } from './install'
import type { App } from './useApp'

const PICTURES: Record<keyof typeof T.install.steps, ReactNode> = {
  dots: <DotsIcon />,
  share: <ShareIcon />,
  shareBelow: <ShareIcon />,
  shareAbove: <ShareIcon />,
  shareSomewhere: <ShareIcon />,
  more: <DownIcon />,
  scroll: <PlusSquareIcon />,
  home: <PlusSquareIcon />,
  homeOrMore: <PlusSquareIcon />,
  add: <b>{T.install.add}</b>,
}

const STEPS: Record<Exclude<Way, 'button'>, (keyof typeof PICTURES)[]> = {
  iphone: ['dots', 'share', 'more', 'home', 'add'],
  'iphone-old': ['shareBelow', 'scroll', 'add'],
  ipad: ['shareAbove', 'more', 'home', 'add'],
  'ipad-old': ['shareAbove', 'scroll', 'add'],
  'other-browser': ['shareSomewhere', 'homeOrMore', 'add'],
}

export function InstallButton({ app, className }: { app: App; className: string }) {
  const way = useInstallWay()
  if (!way || app.screen !== 'home') return null
  return (
    <button type="button" className={className} onClick={app.openHelp} aria-label={T.install.title}>
      <InstallIcon />
    </button>
  )
}

/** Explains how the game gets its own icon on the phone. */
export function InstallHelp({ app }: { app: App }) {
  const way = useInstallWay()
  const open = app.card === 'install'
  // Installed from the menu of the browser while the card was open.
  const stale = open && !way
  useEffect(() => {
    if (stale) app.closeCard()
  }, [stale])
  if (!way || !open) return null
  return (
    <div className="o-leave o-install" role="dialog" aria-modal aria-label={T.install.title} onKeyDown={(e) => e.key === 'Escape' && app.closeCard()}>
      <div className="o-leave-card">
        <p>{T.install.title}</p>
        {way === 'button' ? (
          <img src="/icons/icon-192.png" alt="" />
        ) : (
          <ol>
            {STEPS[way].map((step) => (
              <li key={step}>
                <i aria-hidden data-word={step === 'add' || undefined}>
                  {PICTURES[step]}
                </i>
                <span>{T.install.steps[step]}</span>
              </li>
            ))}
          </ol>
        )}
        {way === 'other-browser' && <small>{T.install.openSafari}</small>}
        <button
          type="button"
          className="o-leave-stay"
          autoFocus
          onClick={() => {
            app.closeCard()
            if (way === 'button') askToInstall()
          }}
        >
          {way === 'button' ? T.install.install : T.install.understood}
        </button>
        <button
          type="button"
          className="o-leave-go"
          onClick={() => {
            app.closeCard()
            neverHelpAgain()
          }}
        >
          {T.install.never}
        </button>
      </div>
    </div>
  )
}
