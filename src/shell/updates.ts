const CHECK_EVERY_MS = 60 * 60 * 1000

let busy = false
/** A game or anything else is on the screen that must not be interrupted. */
export const setBusy = (value: boolean) => void (busy = value)

/** Registers the service worker and brings a new version into an app that is never closed. `script` tells the versions apart. */
export function keepUpToDate(script: string) {
  // Undefined over plain http, and in the private mode of some browsers.
  const workers = navigator.serviceWorker as ServiceWorkerContainer | undefined
  if (!workers) return
  if (import.meta.env.DEV) {
    // One left behind by a build on the same port would hide the code that is being worked on.
    void workers.getRegistrations().then((all) => all.forEach((r) => r.unregister()))
    return
  }

  const check = async () => {
    try {
      const registration = await workers.register('/sw.js', { updateViaCache: 'none' })
      await registration.update()
    } catch {
      // No connection or no storage. The next check tries again.
    }
  }

  let controlled = !!workers.controller
  let outdated = false
  workers.addEventListener('controllerchange', () => {
    outdated = controlled
    controlled = true
  })

  document.addEventListener('visibilitychange', () => {
    // Leaving the app or coming back to it is as good as a start, as long as nobody is playing.
    if (outdated && !busy) location.reload()
    else if (!document.hidden) void check()
  })
  window.addEventListener('online', check)
  setInterval(check, CHECK_EVERY_MS)

  const start = () => {
    workers.controller?.postMessage(script)
    void check()
  }
  if (document.readyState === 'complete') start()
  else window.addEventListener('load', start)
}
