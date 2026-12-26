import { useEffect, useRef, useState } from 'react'
import { TopBar } from '../components/TopBar.jsx'
import { LessonNode } from '../components/LessonNode.jsx'
import { landOf } from '../data/journey.js'
import { recitDe } from '../data/voyage.js'
import { cheerFor, FAMILY } from '../components/mascots/Family.jsx'
import { sfx } from '../lib/sfx.js'
import { Avatar } from '../components/Avatar.jsx'
import { rem } from '../lib/rem.js'

/** Position horizontale du nœud i sur le chemin sinueux. */
const offsetOf = (i) => Math.round(Math.sin(i * 0.9) * 66)

/** Trame de losanges en filigrane (motif G1, tissage kabyle) sur tout le chemin. */
function Filigree() {
  return (
    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
      <defs>
        <pattern id="tama-losanges" width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M14 4 L24 14 L14 24 L4 14 Z" fill="none" stroke="var(--color-turquoise-deep)" strokeWidth="1.1" opacity=".07" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#tama-losanges)" />
    </svg>
  )
}

/** Sentier pointillé reliant deux nœuds consécutifs (motif G3).
 *  NB : la fin de courbe passe derrière l'info-bulle « Commencer ! » du nœud
 *  courant — masquée par le fond encre de la bulle, choix assumé. */
function Connector({ from, to }) {
  return (
    <svg width="264" height="26" style={{ width: rem(264), height: rem(26) }} viewBox="0 0 264 26" className="pointer-events-none overflow-visible" aria-hidden="true">
      <path
        d={`M${132 + from} -8 C ${132 + from} 8, ${132 + to} 18, ${132 + to} 34`}
        fill="none"
        stroke="var(--color-turquoise)"
        strokeOpacity=".3"
        strokeWidth="7"
        strokeLinecap="round"
        strokeDasharray="0.1 13"
      />
    </svg>
  )
}

/** Bannière d'unité illustrée par son paysage + voile turquoise lisible
 *  + fine barre de progression de l'unité (motivation !). */
function UnitBanner({ unit, land, progress = 0 }) {
  return (
    <div className="relative mb-1 h-[86px] overflow-hidden rounded-2xl shadow-[0_8px_18px_-10px_rgba(10,122,105,.55)]">
      <img src={land.img} alt="" className="absolute inset-0 h-full w-full object-cover" />
      <div className="absolute inset-0 bg-[linear-gradient(100deg,rgba(10,122,105,.88),rgba(10,122,105,.48)_55%,rgba(30,37,48,.16))]" />
      <div className="relative px-4 py-3 text-white">
        <div className="text-caption font-bold uppercase tracking-[0.14em] opacity-90">
          {unit.level} · {unit.unitLabel} — {land.region}
        </div>
        <div className="mt-0.5 text-body font-extrabold drop-shadow-sm">{unit.title}</div>
      </div>
      <div className="absolute inset-x-0 bottom-0 h-[5px] bg-black/15">
        <div
          className="h-full rounded-r-full bg-yellow-vif transition-all duration-700"
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  )
}

/**
 * Une unité que l'abonnement n'ouvre pas encore.
 *
 * Elle reste VISIBLE — bannière, titre, paysage : on doit voir ce qu'il y a
 * après, c'est même toute la raison de payer. Seules les leçons cèdent la
 * place à cette carte. Le ton n'accuse pas et ne presse pas : la règle du
 * produit vaut aussi quand on demande de l'argent.
 */
function UniteVerrouillee({ unit, onAbonnement }) {
  const lecons = unit.lessons.filter((l) => l.type !== 'chest').length
  return (
    <button
      type="button"
      onClick={onAbonnement}
      className="mx-auto mt-3 mb-4 flex w-full max-w-[280px] items-center gap-2.5 rounded-2xl border-2 border-line bg-cream px-3 py-3 text-left transition-transform active:scale-[0.98]"
    >
      <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-sand-2 text-ink-soft" aria-hidden="true">
        <svg width="17" height="17" style={{ width: rem(17), height: rem(17) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          <rect x="4.5" y="10.5" width="15" height="10" rx="3" />
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5" />
        </svg>
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-small font-extrabold">
          {lecons} leçon{lecons > 1 ? 's' : ''} de plus, ici
        </span>
        <span className="block text-caption leading-snug text-ink-soft">
          Ouvre tous les cours — et emmène ta famille avec toi.
        </span>
      </span>
      <span className="flex-none text-caption font-extrabold text-turquoise-deep">Voir →</span>
    </button>
  )
}

/** Avancement d'une unité (leçons faites / leçons totales, coffres exclus). */
function progressOf(unit) {
  const lessons = unit.lessons.filter((l) => l.type !== 'chest')
  if (!lessons.length) return 0
  return lessons.filter((l) => l.status === 'done').length / lessons.length
}

/**
 * L'ÉTAPE DU VOYAGE — parcours bêta seulement.
 *
 * Trois choses, dans cet ordre : qui accompagne, ce qui se passe ici, et qui
 * on rencontre. Le texte d'escale ne fait JAMAIS référence à un rang (« après
 * le Rif », « déjà quatre régions ») — l'ordre des paysages change selon la
 * langue étudiée, et c'est la troupe qui porte le fil, pas la carte.
 *
 * Aux grandes étapes, Setti et Jeddi reparaissent. Leur venue EST le signal
 * du seuil : pas besoin d'un écran « niveau supérieur » pour l'annoncer.
 */
function EtapeVoyage({ unitIndex, land, memeLieu = false }) {
  const { seuil, escale, hote, presents } = recitDe(unitIndex, land.id)
  // Le voyage compte onze paysages pour treize unités : `landOf` s'arrête sur
  // le dernier, et les unités qui suivent se jouent donc au MÊME endroit.
  // On n'y rejoue ni l'arrivée ni la présentation de l'hôte — on n'arrive pas
  // deux fois quelque part. Le seuil, lui, reste : c'est l'arc, pas le lieu.
  const arrivee = memeLieu ? null : escale
  const rencontre = memeLieu ? null : hote
  if (!arrivee && !seuil) return null
  const gens = presents.map((id) => FAMILY.find((m) => m.id === id)).filter(Boolean)

  return (
    <div className="animate-rise mb-1.5 mt-2 rounded-2xl border border-line bg-cream px-3 py-2.5">
      {/* La troupe. Silhouettes seules, en petit : on montre QUI est là, on
          ne rejoue pas la galerie des personnages. */}
      <div className="flex items-end gap-0.5" aria-label={`Avec toi : ${gens.map((g) => g.name).join(', ')}`}>
        {gens.map((m) => (
          <span key={m.id} className="fam-anim flex-none" aria-hidden="true">
            <m.Comp height={34} />
          </span>
        ))}
      </div>

      {seuil && (
        <>
          <div className="mt-1 text-caption font-extrabold uppercase tracking-[0.14em] text-coral-dark">
            {seuil.titre}
          </div>
          <p className="mt-0.5 text-caption leading-relaxed text-ink">{seuil.texte}</p>
        </>
      )}

      {arrivee && (
        <p className={`text-caption leading-relaxed text-ink-soft ${seuil ? 'mt-1.5' : 'mt-1'}`}>{arrivee}</p>
      )}

      {rencontre && (
        <p className="mt-1.5 text-caption leading-snug text-ink-soft">
          <b className="text-turquoise-deep">{rencontre.nom}</b> — {rencontre.metier}.
        </p>
      )}
    </div>
  )
}

/** Un membre de la famille encourage l'élève près de sa leçon en cours
 *  (animé, et cliquable pour faire connaissance). */
function FamilyCheer({ cheer, onOpen }) {
  if (!cheer) return null
  const { member, message } = cheer
  return (
    <div className="animate-rise mb-1 mt-2 flex items-end gap-2 px-1">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Faire connaissance avec ${member.name}`}
        className="fam-anim flex-none cursor-pointer"
      >
        <member.Comp height={62} />
      </button>
      <div className="relative mb-2 flex-1 rounded-2xl rounded-bl-md border border-line bg-cream p-2.5 text-caption font-semibold leading-snug">
        <b className="text-turquoise-deep">{member.name}</b> — {message}
      </div>
    </div>
  )
}

/** Bandeau du haut : langue en cours à gauche, avatar (profil) à droite. */
function TopRow({ course, onOpen, onProfile, onNotifs, notifCount = 0, avatar }) {
  if (!course) return null
  return (
    <div className="flex items-center gap-2 px-[18px] pt-7 pb-0.5">
      <button
        type="button"
        onClick={onOpen}
        className="-my-3 flex min-h-11 flex-1 items-center gap-2 text-left"
        aria-label={`Langue : ${course.name}. Changer de langue`}
      >
        <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: course.accent }} />
        <span className="text-caption font-extrabold">{course.name}</span>
        {course.autonym !== course.name && <span className="text-caption font-bold text-ink-soft">{course.autonym}</span>}
        <span className="text-caption font-extrabold text-ink-soft">⌄</span>
      </button>
      {/* La cloche : badge corail tant qu'il reste du non-lu. */}
      <button
        type="button"
        onClick={onNotifs}
        aria-label={notifCount > 0 ? `Notifications — ${notifCount} non lues` : 'Notifications'}
        className="relative -my-3 -mx-1.5 grid h-11 w-11 flex-none place-items-center text-ink-soft transition-transform active:scale-90"
      >
        <svg width="20" height="20" style={{ width: rem(20), height: rem(20) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 1 1 12 0c0 4 1.6 5.4 2.4 6.2.3.3.1.8-.4.8H4c-.5 0-.7-.5-.4-.8C4.4 14.4 6 13 6 9z" />
          <path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
        {notifCount > 0 && (
          <span className="absolute right-1 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-coral px-0.5 text-caption font-extrabold text-white">
            {notifCount > 9 ? '9+' : notifCount}
          </span>
        )}
      </button>
      <button type="button" onClick={onProfile} aria-label="Mon profil" className="-my-2 -mr-1.5 grid h-11 w-11 flex-none place-items-center">
        <Avatar id={avatar} size={30} />
      </button>
    </div>
  )
}

export function PathScreen({
  course,
  units,
  xp,
  gems,
  streak,
  cheerCount = 0,
  // La leçon en cours { node, unit } — pour le bouton fixe « Continuer ».
  leconCourante = null,
  onSelectLesson,
  onOpenChest,
  onFamily,
  onLanguages,
  onProfile,
  onNotifs,
  onAbonnement,
  // Verrou d'abonnement : rend `true` tant qu'on ne sait pas (hors-ligne,
  // serveur muet, boutique fermée) — le doute profite toujours à l'élève.
  uniteOuverte = () => true,
  notifCount = 0,
  avatar,
}) {
  const cheer = cheerFor(cheerCount)
  const scrollerRef = useRef(null)
  // Tap sur une leçon encore verrouillée : on RÉPOND (signalé par Selim —
  // un tap muet ressemble à une panne). L'indice s'efface tout seul.
  const [indice, setIndice] = useState(null)

  // À l'ouverture, on se place sur la leçon en cours plutôt qu'en haut du
  // chemin : avec dix unités, l'élève ne doit pas avoir à se chercher.
  // On calcule la position nous-mêmes plutôt que d'utiliser scrollIntoView,
  // qui se laisse interrompre par les animations d'entrée des nœuds.
  useEffect(() => {
    const placer = () => {
      const zone = scrollerRef.current
      const cible = zone?.querySelector('[data-courant="1"]')
      if (!zone || !cible) return
      // On mesure par rectangles : offsetTop se rapporterait au conteneur de
      // l'unité (positionné), pas à la zone de défilement.
      const zoneBox = zone.getBoundingClientRect()
      const cibleBox = cible.getBoundingClientRect()
      const ecart = cibleBox.top - zoneBox.top - zone.clientHeight / 2 + cibleBox.height / 2
      // Positionnement INSTANTANÉ : un défilement animé se fait interrompre par
      // l'entrée échelonnée des nœuds, et l'élève n'a de toute façon aucune
      // raison de regarder l'écran défiler sur dix unités.
      zone.scrollTop = Math.max(0, zone.scrollTop + ecart)
    }
    // Appel direct (la mise en page est déjà calculée après le commit), plus un
    // rattrapage différé — requestAnimationFrame ne conviendrait pas : il ne se
    // déclenche pas dans un onglet qui n'est pas peint.
    placer()
    const t = setTimeout(placer, 120)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course?.id])

  function handleNode(node) {
    if (node.type === 'chest') {
      if (node.status === 'available') onOpenChest?.(node)
      else if (node.status === 'locked') montrerIndice(node)
    } else if (node.status === 'current') {
      onSelectLesson?.(node)
    } else if (node.status === 'locked') {
      montrerIndice(node)
    }
  }

  function montrerIndice(node) {
    sfx.click()
    setIndice(
      node.type === 'chest'
        ? 'Ce cadeau s’ouvrira en avançant sur le chemin.'
        : `« ${node.title} » s’ouvrira après les leçons précédentes — « Continuer » t’emmène à la tienne.`,
    )
    clearTimeout(montrerIndice.t)
    montrerIndice.t = setTimeout(() => setIndice(null), 2800)
  }

  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream">
      <TopRow
        course={course}
        onOpen={onLanguages}
        onProfile={onProfile}
        onNotifs={onNotifs}
        notifCount={notifCount}
        avatar={avatar}
      />
      <TopBar streak={streak} xp={xp} gems={gems} />

      {/* Refonte C : le chemin est rendu à sa raison d'être — tout le
          sommaire (défi, jeux, cercle, culture, objectif, abonnement…)
          vit désormais dans la barre d'onglets et l'écran Aujourd'hui.
          Ici : la carte du voyage, plein écran, et UN bouton fixe pour
          continuer sa leçon. */}

      {indice && (
        <p className="animate-rise mx-3.5 mb-1 rounded-xl border border-turquoise/40 bg-turquoise/10 px-3 py-2 text-center text-caption font-bold leading-snug text-ink">
          {indice}
        </p>
      )}

      <div ref={scrollerRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 pb-16">
        {/* The path is a map one travels through: its stops keep their size on a short screen. */}
        <div className="relative" style={{ '--dessin': 1 }}>
          <Filigree />
          {units.map((unit, unitIndex) => {
            const land = landOf(unitIndex, course?.land)
            const progress = progressOf(unit)
            const ouverte = uniteOuverte(unitIndex)
            const hasCurrent = ouverte && unit.lessons.some((l) => l.status === 'current' || l.status === 'available')
            return (
              <div key={unit.id} className="relative mb-2">
                <UnitBanner unit={unit} land={land} progress={progress} />
                {/* Le récit ne s'affiche que sur le parcours bêta, et
                    uniquement sur les unités ouvertes : raconter une étape
                    qu'on ne peut pas jouer serait une vitrine, pas une
                    histoire. */}
                {course?.beta && ouverte && (
                  <EtapeVoyage
                    unitIndex={unitIndex}
                    land={land}
                    memeLieu={unitIndex > 0 && landOf(unitIndex - 1, course?.land).id === land.id}
                  />
                )}
                {hasCurrent && <FamilyCheer cheer={cheer} onOpen={onFamily} />}
                {/* Les nœuds d'une unité verrouillée ne sont pas rendus du
                    tout (plutôt que masqués) : le placement automatique à
                    l'ouverture cherche `data-courant` et se poserait sinon
                    sur une leçon invisible. */}
                {ouverte ? (
                  <div className="flex flex-col items-center py-5">
                    {unit.lessons.map((node, i) => (
                      <div
                        key={node.id}
                        data-courant={node.status === 'current' || node.status === 'available' ? '1' : undefined}
                        className="flex flex-col items-center"
                      >
                        {i > 0 && <Connector from={offsetOf(i - 1)} to={offsetOf(i)} />}
                        <div className="animate-enter" style={{ animationDelay: `${i * 60}ms` }}>
                          <LessonNode node={node} offset={offsetOf(i)} onClick={() => handleNode(node)} unitProgress={progress} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <UniteVerrouillee unit={unit} onAbonnement={onAbonnement} />
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* LE geste principal, toujours sous le pouce (avis du comité UX) :
          plus besoin de chercher le nœud courant sur le sentier sinueux. */}
      {leconCourante && (
        <div className="flex-none border-t border-line bg-cream/95 px-3.5 py-2 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => {
              sfx.click()
              // `leconCourante` IS the lesson to play (or the chest to open): it is chosen from the
              // learner's progress. Its node, though, is the raw course node, whose `status` is the
              // static value from the data file — 'locked' for every lesson but the first. Routing
              // it through handleNode (which reads that status) made this button answer "this
              // lesson will open later" from the second lesson on. So we act on it directly.
              if (leconCourante.node.type === 'chest') onOpenChest?.(leconCourante.node)
              else onSelectLesson?.(leconCourante.node)
            }}
            className="flex w-full items-center justify-between gap-2 rounded-2xl bg-action px-4 py-3 text-white shadow-[0_4px_0_var(--color-action-dark)] transition-transform active:translate-y-[2px] active:shadow-[0_2px_0_var(--color-action-dark)]"
          >
            <span className="truncate text-small font-extrabold">Continuer — {leconCourante.node.title}</span>
            <span className="flex-none text-body" aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </div>
  )
}
