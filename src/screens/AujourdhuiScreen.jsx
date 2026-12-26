import { Avatar } from '../components/Avatar.jsx'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { YazMark } from '../components/Logo.jsx'
import { RECITS } from '../data/history.js'
import { verrouActif } from '../lib/abonnement.js'
import { useEffect, useState } from 'react'
import { sfx } from '../lib/sfx.js'
import { FlameIcon } from '../components/jewels/StatIcons.jsx'
import { rem } from '../lib/rem.js'
import { Icon } from '../components/Icon.jsx'
import { Ligne } from '../components/Ligne.jsx'
import { Tabzimt } from '../components/jewels/Tabzimt.jsx'
import { CHALLENGE } from '../data/economy.js'
import { NB_HISTOIRES } from '../data/histoires.js'

/**
 * Aujourd'hui — l'écran d'atterrissage de la refonte C (choix de Selim).
 *
 * Le rituel quotidien, orchestré : UN grand geste (« Continuer ma
 * leçon »), l'objectif du jour, le défi, ce que le cercle attend de toi,
 * un fait à savourer, la culture à portée — et c'est tout. Le chemin,
 * lui, est redevenu une carte qu'on consulte, dans son propre onglet.
 *
 * Discipline éditoriale (le risque identifié par le comité était de
 * recréer un fourre-tout) : CHAQUE bloc doit répondre à « qu'est-ce que
 * je fais MAINTENANT ? ». Ce qui ne s'y plie pas vit dans un autre
 * onglet.
 */

/** Salutation selon l'heure — sobre, sans figure. */
function salutation() {
  const h = new Date().getHours()
  if (h < 6) return 'Bonne nuit'
  if (h < 18) return 'Azul'
  return 'Timensiwin' // bonsoir
}

/** What the Amazigh greeting means — shown under it, so the first word of the day is understood. */
const SENS = { Azul: '« Bonjour »', Timensiwin: '« Bonsoir »' }

function TeteJour({ course, name, onLanguages, onNotifs, onProfile, notifCount, avatar }) {
  return (
    <div className="flex items-center gap-2 px-[18px] pt-7 pb-1">
      <button type="button" onClick={onLanguages} className="-my-3 flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left" aria-label={`Langue : ${course.name}. Changer de langue`}>
        <span className="h-2.5 w-2.5 flex-none rounded-full" style={{ background: course.accent }} />
        <span className="truncate text-caption font-extrabold">{course.name}</span>
        <span className="text-caption font-extrabold text-ink-soft">⌄</span>
      </button>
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

/**
 * Streak and daily goal, in one quiet line under the greeting. They used to sit lower: the goal as
 * a ring beside the challenge button, the streak only from the second day.
 */
function EtatDuJour({ streak = 0, value = 0, goal }) {
  if (!streak && !goal) return null
  const atteint = goal && value >= goal
  return (
    <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1.5 px-0.5">
      {streak >= 1 && (
        <span className="inline-flex items-center gap-1.5 text-small font-bold text-ink">
          <FlameIcon size={18} />
          {streak === 1 ? '1 jour de suite' : `${streak} jours de suite — ça compte.`}
        </span>
      )}
      {goal ? (
        <span className={`inline-flex items-center gap-1.5 text-small font-bold ${atteint ? 'text-turquoise-deep' : 'text-ink'}`}>
          <Icon name={atteint ? 'check' : 'target'} size={17} stroke={2.4} />
          {atteint ? 'Objectif atteint — Igerrez !' : 'Objectif du jour'}
          <span className="font-semibold tabular-nums text-ink-soft">{Math.min(value, goal)} / {goal} XP</span>
        </span>
      ) : null}
    </div>
  )
}

/**
 * The next stops of the current unit, on wide screens only: on a tablet the "Today" screen has
 * room to show where the lesson of the day leads. A tap opens the path.
 */
function SuiteDuChemin({ unite, etapes = [], onChemin }) {
  if (!etapes.length) return null
  return (
    <button
      type="button"
      onClick={onChemin}
      className="mt-3 hidden w-full rounded-2xl border border-line bg-white px-4 py-3 text-left sm:block"
    >
      <span className="block text-caption font-extrabold uppercase tracking-[0.12em] text-ink-soft">La suite du chemin{unite ? ` · ${unite}` : ''}</span>
      <span className="mt-3 flex justify-between gap-1">
        {etapes.slice(0, 5).map((n) => {
          const fait = n.status === 'done'
          const ici = n.status === 'current' || n.status === 'available'
          return (
            <span key={n.id} className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center">
              <span
                className={`grid h-11 w-11 place-items-center rounded-full ${
                  fait ? 'bg-turquoise text-white' : ici ? 'bg-coral-action text-white ring-4 ring-coral/20' : 'bg-sand-2 text-ink-soft'
                }`}
              >
                {n.type === 'chest' ? <Tabzimt size={26} className={fait || ici ? '' : 'opacity-60 grayscale'} /> : <Icon name={fait ? 'check' : ici ? 'chat' : 'lock'} size={20} stroke={2.4} />}
              </span>
              <span className={`w-full truncate text-caption font-extrabold ${fait || ici ? 'text-ink' : 'text-ink-soft'}`}>{n.type === 'chest' ? 'Coffre' : n.title}</span>
            </span>
          )
        })}
      </span>
    </button>
  )
}

/** Proposition d'installation (voir PathScreen d'origine — déplacée ici). */
function InstallCard() {
  const [dispo, setDispo] = useState(() => !!window.__installPrompt)
  useEffect(() => {
    const f = () => setDispo(true)
    window.addEventListener('tama-installable', f)
    return () => window.removeEventListener('tama-installable', f)
  }, [])
  if (!dispo) return null
  return (
    <button
      type="button"
      onClick={async () => {
        const p = window.__installPrompt
        if (!p) return
        p.prompt()
        await p.userChoice.catch(() => {})
        window.__installPrompt = null
        setDispo(false)
      }}
      className="mt-2.5 flex w-full items-center gap-2.5 rounded-2xl border-2 border-turquoise/40 bg-turquoise/5 px-3 py-2 text-left"
    >
      <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-turquoise text-white" aria-hidden="true">
        <svg width="16" height="16" style={{ width: rem(16), height: rem(16) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block text-caption font-extrabold">Installer Tama Speak</span>
        <span className="block text-caption leading-snug text-ink-soft">Sur ton écran d'accueil, comme une vraie app.</span>
      </span>
    </button>
  )
}

export function AujourdhuiScreen({
  course,
  name,
  avatar,
  notifCount = 0,
  xpTodayValue = 0,
  dailyGoalXp,
  streak = 0,
  leconCourante, // { node, unit } | null
  canChallenge = false,
  fait, // le fait du moment (rotation de la respiration)
  recitsLusCount = 0,
  histoiresLuesCount = 0,
  suite = null, // { unite, etapes } — the stops of the current unit, for the wide-screen strip
  suggestions = [], // notifications serveur actionnables (≤ 2)
  abonnement,
  onContinuer,
  onChemin,
  onChallenge,
  onQuiz,
  onHistoire,
  onHistoires,
  onTifinagh,
  onDictionnaire,
  onNotifs,
  onProfile,
  onLanguages,
  onAbonnement,
  onOuvrirNotif,
}) {
  // The lesson of the day within its unit — nothing for a chest, which is not a lesson.
  const lecons = (leconCourante?.unit?.lessons || []).filter((l) => l.type !== 'chest')
  const rang = leconCourante ? lecons.findIndex((l) => l.id === leconCourante.node.id) : -1
  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-[radial-gradient(130%_70%_at_50%_0%,rgba(16,196,168,0.10),var(--color-cream)_55%)]">
      <TeteJour
        course={course}
        name={name}
        onLanguages={onLanguages}
        onNotifs={onNotifs}
        onProfile={onProfile}
        notifCount={notifCount}
        avatar={avatar}
      />

      {/* On a screen wider than tall, two columns: the day (greeting, lesson, path) on the left, the
          other doors on the right. Everything is then in view without scrolling. */}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-6 court:pb-3 sm:pb-2 cote:grid cote:grid-cols-2 cote:grid-rows-[auto_1fr] cote:content-start cote:gap-x-5">
        <div className="cote:col-start-1 cote:row-start-1">
        {/* Le salut + Akermus, petit : on est chez soi. */}
        <div className="flex items-center gap-2 px-0.5">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-title font-extrabold leading-tight">
              {salutation()}{name ? `, ${name}` : ''} !
            </h2>
            {SENS[salutation()] && <p className="text-small font-semibold text-ink-soft">{SENS[salutation()]}</p>}
          </div>
          <Akermus height={64} state="idle" float className="flex-none" />
        </div>
        <EtatDuJour streak={streak} value={xpTodayValue} goal={dailyGoalXp} />

        {/* LE geste du jour : continuer sa leçon. Un seul grand bouton. */}
        <button
          type="button"
          onClick={() => {
            sfx.click()
            leconCourante ? onContinuer(leconCourante.node) : onChemin()
          }}
          className="mt-3 w-full rounded-2xl bg-action px-4 py-4 text-left text-white shadow-[0_5px_0_var(--color-action-dark)] transition-transform active:translate-y-[2px] active:shadow-[0_3px_0_var(--color-action-dark)]"
        >
          <span className="block text-caption font-extrabold uppercase tracking-[0.14em] opacity-90">
            {leconCourante ? `${leconCourante.unit?.unitLabel || ''} · ${leconCourante.unit?.title || ''}` : 'Ton parcours'}
          </span>
          <span className="mt-0.5 flex items-center justify-between gap-2">
            <span className="truncate text-subtitle font-extrabold">
              {leconCourante ? `Continuer — ${leconCourante.node.title}` : 'Voir le chemin'}
            </span>
            <Icon name="arrow" size={22} stroke={2.6} />
          </span>
          {/* Where this lesson stands in its unit: the bar fills with the lessons already done. */}
          {rang >= 0 && (
            <span className="mt-2.5 flex items-center gap-2.5 text-small font-bold">
              <span className="h-2 w-24 flex-none overflow-hidden rounded-full bg-black/20">
                <span className="block h-full rounded-full bg-white" style={{ width: `${(rang / lecons.length) * 100}%` }} />
              </span>
              Leçon {rang + 1} sur {lecons.length}
            </span>
          )}
        </button>

        </div>

        {/* On a tablet the challenge and the fact stand beside the list of doors. */}
        <div className="sm:grid sm:grid-cols-2 sm:items-start sm:gap-3 cote:col-start-2 cote:row-span-2 cote:row-start-1 cote:block">
          <div>
            {/* The daily challenge: its own row, with what it is made of. */}
            <button
              type="button"
              onClick={onChallenge}
              disabled={!canChallenge}
              className={`mt-3 flex min-h-14 w-full items-center gap-3 rounded-2xl border-2 px-3.5 py-2 text-left transition-transform ${
                canChallenge ? 'border-coral/40 bg-coral/5 active:scale-[0.98]' : 'border-line bg-cream'
              }`}
            >
              <span className={`grid h-9 w-9 flex-none place-items-center rounded-xl ${canChallenge ? 'bg-coral-action text-white' : 'bg-sand-2 text-ink-soft'}`} aria-hidden="true">
                <Icon name={canChallenge ? 'target' : 'check'} size={20} stroke={2.4} />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block text-body font-bold leading-snug ${canChallenge ? '' : 'text-ink-soft'}`}>{canChallenge ? 'Défi du jour' : 'Défi fait'}</span>
                {canChallenge && <span className="block text-small font-semibold text-ink-soft">{CHALLENGE.size} questions sur tes mots appris</span>}
              </span>
              {canChallenge && <Icon name="chevron" size={18} className="text-ink-soft" />}
            </button>

            {/* Ce que le cercle attend de toi — de vraies personnes d'abord. */}
            {suggestions.length > 0 && (
              <div className="mt-3 flex flex-col gap-2">
                {suggestions.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => onOuvrirNotif(n)}
                    className="flex w-full items-center gap-2.5 rounded-2xl border-2 border-coral/40 bg-coral/5 px-3 py-2.5 text-left transition-transform active:scale-[0.98]"
                  >
                    <span className="grid h-9 w-9 flex-none place-items-center rounded-xl bg-gradient-to-br from-coral to-coral-dark text-white">
                      <YazMark size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-small font-extrabold">{n.title}</span>
                      <span className="block truncate text-caption text-ink-soft">{n.body}</span>
                    </span>
                    <span className="flex-none text-caption font-extrabold text-danger-text">
                      {n.kind === 'demande-audio' ? 'Enregistrer →' : n.kind === 'defi' ? 'Jouer →' : 'Voir →'}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Le fait du moment — la respiration a aussi sa maison. */}
            {fait && (
              <div className="mt-3 rounded-2xl border border-turquoise/40 bg-white px-3.5 py-3">
                <span className="text-caption font-extrabold uppercase tracking-[0.12em] text-turquoise-deep">Le savais-tu ?</span>
                <p className="mt-1 text-small leading-snug text-ink">{fait.texte}</p>
                <button type="button" onClick={onQuiz} className="cible-44 mt-1.5 text-caption font-extrabold text-turquoise-deep underline">
                  Retrouve-le au quiz ⵣ
                </button>
              </div>
            )}
          </div>

          {/* The doors, in one list. The children's stories have their own: they used to be the
              third tab of the history screen. The dictionary keeps its sentence — it is the only
              view that crosses the five languages at once. */}
          <div className="mt-3 overflow-hidden rounded-2xl border border-line bg-cream">
            <Ligne icone="book" titre="Histoires pour enfants" detail={`${histoiresLuesCount} / ${NB_HISTOIRES} lues`} onClick={onHistoires} />
            <Ligne icone="clock" titre="Histoire des Amazighs" detail={`${recitsLusCount} / ${RECITS.length} récits lus`} onClick={onHistoire} />
            <Ligne icone={<span className="tifinagh text-[1.1875rem] font-extrabold leading-none">ⵣ</span>} titre="Écrire le tifinagh" onClick={onTifinagh} />
            <Ligne icone="search" titre="Dictionnaire" detail="Un mot, et ce qu’il devient dans les cinq langues" onClick={onDictionnaire} dernier />
          </div>
        </div>

        <div className="min-w-0 cote:col-start-1 cote:row-start-2">
        <SuiteDuChemin unite={suite?.unite} etapes={suite?.etapes} onChemin={onChemin} />

        {verrouActif(abonnement) && (
          <button
            type="button"
            onClick={onAbonnement}
            className="mt-2.5 flex w-full items-center gap-2.5 rounded-2xl border-2 border-turquoise/40 bg-turquoise/5 px-3 py-2 text-left transition-transform active:scale-[0.98]"
          >
            <span className="grid h-8 w-8 flex-none place-items-center rounded-lg bg-turquoise text-white" aria-hidden="true">
              <svg width="16" height="16" style={{ width: rem(16), height: rem(16) }} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3l2.6 5.6L21 9.4l-4.5 4.3 1.1 6.1L12 17l-5.6 2.8 1.1-6.1L3 9.4l6.4-.8z" />
              </svg>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-caption font-extrabold">Ouvrir tous les cours</span>
              <span className="block text-caption leading-snug text-ink-soft">
                {abonnement?.tarifs?.solo?.parMois ? `À partir de ${abonnement.tarifs.solo.parMois}, ` : ''}résiliable en un clic. Ou en famille, à 4.
              </span>
            </span>
            <span className="flex-none text-caption font-extrabold text-turquoise-deep">→</span>
          </button>
        )}

        <InstallCard />
        </div>
      </div>
    </div>
  )
}
