import { niveauxMots } from '../lib/jeux.js'
import { JEUX } from '../data/economy.js'
import { NB_FAITS } from '../data/faits.js'
import { verrouActif } from '../lib/abonnement.js'
import { Tabzimt } from '../components/jewels/Tabzimt.jsx'
import { rem } from '../lib/rem.js'
import { Icon } from '../components/Icon.jsx'

/** Petit cadenas d'angle pour un jeu de la version payante. */
function Cadenas() {
  return (
    <span className="absolute -right-1.5 -top-1.5 grid h-6 w-6 place-items-center rounded-full border-2 border-cream bg-sand-2 text-ink-soft" aria-hidden="true">
      <svg width="11" height="11" style={{ width: rem(11), height: rem(11) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <rect x="4.5" y="10.5" width="15" height="10" rx="3" />
        <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
      </svg>
    </span>
  )
}

/**
 * Le coin jeux — deux façons de réviser sans en avoir l'air.
 *
 * Le Mémory et les Mots croisés ne remplacent pas les leçons : ils font
 * revenir les mêmes mots par un autre chemin. Règle de dessin : jamais de
 * visage ni d'yeux — lettres, losanges et silhouettes des leçons.
 */
export function JeuxScreen({
  course,
  progress,
  faitIndex = 0,
  onMemory,
  onMemoryDuel,
  onMots,
  onMotsDuel,
  onQuiz,
  onDuo,
  onCercle,
  abonnement,
  onAbonnement,
  onBack,
}) {
  const niveaux = niveauxMots(course)
  const faits = (progress.jeux?.motsFaits || []).filter((id) => niveaux.some((n) => n.id === id)).length
  const victoires = progress.jeux?.memoryVictoires || 0

  /**
   * Décision de Selim : certains jeux appartiennent à la version payante —
   * Mots croisés et À deux. Le Mémory reste l'appât gratuit, et le Quiz
   * Tamazgha reste ouvert à tous (la culture est la mission de l'app, pas
   * un produit). Même règle que les unités : visibles, jamais cachés, et
   * le doute (hors-ligne, boutique fermée) profite TOUJOURS à l'élève.
   */
  const verrouille = verrouActif(abonnement)
  const ouvrir = (action) => (verrouille ? onAbonnement : action)

  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream">
      <div className="flex items-center gap-3 px-4 pt-8 pb-1">
        {/* No back arrow here: this screen is a tab root, the tab bar is its navigation. */}
        <h2 className="text-subtitle font-extrabold">Jouer</h2>
        <span className="ml-auto text-caption font-bold text-ink-soft">{course.name}</span>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 court:pb-3 cote:grid cote:auto-rows-min cote:grid-cols-2 cote:gap-3 ample:gap-4">
        <p className="mt-1 text-caption leading-snug text-ink-soft cote:col-span-2 cote:mt-0">
          Les mots des leçons, par un autre chemin — joue autant que tu veux.
        </p>

        {/* Mémory — the game and, in the same card, the challenge that goes with it. They used to be
            two cards each (seven on this screen); a challenge is a way of playing a game, not a
            game of its own. */}
        <div className="mt-3 rounded-2xl border-2 border-turquoise/40 bg-turquoise/5 cote:mt-0">
        <button
          type="button"
          onClick={onMemory}
          className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition active:scale-[0.99]"
        >
          <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-turquoise text-white" aria-hidden="true">
            {/* Deux cartes, l'une retournée (losange) */}
            <svg width="26" height="26" style={{ width: rem(26), height: rem(26) }} viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <rect x="3" y="5" width="11" height="15" rx="2.2" transform="rotate(-8 8.5 12.5)" />
              <rect x="12" y="6" width="11" height="15" rx="2.2" fill="rgba(255,255,255,.18)" transform="rotate(7 17.5 13.5)" />
              <path d="M17.5 10.2 L20 13.5 L17.5 16.8 L15 13.5 Z" transform="rotate(7 17.5 13.5)" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-body font-extrabold leading-snug">Mémory</span>
            <span className="block text-caption leading-snug text-ink-soft">
              Associe tifinagh et images — les cartes s'écoutent aussi.
            </span>
          </span>
          <span className="flex-none text-right">
            <span className="block text-small font-extrabold tabular-nums text-turquoise-deep">{victoires}</span>
            <span className="block text-caption font-bold uppercase tracking-wide text-ink-soft">
              {victoires > 1 ? 'parties' : 'partie'}
            </span>
          </span>
        </button>

        {/* Défi Mémory à distance : même tapis sur les deux téléphones,
            le lien transporte la graine — aucun serveur, comme le Défi. */}
        <button
          type="button"
          onClick={onMemoryDuel}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-b-[0.875rem] border-t border-turquoise/30 bg-white/70 px-3.5 py-2 text-left transition active:bg-white"
        >
          <svg width="16" height="16" style={{ width: rem(16), height: rem(16) }} viewBox="0 0 24 24" fill="none" stroke="var(--color-turquoise-deep)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M13 19l6-6M16 22l3-3M19 16l3 3M5 2l6 6M2 5l3-3M8 5L5 8M14 8L8 14M21 3l-4.5 4.5M10.5 13.5L3 21" />
          </svg>
          <span className="min-w-0 flex-1">
            <span className="block text-small font-extrabold">Défier un ami au Mémory</span>
            <span className="block text-caption leading-snug text-ink-soft">
              Le même tapis sur vos deux téléphones — le moins de coups gagne.
            </span>
          </span>
          <Icon name="chevron" size={16} className="text-ink-soft" />
        </button>
        </div>

        {/* Mots croisés */}
        <div className="relative mt-2.5 rounded-2xl border-2 border-coral/40 bg-coral/5 cote:mt-0">
        {verrouille && <Cadenas />}
        <button
          type="button"
          onClick={ouvrir(onMots)}
          className="flex w-full items-center gap-3 px-3.5 py-3.5 text-left transition active:scale-[0.99]"
        >
          <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-coral text-white" aria-hidden="true">
            {/* Petite grille croisée */}
            <svg width="26" height="26" style={{ width: rem(26), height: rem(26) }} viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
              <rect x="3.5" y="3.5" width="6" height="6" rx="1.2" />
              <rect x="10" y="3.5" width="6" height="6" rx="1.2" fill="rgba(255,255,255,.18)" />
              <rect x="16.5" y="3.5" width="6" height="6" rx="1.2" />
              <rect x="10" y="10" width="6" height="6" rx="1.2" />
              <rect x="10" y="16.5" width="6" height="6" rx="1.2" fill="rgba(255,255,255,.18)" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-body font-extrabold leading-snug">Mots croisés</span>
            <span className="block text-caption leading-snug text-ink-soft">
              Forme les mots avec la roue de lettres, remplis la grille.
            </span>
          </span>
          <span className="flex-none text-right">
            <span className="block text-small font-extrabold tabular-nums text-coral-dark">
              {faits}/{niveaux.length}
            </span>
            <span className="block text-caption font-bold uppercase tracking-wide text-ink-soft">niveaux</span>
          </span>
        </button>

        {/* Duel de grille à distance : même principe que le Mémory —
            la graine voyage dans le lien, le chrono départage. */}
        <button
          type="button"
          onClick={ouvrir(onMotsDuel)}
          className="flex min-h-11 w-full items-center gap-2.5 rounded-b-[0.875rem] border-t border-coral/30 bg-white/70 px-3.5 py-2 text-left transition active:bg-white"
        >
          <svg width="16" height="16" style={{ width: rem(16), height: rem(16) }} viewBox="0 0 24 24" fill="none" stroke="var(--color-coral-dark)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l3 2M9 2h6" />
          </svg>
          <span className="min-w-0 flex-1">
            <span className="block text-small font-extrabold">Défier un ami aux mots croisés</span>
            <span className="block text-caption leading-snug text-ink-soft">
              La même grille sur vos deux téléphones — la plus vite remplie gagne.
            </span>
          </span>
          <Icon name="chevron" size={16} className="text-ink-soft" />
        </button>
        </div>

        {/* Le cercle : classement entre proches, palmarès par email. */}
        <button
          type="button"
          onClick={onCercle}
          className="mt-2.5 cote:mt-0 flex w-full items-center gap-3 rounded-2xl border-2 border-gold/50 bg-yellow-vif/10 px-3.5 py-3.5 text-left transition active:scale-[0.99]"
        >
          <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-gold text-white" aria-hidden="true">
            {/* Trois anneaux entrelacés : le cercle */}
            <svg width="26" height="26" style={{ width: rem(26), height: rem(26) }} viewBox="0 0 26 26" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="13" cy="9" r="4.4" />
              <circle cx="8" cy="16.5" r="4.4" />
              <circle cx="18" cy="16.5" r="4.4" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-body font-extrabold leading-snug">Le cercle</span>
            <span className="block text-caption leading-snug text-ink-soft">
              Classement semaine · mois · année entre proches — le palmarès arrive par email.
            </span>
          </span>
          <Tabzimt size={26} className="flex-none" />
        </button>

        {/* À deux sur ce téléphone — rapatrié du chemin par la refonte C :
            c'est un JEU, il vit avec les jeux. */}
        <button
          type="button"
          onClick={ouvrir(onDuo)}
          className="relative mt-2.5 cote:mt-0 flex w-full items-center gap-3 rounded-2xl border-2 border-line bg-cream px-3.5 py-3.5 text-left transition active:scale-[0.99]"
        >
          {verrouille && <Cadenas />}
          <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-ink text-white" aria-hidden="true">
            <svg width="26" height="26" style={{ width: rem(26), height: rem(26) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
              <rect x="7.5" y="2.5" width="9" height="19" rx="2.2" />
              <path d="M10.5 5h3M12 18.5h.01" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-body font-extrabold leading-snug">À deux, un téléphone</span>
            <span className="block text-caption leading-snug text-ink-soft">
              On alterne les tours — parfait entre parent et enfant.
            </span>
          </span>
          <span className="flex-none text-caption font-extrabold text-ink-soft">→</span>
        </button>

        {/* Quiz Tamazgha — les cartes « Le savais-tu ? » deviennent un jeu. */}
        <button
          type="button"
          onClick={onQuiz}
          className="mt-2.5 cote:mt-0 flex w-full items-center gap-3 rounded-2xl border-2 border-turquoise-deep/40 bg-cream px-3.5 py-3.5 text-left transition active:scale-[0.99]"
        >
          <span className="grid h-12 w-12 flex-none place-items-center rounded-xl bg-turquoise-deep text-white text-title font-extrabold tifinagh" aria-hidden="true">
            ⵣ
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-body font-extrabold leading-snug">Quiz Tamazgha</span>
            <span className="block text-caption leading-snug text-ink-soft">
              Histoire, langue, culture — en solo ou à deux. Les réponses sont dans les cartes « Le savais-tu ? ».
            </span>
          </span>
          <span className="flex-none text-right">
            <span className="block text-small font-extrabold tabular-nums text-turquoise-deep">
              {Math.min(faitIndex, NB_FAITS)}/{NB_FAITS}
            </span>
            <span className="block text-caption font-bold uppercase tracking-wide text-ink-soft">faits vus</span>
          </span>
        </button>

        <div className="mt-4 rounded-2xl border border-line bg-sand px-3 py-3 text-caption cote:mt-0 leading-snug text-ink-soft">
          Chaque partie de Mémory rapporte <b>{JEUX.memory.xpGain} XP</b>. Un niveau de mots croisés terminé
          rapporte <b>{JEUX.mots.xpGain} XP</b> et <b>{JEUX.mots.gems} gemmes</b> la première fois — et les
          gemmes servent aux indices. Au cercle, <b>chaque effort compte</b> : XP, parties et duels
          nourrissent le classement.
        </div>
      </div>
    </div>
  )
}
