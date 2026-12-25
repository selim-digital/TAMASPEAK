/**
 * Pronunciation audio.
 *
 * A word is spoken by a HUMAN VOICE or not at all (decision of Selim, 24 Dec 2026):
 *   1. the recording a speaker contributed on this device, if there is one;
 *   2. else a recording validated in the back office (`lib/voixServeur.js`), in the voice of
 *      the character present in the exercise — femme, homme, fille, garçon;
 *   3. else the native recording `/audio/<slug>.mp3`;
 *   4. else nothing — the word is shown, and the screen says that no recording exists yet.
 *
 * One exception, decided by Selim (Dec 2026): the MAN's voice of step 2 is a human recording
 * transformed by ElevenLabs' Voice Changer. It still starts from a human voice — the
 * pronunciation is the speaker's — and the learner is told (mode 'ia'). That is not a licence
 * for text-to-speech: no voice is ever generated from text.
 *
 * Until that day the app fell back on a synthetic voice (an espeak mp3, then the phone's own
 * speech synthesis), labelled "voix provisoire". It did not render the real Kabyle pronunciation,
 * and it is what a learner heard for two words out of three. It is gone: do not bring a
 * synthetic voice back as a stopgap. The files in `public/audio/synth/` are no longer played.
 *
 * As soon as a native speaker's files are dropped into `public/audio/`, the app plays them,
 * without any code change.
 */

import { slug } from './slug.js'
import { voiceUrl } from './speakerVoice.js'
import { voixServeur } from './voixServeur.js'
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

/**
 * Speaks a word, in this order of preference:
 *   1. a speaker's contribution → 'contrib' (recorded on this device)
 *   2. the native recording     → 'file'
 *   3. nothing                  → 'none' (no recording exists yet: the caller says so)
 *
 * The contribution comes BEFORE the native file: when a speaker took the trouble to record a
 * word for this course, theirs is the reference — and for four of the five languages it is the
 * only sound there is.
 *
 * A request replaced by another one, or stopped, resolves to `null`: nothing was played, and the
 * caller has nothing to show for it.
 *
 * `qui` is the character present in the exercise (exercise field `qui`): it picks which of the
 * four back-office voices is heard. Without it, the default voice.
 *
 * @returns {Promise<'contrib'|'serveur'|'ia'|'file'|'none'|null>}
 */
export async function playWord(word, lang, qui) {
  stopWord()
  const id = lecture.id
  const annule = () => lecture.id !== id
  try {
    const url = await voiceUrl(lang, word)
    if (annule()) return null
    if (url) return await tryFile(url, 'contrib', id)
  } catch {
    /* no contribution for this word */
  }
  if (annule()) return null
  const s = voixServeur(lang, word, qui)
  if (s) {
    try {
      return await tryFile(s.url, s.ia ? 'ia' : 'serveur', id)
    } catch {
      /* not reachable (offline and never heard) — the historical file may be */
    }
  }
  if (annule()) return null
  try {
    return await tryFile(audioUrl(word, lang), 'file', id)
  } catch {
    /* no native recording */
  }
  return annule() ? null : 'none'
}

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
      // A missing file answers 404 and is not cached: harmless.
      // Low priority: about a hundred requests leave at once on a first visit, and they must
      // not delay the word the learner has just asked to hear.
      fetch(`${base}audio/${e.file}`, { priority: 'low' }).catch(() => {})
    }
  } catch {
    /* le réchauffage est un bonus — jamais bloquant */
  }
}
