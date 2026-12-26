import { useSyncExternalStore } from 'react'
import { recall, remember } from './memory'

/** Chrome's event; the type is not in the DOM library because no other browser has it. */
interface InstallQuestion extends Event {
  prompt: () => Promise<unknown>
}
/** 'button': the browser can ask by itself. The others are iPhone and iPad, where only a person can do it. */
export type Way = 'button' | 'iphone' | 'iphone-old' | 'ipad' | 'ipad-old' | 'other-browser'

const KEY = 'install-help'
let question: InstallQuestion | undefined
let way: Way | null = null
const watchers = new Set<() => void>()

function show(next: Way | null) {
  way = next
  watchers.forEach((tell) => tell())
}

function applesWay(): Way | null {
  const { userAgent, maxTouchPoints } = navigator
  // An iPad calls itself a Mac, but no Mac has a touch screen.
  const iPad = /iPad/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
  if (!iPad && !/iPhone|iPod/.test(userAgent)) return null
  // Only Safari writes "Version/" and nothing of its own behind it.
  const safari = /Version\/(\d+)[\d.]* (?:Mobile\/\w+ )?Safari\/[\d.]+$/.exec(userAgent)
  if (!safari) return 'other-browser'
  return `${iPad ? 'ipad' : 'iphone'}${Number(safari[1]) < 26 ? '-old' : ''}` as Way
}

export function listenForInstall() {
  const installed = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
  if (installed || recall(KEY) === 'off') return
  way = applesWay()
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    question = event as InstallQuestion
    if (recall(KEY) !== 'off') show('button')
  })
  window.addEventListener('appinstalled', () => show(null))
}

/** How this phone installs the app, or null when there is nothing to help with. */
export const useInstallWay = () =>
  useSyncExternalStore(
    (tell) => {
      watchers.add(tell)
      return () => watchers.delete(tell)
    },
    () => way,
  )

/** The system asks; its question can be used only once. */
export function askToInstall() {
  question?.prompt().catch(() => {})
  show(null)
}

export function neverHelpAgain() {
  remember(KEY, 'off')
  show(null)
}
