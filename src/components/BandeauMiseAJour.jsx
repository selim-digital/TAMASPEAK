import { useState, useSyncExternalStore } from 'react'
import { ECRANS } from '../data/screens.js'
import { abonnerMiseAJour, appliquerMiseAJour, miseAJourPrete, reporterMiseAJour } from '../lib/miseAJour.js'

/**
 * Where the refresh may be offered. Refreshing reloads the page, so this lists ONLY the screens
 * where nothing would be lost: no lesson, duel or game under way, no recording, and no field being
 * filled in (hence no profile, circle, missions or dictionary). It is a list of allowed screens on
 * purpose: a screen added tomorrow stays without the banner until someone decides it is safe.
 */
const ECRANS_SANS_PERTE = new Set([
  ECRANS.ACCUEIL,
  ECRANS.AUJOURDHUI,
  ECRANS.CHEMIN,
  ECRANS.JEUX,
  ECRANS.LANGUES,
  ECRANS.TROPHEES,
  ECRANS.FAMILLE,
  ECRANS.NOTIFS,
])

/**
 * "Nouvelle version prête" — one line under the screen, above the tab bar.
 *
 * It takes its own place in the layout (see `bandeau` in AppShell) instead of being laid over the
 * screen: it hides neither the big button of the welcome screen nor the help and "Le savais-tu ?"
 * cards. `auBord` = no tab bar below, so the banner itself keeps clear of the iPhone home indicator.
 * That is the welcome screen: on a very short phone the banner would cut its "Commencer" button,
 * so it waits there for the next screen.
 */
export function BandeauMiseAJour({ ecran, auBord = false }) {
  const prete = useSyncExternalStore(abonnerMiseAJour, miseAJourPrete)
  const [enCours, setEnCours] = useState(false) // waking the new version takes about a second
  if (!prete || !ECRANS_SANS_PERTE.has(ecran)) return null
  return (
    <div
      role="status"
      className={`animate-rise flex flex-none items-center gap-2 border-t border-turquoise/40 bg-white py-2 pl-4 pr-1.5 ${
        auBord ? 'pb-[max(8px,env(safe-area-inset-bottom))] court:hidden' : ''
      }`}
    >
      <p className="min-w-0 flex-1 text-small font-bold leading-snug text-ink">Nouvelle version prête</p>
      <button
        type="button"
        disabled={enCours}
        onClick={() => {
          setEnCours(true)
          appliquerMiseAJour()
        }}
        className="min-h-11 flex-none rounded-xl bg-turquoise-deep px-4 text-small font-extrabold text-white active:translate-y-px disabled:opacity-60"
      >
        Actualiser
      </button>
      <button
        type="button"
        onClick={reporterMiseAJour}
        aria-label="Plus tard"
        className="grid h-11 w-11 flex-none place-items-center rounded-full text-subtitle text-ink-soft"
      >
        ×
      </button>
    </div>
  )
}
