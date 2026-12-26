/**
 * Installing the app on the home screen: can this device do it, how, and when do we offer it?
 *
 * WHY A MODULE. The offer used to be a card that only existed when the browser sent its own
 * signal (`beforeinstallprompt`). iPhones never send it, so their owners were never told the app
 * could be installed; and on Android the card sat at the very bottom of "Today". (Reported by
 * Selim, 26 Dec 2026.)
 *
 * WHEN (decisions of 26 Dec 2026):
 *   • from the SECOND opening, as a full screen, before "Today". Not at the first one: on iPhone
 *     the installed app does not share Safari's storage, so someone without an account would find
 *     an empty app. App.jsx therefore also requires a signed-in learner;
 *   • after "Plus tard", ONE reminder, a week later. Then never again on its own: the learner said
 *     no twice. The row in "Moi" stays, for whoever changes their mind.
 *
 * This memory belongs to the DEVICE, not to the account: it is never synchronised. The app
 * installed on a phone says nothing about the same person's tablet.
 */
import { useSyncExternalStore } from 'react'
import { lireJson, ecrireJson, effacer } from './storage.js'
import { storeExiste } from './progress.js'

const KEY = 'tama-speak:installation'
const SESSION_KEY = 'tama-speak:ouverture'
/** Back in the foreground after this long: a new opening (phones rarely reload a tab). */
const ABSENCE = 30 * 60 * 1000
const RAPPEL = 7 * 24 * 60 * 60 * 1000

/* ------------------------------------------------------------------ */
/* The device                                                          */
/* ------------------------------------------------------------------ */

const UA = typeof navigator === 'undefined' ? '' : navigator.userAgent || ''
// iPadOS introduces itself as a Mac; a Mac has no touch screen.
const IOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1)
const ANDROID = /Android/.test(UA)
/**
 * The browser built into another app (a link opened inside Instagram, Facebook…). Nothing can be
 * installed from there: the page has to be opened in the real browser first. On Android these
 * views sign "; wv)"; on iPhone they lack the "Safari/" that every real browser carries.
 */
const INTEGRE =
  /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Snapchat|Line\/|musical_ly|BytedanceWebview|; wv\)/.test(UA) || (IOS && !/Safari\//.test(UA))

/** Are we already running as the installed app? */
const dansLApp = () =>
  navigator.standalone === true ||
  ['standalone', 'fullscreen', 'minimal-ui'].some((m) => window.matchMedia?.(`(display-mode: ${m})`).matches)

/* ------------------------------------------------------------------ */
/* State                                                               */
/* ------------------------------------------------------------------ */

// `visites`  openings counted so far · `vues` times the screen was offered on its own (0 to 2)
// `vuLe`     when it was last offered  · `installee` the browser told us the app is installed
const VIERGE = { visites: 0, derniere: 0, vues: 0, vuLe: 0, installee: false }

let memoire = { ...VIERGE, ...(lireJson(KEY) || {}) }
let signal = null // the browser's install event: it can be used once
let cliche // what the screens read; replaced, never mutated (useSyncExternalStore)
const abonnes = new Set()

function publier() {
  const possible = window.location.protocol !== 'file:' && !dansLApp() && !memoire.installee
  cliche = {
    /**
     * How to install here: 'direct' (one button) | 'ios' | 'android' (steps to follow) |
     * 'navigateur' (open the real browser first) | null (installed already, or not possible).
     * A computer without the signal gets null: the ways differ too much to give true steps.
     */
    mode: !possible ? null : signal ? 'direct' : INTEGRE ? 'navigateur' : IOS ? 'ios' : ANDROID ? 'android' : null,
    ouvertures: memoire.visites,
  }
  abonnes.forEach((f) => f())
}

function retenir(changement) {
  memoire = { ...memoire, ...changement }
  ecrireJson(KEY, memoire)
  publier()
}

/* ------------------------------------------------------------------ */
/* Counting openings                                                   */
/* ------------------------------------------------------------------ */

/** A reload (or the return from Google sign-in) keeps the tab's session: it is not an opening. */
function memeOnglet() {
  try {
    const deja = !!sessionStorage.getItem(SESSION_KEY)
    sessionStorage.setItem(SESSION_KEY, '1')
    return deja
  } catch {
    return false
  }
}

if (typeof window !== 'undefined') {
  const now = Date.now()
  // Learners from before this counter have opened the app already: they start at one, so the
  // offer reaches them at their next opening.
  const avant = memoire.visites || (storeExiste() ? 1 : 0)
  const nouvelle = !memeOnglet() || now - memoire.derniere > ABSENCE
  retenir({ visites: avant + (nouvelle ? 1 : 0), derniere: now })

  // Chrome sends this very early, often before React is mounted: this module is the first import
  // of main.jsx so as not to miss it. It is not sent when the app is installed, so receiving it
  // also corrects an "installed" that is no longer true (the app was removed).
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    signal = e
    retenir({ installee: false })
  })
  window.addEventListener('appinstalled', () => {
    signal = null
    retenir({ installee: true })
  })

  document.addEventListener('visibilitychange', () => {
    const t = Date.now()
    const revient = document.visibilityState === 'visible' && t - memoire.derniere > ABSENCE
    retenir({ derniere: t, ...(revient ? { visites: memoire.visites + 1 } : {}) })
  })

  // Installed, but opened from the browser: Android can tell, since the manifest names itself in
  // `related_applications` (vite.config.js). Without this we would explain how to install an app
  // that is already there.
  navigator.getInstalledRelatedApps?.()
    .then((apps) => apps.length > 0 && !signal && retenir({ installee: true }))
    .catch(() => {})
}

/* ------------------------------------------------------------------ */
/* What the screens use                                                */
/* ------------------------------------------------------------------ */

const abonner = (f) => {
  abonnes.add(f)
  return () => abonnes.delete(f)
}

/** { mode, ouvertures }, kept up to date: the browser's signal may arrive at any moment. */
export const useInstallation = () => useSyncExternalStore(abonner, () => cliche)

/** Should the full screen be shown now, on its own? */
export function propositionDue() {
  if (!cliche.mode || memoire.visites < 2) return false
  if (memoire.vues === 0) return true
  return memoire.vues === 1 && Date.now() - memoire.vuLe > RAPPEL
}

/** Counted when SHOWN, not when answered: leaving with the "back" button is an answer too. */
export const noterProposition = () => retenir({ vues: memoire.vues + 1, vuLe: Date.now() })

/** The learner says it is done (iPhone cannot tell us): no reminder. */
export const noterFait = () => retenir({ vues: 2 })

/** Opens the browser's own dialog. Returns true when the learner accepted. */
export async function installer() {
  const e = signal
  if (!e) return false
  signal = null
  try {
    // Must be called straight from the tap, before any wait: browsers require it.
    e.prompt()
    const { outcome } = await e.userChoice
    if (outcome === 'accepted') {
      retenir({ installee: true })
      return true
    }
  } catch {
    /* the browser withdrew its offer: same as a refusal */
  }
  publier()
  return false
}

/** Account deleted: this device starts again from its first opening (see lib/tableRase.js). */
export function oublierInstallation() {
  effacer(KEY)
  memoire = { ...VIERGE }
  retenir({ visites: 1, derniere: Date.now() })
}
