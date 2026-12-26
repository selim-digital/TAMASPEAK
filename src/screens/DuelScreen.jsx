import { useState } from 'react'
import { Button } from '../components/Button.jsx'
import { Volet, VOLETS } from '../components/Volets.jsx'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { Avatar } from '../components/Avatar.jsx'
import { Confetti } from '../components/Confetti.jsx'
import { scoreBar, shareText, duelInvite, duelReply, memoryInvite, memoryReply, motsInvite, motsReply, fmtTemps } from '../lib/share.js'
import { duelUrl, contentDigest, memeContenu } from '../lib/challenge.js'
import { sfx } from '../lib/sfx.js'

/**
 * Défi entre amis. Les deux joueurs répondent EXACTEMENT aux mêmes questions
 * (tirées d'une graine commune transportée par le lien), donc la comparaison
 * est honnête — sans qu'aucun serveur n'entre en jeu.
 *
 * Deux réserves sont désormais affichées au lieu d'être tues : le contenu du
 * cours peut avoir changé depuis la création du lien, et le score annoncé
 * n'est pas vérifiable sans serveur. Mieux vaut une comparaison qu'on sait
 * imparfaite qu'une comparaison faussée qui se présente comme exacte.
 */

/** Bandeau d'avertissement, discret mais lisible. */
function Reserve({ children }) {
  return (
    <p className="mt-3 w-full rounded-xl border border-coral/40 bg-coral/10 px-3 py-2 text-caption leading-snug text-ink">
      {children}
    </p>
  )
}

/**
 * Écran d'annonce : soit on lance un défi, soit on en reçoit un.
 * `duel.distant` = défi de cercle (serveur) : même mécanique de graine,
 * mais chacun sur SON téléphone et les scores gardés au serveur.
 */
export function DuelIntroScreen({ duel, course, avatar, onStart, onCancel }) {
  const incoming = duel?.correct != null
  const memory = duel?.jeu === 'memory'
  const mots = duel?.jeu === 'mots'
  const distant = duel?.distant
  const contenuIdentique = memeContenu(duel, course.challengePool())
  // Un score serveur n'est pas falsifiable dans une URL : le doute ne
  // concerne que les défis par lien.
  const scoreDouteux = incoming && !distant && duel.scoreVerifie === false

  return (
    <div className={`animate-enter flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 pb-6 pt-10 text-center court:pt-6 bg-[radial-gradient(120%_70%_at_50%_10%,rgba(255,111,97,0.16),var(--color-cream)_62%)] ${VOLETS}`}>
      <Volet>
      <Akermus height={120} state="curious" />

      {incoming ? (
        <>
          <h2 className="mt-3 text-title font-extrabold leading-tight">
            {duel.from
              ? `${duel.from} te défie${memory ? ' au Mémory' : mots ? ' aux mots croisés' : ''} !`
              : `Tu as reçu un défi${memory ? ' de Mémory' : mots ? ' de mots croisés' : ''} !`}
          </h2>
          <p className="mt-1.5 text-small leading-snug text-ink-soft">
            {memory ? (
              <>
                {duel.total} paires en <b className="text-ink">{course.name}</b> — exactement le même
                tapis de cartes que {duel.from ? ` ${duel.from}` : ' ton ami'}, et le moins de coups gagne.
              </>
            ) : mots ? (
              <>
                {duel.total} mots en <b className="text-ink">{course.name}</b> — exactement la même
                grille que {duel.from ? ` ${duel.from}` : ' ton ami'}, sans indices : la plus vite
                remplie gagne.
              </>
            ) : (
              <>
                {duel.size} questions en <b className="text-ink">{course.name}</b> — exactement les mêmes que
                {duel.from ? ` ${duel.from}` : ' ton ami'}.
              </>
            )}
          </p>
          <div className="mt-4 w-full rounded-2xl border border-line bg-cream px-4 py-3">
            <div className="text-caption font-extrabold uppercase tracking-wide text-ink-soft">
              {mots ? 'Temps' : 'Score'} {scoreDouteux ? 'annoncé' : 'à battre'}
            </div>
            <div className="mt-1 text-body font-extrabold tabular-nums">
              {memory ? `${duel.correct} coups pour ${duel.total} paires` : mots ? `${fmtTemps(duel.correct)} pour ${duel.total} mots` : (
                <>
                  {scoreBar(duel.correct, duel.total)} {duel.correct}/{duel.total}
                </>
              )}
            </div>
          </div>
          {scoreDouteux && (
            <Reserve>
              Ce score a été <b>modifié dans le lien</b>. Tu peux jouer quand même, mais la
              comparaison ne veut plus rien dire.
            </Reserve>
          )}
        </>
      ) : (
        <>
          <h2 className="mt-3 text-title font-extrabold leading-tight">
            {memory
              ? 'Défier un ami au Mémory'
              : mots
                ? 'Défier un ami aux mots croisés'
                : distant
                  ? `Défier ${distant.avec}`
                  : 'Défier un ami'}
          </h2>
          <p className="mt-1.5 max-w-[290px] text-small leading-snug text-ink-soft">
            {memory ? (
              <>
                Tu joues d’abord un tapis de <b className="text-ink">{duel.size} paires</b> en{' '}
                <b className="text-ink">{course.name}</b>, puis tu envoies le lien. Ton ami aura
                exactement les mêmes cartes — le moins de coups gagne.
              </>
            ) : mots ? (
              <>
                Tu remplis d’abord une petite grille en <b className="text-ink">{course.name}</b>,
                chrono en marche et sans indices, puis tu envoies le lien. Ton ami aura exactement
                la même — la plus vite remplie gagne.
              </>
            ) : (
              <>
                Tu réponds d’abord à <b className="text-ink">5 questions</b> en{' '}
                <b className="text-ink">{course.name}</b>
                {distant ? (
                  <>
                    , puis {distant.avec} reçoit le défi <b className="text-ink">sur son téléphone</b> —
                    exactement les mêmes questions.
                  </>
                ) : (
                  <>, puis tu envoies le lien. Ton ami aura exactement les mêmes.</>
                )}
              </>
            )}
          </p>
        </>
      )}

      {incoming && !contenuIdentique && (
        <Reserve>
          Le cours de {course.name} a été <b>enrichi depuis</b> l’envoi de ce défi : tes questions ne
          seront pas exactement les mêmes. À jouer pour le plaisir, pas pour départager.
        </Reserve>
      )}

      </Volet>

      <div className="min-h-4 flex-1 couche:hidden" />

      <Volet>

      <div className="flex w-full flex-col gap-2">
        <Button variant="primary" onClick={onStart}>
          {incoming ? 'Relever le défi' : 'C’est parti'}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Plus tard
        </Button>
      </div>

      <p className="mt-3 text-caption leading-snug text-ink-soft">
        {distant
          ? 'Défi de cercle : chacun joue sur son téléphone, les scores sont gardés pour vous deux.'
          : 'Le défi voyage entièrement dans le lien — aucun compte, aucun serveur.'}
      </p>
      </Volet>
    </div>
  )
}

/** Écran de résultat : score seul (défi lancé) ou comparaison (défi relevé). */
export function DuelResultScreen({ duel, course, result, name, avatar, onDone }) {
  const [flash, setFlash] = useState(null)
  const distant = duel?.distant
  const replying = duel?.correct != null
  const memory = duel?.jeu === 'memory'
  const mots = duel?.jeu === 'mots'
  const theirs = duel?.correct ?? 0
  // Au Mémory le « score » est un nombre de COUPS, aux mots croisés un
  // TEMPS : c'est le plus petit qui gagne — l'inverse du défi de questions.
  const mine = memory ? result.coups : mots ? result.secondes : result.correct
  const total = memory ? result.paires : mots ? result.mots : result.total
  const won = replying && (memory || mots ? mine < theirs : mine > theirs)
  const tie = replying && mine === theirs
  /** Le score d'un joueur, dans l'unité du jeu. */
  const fmtScore = (val, tot) =>
    memory ? `${val} coups` : mots ? fmtTemps(val) : `${scoreBar(val, tot)} ${val}/${tot}`

  async function send() {
    sfx.click()
    // L'empreinte est calculée À L'ÉMISSION : c'est l'état du cours au moment
    // où le lien part qui fait foi, et que le destinataire pourra comparer.
    const lien = duelUrl({
      lang: course.id,
      seed: duel.seed,
      size: duel.size,
      correct: mine,
      total,
      from: name,
      version: contentDigest(course.challengePool()),
      jeu: duel.jeu,
    })
    const texte = memory
      ? replying
        ? memoryReply({ name: duel.from, courseName: course.name, mine, theirs, paires: total })
        : memoryInvite({ name, courseName: course.name, coups: mine, paires: total })
      : mots
        ? replying
          ? motsReply({ name: duel.from, courseName: course.name, mine, theirs, mots: total })
          : motsInvite({ name, courseName: course.name, temps: mine, mots: total })
        : replying
          ? duelReply({ name: duel.from, courseName: course.name, mine, theirs, total: result.total })
          : duelInvite({ name, courseName: course.name, correct: mine, total: result.total })
    const res = await shareText(texte, lien)
    setFlash(
      res === 'copied'
        ? replying
          ? 'Réponse copiée — colle-la à ton ami'
          : 'Lien copié — envoie-le à ton ami'
        : res === 'failed'
          ? 'Partage indisponible'
          : null,
    )
    setTimeout(() => setFlash(null), 2600)
  }

  return (
    <div className={`animate-enter relative flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-6 pb-6 pt-10 text-center court:pt-6 bg-[radial-gradient(120%_70%_at_50%_10%,rgba(255,111,97,0.16),var(--color-cream)_62%)] ${VOLETS}`}>
      {(won || tie || !replying) && <Confetti count={30} />}

      <Volet>
      <Akermus height={128} state={replying && !won && !tie ? 'console' : 'celebrate'} />

      <h2 className="mt-3 text-title font-extrabold leading-tight">
        {replying
          ? won
            ? 'Tu as gagné !'
            : tie
              ? 'Égalité !'
              : 'Presque !'
          : distant
            ? `Défi envoyé à ${distant.avec}`
            : 'Ton défi est prêt'}
      </h2>

      {distant && !replying && (
        <p className="mt-1.5 text-caption leading-snug text-ink-soft">
          {distant.avec} vient de recevoir une notification — tu seras prévenu·e dès qu’il ou elle
          aura joué.
        </p>
      )}

      </Volet>

      <Volet>
      <div className="mt-4 w-full rounded-2xl border border-line bg-cream px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Avatar id={avatar} size={34} />
          <span className="flex-1 text-left text-small font-extrabold">{name || 'Toi'}</span>
          <span className="text-small font-extrabold tabular-nums">{fmtScore(mine, total)}</span>
        </div>
        {replying && (
          <div className="mt-2 flex items-center gap-2.5 border-t border-line pt-2">
            <span className="grid h-[34px] w-[34px] flex-none place-items-center rounded-full border border-line bg-sand text-small font-extrabold text-ink-soft">
              {(duel.from || '?').slice(0, 1).toUpperCase()}
            </span>
            <span className="flex-1 text-left text-small font-extrabold">
              {duel.from || 'Ton ami'}
              {duel.scoreVerifie === false && (
                <span className="ml-1 text-caption font-bold text-coral-dark">score annoncé</span>
              )}
            </span>
            <span className="text-small font-extrabold tabular-nums text-ink-soft">{fmtScore(theirs, duel.total)}</span>
          </div>
        )}
      </div>

      <div className="min-h-4 flex-1 couche:flex-none" />

      <div className="flex w-full flex-col gap-2">
        {/* Défi de cercle : le serveur a déjà tout transmis, rien à partager. */}
        {distant ? (
          <Button variant="primary" onClick={onDone}>
            Retour au chemin
          </Button>
        ) : (
          <>
            <Button variant="primary" onClick={send}>
              {replying ? 'Renvoyer mon score' : 'Envoyer le défi'}
            </Button>
            <Button variant="ghost" onClick={onDone}>
              Retour au chemin
            </Button>
          </>
        )}
      </div>

      {flash && <p className="animate-rise mt-3 text-caption font-bold text-turquoise-deep">{flash}</p>}
      </Volet>
    </div>
  )
}
