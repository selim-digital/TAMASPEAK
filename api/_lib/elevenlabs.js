/**
 * La voix HOMME transformée — le seul endroit du projet où une IA touche
 * une voix, et c'est une décision explicite de Selim.
 *
 * Ce que ce module fait : envoyer un enregistrement HUMAIN au Voice Changer
 * d'ElevenLabs (« speech-to-speech ») et rendre la même phrase, dite avec le
 * timbre de la voix choisie. Le rythme, l'intonation et la prononciation
 * restent ceux de l'original : la transformation change le timbre et
 * nettoie le son, elle ne corrige PAS l'accent. Un mot mal dit à
 * l'enregistrement reste mal dit après.
 *
 * Ce qu'il ne fait pas : aucune synthèse à partir du texte. L'amazigh ne
 * figure pas parmi les langues annoncées par ElevenLabs ; partir d'une voix
 * humaine est précisément ce qui garde la prononciation. Les voix femme,
 * fille et garçon, elles, restent de vraies voix — ElevenLabs interdit
 * d'ailleurs les voix d'enfants.
 *
 * Configuration (réglages Vercel, JAMAIS dans le code) :
 *   ELEVENLABS_API_KEY      la clé API (secrète)
 *   ELEVENLABS_VOICE_HOMME  l'identifiant de la voix cible (bibliothèque ElevenLabs)
 *   ELEVENLABS_STS_MODEL    facultatif — défaut : eleven_multilingual_sts_v2
 */

const API = 'https://api.elevenlabs.io/v1/speech-to-speech'

/** Les voix qui passent par la transformation. Une seule, à dessein. */
export const VOIX_TRANSFORMEES = new Set(['homme'])

export function configEleven() {
  const cle = (process.env.ELEVENLABS_API_KEY || '').trim()
  const voix = (process.env.ELEVENLABS_VOICE_HOMME || '').trim()
  const modele = (process.env.ELEVENLABS_STS_MODEL || '').trim() || 'eleven_multilingual_sts_v2'
  return { pret: !!(cle && voix), cle, voix, modele }
}

/** Extension de fichier par format — ElevenLabs lit le nom du fichier reçu. */
const EXT = {
  'audio/webm': 'webm',
  'audio/webm;codecs=opus': 'webm',
  'audio/ogg': 'ogg',
  'audio/ogg;codecs=opus': 'ogg',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/mpeg': 'mp3',
  'audio/aac': 'aac',
  'audio/wav': 'wav',
  'audio/x-wav': 'wav',
}

/**
 * Transforme une prise. Renvoie { b64, type } — un mp3 — ou lève une
 * erreur dont le message est lisible tel quel dans le backoffice.
 */
export async function transformer(b64, type) {
  const { pret, cle, voix, modele } = configEleven()
  if (!pret) throw new Error('ElevenLabs n’est pas configuré (clé API ou voix manquante).')

  const corps = new FormData()
  const typeNu = String(type || 'audio/webm').split(';')[0]
  corps.append(
    'audio',
    new Blob([Buffer.from(b64, 'base64')], { type: typeNu }),
    `prise.${EXT[type] || EXT[typeNu] || 'webm'}`,
  )
  corps.append('model_id', modele)
  // Le bruit de la pièce passerait dans la nouvelle voix : on l'isole d'abord.
  corps.append('remove_background_noise', 'true')

  let r
  try {
    r = await fetch(`${API}/${encodeURIComponent(voix)}?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': cle, accept: 'audio/mpeg' },
      body: corps,
      signal: AbortSignal.timeout(45_000),
    })
  } catch (e) {
    throw new Error(`ElevenLabs injoignable : ${e?.name === 'TimeoutError' ? 'délai dépassé' : e?.message || e}`)
  }

  if (!r.ok) {
    // ElevenLabs explique ses refus (quota épuisé, voix inconnue, clé
    // invalide) : le message part tel quel au backoffice, borné.
    let detail = `HTTP ${r.status}`
    try {
      const j = await r.json()
      const d = j?.detail
      detail = (typeof d === 'string' ? d : d?.message || d?.status || JSON.stringify(d || j)) || detail
    } catch {
      /* réponse non JSON : le code HTTP fera l'affaire */
    }
    throw new Error(`ElevenLabs a refusé : ${String(detail).slice(0, 300)}`)
  }

  const sortie = Buffer.from(await r.arrayBuffer())
  if (!sortie.length) throw new Error('ElevenLabs a renvoyé un son vide.')
  return { b64: sortie.toString('base64'), type: 'audio/mpeg' }
}
