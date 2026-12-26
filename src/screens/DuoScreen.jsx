import { useEffect, useState } from 'react'
import { Avatar, AVATARS } from '../components/Avatar.jsx'
import { ExerciseChoice } from '../components/ExerciseChoice.jsx'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { Scene } from '../components/illustrations/Scenes.jsx'
import { seededPick, makeSeed, ordreDesChoix } from '../lib/challenge.js'
import { DUO_TOURS as TOURS } from '../data/economy.js'
import { playWord } from '../lib/audio.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../components/Icon.jsx'
import { rem } from '../lib/rem.js'

const LETTERS = ['A', 'B', 'C', 'D']

/** Les deux joueurs ont chacun leur couleur, pour ne jamais se tromper de tour. */
const COULEURS = [
  { nom: 'turquoise', bg: 'var(--color-turquoise)', ombre: 'var(--color-turquoise-dark)' },
  { nom: 'coral', bg: 'var(--color-coral)', ombre: 'var(--color-coral-dark)' },
]

function ChoixAvatar({ valeur, onChange, exclu }) {
  return (
    <div className="mt-1 flex justify-between gap-1">
      {AVATARS.filter((a) => a.id !== exclu).map((a) => (
        <button
          key={a.id}
          type="button"
          onClick={() => {
            onChange(a.id)
            sfx.click()
          }}
          aria-label={a.name}
          className={`min-w-0 rounded-full border-2 transition ${
            valeur === a.id ? 'border-turquoise' : 'border-transparent'
          }`}
        >
          <Avatar id={a.id} size={36} className="border-0" />
        </button>
      ))}
    </div>
  )
}

/**
 * « À deux » — deux personnes apprennent sur le même téléphone, en alternant
 * question par question.
 *
 * C'est la seule chose que Duolingo ne peut pas faire : son offre famille
 * n'est qu'une facture partagée, chacun jouant seul de son côté. Ici, un
 * parent et son enfant, ou deux frères, se passent l'appareil — et c'est
 * exactement la situation de transmission qu'on cherche à provoquer.
 *
 * La série est figée par une graine partagée (`seededPick`) : les deux
 * joueurs répondent aux mêmes questions, dans le même ordre, donc le score
 * veut dire quelque chose.
 *
 * Ni cœurs ni vies : perdre son tour parce qu'on s'est trompé ferait
 * exactement l'inverse de ce qu'on veut quand un enfant joue contre son père.
 */
export function DuoScreen({ course, joueurParDefaut, onBack }) {
  const [phase, setPhase] = useState('setup')
  const [joueurs, setJoueurs] = useState([
    { nom: joueurParDefaut?.name || '', avatar: joueurParDefaut?.avatar || 'akermus', score: 0 },
    { nom: '', avatar: 'yemma', score: 0 },
  ])
  const [exercices, setExercices] = useState([])
  const [index, setIndex] = useState(0)
  const [choisi, setChoisi] = useState(null)
  const [repondu, setRepondu] = useState(false)

  const tour = index % 2 // 0 = joueur A, 1 = joueur B
  const ex = exercices[index]
  const couleur = COULEURS[tour]

  // Les exercices « écoute » se jouent d'abord à l'oreille. A word that has no recording cannot be
  // played by ear: it is shown instead (`sansSon`), so the turn can still be played.
  const [sansSon, setSansSon] = useState(false)
  useEffect(() => {
    setSansSon(false)
    if (phase === 'play' && ex?.audio) playWord(ex.word, course.id).then((mode) => mode === 'none' && setSansSon(true))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase])

  function majJoueur(i, champ, valeur) {
    setJoueurs((j) => j.map((p, k) => (k === i ? { ...p, [champ]: valeur } : p)))
  }

  function lancer() {
    const pool = course.challengePool()
    const graine = makeSeed()
    // The order of the choices is settled here, once per game: "Rejouer" draws a new one.
    setExercices(
      seededPick(pool, TOURS, graine).map((e, i) => ({ ...e, choices: ordreDesChoix(e.choices, `${graine}:choix:${i}`) })),
    )
    setJoueurs((j) => j.map((p) => ({ ...p, score: 0 })))
    setIndex(0)
    setChoisi(null)
    setRepondu(false)
    setPhase('play')
    sfx.hello()
  }

  function valider() {
    if (repondu || choisi === null) return
    const juste = choisi === ex.answer
    setRepondu(true)
    if (juste) {
      setJoueurs((j) => j.map((p, k) => (k === tour ? { ...p, score: p.score + 1 } : p)))
      sfx.correct()
      sfx.pop(0.3)
    } else {
      sfx.wrong()
    }
  }

  function suivant() {
    if (index === exercices.length - 1) {
      setPhase('result')
      sfx.complete()
      return
    }
    setIndex((i) => i + 1)
    setChoisi(null)
    setRepondu(false)
  }

  const etatChoix = (c) => {
    if (!repondu) return choisi === c ? 'selected' : 'idle'
    if (c === ex.answer) return 'correct'
    if (c === choisi) return 'wrong'
    return 'dim'
  }

  const nomDe = (i) => joueurs[i].nom.trim() || (i === 0 ? 'Joueur 1' : 'Joueur 2')

  /* ---------------------------------------------------------------- */
  /* Mise en place                                                     */
  /* ---------------------------------------------------------------- */
  if (phase === 'setup') {
    return (
      <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream">
        <div className="flex items-center gap-3 px-4 pt-8 pb-1">
          <button type="button" onClick={onBack} aria-label="Retour" className="-my-2 -ml-3 -mr-1.5 grid h-11 w-11 flex-none place-items-center rounded-full text-ink-soft">
            <Icon name="back" size={24} stroke={2.4} />
          </button>
          <h2 className="text-subtitle font-extrabold">À deux</h2>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pb-8 court:pb-3">
          <div className="mt-2 flex items-start gap-2.5 rounded-2xl border border-line bg-sand px-3 py-3">
            <Akermus height={64} state="curious" className="flex-none" />
            <p className="text-caption leading-snug text-ink">
              Un seul téléphone, deux joueurs : vous répondez chacun votre tour, aux{' '}
              <strong>mêmes {TOURS} questions</strong>.
              <span className="mt-1 block text-ink-soft">
                Pas de cœurs, pas de vies. Se tromper ne fait perdre que le point.
              </span>
            </p>
          </div>

          <div className="cote:grid cote:grid-cols-2 cote:gap-4">
          {joueurs.map((p, i) => (
            <div
              key={i}
              className="mt-4 min-w-0 rounded-2xl court:mt-2.5 court:py-2 border-2 px-3.5 py-3"
              style={{ borderColor: COULEURS[i].bg }}
            >
              <div className="flex items-center gap-2.5">
                <Avatar id={p.avatar} size={44} />
                <div className="flex-1">
                  <label
                    htmlFor={`joueur-${i}`}
                    className="text-caption font-extrabold uppercase tracking-wide"
                    style={{ color: COULEURS[i].bg }}
                  >
                    Joueur {i + 1}
                  </label>
                  <input
                    id={`joueur-${i}`}
                    value={p.nom}
                    onChange={(e) => majJoueur(i, 'nom', e.target.value.slice(0, 16))}
                    placeholder={i === 0 ? 'Ton prénom' : 'Son prénom'}
                    className="mt-0.5 w-full rounded-xl border-2 border-line bg-white px-3 py-2 text-small font-bold outline-none focus:border-turquoise"
                  />
                </div>
              </div>
              <ChoixAvatar
                valeur={p.avatar}
                exclu={joueurs[1 - i].avatar}
                onChange={(v) => majJoueur(i, 'avatar', v)}
              />
            </div>
          ))}
          </div>

          <button
            type="button"
            onClick={lancer}
            className="mt-5 w-full court:mt-3 rounded-2xl bg-action py-3 text-body font-extrabold text-white shadow-[0_4px_0_var(--color-action-dark)]"
          >
            Commencer
          </button>
          <p className="mt-3 text-center text-caption leading-snug text-ink-soft court:mt-2">
            Rien n’est envoyé : la partie se joue entièrement sur cet appareil.
          </p>
        </div>
      </div>
    )
  }

  /* ---------------------------------------------------------------- */
  /* Résultat                                                          */
  /* ---------------------------------------------------------------- */
  if (phase === 'result') {
    const [a, b] = joueurs
    const egalite = a.score === b.score
    const gagnant = a.score > b.score ? 0 : 1
    return (
      <div className="animate-enter flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto bg-cream px-5 text-center couche:flex-row couche:gap-8">
        <div className="contents couche:my-auto couche:flex couche:flex-1 couche:flex-col couche:items-center">
        <Akermus height={110} state="celebrate" float />
        <h2 className="mt-3 text-title font-extrabold">
          {egalite ? 'Égalité !' : `Bravo ${nomDe(gagnant)} !`}
        </h2>
        <p className="mt-1 text-caption text-ink-soft">
          {egalite ? 'Vous avez fait le même score.' : 'Mais l’important, c’est d’avoir joué ensemble.'}
        </p>
        </div>

        <div className="contents couche:my-auto couche:block couche:flex-1">

        <div className="mt-6 flex w-full gap-3 couche:mt-0">
          {joueurs.map((p, i) => (
            <div
              key={i}
              className="flex-1 rounded-2xl border-2 px-2 py-3"
              style={{ borderColor: COULEURS[i].bg, background: !egalite && gagnant === i ? `${COULEURS[i].bg}14` : 'transparent' }}
            >
              <Avatar id={p.avatar} size={44} className="mx-auto" />
              <div className="mt-1.5 truncate text-caption font-extrabold">{nomDe(i)}</div>
              <div className="text-display font-extrabold tabular-nums" style={{ color: COULEURS[i].bg }}>
                {p.score}
              </div>
              <div className="text-caption font-bold uppercase tracking-wide text-ink-soft">
                sur {TOURS / 2}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-7 flex w-full flex-col gap-2 court:mt-4">
          <button
            type="button"
            onClick={lancer}
            className="w-full rounded-2xl bg-action py-3 text-body font-extrabold text-white shadow-[0_4px_0_var(--color-action-dark)]"
          >
            Rejouer
          </button>
          <button
            type="button"
            onClick={onBack}
            className="w-full rounded-2xl border-2 border-line bg-cream py-3 text-small font-extrabold text-ink-soft"
          >
            Terminer
          </button>
        </div>
        </div>
      </div>
    )
  }

  /* ---------------------------------------------------------------- */
  /* Partie                                                            */
  /* ---------------------------------------------------------------- */
  // Same two arrangements as a lesson: stacked, or question left and answers right (`cote:`).
  return (
    <div className="animate-enter flex min-h-0 flex-1 flex-col bg-cream cote:grid cote:grid-cols-2 cote:grid-rows-[auto_minmax(0,1fr)_auto]">
      {/* Bandeau du joueur dont c'est le tour — la couleur change à chaque
          question, c'est le signal le plus lisible quand on se passe le
          téléphone. */}
      <div className="flex items-center gap-2.5 px-4 pt-7 pb-2 transition-colors court:pt-4 cote:col-span-2 cote:pt-3" style={{ background: `${couleur.bg}18` }}>
        <button type="button" onClick={onBack} aria-label="Quitter" className="-my-2 -ml-3 -mr-1.5 grid h-11 w-11 flex-none place-items-center rounded-full text-subtitle font-extrabold text-ink-soft">
          <Icon name="close" size={24} stroke={2.4} />
        </button>
        <Avatar id={joueurs[tour].avatar} size={38} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-small font-extrabold" style={{ color: couleur.bg }}>
            À {nomDe(tour)}
          </div>
          <div className="text-caption font-bold text-ink-soft">
            Question {index + 1} sur {exercices.length}
          </div>
        </div>
        <div className="flex flex-none items-center gap-2 text-small font-extrabold tabular-nums">
          <span style={{ color: COULEURS[0].bg }}>{joueurs[0].score}</span>
          <span className="text-ink-soft">–</span>
          <span style={{ color: COULEURS[1].bg }}>{joueurs[1].score}</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4 cote:contents">
        <div className="contents cote:col-start-1 cote:row-start-2 cote:flex cote:min-h-0 cote:flex-col cote:overflow-y-auto cote:px-5 ample:[justify-content:safe_center]">
        <h3 className="mt-4 court:mt-2 text-subtitle font-extrabold tracking-tight">{ex.prompt}</h3>

        {ex.scene && (
          <div className="animate-pop-in relative mx-auto mt-3 w-full max-w-[calc(13rem*var(--dessin,1))] flex-none overflow-hidden rounded-2xl border-2 border-line">
            <Scene id={ex.scene} />
          </div>
        )}

        {ex.word && (!ex.audio || sansSon) && (
          <div className="mt-3 rounded-2xl border-2 border-line bg-sand px-3.5 py-3 text-subtitle font-extrabold">
            {ex.word}
            {sansSon && <span className="mt-0.5 block text-caption font-bold text-ink-soft">pas encore d’enregistrement</span>}
          </div>
        )}

        {ex.audio && !sansSon && (
          <button
            type="button"
            onClick={() => playWord(ex.word, course.id).then((mode) => mode === 'none' && setSansSon(true))}
            aria-label="Réécouter"
            className="mx-auto mt-4 grid h-16 w-16 place-items-center rounded-2xl bg-turquoise-dark text-white transition-transform active:scale-90"
          >
            <svg width="28" height="28" style={{ width: rem(28), height: rem(28) }} viewBox="0 0 24 24" fill="white" aria-hidden="true">
              <path d="M4 9v6h4l5 5V4L8 9H4z" />
              <path d="M16 8c1.5 1.2 1.5 6.8 0 8" stroke="white" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </svg>
          </button>
        )}

        </div>

        <div className="mt-4 flex flex-col gap-2.5 court:mt-2.5 court:gap-1.5 cote:col-start-2 cote:row-start-2 cote:mt-0 cote:min-h-0 cote:overflow-y-auto cote:px-5 cote:py-2 couche:row-span-2 ample:[justify-content:safe_center]">
          {ex.choices.map((c, i) => (
            <ExerciseChoice
              key={c}
              letter={LETTERS[i]}
              text={c}
              state={etatChoix(c)}
              disabled={repondu}
              onClick={() => {
                setChoisi(c)
                sfx.click()
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex-none border-t border-line bg-cream px-5 py-3 cote:row-start-3 cote:border-t-0 couche:col-start-1 ample:col-span-2 ample:border-t">
        {repondu && (
          <p
            className="mb-2 text-center text-caption font-extrabold"
            style={{ color: choisi === ex.answer ? 'var(--color-turquoise-deep)' : 'var(--color-coral-dark)' }}
          >
            {choisi === ex.answer ? 'Juste !' : `C’était « ${ex.answer} »`}
          </p>
        )}
        <button
          type="button"
          onClick={repondu ? suivant : valider}
          disabled={choisi === null}
          className="w-full rounded-2xl py-3 text-body font-extrabold text-white transition disabled:bg-sand-2 disabled:text-ink-soft disabled:shadow-none"
          style={
            choisi === null
              ? undefined
              : { background: couleur.bg, boxShadow: `0 4px 0 ${couleur.ombre}` }
          }
        >
          {repondu
            ? index === exercices.length - 1
              ? 'Voir le score'
              : `Au tour de ${nomDe(1 - tour)}`
            : 'Vérifier'}
        </button>
      </div>
    </div>
  )
}
