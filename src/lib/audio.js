/**
 * Couche audio de prononciation.
 *
 * Stratégie :
 *  1. On tente de lire l'enregistrement natif `/audio/<slug>.mp3`.
 *  2. S'il n'existe pas encore, on retombe sur une voix de synthèse
 *     (SpeechSynthesis) — clairement signalée comme PROVISOIRE dans l'UI,
 *     car elle ne rend PAS la vraie prononciation kabyle.
 *
 * Dès qu'un locuteur natif dépose les fichiers dans `public/audio/`,
 * l'app joue automatiquement les vrais sons, sans changement de code.
 */

import { slug } from './slug.js'
import { voiceUrl } from './speakerVoice.js'
import { langueDeBase } from '../data/languages.js'

export { slug }

/**
 * Chemin d'un enregistrement natif.
 * Les langues ajoutées après le kabyle rangent leurs mp3 dans un
 * sous-dossier `audio/<lang>/` ; le kabyle garde `audio/` (historique).
 *
 * On passe par `langueDeBase` : un parcours d'essai n'est pas une langue.
 * « kab-beta » enseigne du kabyle et doit lire les mp3 du kabyle — sinon il
 * chercherait un dossier qui n'existe pas et serait muet.
 */
export function audioUrl(word, lang) {
  const base = import.meta.env.BASE_URL || '/'
  const l = langueDeBase(lang)
  const dir = !l || l === 'kab' ? 'audio' : `audio/${l}`
  return `${base}${dir}/${slug(word)}.mp3`
}

export function synthUrl(word, lang) {
  const base = import.meta.env.BASE_URL || '/'
  const l = langueDeBase(lang)
  const dir = !l || l === 'kab' ? 'audio/synth' : `audio/${l}/synth`
  return `${base}${dir}/${slug(word)}.mp3`
}

/**
 * ONE recording at a time, and never after the learner has moved on.
 *
 * A recording is fetched when it is asked for. On a slow connection it can arrive seconds later —
 * and it used to play whenever it arrived: "Azul fell-am", asked for at the third question of the
 * first lesson, was heard over the end-of-lesson screen (reported by Selim, 24 Dec 2026). Two
 * recordings could also overlap (two cards turned quickly in the memory game).
 *
 * `lecture.id` names the request in progress. Asking for another word, or calling `stopWord()`,
 * changes it: a request that is no longer the current one is silenced, whatever state it is in
 * (still loading, or already playing).
 */
const lecture = { id: 0, audio: null }

/** Stops the recording being loaded or played, if any. Safe to call at any time. */
export function stopWord() {
  lecture.id += 1
  const a = lecture.audio
  lecture.audio = null
  if (a) {
    try {
      a.pause()
      // Dropping the source also aborts a download still in progress.
      a.removeAttribute('src')
      a.load()
    } catch {
      /* nothing to stop */
    }
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
  } catch {
    /* no synthesis voice on this device */
  }
}

function tryFile(url, mode, id) {
  return new Promise((resolve, reject) => {
    const audio = new Audio()
    lecture.audio = audio
    audio.addEventListener(
      'playing',
      () => {
        // It starts after the learner moved on: it must not be heard.
        if (lecture.id !== id) {
          audio.pause()
          reject(new Error('annule'))
          return
        }
        resolve(mode)
      },
      { once: true },
    )
    audio.addEventListener('error', () => reject(new Error('missing')), { once: true })
    audio.src = url
    const p = audio.play()
    if (p && typeof p.catch === 'function') p.catch(reject)
  })
}

function trySynth(word) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return 'none'
  try {
    const u = new SpeechSynthesisUtterance(word)
    u.rate = 0.9
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
    return 'tts'
  } catch {
    return 'none'
  }
}

/**
 * Joue la prononciation d'un mot, par ordre de préférence :
 *   1. contribution d'un locuteur → 'contrib' (enregistrée sur cet appareil)
 *   2. enregistrement natif       → 'file'    (authentique, pas de badge)
 *   3. mp3 de synthèse espeak     → 'synth'   (provisoire, badge)
 *   4. voix du navigateur         → 'tts'     (provisoire, badge)
 *
 * La contribution passe AVANT le natif : quand un locuteur a pris la peine
 * d'enregistrer un mot pour ce cours, c'est lui qui fait référence — et pour
 * quatre des cinq langues, c'est le seul son qui existe.
 *
 * A request replaced by another one, or stopped, resolves to `null`: nothing was played, and the
 * caller has nothing to show for it.
 *
 * @returns {Promise<'contrib'|'file'|'synth'|'tts'|'none'|null>}
 */
export async function playWord(word, lang) {
  stopWord()
  const id = lecture.id
  const annule = () => lecture.id !== id
  try {
    const url = await voiceUrl(lang, word)
    if (annule()) return null
    if (url) return await tryFile(url, 'contrib', id)
  } catch {
    /* aucune contribution pour ce mot */
  }
  if (annule()) return null
  try {
    return await tryFile(audioUrl(word, lang), 'file', id)
  } catch {
    /* pas d'enregistrement natif */
  }
  if (annule()) return null
  try {
    return await tryFile(synthUrl(word, lang), 'synth', id)
  } catch {
    /* pas de mp3 de synthèse */
  }
  if (annule()) return null
  return trySynth(word)
}

/** Vrai si la source jouée est provisoire (à remplacer par du natif). */
export const isProvisional = (mode) => mode === 'synth' || mode === 'tts'

/**
 * Réchauffe le cache audio de la PWA (route runtime CacheFirst du service
 * worker) : au premier chargement en ligne, chaque mp3 listé dans le
 * manifest est demandé une fois — le SW le met en cache, et les leçons
 * fonctionnent ensuite hors-ligne. Sans SW (dev, singlefile), no-op.
 */
export async function warmAudioCache() {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
    await navigator.serviceWorker.ready
    const base = import.meta.env.BASE_URL || '/'
    const res = await fetch(`${base}audio/manifest.json`)
    if (!res.ok) return
    const entries = await res.json()
    for (const e of entries) {
      if (!e?.file) continue
      // natif puis synthèse : les 404 ne sont pas mis en cache, sans gravité.
      // Low priority: about two hundred requests leave at once on a first visit, and they must
      // not delay the word the learner has just asked to hear.
      fetch(`${base}audio/${e.file}`, { priority: 'low' }).catch(() => {})
      fetch(`${base}audio/synth/${e.file}`, { priority: 'low' }).catch(() => {})
    }
  } catch {
    /* le réchauffage est un bonus — jamais bloquant */
  }
}
