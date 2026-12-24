/**
 * Production exercises — the learner BUILDS, COMPLETES and WRITES, where every other exercise of
 * the app asks to choose or to match.
 *
 * They are derived from what the lesson already teaches; nothing is written by hand here, and
 * NOTHING IS INVENTED: no word, no sentence that is not in the course (house rule). So:
 *
 *   • "ordre" and "complete" need a sentence. A lesson without one gets neither. (In Kabyle the
 *     course holds ten sentences in all: these two exercises are rare until more are written by
 *     a speaker.)
 *   • "ecrire" needs a single word of the lesson, in Latin script.
 *
 * A lesson gains one to three exercises, placed after its own and before the review quiz.
 */
import { cleRecherche, enTifinagh } from './translit.js'

/** Sentence punctuation is not part of a word: "telliḍ ?" is the word "telliḍ". */
const nu = (jeton) => jeton.replace(/^[«"“(]+|[.,;:!?»"”)]+$/g, '')

/** The words of a sentence, in order, without its punctuation. */
export const motsDe = (phrase) => phrase.split(/\s+/).map(nu).filter(Boolean)

/** Same word, whatever the accents, the case or the way the special letters were typed. */
export const memeMot = (a, b) => cleRecherche(a || '') === cleRecherche(b || '')

function melange(liste) {
  const a = [...liste]
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** The Amazigh side and the French side of a choice exercise. */
function cotes(ex) {
  if (ex.type === 'sentence' || ex.type === 'listen') return { amz: ex.word, fr: ex.answer }
  if (ex.kind === 'fr-to-kab') return { amz: ex.answer, fr: ex.word }
  if (ex.kind === 'kab-to-fr' && ex.word) return { amz: ex.word, fr: ex.answer }
  return null
}

/** Every exercise of the course, lesson after lesson. */
const tousLesExercices = (cours) =>
  cours.orderedNodes.filter((n) => n.type !== 'chest').flatMap((n) => cours.getExercises(n.id) || [])

/**
 * The letters of this course that a phone keyboard does not offer (ɛ ɣ ḍ ḥ ṛ ṣ ṭ ẓ č ǧ in
 * Kabyle): read from the words of the course, so each language gets its own set.
 */
export function lettresSpeciales(cours) {
  const vues = new Set()
  for (const ex of tousLesExercices(cours)) {
    const c = cotes(ex)
    if (!c || !c.amz || enTifinagh(c.amz)) continue
    for (const l of c.amz.toLowerCase()) if (/\p{L}/u.test(l) && !/[a-z]/.test(l)) vues.add(l.normalize('NFC'))
  }
  return [...vues].sort((a, b) => a.localeCompare(b))
}

/**
 * Words that can stand beside the right ones without being them, taken from the course.
 *
 * `modele` is the word they stand beside. Decoys that are written like it come first — a capital
 * for a capital, a small letter for a small letter: otherwise the case alone would point to the
 * answer (a headword such as "Aberkan" next to "labas" in the middle of a sentence).
 *
 * They are drawn at random among real words, and nobody has checked every combination: a decoy
 * could, by chance, also make acceptable Kabyle. To be reviewed by a speaker, like the rest of
 * the content.
 */
function leurres(cours, exclus, combien, modele = '') {
  const interdits = new Set(exclus.map(cleRecherche))
  const vus = new Set()
  const pool = []
  for (const ex of tousLesExercices(cours)) {
    const c = cotes(ex)
    if (!c || !c.amz || enTifinagh(c.amz)) continue
    for (const m of motsDe(c.amz)) {
      const cle = cleRecherche(m)
      if (!cle || interdits.has(cle) || vus.has(cle)) continue
      vus.add(cle)
      pool.push(m)
    }
  }
  const majuscule = (m) => m.charAt(0) !== m.charAt(0).toLowerCase()
  const pareils = melange(pool.filter((m) => majuscule(m) === majuscule(modele)))
  const autres = melange(pool.filter((m) => majuscule(m) !== majuscule(modele)))
  return [...pareils, ...autres].slice(0, combien)
}

/** "Remets la phrase dans l'ordre": the words of a sentence of the lesson, shuffled, plus decoys. */
function ordre(cours, ex) {
  const mots = motsDe(ex.word)
  return {
    type: 'ordre',
    kind: 'production',
    prompt: 'Remets la phrase dans l’ordre',
    fr: ex.answer,
    phrase: ex.word,
    // The decoys look like words from inside a sentence (small letter), like most of the others.
    jetons: melange([...mots, ...leurres(cours, mots, mots.length >= 3 ? 1 : 2, mots[mots.length - 1])]),
    // What is compared: the words in order. What is shown afterwards: the sentence as written.
    answer: mots.join(' '),
    affiche: ex.word,
  }
}

/** "Complète la phrase": one word of a sentence of the lesson is missing, to pick among four. */
function complete(cours, ex) {
  const bruts = ex.word.split(/\s+/)
  const mots = bruts.map(nu)
  // The longest word is the one worth finding; the last one on a tie.
  let k = 0
  mots.forEach((m, i) => {
    if (m.length >= mots[k].length) k = i
  })
  const manquant = mots[k]
  return {
    type: 'complete',
    kind: 'production',
    prompt: 'Complète la phrase',
    fr: ex.answer,
    phrase: ex.word,
    word: bruts.map((b, i) => (i === k ? b.replace(manquant, '______') : b)).join(' '),
    choices: melange([manquant, ...leurres(cours, mots.filter(Boolean), 3, manquant)]),
    answer: manquant,
    affiche: ex.word,
  }
}

/** "Écris le mot": a single word of the lesson, asked from its French meaning. */
function ecrire(cours, ex) {
  const { amz, fr } = cotes(ex)
  const nom = cours.name.charAt(0).toLowerCase() + cours.name.slice(1)
  return {
    type: 'ecrire',
    kind: 'production',
    prompt: `Écris ce mot en ${nom}`,
    fr,
    answer: amz,
    affiche: amz,
    lettres: lettresSpeciales(cours),
  }
}

/**
 * The production exercises of a lesson, from its own exercises.
 * @returns {Array} zero to three exercises
 */
export function production(cours, lessonId) {
  const base = cours.getExercises(lessonId) || []
  const out = []

  // Sentences of the lesson, each once, longest first.
  const phrases = []
  for (const ex of base) {
    if (ex.type !== 'sentence' || !ex.word || enTifinagh(ex.word)) continue
    if (motsDe(ex.word).length < 2 || phrases.some((p) => p.word === ex.word)) continue
    phrases.push(ex)
  }
  phrases.sort((a, b) => motsDe(b.word).length - motsDe(a.word).length)
  if (phrases.length >= 2) {
    out.push(ordre(cours, phrases[0]), complete(cours, phrases[1]))
  } else if (phrases.length === 1) {
    // One sentence only: order it if it is long enough to be worth ordering, else complete it.
    out.push(motsDe(phrases[0].word).length >= 3 ? ordre(cours, phrases[0]) : complete(cours, phrases[0]))
  }

  // One word of the lesson to write: a single word, in Latin script, with a French meaning.
  // Not in a lesson that teaches Tifinagh script: writing there is done on the slate, not here.
  const tifinagh = base.some((ex) => enTifinagh(cotes(ex)?.amz || ''))
  const mots = tifinagh ? [] : base.filter((ex) => {
    if (ex.type === 'sentence' || ex.type === 'listen' || ex.type === 'match') return false
    const c = cotes(ex)
    return c && c.amz && c.fr && !/\s/.test(c.amz.trim()) && !enTifinagh(c.amz)
  })
  if (mots.length) out.push(ecrire(cours, melange(mots)[0]))

  return out
}
