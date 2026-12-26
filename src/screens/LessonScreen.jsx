import { useEffect, useRef, useState } from 'react'
import { Button } from '../components/Button.jsx'
import { ExerciseChoice } from '../components/ExerciseChoice.jsx'
import { FeedbackBar } from '../components/FeedbackBar.jsx'
import { MatchExercise } from '../components/MatchExercise.jsx'
import { EmpruntModal } from '../components/EmpruntModal.jsx'
import { Scene } from '../components/illustrations/Scenes.jsx'
import { Akermus } from '../components/mascots/Akermus.jsx'
import { findMember, REFORMULE } from '../components/mascots/Family.jsx'
import { playWord, stopWord } from '../lib/audio.js'
import { OrdreExercise, EcrireExercise } from '../components/ProductionExercises.jsx'
import { memeMot } from '../lib/production.js'
import { hasVoice } from '../lib/speakerVoice.js'
import { trouverEmprunt } from '../data/emprunts.js'
import { dejaVu, marquerVu } from '../lib/emprunts.js'
import { makeSeed, ordreDesChoix } from '../lib/challenge.js'
import { sfx } from '../lib/sfx.js'
import { Icon } from '../components/Icon.jsx'

const LETTERS = ['A', 'B', 'C', 'D']
const PRAISES = ['Igerrez !', 'Yelha !', 'Bravo !', 'Excellent !', 'Continue !']

/**
 * Qui pose l'énoncé — la bulle du personnage, au-dessus de la question.
 *
 * On n'annonce pas « untel dit » : on MONTRE la silhouette et le nom, et la
 * question suit. C'est la mise en page de FamilyCheer (écran du chemin),
 * réduite à la hauteur d'un exercice pour ne pas manger l'écran.
 */
function QuiParle({ member }) {
  if (!member) return null
  return (
    <div className="animate-rise mb-2 flex items-center gap-2">
      <div className="fam-anim flex-none" aria-hidden="true">
        <member.Comp height={44} />
      </div>
      <span className="text-caption font-extrabold text-turquoise-deep">{member.name}</span>
    </div>
  )
}

function SpeakerButton({ onPlay, big }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      aria-label="Écouter la prononciation"
      className={`grid flex-none place-items-center rounded-xl bg-turquoise-dark text-white transition-transform active:scale-90 ${big ? 'h-16 w-16' : 'h-11 w-11'}`}
    >
      <svg width={big ? 28 : 20} height={big ? 28 : 20} viewBox="0 0 24 24" fill="white" aria-hidden="true">
        <path d="M4 9v6h4l5 5V4L8 9H4z" />
        <path d="M16 8c1.5 1.2 1.5 6.8 0 8" stroke="white" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      </svg>
    </button>
  )
}

/**
 * Where the sound just heard comes from — or why nothing was heard. A recording contributed by
 * a speaker is labelled as such: it is a real human voice, not the voice of the app. The native
 * recording says nothing: it is the expected reference. And when no recording exists yet, we say
 * so: a speaker button that stays silent without a word looks broken.
 */
function AudioBadge({ mode }) {
  if (mode === 'contrib')
    return (
      <span className="rounded-full bg-turquoise/15 px-1.5 py-0.5 text-caption font-bold text-turquoise-deep">
        voix d’un locuteur
      </span>
    )
  if (mode === 'ia')
    return (
      <span
        className="rounded-full bg-sand-2 px-1.5 py-0.5 text-caption font-bold text-ink-soft"
        title="Voix transformée par IA à partir d’un enregistrement humain"
      >
        voix transformée par IA
      </span>
    )
  if (mode === 'none')
    return (
      <span className="rounded-full bg-sand-2 px-1.5 py-0.5 text-caption font-bold text-ink-soft">
        pas encore d’enregistrement
      </span>
    )
  return null
}

/**
 * Moteur de leçon — gère QCM, « écoute » (audio d'abord) et « associe ».
 * Animations d'encouragement : éloge flottant, combo.
 *
 * `demandeSortie` is a counter the app bumps when the system "back" button is pressed during a
 * lesson: the lesson then asks before leaving, exactly as the close button does.
 *
 * `graine` fixes the order of the choices. A duel passes its own, shared by both phones; without
 * one, each game draws its own when it opens.
 */
export function LessonScreen({ exercises, lang, onExit, onFinish, demandeSortie = 0, graine }) {
  const total = exercises.length
  const [grainePartie] = useState(() => graine ?? makeSeed())
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState(null)
  const [answered, setAnswered] = useState(false)
  // Hearts are gone (owner's decision, 23 Dec 2026): they went down on every mistake and nothing
  // ever happened at zero, so the counter promised a penalty that did not exist. What is shown
  // instead is the one number that is true: how many words will come back for review.
  // Ce qu'on compte VRAIMENT pour l'apprentissage, à côté : les mots ratés,
  // qui reviennent au quiz de fin de leçon.
  const [aRevoir, setARevoir] = useState(0)
  const [correctCount, setCorrectCount] = useState(0)
  const [combo, setCombo] = useState(0)
  const [pulse, setPulse] = useState(0)
  const [praise, setPraise] = useState(null)
  const [shakeKey, setShakeKey] = useState(0)
  const [audioMode, setAudioMode] = useState(null)
  const [emprunt, setEmprunt] = useState(null)
  // The "leave the lesson?" sheet. Leaving used to be instant and silently dropped the lesson.
  const [quitter, setQuitter] = useState(false)

  const ex = exercises[index]
  const isMatch = ex.type === 'match'
  const isImage = ex.type === 'image' || ex.type === 'culture' // même rendu : énoncé + illustration facultative + choix
  const isSentence = ex.type === 'sentence'
  const isListen = ex.type === 'listen'
  // Production exercises (lib/production.js): the learner builds, completes or writes.
  const isOrdre = ex.type === 'ordre'
  const isEcrire = ex.type === 'ecrire'
  const isProduction = isOrdre || isEcrire || ex.type === 'complete'
  // "Complete" comes already shuffled from lib/production.js; matching, ordering and writing have
  // no choices at all.
  const choix = !ex.choices || isProduction ? ex.choices : ordreDesChoix(ex.choices, `${grainePartie}:choix:${index}`)
  // Right or wrong. A written word is right whatever its accents; everything else is compared
  // as it is.
  const juste = (v) => (isEcrire ? memeMot(v, ex.answer) : v === ex.answer)
  // Listening exercises: sound first, text revealed after the answer. When the word has NO
  // recording there is nothing to listen to: the word is shown at once and the exercise is read
  // instead (`sansSon`). It used to be spoken by a synthetic voice.
  const ecoute = isListen || isSentence
  const sansSon = ecoute && audioMode === 'none'
  const audioFirst = ecoute && !sansSon
  const isLast = index === total - 1
  // Le mot amazigh de l'exercice : c'est `word`, sauf en fr→kab où l'énoncé
  // est français et où le mot à prononcer est la réponse.
  const motAmazigh = ex.kind === 'fr-to-kab' ? ex.answer : ex.word
  // Sur un exercice « image », l'énoncé est un dessin : le mot amazigh est la
  // bonne réponse. Ailleurs, `motAmazigh` suffit — et les questions de
  // culture, dont les deux faces sont françaises, ne matchent rien.
  const motDeLExercice = ex.type === 'image' ? ex.answer : motAmazigh
  // Une contribution rend audible un mot qui ne l'était pas : c'est ainsi que
  // les langues sans aucun enregistrement natif gagnent du son. On ne dévoile
  // jamais la réponse avant l'heure (fr→kab : après validation).
  const contribution = motAmazigh ? hasVoice(lang, motAmazigh) : false
  const montreSon =
    ex.audio || (answered && ex.kind === 'fr-to-kab') || (contribution && ex.kind !== 'fr-to-kab')
  const isCorrect = answered && (isMatch || juste(selected))
  const progress = answered ? ((index + 1) / total) * 100 : (index / total) * 100
  // Qui porte cet énoncé. Le quiz de fin rejoue des exercices d'autres leçons :
  // le personnage vient avec, c'est même ce qui fait qu'on le reconnaît.
  const quiParle = findMember(ex.qui)

  // Auto-lecture pour les exercices « écoute ».
  useEffect(() => {
    if (ecoute) playWord(ex.word, lang, ex.qui).then(setAudioMode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index])

  function praiseFor(n) {
    if (n >= 3) return `En feu ! ×${n}`
    if (n === 2) return 'Combo ×2 !'
    // Quand quelqu'un a posé la question, c'est lui qui félicite : un éloge
    // anonyme ne construit personne, celui d'un personnage qu'on retrouve si.
    if (quiParle) return quiParle.cheers[(index + n) % quiParle.cheers.length]
    return PRAISES[Math.floor((index + n) % PRAISES.length)]
  }
  function markCorrect() {
    const nextCombo = combo + 1
    setCombo(nextCombo)
    setCorrectCount((c) => c + 1)
    setPraise({ text: praiseFor(nextCombo), key: Date.now() })
    if (nextCombo >= 2) sfx.combo(nextCombo)
    else sfx.correct()
    // « boing » du saut d'Akermus + de l'éloge qui s'envole
    sfx.pop(0.3)
  }
  function markWrong() {
    setCombo(0)
    setARevoir((n) => n + 1)
    setShakeKey((k) => k + 1)
    sfx.wrong()
  }

  /**
   * La modale « ce mot vient de l'arabe » — demandée par Selim.
   *
   * Elle ne s'ouvre qu'APRÈS une bonne réponse : c'est un cadeau de fin de
   * question, pas un avertissement. Une fois par mot et par langue (voir
   * lib/emprunts.js), et jamais sur un exercice « associe » — une grille
   * porte plusieurs paires, on n'empile pas trois explications d'un coup.
   */
  function montrerEmprunt() {
    if (!motDeLExercice) return
    const e = trouverEmprunt(lang, motDeLExercice)
    if (!e || dejaVu(lang, e.mot)) return
    marquerVu(lang, e.mot)
    setEmprunt(e)
  }

  function choiceState(choice) {
    if (!answered) return selected === choice ? 'selected' : 'idle'
    if (choice === ex.answer) return 'correct'
    if (choice === selected) return 'wrong'
    return 'dim'
  }

  function onMatchComplete() {
    if (answered) return
    markCorrect()
    setAnswered(true)
  }

  function handlePlay() {
    setPulse((p) => p + 1)
    // fr→kab : le mot affiché est français — on prononce la réponse amazighe.
    playWord(motAmazigh, lang, ex.qui).then(setAudioMode)
  }

  function goNext() {
    // The recording of this exercise belongs to this exercise: moving on silences it, whether it
    // is playing or still on its way.
    stopWord()
    if (isLast) {
      onFinish?.({ correct: correctCount, total, aRevoir, perfect: correctCount === total })
      return
    }
    setIndex((i) => i + 1)
    setSelected(null)
    setAnswered(false)
    setAudioMode(null)
    setPraise(null)
    setEmprunt(null)
  }

  function handleAction() {
    if (!answered) {
      if (isMatch) return
      if (juste(selected)) {
        markCorrect()
        montrerEmprunt()
      } else markWrong()
      setAnswered(true)
      // fr→kab : on fait entendre la bonne réponse en kabyle.
      if (!ex.audio && ex.kind === 'fr-to-kab') playWord(ex.answer, lang, ex.qui).then(setAudioMode)
      // Production: what the learner has just built or written is said once checked.
      if (isProduction) playWord(isEcrire ? ex.answer : ex.phrase, lang, ex.qui)
      return
    }
    goNext()
  }

  /**
   * Leaving: nothing to lose before the first answer, so we just leave. After that we ask, and say
   * what is lost. A second "back" while the sheet is open closes the sheet (the Android habit).
   */
  function demanderSortie() {
    if (quitter) return setQuitter(false)
    if (index === 0 && !answered) return onExit?.()
    setQuitter(true)
  }
  const sortieVue = useRef(demandeSortie)
  useEffect(() => {
    if (demandeSortie === sortieVue.current) return
    sortieVue.current = demandeSortie
    demanderSortie()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demandeSortie])
  useEffect(() => {
    if (!quitter) return undefined
    const auClavier = (e) => e.key === 'Escape' && setQuitter(false)
    window.addEventListener('keydown', auClavier)
    return () => window.removeEventListener('keydown', auClavier)
  }, [quitter])
  const repondues = index + (answered ? 1 : 0)

  const actionLabel = !answered ? (isMatch ? 'Associe les paires' : 'Vérifier') : isLast ? 'Terminer' : 'Continuer'
  const actionDisabled = !answered && (isMatch || !selected)

  /* Two arrangements of the same blocks, in the same order in the page.
     Taller than wide: header, question, answers, button, one under the other.
     Wider than tall (`cote:`): the question on the left, the answers on the right. The button goes
     under the answers on a tablet or a computer; on a phone held sideways it goes under the
     question, so that the answers have the full height. The wrappers that only exist for this
     second case are `contents` in the first: they have no box there. */
  return (
    <div className="animate-enter relative flex min-h-0 flex-1 flex-col bg-cream cote:grid cote:grid-cols-2 cote:grid-rows-[auto_minmax(0,1fr)_auto]">
      <div className="flex items-center gap-2 px-2 pt-6 pb-1 court:pt-2 cote:col-span-2 couche:pt-1 couche:pb-0 ample:px-4 ample:pt-4">
        <button type="button" onClick={demanderSortie} aria-label="Quitter la leçon" className="grid h-11 w-11 flex-none place-items-center rounded-full text-ink-soft">
          <Icon name="close" size={24} stroke={2.4} />
        </button>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-sand-2" role="progressbar" aria-label="Avancement de la leçon" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)}>
          <div className="h-full rounded-full bg-action transition-[width] duration-300" style={{ width: `${progress}%` }} />
        </div>
        {/* The words to review — shown only when there is something to review, in soft ink: it
            informs, it does not threaten. Those words come back in the end-of-lesson quiz. */}
        {aRevoir > 0 ? (
          <span key={shakeKey} className={`flex flex-none items-center gap-1 pr-2 text-caption font-bold text-ink-soft ${shakeKey ? 'animate-shake' : ''}`}>
            <span aria-hidden="true">↺</span> {aRevoir} à revoir
          </span>
        ) : (
          <span className="w-2 flex-none" />
        )}
      </div>

        {/* La bulle s'élargit quand c'est un personnage qui félicite : ses
            répliques sont des phrases, pas des interjections — « nowrap » les
            ferait déborder de l'écran. */}
        {answered && isCorrect && praise && (
          <div
            key={praise.key}
            className={`animate-float-up pointer-events-none absolute left-1/2 top-16 z-10 -translate-x-1/2 rounded-2xl bg-action px-3 py-1 text-center text-small font-extrabold text-white shadow-lg ${
              quiParle ? 'max-w-[80%] text-small leading-snug' : 'whitespace-nowrap'
            }`}
          >
            {praise.text}
          </div>
        )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain px-4 pt-4 court:pt-1 cote:contents">
        <div className="contents cote:col-start-1 cote:row-start-2 cote:flex cote:min-h-0 cote:flex-col cote:overflow-y-auto cote:px-4 couche:pt-2 ample:row-span-2 ample:px-8 ample:pb-8 ample:[justify-content:safe_center]">
        {/* Akermus lives the lesson: curious while listening, then cheering or consoling. He now
            stands beside the question instead of behind the word card, which used to cut him. */}
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1 pt-1">
            {/* End-of-lesson quiz: 3 review questions, labelled as such. */}
            {ex.quizFin && (
              <span className="animate-rise mb-1.5 inline-block rounded-full bg-coral/10 px-2.5 py-1 text-caption font-extrabold uppercase tracking-wide text-danger-text">
                Quiz de fin de leçon — on révise !
              </span>
            )}
            <QuiParle member={quiParle} />
            {/* "Listen and choose" with nothing to listen to would be a false instruction. */}
            <h2 className="text-subtitle font-extrabold tracking-tight">
              {sansSon ? (isSentence ? 'Que signifie cette phrase ?' : 'Que signifie ?') : ex.prompt}
            </h2>
          </div>
          <div className="pointer-events-none -mt-3 flex-none" aria-hidden="true">
            <Akermus
              key={`${index}-${answered ? (isCorrect ? 'c' : 'w') : 'q'}`}
              height={78}
              state={answered ? (isCorrect ? 'celebrate' : 'console') : audioFirst ? 'curious' : 'idle'}
            />
          </div>
        </div>

        {!isMatch && (
          <>
            {isImage ? (
              ex.scene ? (
                <div className="animate-pop-in relative mx-auto mt-4 w-full max-w-[calc(14.375rem*var(--dessin,1))] flex-none court:mt-2 ample:max-w-[20rem] overflow-hidden rounded-2xl border-2 border-line shadow-sm">
                  <Scene id={ex.scene} />
                </div>
              ) : (
                <div className="mt-3" />
              )
            ) : isProduction ? (
              <div className="relative mt-4 rounded-2xl border-2 border-line bg-sand p-3.5 court:mt-2 court:p-2.5">
                {/* "Complete": the sentence with its gap, filled once the answer is checked. */}
                {ex.type === 'complete' && (
                  <div className="text-subtitle font-extrabold">{answered ? ex.phrase : ex.word}</div>
                )}
                <div className={ex.type === 'complete' ? 'mt-1 text-small font-semibold text-ink-soft' : ''}>
                  <span className="block text-caption font-extrabold uppercase tracking-[0.12em] text-ink-soft">En français</span>
                  <span className={ex.type === 'complete' ? 'text-small font-semibold text-ink' : 'text-subtitle font-extrabold'}>{ex.fr}</span>
                </div>
              </div>
            ) : (
              <>
                <div className={`relative mt-4 flex items-center gap-3 rounded-2xl border-2 border-line bg-sand p-3.5 court:mt-2 court:p-2.5 ${audioFirst ? 'justify-center' : ''}`}>
                  {/* Once we know the word has no recording, the button goes: pressing it again would
                      only be silent again. The mention below says why. */}
                  {montreSon && audioMode !== 'none' && <SpeakerButton onPlay={handlePlay} big={audioFirst} />}
                  {!audioFirst && (
                    <div>
                      <div key={pulse} className="animate-pop text-subtitle font-extrabold">
                        {ex.word}
                      </div>
                      {(montreSon || sansSon) && (
                        <div className="mt-0.5 flex items-center gap-2 text-caption font-semibold text-ink-soft">
                          {audioMode === 'none' ? null : ex.kind === 'fr-to-kab' ? `▶ écouter « ${ex.answer} »` : '▶ écouter la prononciation'}
                          <AudioBadge mode={audioMode} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
                {audioFirst && (
                  <div className="mt-1.5 flex items-center justify-center gap-2 text-center text-caption font-semibold text-ink-soft">
                    {answered ? `« ${ex.word} »` : isSentence ? 'écoute la phrase, puis choisis' : 'appuie pour réécouter'}
                    <AudioBadge mode={audioMode} />
                  </div>
                )}
              </>
            )}
          </>
        )}
        </div>

        <div className="contents cote:col-start-2 cote:row-start-2 cote:flex cote:min-h-0 cote:flex-col cote:overflow-y-auto cote:px-4 couche:row-span-2 couche:pb-3 ample:px-8">
        {isMatch ? (
          <div className="mt-auto pb-2 cote:mb-auto">
            <MatchExercise key={index} pairs={ex.pairs} onComplete={onMatchComplete} />
          </div>
        ) : (
          <>
            {/* `mt-auto`: on a tall phone the answers sit at the bottom of the free space, within
                thumb reach of the action button, instead of stacking under the header. */}
            {isOrdre ? (
              <div className="mt-auto pb-2 pt-4 court:pt-2 cote:mb-auto">
                <OrdreExercise key={index} jetons={ex.jetons} answered={answered} correct={isCorrect} onChange={setSelected} />
              </div>
            ) : isEcrire ? (
              <div className="mt-auto pb-2 pt-4 court:pt-2 cote:mb-auto">
                <EcrireExercise key={index} lettres={ex.lettres} answered={answered} correct={isCorrect} onChange={setSelected} onValider={handleAction} />
              </div>
            ) : (
            <div className="mt-auto flex flex-col gap-2.5 pb-2 pt-4 court:gap-1.5 court:pt-2 sm:grid sm:grid-cols-2 sm:gap-3 cote:mb-auto cote:grid-cols-1 couche:gap-1.5 couche:py-1">
              {choix.map((choice, i) => (
                <div key={`${index}-${i}`} className={choiceState(choice) === 'correct' ? 'animate-spring-pick' : ''}>
                  <ExerciseChoice
                    letter={LETTERS[i]}
                    text={choice}
                    state={choiceState(choice)}
                    disabled={answered}
                    onClick={() => setSelected(choice)}
                  />
                </div>
              ))}
            </div>
            )}
          </>
        )}
        </div>
      </div>

      <div className="flex flex-col gap-3 px-4 pb-5 pt-3 court:gap-2 court:pb-3 court:pt-2 cote:row-start-3 couche:col-start-1 couche:pt-1 ample:col-start-2 ample:px-8 ample:pb-8">
        {answered && !isMatch && (
          <FeedbackBar
            correct={isCorrect}
            // Production exercises show the French source and the sentence as it is written.
            word={ex.fr ?? ex.word}
            answer={ex.affiche ?? ex.answer}
            reformule={quiParle ? REFORMULE[quiParle.id] : null}
          />
        )}
        <Button variant={answered && !isCorrect ? 'coral' : 'primary'} disabled={actionDisabled} onClick={handleAction}>
          {actionLabel}
        </Button>
      </div>

      <EmpruntModal emprunt={emprunt} onClose={() => setEmprunt(null)} />

      {quitter && (
        <div className="absolute inset-0 z-50 flex items-end bg-ink/55" onClick={() => setQuitter(false)} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quitter-titre"
            onClick={(e) => e.stopPropagation()}
            className="animate-rise w-full rounded-t-[28px] bg-cream px-5 pb-6 pt-3"
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-line" />
            <div className="mt-4 flex items-start gap-3">
              <Akermus height={84} state="console" className="flex-none" />
              <div className="min-w-0 flex-1">
                <h2 id="quitter-titre" className="text-title font-extrabold leading-tight tracking-tight">
                  Quitter la leçon ?
                </h2>
                <p className="mt-1 text-small leading-snug text-ink-soft">
                  Tu as répondu à {repondues} question{repondues > 1 ? 's' : ''} sur {total}. Si tu quittes maintenant, la leçon
                  reprendra du début.
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-1">
              <Button autoFocus onClick={() => setQuitter(false)}>
                Continuer la leçon
              </Button>
              <button type="button" onClick={onExit} className="min-h-11 w-full text-body font-bold text-danger-text underline underline-offset-4">
                Quitter quand même
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
