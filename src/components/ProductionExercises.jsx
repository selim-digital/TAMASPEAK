import { useRef, useState } from 'react'

/**
 * The two production exercises that need their own controls (the third, "complete", is a choice
 * among four and uses the ordinary answer buttons). See lib/production.js for where they come from.
 *
 * Both report the learner's answer through `onChange` as a plain string, or `null` while there is
 * nothing to check: the lesson screen keeps deciding what is right, as it does for every exercise.
 */

const JETON =
  'min-h-11 rounded-xl border-2 border-b-4 px-3 py-1.5 text-body font-bold transition-transform active:translate-y-px disabled:cursor-default'

/**
 * "Remets la phrase dans l'ordre". The words are in a bank below; a tap sends one to the sentence,
 * a tap on a placed word sends it back. Decoys stay in the bank.
 */
export function OrdreExercise({ jetons, answered, correct, onChange }) {
  const [places, setPlaces] = useState([]) // indexes of `jetons`, in the order chosen

  function maj(next) {
    setPlaces(next)
    onChange(next.length ? next.map((i) => jetons[i]).join(' ') : null)
  }

  const cadre = !answered ? 'border-line bg-white' : correct ? 'border-action bg-turquoise/10' : 'border-coral-action bg-coral/5'
  return (
    <div>
      <div
        className={`flex min-h-[4rem] flex-wrap content-start gap-2 rounded-2xl border-2 border-dashed p-2.5 ${cadre}`}
        aria-label="Ta phrase"
      >
        {places.length === 0 && <span className="self-center px-1 text-small font-semibold text-ink-soft">Touche les mots dans l’ordre.</span>}
        {places.map((i) => (
          <button
            key={i}
            type="button"
            disabled={answered}
            onClick={() => maj(places.filter((x) => x !== i))}
            aria-label={`Retirer ${jetons[i]}`}
            className={`${JETON} border-action bg-white text-turquoise-deep`}
          >
            {jetons[i]}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap justify-center gap-2 court:mt-2" aria-label="Mots à placer">
        {jetons.map((j, i) => {
          const pris = places.includes(i)
          return (
            <button
              key={i}
              type="button"
              disabled={pris || answered}
              onClick={() => maj([...places, i])}
              // A word that has been placed leaves its outline behind: the bank keeps its shape.
              className={`${JETON} ${pris ? 'border-line bg-sand-2 text-transparent' : 'border-line bg-white text-ink'}`}
            >
              {j}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * "Écris le mot". A plain text field, and under it the letters a phone keyboard does not offer.
 * Accents are not counted as a mistake (the lesson screen compares with the search key of the
 * dictionary, where "adar" finds "aḍar"); the exact spelling is shown once the answer is checked.
 */
export function EcrireExercise({ lettres = [], answered, correct, onChange, onValider }) {
  const [valeur, setValeur] = useState('')
  const champ = useRef(null)

  function maj(next) {
    setValeur(next)
    onChange(next.trim() ? next : null)
  }

  /** Inserts a letter where the cursor is, and puts the cursor back after it. */
  function inserer(lettre) {
    const el = champ.current
    const debut = el?.selectionStart ?? valeur.length
    const fin = el?.selectionEnd ?? valeur.length
    maj(valeur.slice(0, debut) + lettre + valeur.slice(fin))
    requestAnimationFrame(() => {
      el?.focus()
      el?.setSelectionRange(debut + lettre.length, debut + lettre.length)
    })
  }

  const cadre = !answered ? 'border-line focus:border-turquoise' : correct ? 'border-action bg-turquoise/10' : 'border-coral-action bg-coral/5'
  return (
    <div>
      <label htmlFor="reponse-ecrite" className="block text-caption font-extrabold uppercase tracking-[0.12em] text-ink-soft">
        Ta réponse
      </label>
      <input
        id="reponse-ecrite"
        ref={champ}
        type="text"
        value={valeur}
        disabled={answered}
        onChange={(e) => maj(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && valeur.trim()) onValider?.()
        }}
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        enterKeyHint="done"
        className={`mt-1 w-full rounded-2xl border-2 bg-white px-4 py-3 text-subtitle font-extrabold outline-none ${cadre}`}
      />
      <p className="mt-1.5 text-caption font-semibold text-ink-soft">Les accents ne comptent pas comme une faute.</p>

      {lettres.length > 0 && !answered && (
        // Even rows (eight letters make four and four, not seven and one), each key a wide target.
        <div
          className="mt-2.5 grid gap-1.5 court:mt-1.5"
          style={{ gridTemplateColumns: `repeat(${Math.ceil(lettres.length / Math.ceil(lettres.length / 6))}, minmax(0, 1fr))` }}
          aria-label="Lettres spéciales"
        >
          {lettres.map((l) => (
            <button
              key={l}
              type="button"
              // Keeps the field focused: without this the phone keyboard closes at each letter.
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => inserer(l)}
              aria-label={`Lettre ${l}`}
              className="grid h-11 place-items-center rounded-xl border-2 border-b-4 border-line bg-white text-subtitle font-extrabold text-ink active:translate-y-px"
            >
              {l}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
