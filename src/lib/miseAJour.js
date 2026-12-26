/**
 * Knowing that a new version of the app is ready — and nothing more.
 *
 * HOW A NEW VERSION ARRIVES. The service worker downloads it in the background, then the new
 * version WAITS: it takes over once the app has been fully closed. Nothing told the learner, and a
 * plain reload would not have been enough either — it is still served by the old version. This
 * module notices the waiting version so that the app can offer it (components/BandeauMiseAJour.jsx),
 * and wakes it when the learner accepts. It never reloads by itself: whoever ignores the offer gets
 * the new version after closing the app, exactly as before.
 *
 * WHY WE ALSO ASK WHEN THE APP COMES BACK TO THE FOREGROUND. Browsers look for a new version when a
 * page is opened. On a phone the app is rarely closed, only put aside: it could stay days behind.
 *
 * Without a service worker (dev server, single-file build) all of this is inert.
 */

// Going back and forth between two apps must not become one request per switch.
const DELAI_ENTRE_VERIFICATIONS = 10 * 60 * 1000

let prete = false
let surveille = false
const abonnes = new Set()

function changer(valeur) {
  if (prete === valeur) return
  prete = valeur
  abonnes.forEach((prevenir) => prevenir())
}

/** Subscribe / read pair, in the shape `useSyncExternalStore` expects. */
export function abonnerMiseAJour(prevenir) {
  abonnes.add(prevenir)
  return () => abonnes.delete(prevenir)
}
export const miseAJourPrete = () => prete

/** "Not now": silent until yet another version arrives. */
export const reporterMiseAJour = () => changer(false)

/**
 * Wakes the waiting version, then reloads once it is active: reloading earlier would bring the old
 * version back. The message is the one the generated sw.js listens to.
 */
export async function appliquerMiseAJour() {
  const recharger = () => window.location.reload()
  // Never leave the button without effect, whatever the browser does with the message.
  setTimeout(recharger, 4000)
  const enAttente = (await navigator.serviceWorker.getRegistration().catch(() => null))?.waiting
  // Nobody waiting: another tab has already woken it, or it had no old version to wait for.
  if (!enAttente) return recharger()
  enAttente.addEventListener('statechange', () => {
    if (enAttente.state === 'activated') recharger()
  })
  enAttente.postMessage({ type: 'SKIP_WAITING' })
}

/** Called once at startup (main.jsx), before the browser has had time to find a new version. */
export function surveillerMiseAJour() {
  if (surveille || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
  surveille = true
  const sw = navigator.serviceWorker

  // `ready` settles once a version is active, so whatever is installed after it is an update, never
  // the first installation. We follow the new worker itself rather than `controllerchange`: that
  // event never reaches a page opened at the very first visit, which no service worker controls yet.
  const suivre = (nouveau) =>
    nouveau?.addEventListener('statechange', () => {
      if (nouveau.state === 'installed') changer(true)
    })
  sw.ready
    .then((r) => {
      if (r.waiting) changer(true) // downloaded earlier, still waiting (another tab was open)
      suivre(r.installing) // a download may already be under way
      r.addEventListener('updatefound', () => suivre(r.installing))
    })
    .catch(() => {})

  let derniere = Date.now() // opening the page has just triggered the browser's own check
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible' || Date.now() - derniere < DELAI_ENTRE_VERIFICATIONS) return
    derniere = Date.now()
    // Offline, or no service worker: we stay on the current version, silently.
    sw.getRegistration()
      .then((r) => r?.update())
      .catch(() => {})
  })
}
