import { Akermus } from './mascots/Akermus.jsx'
import { ECRANS } from '../data/screens.js'
import { sfx } from '../lib/sfx.js'

/**
 * The onboarding INSIDE the app: the first time a newcomer opens a tab, Akermus says in one
 * sentence what can be done there. One tap closes it, and it does not come back.
 *
 * It completes the presentation shown at first launch, which announces the app before anything
 * has been seen: this one explains each place at the moment the learner stands in it (asked by
 * Selim, 24 Dec 2026: "il faut expliquer ce que les utilisateurs vont pouvoir faire").
 *
 * "Aujourd'hui" has none: the learner lands there straight from the first-launch questions, and
 * its big button already says what to do.
 *
 * Each sentence only names what the screen really offers — keep them true when a screen changes.
 */
export const AIDES = {
  [ECRANS.CHEMIN]: {
    titre: 'Le chemin',
    texte: 'Chaque rond est une leçon, et des coffres t’attendent en route. Touche la leçon en cours pour continuer.',
  },
  [ECRANS.JEUX]: {
    titre: 'Jouer',
    texte: 'Les mots de tes leçons reviennent en jeux : Mémory, mots croisés, quiz. Tu peux aussi défier un proche.',
  },
  [ECRANS.CERCLE]: {
    titre: 'Le cercle',
    texte: 'Invite ta famille et tes amis : défiez-vous à distance, et demande-leur d’enregistrer un mot avec leur voix.',
  },
  [ECRANS.PROFIL]: {
    titre: 'Moi',
    texte: 'Tout ce qui est à toi : ton pseudo, tes langues, tes trophées, tes réglages et ton compte.',
  },
}

/** Laid over the bottom of the screen, just above the tab bar — where the "Le savais-tu ?" card sits. */
export function AideOnglet({ aide, onFermer }) {
  if (!aide) return null
  return (
    <div className="animate-rise pointer-events-auto absolute inset-x-3 bottom-3 z-40 cote:left-auto cote:w-[24rem]" role="status">
      {/* Opaque, and the button under the sentence: beside it, on a small phone, the sentence was
          squeezed into six short lines. */}
      <div className="rounded-2xl border border-turquoise/40 bg-white p-3 shadow-[0_10px_28px_-12px_rgba(10,122,105,.5)]">
        <div className="flex items-start gap-2.5">
          <Akermus height={52} state="curious" className="flex-none" />
          <div className="min-w-0 flex-1">
            <div className="text-caption font-extrabold uppercase tracking-[0.12em] text-turquoise-deep">{aide.titre}</div>
            <p className="mt-0.5 text-small leading-snug text-ink">{aide.texte}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            sfx.click()
            onFermer()
          }}
          className="mt-2.5 min-h-11 w-full rounded-xl bg-action text-small font-extrabold text-white shadow-[0_3px_0_var(--color-action-dark)] active:translate-y-[2px] active:shadow-[0_1px_0_var(--color-action-dark)]"
        >
          Compris
        </button>
      </div>
    </div>
  )
}
