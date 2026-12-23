import { ECRANS } from '../data/screens.js'

/**
 * Barre de développement — sauts d'écran et remise à zéro.
 *
 * ⚠️ Elle permet d'atteindre n'importe quel écran sans passer par le parcours.
 * Tant qu'il n'y avait rien à protéger, ce n'était qu'un confort. Le jour où
 * un mur d'abonnement existe, c'est une porte dérobée : elle est donc
 * conditionnée à `import.meta.env.DEV` et **absente du bundle de production**
 * (Vite élimine la branche morte à la compilation).
 *
 * Elle reste masquée sur mobile et tablette de toute façon (`hidden lg:flex`) ;
 * sur grand écran elle flotte dans un coin, hors de l'app.
 */
const RACCOURCIS = [
  [ECRANS.ACCUEIL, 'Accueil'],
  [ECRANS.CHEMIN, 'Chemin'],
  [ECRANS.LANGUES, 'Langues'],
  [ECRANS.ABONNEMENT, 'Abonnement'],
]

export function DebugBar({ screen, onGo, onReset }) {
  if (!import.meta.env.DEV) return null
  return (
    <div className="fixed right-2 top-2 z-50 hidden flex-col items-end gap-1 text-caption opacity-50 hover:opacity-100 lg:flex">
      {RACCOURCIS.map(([id, label]) => (
        <button
          key={id}
          onClick={() => onGo(id)}
          className={`rounded-full px-3 py-1.5 font-bold transition ${
            screen === id ? 'bg-turquoise text-white' : 'border border-line bg-cream text-ink-soft'
          }`}
        >
          {label}
        </button>
      ))}
      <button
        onClick={onReset}
        className="rounded-full border border-line bg-cream px-3 py-1.5 font-bold text-ink-soft transition hover:text-coral-dark"
        title="Efface la progression sauvegardée"
      >
        ↺ Réinitialiser
      </button>
    </div>
  )
}
