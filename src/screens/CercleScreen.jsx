import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/Button.jsx'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { shareText } from '../lib/share.js'
import { saveVoice } from '../lib/speakerVoice.js'
import { sfx } from '../lib/sfx.js'
import {
  monCercle,
  creerInvitation,
  invitationUrl,
  retirerDuCercle,
  mesDemandes,
  demanderMot,
  audioDemande,
  mesDefis,
  classementCercle,
  mesPartiesMemory,
  creerPartieMemory,
} from '../lib/distance.js'
import { Icon } from '../components/Icon.jsx'
import { FlameIcon } from '../components/jewels/StatIcons.jsx'
import { rem } from '../lib/rem.js'

/**
 * Mon cercle — la famille et les amis, chacun sur SON téléphone.
 *
 * Quatre choses s'y font :
 *   • relier deux comptes par un code d'invitation (partagé par WhatsApp) ;
 *   • demander un mot à un proche — il reçoit une notification, enregistre
 *     sa voix, et elle revient ici, installable dans les leçons ;
 *   • défier un proche — même graine, mêmes questions, chacun chez soi ;
 *   • se mesurer gentiment : classement de la semaine, du mois et de
 *     l'année, où le barème VALORISE L'EFFORT (chaque XP compte, chaque
 *     duel joué compte, la victoire compte en plus) — et le palmarès de
 *     chaque période close arrive PAR EMAIL aux membres (lundi, le 1ᵉʳ,
 *     le 1ᵉʳ janvier). C'est dit ici même : c'est là que vit le
 *     consentement, révocable d'un clic dans chaque email.
 *
 * L'écran suppose l'utilisateur connecté (le compte est obligatoire) ; si
 * le serveur est muet, il le dit avec calme et n'affiche rien de cassé.
 */

const PERIODES = [
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
  { id: 'annee', label: 'Année' },
]

// The podium: a numbered enamel disc in the jewel colours (yellow, silver, coral) instead of medal emoji.
const PODIUM = ['bg-enamel-yellow text-ink', 'bg-silver text-ink', 'bg-coral/60 text-ink']

/** Le classement du cercle — trois périodes, l'effort à l'honneur. */
function Classement({ donnees }) {
  const [periode, setPeriode] = useState('semaine')
  if (!donnees) return null
  const lignes = donnees.classements?.[periode] || []
  if (lignes.length < 2) return null
  const assidu = [...lignes].sort((a, b) => b.jours - a.jours || b.xp - a.xp)[0]

  return (
    <>
      <div className="mt-6 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">
        Classement
      </div>
      <div className="flex gap-1.5">
        {PERIODES.map((pp) => (
          <button
            key={pp.id}
            type="button"
            onClick={() => {
              setPeriode(pp.id)
              sfx.click()
            }}
            className={`flex-1 rounded-xl border-2 px-2 py-1.5 text-caption font-extrabold transition ${
              periode === pp.id ? 'border-turquoise bg-turquoise/10 text-turquoise-deep' : 'border-line bg-cream text-ink-soft'
            }`}
          >
            {pp.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex flex-col gap-1.5">
        {lignes.map((l, i) => {
          const moi = l.id === donnees.moi
          return (
            <div
              key={l.id}
              className={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2.5 ${
                moi ? 'border-turquoise/50 bg-turquoise/5' : 'border-line bg-white'
              }`}
            >
              <span className="w-7 flex-none text-center text-body font-extrabold">
                {PODIUM[i] ? (
                  <span className={`mx-auto grid h-6 w-6 place-items-center rounded-full text-caption font-extrabold shadow-[inset_0_0_0_2px_rgba(255,255,255,.6)] ${PODIUM[i]}`}>{i + 1}</span>
                ) : (
                  <span className="text-caption text-ink-soft">{i + 1}.</span>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-small font-extrabold">
                  {l.nom}
                  {moi && <span className="ml-1 text-caption font-bold text-turquoise-deep">(toi)</span>}
                  {assidu && assidu.id === l.id && assidu.jours > 0 && (
                    <span className="ml-1" title="La personne la plus assidue">
                      <FlameIcon size={16} />
                    </span>
                  )}
                </span>
                <span className="block text-caption font-bold text-ink-soft">
                  {l.xp} XP · {l.duelsJoues} duel{l.duelsJoues > 1 ? 's' : ''}
                  {l.duelsGagnes > 0 && ` (${l.duelsGagnes} gagné${l.duelsGagnes > 1 ? 's' : ''})`} · {l.jours} jour
                  {l.jours > 1 ? 's' : ''} actif{l.jours > 1 ? 's' : ''}
                </span>
              </span>
              <span className="flex-none text-small font-extrabold tabular-nums text-turquoise-deep">{l.points} pts</span>
            </div>
          )
        })}
      </div>
      <p className="mt-2 rounded-xl border border-line bg-sand px-3 py-2 text-caption leading-snug text-ink-soft">
        Points = <b className="text-ink">XP + {donnees.bareme?.duelJoue ?? 5} par duel joué + {donnees.bareme?.duelGagne ?? 20} par duel gagné</b> —
        jouer compte toujours. La flamme marque la personne la plus assidue. Le <b className="text-ink">palmarès part par email</b>{' '}
        chaque lundi, le 1ᵉʳ du mois et le 1ᵉʳ janvier.
      </p>
    </>
  )
}

/** Pastille-initiale d'un proche (jamais de photo : sobriété voulue). */
function Initiale({ name, size = 38 }) {
  return (
    <span
      className="grid flex-none place-items-center rounded-full border border-line bg-sand font-extrabold text-ink-soft"
      style={{ width: rem(size), height: rem(size), fontSize: rem(size * 0.4) }}
    >
      {/* String(): a name that came back as a number has no .slice. */}
      {String(name || '?').slice(0, 1).toUpperCase()}
    </span>
  )
}

/** Une demande envoyée et exaucée : écouter, puis garder dans ses leçons. */
function AudioRecu({ demande, onGarde }) {
  const [etat, setEtat] = useState('idle') // idle | charge | joue | garde
  const audioRef = useRef(null)
  const blobRef = useRef(null)

  async function charger() {
    if (blobRef.current) return blobRef.current
    setEtat('charge')
    const blob = await audioDemande(demande.id)
    blobRef.current = blob
    return blob
  }

  async function ecouter() {
    sfx.click()
    const blob = await charger()
    if (!blob) return setEtat('idle')
    if (!audioRef.current) audioRef.current = new Audio(URL.createObjectURL(blob))
    setEtat('joue')
    audioRef.current.onended = () => setEtat('idle')
    audioRef.current.play().catch(() => setEtat('idle'))
  }

  async function garder() {
    const blob = await charger()
    if (!blob) return setEtat('idle')
    await saveVoice({ lang: demande.lang || 'kab', word: demande.texte, blob, speaker: demande.pour })
    sfx.correct()
    setEtat('garde')
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={ecouter}
        aria-label={`Écouter ${demande.texte}`}
        className="grid h-8 w-8 flex-none place-items-center rounded-full bg-turquoise text-caption text-white transition-transform active:scale-90"
      >
        {etat === 'charge' ? '…' : etat === 'joue' ? '◼' : '▶'}
      </button>
      {etat === 'garde' ? (
        <span className="text-caption font-extrabold text-turquoise-deep">Dans tes leçons ✓</span>
      ) : (
        <button type="button" onClick={garder} className="text-caption font-bold text-ink-soft underline">
          Garder dans mes leçons
        </button>
      )}
    </div>
  )
}

export function CercleScreen({
  course,
  onDefier,
  onEnregistrer,
  onJouerDefi,
  onOuvrirPartie,
  onMissions,
  onContribuer,
  onBack,
}) {
  // null = chargement ; false = serveur muet ; objet = données.
  // The lists read below (membres, recues, envoyees, defis, parties, classements) are checked
  // by lib/distance.js: an answer without them counts as a mute server, never as an empty circle
  // — telling someone who has relatives "nobody yet" would be worse than saying "unavailable".
  const [cercle, setCercle] = useState(null)
  const [demandes, setDemandes] = useState({ recues: [], envoyees: [] })
  const [defis, setDefis] = useState([])
  const [classement, setClassement] = useState(null)
  const [partiesMemory, setPartiesMemory] = useState([])
  const [formPour, setFormPour] = useState(null) // membre auquel on demande un mot
  const [mot, setMot] = useState('')
  const [sens, setSens] = useState('')
  const [flash, setFlash] = useState(null)
  const [retraitEnCours, setRetraitEnCours] = useState(null)

  async function recharger() {
    const [c, d, f, cl, pm] = await Promise.all([
      monCercle(),
      mesDemandes(),
      mesDefis(),
      classementCercle(),
      mesPartiesMemory(),
    ])
    setCercle(c || false)
    if (d) setDemandes(d)
    if (f) setDefis(f.defis || [])
    setClassement(cl)
    if (pm) setPartiesMemory(pm.parties || [])
  }

  /** Invite un proche à une partie de Mémory en direct — et l'ouvre. */
  async function lancerMemory(m) {
    sfx.click()
    const p = await creerPartieMemory({ pour: m.userId, lang: course.id, paires: 8 })
    if (!p) return dire('Le serveur ne répond pas — réessaie un peu plus tard.')
    onOuvrirPartie?.(p)
  }

  useEffect(() => {
    recharger()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const dire = (msg) => {
    setFlash(msg)
    setTimeout(() => setFlash(null), 2600)
  }

  async function inviter() {
    sfx.click()
    const code = await creerInvitation()
    if (!code) return dire('Le serveur ne répond pas — réessaie un peu plus tard.')
    const res = await shareText(
      `Azul ! Rejoins mon cercle sur Tama Speak — on apprend la langue ensemble, chacun sur son téléphone : ${invitationUrl(code)}`,
    )
    dire(res === 'copied' ? 'Lien copié — envoie-le à ton proche.' : 'Invitation prête à partager.')
  }

  async function envoyerDemande() {
    if (!mot.trim() || !formPour) return
    sfx.click()
    const ok = await demanderMot({ pour: formPour.userId, texte: mot.trim(), sens: sens.trim(), lang: course.id })
    if (ok) {
      dire(`Demande envoyée à ${formPour.name} — tu seras prévenu·e dès que sa voix arrive.`)
      setFormPour(null)
      setMot('')
      setSens('')
      recharger()
    } else {
      dire('L’envoi n’a pas abouti — réessaie.')
    }
  }

  async function retirer(m) {
    await retirerDuCercle(m.lienId)
    setRetraitEnCours(null)
    recharger()
  }

  const membres = cercle && cercle !== false ? cercle.membres : []

  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream">
      <div className="flex items-center gap-3 px-4 pt-8 pb-1">
        {/* No back arrow here: this screen is a tab root, the tab bar is its navigation. */}
        <h2 className="text-subtitle font-extrabold">Mon cercle</h2>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8">
        <div className="mt-2 flex items-start gap-2.5 rounded-2xl border border-line bg-sand px-3 py-3">
          <Akermus height={64} state="curious" className="flex-none" />
          <p className="text-caption leading-snug text-ink">
            Ta famille et tes amis, <strong>chacun sur son téléphone</strong>. Défie-les, ou
            demande-leur d’enregistrer un mot avec leur voix — elle arrivera dans tes leçons.
          </p>
        </div>

        {flash && (
          <p className="animate-rise mt-3 rounded-xl border border-turquoise/40 bg-turquoise/10 px-3 py-2 text-center text-caption font-bold text-turquoise-deep">
            {flash}
          </p>
        )}

        {cercle === false && (
          <p className="mt-3 rounded-xl border border-line bg-sand px-3 py-2 text-caption leading-snug text-ink-soft">
            Le cercle a besoin d’internet — reviens quand tu seras en ligne, rien n’est perdu.
          </p>
        )}

        {/* ------------- les proches ------------- */}
        <div className="mt-5 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">
          Mes proches {membres.length > 0 && <span className="tabular-nums">({membres.length})</span>}
        </div>

        {cercle !== false && membres.length === 0 && (
          <p className="text-caption leading-snug text-ink-soft">
            Personne pour l’instant. Invite un proche : dès qu’il aura ouvert ton lien et créé son
            compte, vous serez reliés.
          </p>
        )}

        <div className="flex flex-col gap-2">
          {membres.map((m) => (
            <div key={m.lienId} className="rounded-2xl border border-line bg-white px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <Initiale name={m.name} />
                <span className="min-w-0 flex-1 truncate text-small font-extrabold">{m.name}</span>
                {retraitEnCours === m.lienId ? (
                  <span className="flex flex-none gap-1">
                    <button
                      type="button"
                      onClick={() => setRetraitEnCours(null)}
                      className="rounded-lg border border-line bg-cream px-1.5 py-1 text-caption font-extrabold text-ink-soft"
                    >
                      Garder
                    </button>
                    <button
                      type="button"
                      onClick={() => retirer(m)}
                      className="rounded-lg bg-coral px-1.5 py-1 text-caption font-extrabold text-white"
                    >
                      Retirer
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setRetraitEnCours(m.lienId)}
                    aria-label={`Retirer ${m.name} du cercle`}
                    className="flex-none text-body text-ink-soft"
                  >
                    ×
                  </button>
                )}
              </div>
              <div className="mt-2 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sfx.click()
                    setFormPour(formPour?.userId === m.userId ? null : m)
                  }}
                  className="flex-1 rounded-xl border border-line bg-cream py-2 text-caption font-extrabold text-ink transition-transform active:scale-95"
                >
                  <Icon name="mic" size={15} className="mr-1 align-[-2px]" />Un mot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sfx.click()
                    onDefier(m)
                  }}
                  className="flex-1 rounded-xl border border-coral/40 bg-coral/10 py-2 text-caption font-extrabold text-coral-dark transition-transform active:scale-95"
                >
                  <Icon name="target" size={15} className="mr-1 align-[-2px]" />Défi
                </button>
                <button
                  type="button"
                  onClick={() => lancerMemory(m)}
                  className="flex-1 rounded-xl border border-turquoise/40 bg-turquoise/10 py-2 text-caption font-extrabold text-turquoise-deep transition-transform active:scale-95"
                >
                  🃏 Mémory
                </button>
              </div>

              {formPour?.userId === m.userId && (
                <div className="animate-rise mt-2 flex flex-col gap-2 rounded-xl bg-sand p-2.5">
                  <input
                    value={mot}
                    onChange={(e) => setMot(e.target.value.slice(0, 120))}
                    placeholder={`Le mot à demander à ${m.name}`}
                    className="rounded-xl border-2 border-line bg-white px-3 py-2 text-small font-bold outline-none focus:border-turquoise"
                  />
                  <input
                    value={sens}
                    onChange={(e) => setSens(e.target.value.slice(0, 120))}
                    placeholder="Ce que ça veut dire (facultatif)"
                    className="rounded-xl border-2 border-line bg-white px-3 py-2 text-small outline-none focus:border-turquoise"
                  />
                  <button
                    type="button"
                    onClick={envoyerDemande}
                    disabled={!mot.trim()}
                    className="rounded-xl bg-action py-2 text-small font-extrabold text-white shadow-[0_3px_0_var(--color-action-dark)] disabled:opacity-40 disabled:shadow-none"
                  >
                    Envoyer la demande
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        {cercle !== false && (
          <div className="mt-3">
            <Button variant="primary" onClick={inviter}>
              Inviter un proche
            </Button>
          </div>
        )}

        {/* ------------- Mémory en direct ------------- */}
        {partiesMemory.length > 0 && (
          <>
            <div className="mt-6 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">
              Mémory en direct 🃏
            </div>
            <div className="flex flex-col gap-1.5">
              {partiesMemory.map((p) => {
                const aJouer = p.status === 'ouvert' && p.monTour
                // A game without its scores reads 0–0 rather than crashing the tab.
                const moi = p.scores?.moi ?? 0
                const lui = p.scores?.lui ?? 0
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      sfx.click()
                      onOuvrirPartie?.(p)
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-2xl border px-3 py-2 text-left transition-transform active:scale-[0.98] ${
                      aJouer ? 'border-turquoise/50 bg-turquoise/5' : 'border-line bg-white'
                    }`}
                  >
                    <Initiale name={p.avec} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-caption font-extrabold">{p.avec || 'En face'}</div>
                      <div className="text-caption text-ink-soft">
                        {p.status === 'fini'
                          ? moi > lui
                            ? `Gagné ${moi}–${lui} !`
                            : moi < lui
                              ? `Perdu ${moi}–${lui} — la revanche t’attend`
                              : `Égalité ${moi}–${lui}`
                          : aJouer
                            ? 'À toi de retourner deux cartes !'
                            : `${moi}–${lui} · au tour de ${p.avec || 'l’autre'}`}
                      </div>
                    </div>
                    <span
                      className={`flex-none text-caption font-extrabold tabular-nums ${
                        aJouer ? 'text-turquoise-deep' : 'text-ink-soft'
                      }`}
                    >
                      {aJouer ? 'Jouer →' : p.status === 'fini' ? 'Revoir' : '· · ·'}
                    </span>
                  </button>
                )
              })}
            </div>
          </>
        )}
        {/* Refonte C : tout ce qui se vit AVEC des proches habite ici —
            les missions (aller demander un mot en vrai) et la contribution
            vocale (faire parler le cours avec une vraie voix). */}
        <div className="mt-2.5 flex gap-2">
          <button
            type="button"
            onClick={onMissions}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-line bg-cream px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
          >
            <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-turquoise text-white" aria-hidden="true">
              <svg width="15" height="15" style={{ width: rem(15), height: rem(15) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 21s7-5.4 7-10.5A7 7 0 0 0 5 10.5C5 15.6 12 21 12 21z" />
                <circle cx="12" cy="10.2" r="2.4" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block text-caption font-extrabold">Missions</span>
              <span className="block truncate text-caption font-bold text-ink-soft">et mon lexique</span>
            </span>
          </button>
          <button
            type="button"
            onClick={onContribuer}
            className="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border border-line bg-cream px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
          >
            <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-coral text-white" aria-hidden="true">
              <svg width="15" height="15" style={{ width: rem(15), height: rem(15) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="3" width="6" height="11" rx="3" />
                <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" />
              </svg>
            </span>
            <span className="min-w-0">
              <span className="block text-caption font-extrabold">Faire parler le cours</span>
              <span className="block truncate text-caption font-bold text-ink-soft">enregistre les mots</span>
            </span>
          </button>
        </div>

        {/* ------------- classement (semaine · mois · année) ------------- */}
        <Classement donnees={classement} />

        {/* ------------- demandes reçues (à enregistrer) ------------- */}
        {demandes.recues.length > 0 && (
          <>
            <div className="mt-6 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">
              On attend ta voix
            </div>
            <div className="flex flex-col gap-2">
              {demandes.recues.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => onEnregistrer(d)}
                  className="flex items-center gap-2.5 rounded-2xl border-2 border-turquoise/40 bg-turquoise/5 px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-small font-extrabold">« {d.texte} »</div>
                    <div className="truncate text-caption text-ink-soft">
                      {d.de} aimerait l’entendre avec ta voix
                    </div>
                  </div>
                  <span className="flex-none text-small font-extrabold text-turquoise-deep">Enregistrer →</span>
                </button>
              ))}
            </div>
          </>
        )}

        {/* ------------- demandes envoyées ------------- */}
        {demandes.envoyees.length > 0 && (
          <>
            <div className="mt-6 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">
              Mes demandes
            </div>
            <div className="flex flex-col gap-2">
              {demandes.envoyees.map((d) => (
                <div key={d.id} className="rounded-2xl border border-line bg-white px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-small font-extrabold">« {d.texte} »</div>
                      <div className="truncate text-caption text-ink-soft">
                        demandé à {d.pour}
                        {d.status === 'attente' && ' · en attente'}
                        {d.status === 'decline' && ' · pas pu cette fois'}
                      </div>
                    </div>
                    {d.status === 'fait' && <AudioRecu demande={d} />}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* ------------- défis ------------- */}
        {defis.length > 0 && (
          <>
            <div className="mt-6 mb-2 text-caption font-extrabold uppercase tracking-[0.14em] text-ink-soft">
              Défis
            </div>
            <div className="flex flex-col gap-1.5">
              {defis.map((d) => {
                const moi = d.jeDefie ? d.scoreCreateur : d.scoreAdversaire
                const lui = d.jeDefie ? d.scoreAdversaire : d.scoreCreateur
                const aJouer = !d.jeDefie && d.status === 'ouvert'
                const Ligne = aJouer ? 'button' : 'div'
                return (
                  <Ligne
                    key={d.code}
                    {...(aJouer ? { type: 'button', onClick: () => onJouerDefi?.(d.code) } : {})}
                    className={`flex w-full items-center gap-2.5 rounded-2xl border px-3 py-2 text-left ${
                      aJouer
                        ? 'border-coral/40 bg-coral/5 transition-transform active:scale-[0.98]'
                        : 'border-line bg-white'
                    }`}
                  >
                    <Initiale name={d.avec} size={30} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-caption font-extrabold">{d.avec || 'En attente'}</div>
                      <div className="text-caption text-ink-soft">
                        {d.status === 'fini'
                          ? moi > lui
                            ? `Gagné ${moi}–${lui} !`
                            : moi < lui
                              ? `Perdu ${moi}–${lui} — la revanche t’attend`
                              : `Égalité ${moi}–${lui}`
                          : d.jeDefie
                            ? 'Pas encore joué en face'
                            : 'À toi de jouer !'}
                      </div>
                    </div>
                    <span className={`flex-none text-caption font-extrabold tabular-nums ${aJouer ? 'text-coral-dark' : 'text-ink-soft'}`}>
                      {aJouer ? 'Jouer →' : `${d.size} q.`}
                    </span>
                  </Ligne>
                )
              })}
            </div>
          </>
        )}

        <p className="mt-6 text-center text-caption leading-snug text-ink-soft">
          Les voix enregistrées sont partagées uniquement entre vous deux, jamais corrigées,
          et supprimables à tout moment.
        </p>
      </div>
    </div>
  )
}
