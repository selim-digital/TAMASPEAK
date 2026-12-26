import { useEffect, useRef, useState } from 'react'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { NIVEAUX } from '../data/tifinagh.js'
import { dessinerModele, dessinerTraces, evaluerTrace, policePrete, REUSSI } from '../lib/tracing.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../components/Icon.jsx'
import { rem } from '../lib/rem.js'
import { unRem, useBoite } from '../lib/ajuste.js'

const COTE = 260 // côté logique de l'ardoise, en pixels CSS
const COTE_MIN = 150 // smallest slate drawn: under it a finger hides the letter it follows

// Le canvas ne résout pas les variables CSS : les couleurs sont les valeurs
// littérales des jetons `--color-turquoise-deep` et `--color-ink`.
const ENCRE = '#0a7a69'
const MODELE = 'rgba(30,37,48,0.15)'

/**
 * Écrire le tifinagh — l'ardoise.
 *
 * Duolingo fait tracer les caractères du chinois et du japonais ; personne ne
 * le fait pour le tifinagh, qui n'existe dans aucune app d'apprentissage. Or
 * c'est une écriture que la plupart des apprenants n'ont jamais tracée, alors
 * même qu'ils la voient sur les panneaux et à la télévision.
 *
 * Le modèle reste visible en filigrane pendant tout le tracé : on n'est pas là
 * pour tester la mémoire de la forme, mais pour installer le geste. La
 * correction est purement géométrique (voir lib/tracing.js) et volontairement
 * indulgente — un tracé « à peu près » est un tracé réussi.
 */
export function TifinaghScreen({ onBack }) {
  const [niveau, setNiveau] = useState(NIVEAUX[0])
  const [index, setIndex] = useState(0)
  const [traces, setTraces] = useState([])
  const [note, setNote] = useState(null)
  const [prete, setPrete] = useState(false)
  const canvasRef = useRef(null)
  const traceEnCours = useRef(null)

  const item = niveau.items[index]

  useEffect(() => {
    policePrete(120).then(() => setPrete(true))
  }, [])

  // Redessine l'ardoise : modèle en filigrane, puis l'encre de l'élève.
  useEffect(() => {
    const c = canvasRef.current
    if (!c || !prete) return
    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    if (c.width !== COTE * dpr) {
      c.width = COTE * dpr
      c.height = COTE * dpr
    }
    const ctx = c.getContext('2d')
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, COTE, COTE)
    dessinerModele(ctx, item.c, COTE, COTE, { couleur: MODELE })
    dessinerTraces(ctx, traces, { plume: niveau.plume, couleur: ENCRE })
  }, [item, traces, niveau, prete])

  function pointDe(e) {
    const r = canvasRef.current.getBoundingClientRect()
    return { x: ((e.clientX - r.left) / r.width) * COTE, y: ((e.clientY - r.top) / r.height) * COTE }
  }

  // Attention : on capture le trait dans une variable locale plutôt que de
  // lire `traceEnCours.current` DANS la fonction de mise à jour. React exécute
  // celle-ci plus tard, et sur une tape rapide le doigt est déjà relevé —
  // `.current` vaut alors null, et c'est un trait null qui entrerait dans la
  // liste, faisant planter le rendu suivant.
  function debut(e) {
    e.preventDefault()
    try {
      canvasRef.current.setPointerCapture?.(e.pointerId)
    } catch {
      /* certains navigateurs refusent la capture — le tracé marche sans */
    }
    setNote(null)
    const trait = [pointDe(e)]
    traceEnCours.current = trait
    setTraces((t) => [...t, trait])
  }

  function bouge(e) {
    const trait = traceEnCours.current
    if (!trait) return
    e.preventDefault()
    trait.push(pointDe(e))
    setTraces((t) => [...t.slice(0, -1), [...trait]])
  }

  function fin() {
    traceEnCours.current = null
  }

  function effacer() {
    setTraces([])
    setNote(null)
    sfx.click()
  }

  function verifier() {
    const r = evaluerTrace({
      texte: item.c,
      traces,
      largeur: COTE,
      hauteur: COTE,
      plume: niveau.plume,
      tolerance: niveau.tolerance,
    })
    setNote(r)
    if (r.note >= REUSSI) {
      sfx.correct()
      sfx.pop(0.3)
    } else {
      sfx.click()
    }
  }

  function suivant() {
    setIndex((i) => (i + 1) % niveau.items.length)
    setTraces([])
    setNote(null)
  }

  function changerNiveau(n) {
    setNiveau(n)
    setIndex(0)
    setTraces([])
    setNote(null)
    sfx.click()
  }

  // The slate takes the free height, so that "Vérifier" stays in view. Only its drawn size changes:
  // strokes are recorded in the logical size (see `pointDe`), so nothing changes for the correction.
  const [refPlace, place] = useBoite()
  const ardoise = Math.max(COTE_MIN, Math.min((COTE * 1.4 * unRem()) / 16, place.l, place.h))

  const reussi = note && note.note >= REUSSI

  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream">
      <div className="flex items-center gap-3 px-4 pt-8 pb-1">
        <button type="button" onClick={onBack} aria-label="Retour" className="-my-2 -ml-3 -mr-1.5 grid h-11 w-11 flex-none place-items-center rounded-full text-ink-soft">
          <Icon name="back" size={24} stroke={2.4} />
        </button>
        <h2 className="text-subtitle font-extrabold">Écrire le tifinagh</h2>
      </div>

      {/* Stacked on a screen taller than wide; otherwise the slate on the left, the rest on the right. */}
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 pb-4 court:pb-2 cote:grid cote:grid-cols-2 cote:grid-rows-[minmax(0,1fr)_auto_auto_minmax(0,1fr)] cote:gap-x-8">
        <div className="flex-none cote:col-start-2 cote:row-start-2">
        {/* Les trois niveaux */}
        <div className="mt-2 flex gap-1.5">
          {NIVEAUX.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => changerNiveau(n)}
              className={`min-h-11 flex-1 rounded-xl border-2 px-2 py-1.5 text-caption font-extrabold transition ${
                niveau.id === n.id ? 'border-turquoise bg-turquoise/10 text-turquoise-deep' : 'border-line bg-cream text-ink-soft'
              }`}
            >
              {n.titre}
            </button>
          ))}
        </div>
        <p className="mt-1 text-center text-caption text-ink-soft">{niveau.detail}</p>

        {/* Ce qu'il faut écrire */}
        <div className="mt-3 text-center court:mt-1">
          <div className="text-body font-extrabold">
            {item.lat}
            {item.fr && <span className="font-bold text-ink-soft"> — {item.fr}</span>}
          </div>
          <div className="text-caption font-bold uppercase tracking-wide text-ink-soft">
            {index + 1} / {niveau.items.length}
          </div>
        </div>

        </div>

        {/* L'ardoise */}
        <div ref={refPlace} className="mt-3 grid min-h-[150px] flex-1 place-items-center court:mt-2 cote:col-start-1 cote:row-span-4 cote:row-start-1 cote:mt-0">
        <div className="relative" style={{ width: ardoise, height: ardoise }}>
          <canvas
            ref={canvasRef}
            onPointerDown={debut}
            onPointerMove={bouge}
            onPointerUp={fin}
            onPointerCancel={fin}
            onPointerLeave={fin}
            aria-label={`Ardoise pour écrire ${item.lat}`}
            className="block w-full touch-none rounded-2xl border-2 border-line bg-white"
            style={{ aspectRatio: '1 / 1' }}
          />
          {!prete && (
            <p className="absolute inset-0 grid place-items-center text-caption text-ink-soft">chargement…</p>
          )}
          {traces.length === 0 && prete && !note && (
            <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-caption text-ink-soft">
              suis la lettre grise avec ton doigt
            </p>
          )}
        </div>

        </div>

        <div className="flex-none cote:col-start-2 cote:row-start-3">
        {/* Retour, jamais une sanction */}
        {note && (
          <div
            className="animate-rise mx-auto mt-3 rounded-2xl border-2 px-3 py-2.5 text-center court:mt-2 court:py-1.5"
            style={{
              width: rem(COTE),
              maxWidth: '100%',
              borderColor: reussi ? 'var(--color-turquoise)' : 'var(--color-line)',
              background: reussi ? 'rgba(16,196,168,.08)' : 'transparent',
            }}
          >
            <div className="text-small font-extrabold" style={{ color: reussi ? 'var(--color-turquoise-deep)' : 'var(--color-ink)' }}>
              {reussi ? 'C’est ça !' : 'Presque — reprends le tracé'}
            </div>
            <div className="mt-0.5 text-caption leading-snug text-ink-soft">
              {reussi
                ? 'Le geste est là. Passe au suivant.'
                : note.rappel < note.precision
                  ? 'Il manque une partie de la lettre : couvre tout le gris.'
                  : 'Reste bien sur le gris, sans déborder.'}
            </div>
          </div>
        )}

        <div className="mx-auto mt-3 flex gap-2 court:mt-2" style={{ width: rem(COTE), maxWidth: '100%' }}>
          <button
            type="button"
            onClick={effacer}
            className="min-h-11 flex-1 rounded-xl border-2 border-line bg-cream py-2.5 text-small font-extrabold text-ink-soft"
          >
            Effacer
          </button>
          {reussi ? (
            <button
              type="button"
              onClick={suivant}
              className="min-h-11 flex-[2] rounded-xl bg-action py-2.5 text-small font-extrabold text-white shadow-[0_3px_0_var(--color-action-dark)]"
            >
              Suivant
            </button>
          ) : (
            <button
              type="button"
              onClick={verifier}
              disabled={traces.length === 0}
              className="min-h-11 flex-[2] rounded-xl bg-action py-2.5 text-small font-extrabold text-white shadow-[0_3px_0_var(--color-action-dark)] disabled:bg-sand-2 disabled:text-ink-soft disabled:shadow-none"
            >
              Vérifier
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={suivant}
          className="cible-44 mx-auto mb-2 mt-2 block text-caption font-bold text-ink-soft underline"
        >
          Passer celle-ci
        </button>

        {/* The advice gives its place to the verdict while there is one, and comes back after. */}
        {!note && (
        <div className="mt-4 flex items-center gap-2.5 rounded-2xl border border-line bg-sand px-3 py-2.5 court:mt-3 court:py-1.5">
          <Akermus height={56} state="curious" className="flex-none" />
          <p className="text-caption leading-snug text-ink-soft">
            {niveau.note ||
              'Le modèle reste visible : on n’est pas là pour tester ta mémoire, mais pour que ta main apprenne le geste. Rien n’est noté ni conservé.'}
          </p>
        </div>
        )}
        </div>
      </div>
    </div>
  )
}
