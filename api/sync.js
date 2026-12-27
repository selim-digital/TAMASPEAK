/**
 * Ce qui circule entre l'app et le serveur.
 *
 *   (défaut)         GET/POST/DELETE  la progression d'une personne — privée
 *   ?r=dictionnaire  GET              les corrections publiées — PUBLIQUES
 *   ?r=voix          GET              la liste des voix validées — PUBLIQUE
 *   ?r=son           GET              une voix validée, en binaire — PUBLIQUE
 *   ?r=film          POST             +1 au compteur d'une vidéo — ANONYME
 *
 * Synchronisation de la progression : le serveur GARDE l'instantané, il ne le
 * comprend pas. La fusion max/union se fait côté client (src/lib/progress.js,
 * mergeStores), là où vit déjà toute la logique de progression. Deux appareils
 * qui divergent envoient chacun leur fusion — l'écriture est « dernier fusionné
 * gagne », ce qui est sans perte puisque chaque écriture contient déjà l'union
 * des deux états.
 *
 * Pourquoi le dictionnaire atterrit ICI et pas dans un fichier à lui : le plan
 * Vercel Hobby plafonne à DOUZE fonctions, et elles sont prises. Ce fichier
 * était déjà celui par lequel l'app télécharge ce que le serveur détient — les
 * corrections de contenu en sont, elles ne dépareillent pas.
 */
import { serverReady, notConfigured, sql, assurerSchema } from './_lib/db.js'
import { sessionOf } from './_lib/auth.js'
import { cleMot } from '../src/lib/slug.js'
import { CODES_FILMS } from '../src/data/films.js'

const MAX_STORE_BYTES = 256 * 1024 // un store réel fait ~10 Ko ; 256 Ko = déjà suspect

/* ------------------------------------------------------------------ */
/* ?r=dictionnaire — la SORTIE de l'atelier de contenu.                */
/*                                                                      */
/* L'app embarque son dictionnaire dans son bundle : c'est ce qui la    */
/* rend hors-ligne, et cela ne change pas. Cette route ne renvoie que   */
/* la COUCHE DE CORRECTIONS publiée depuis le backoffice — le peu qui a */
/* bougé depuis le dernier déploiement. L'app la pose par-dessus le     */
/* contenu embarqué (src/lib/dictionnaireLive.js).                      */
/*                                                                      */
/* Publique et anonyme, à dessein : un dictionnaire relu par des        */
/* locuteurs natifs n'a rien de confidentiel, et exiger un compte pour  */
/* lire le bon mot serait absurde. Rien de personnel ne sort d'ici.     */
/* ------------------------------------------------------------------ */

async function dictionnaire(res) {
  // Sans base, il n'y a pas de corrections — ce n'est pas une panne, c'est
  // un dictionnaire qui n'a simplement rien à corriger. On répond donc une
  // couche VIDE (200) plutôt qu'un 503 : le client n'a pas de cas d'erreur
  // à traiter, il pose une couche vide et garde son contenu embarqué.
  const vide = { version: null, corrections: [], ajouts: [], retraits: [] }
  if (!serverReady()) return envoyer(res, vide)

  let lignes
  try {
    await assurerSchema()
    lignes = await sql()`
      SELECT lang, cle, publie_terme, publie_sens, publie_notes, publie_statut, publie_le
      FROM lexique
      WHERE publie_le IS NOT NULL
      ORDER BY lang, cle NULLS LAST, publie_terme
      LIMIT 5000`
  } catch (e) {
    // Une base muette ne doit pas rendre le dictionnaire muet : même règle
    // que le verrou d'abonnement — on ne retire jamais à quelqu'un ce qu'il
    // a déjà dans les mains à cause d'une panne de notre côté.
    console.error('[tama] dictionnaire publié illisible :', e?.message)
    return envoyer(res, vide)
  }

  const out = { version: null, corrections: [], ajouts: [], retraits: [] }
  for (const l of lignes) {
    const at = l.publie_le instanceof Date ? l.publie_le.toISOString() : String(l.publie_le)
    if (!out.version || at > out.version) out.version = at
    // Une entrée publiée « rejetée » se retire du dictionnaire : c'est le
    // seul moyen de faire oublier un mot faux sans attendre un déploiement.
    if (l.publie_statut === 'rejete') {
      if (l.cle) out.retraits.push({ lang: l.lang, cle: l.cle })
      continue
    }
    // Le sens est stocké à plat ; le dictionnaire de l'app en porte
    // plusieurs par entrée. Le séparateur est celui de l'ensemencement.
    const sens = String(l.publie_sens || '').split(' · ').map((s) => s.trim()).filter(Boolean)
    const notes = l.publie_notes || ''
    if (l.cle) out.corrections.push({ lang: l.lang, cle: l.cle, mot: l.publie_terme, sens, notes })
    else out.ajouts.push({ lang: l.lang, mot: l.publie_terme, sens, notes })
  }
  return envoyer(res, out)
}

function envoyer(res, corps) {
  // Cinq minutes au bord de Vercel, une journée de rattrapage : une
  // correction publiée atteint tout le monde en quelques minutes, sans
  // qu'une ouverture d'app coûte une invocation de fonction.
  res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400')
  return res.status(200).json(corps)
}

/* ------------------------------------------------------------------ */
/* ?r=voix / ?r=son — les voix enregistrées au backoffice, VALIDÉES.   */
/*                                                                      */
/* Valider une prise au backoffice suffit à la faire entendre : pas de  */
/* fichier à télécharger, pas de déploiement. La liste dit quelles      */
/* voix existent pour quel mot ; chaque son porte dans son adresse sa   */
/* date de mise à jour (`t`), si bien qu'il se met en cache pour un an  */
/* sans jamais servir une prise périmée — une nouvelle prise change     */
/* l'adresse. Rien ne sort ici qui n'ait été écouté et validé.          */
/* ------------------------------------------------------------------ */

async function voixListe(res) {
  const vide = { voix: [] }
  // Une minute au bord : « publié dès validation » sans qu'une ouverture
  // d'app coûte une invocation de fonction.
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=86400')
  if (!serverReady()) return res.status(200).json(vide)
  let lignes
  try {
    await assurerSchema()
    lignes = await sql()`
      SELECT a.lexique_id AS id, a.voix, a.maj_le, a.transforme_le IS NOT NULL AS ia,
             l.lang, l.cle, l.terme, l.publie_terme
      FROM lexique_audio a JOIN lexique l ON l.id = a.lexique_id
      WHERE a.valide
      LIMIT 20000`
  } catch (e) {
    console.error('[tama] voix publiées illisibles :', e?.message)
    return res.status(200).json(vide)
  }
  const voix = []
  for (const l of lignes) {
    const t = new Date(l.maj_le).getTime()
    // Le mot tel que l'app le joue (le terme du cours), et ses autres
    // graphies connues : le dictionnaire en ligne peut afficher la forme
    // corrigée, et elle doit sonner elle aussi.
    const mots = new Set([l.cle, l.terme, l.publie_terme].filter(Boolean).map(cleMot))
    for (const m of mots) voix.push({ l: l.lang, m, v: l.voix, i: Number(l.id), t, ia: !!l.ia })
  }
  return res.status(200).json({ voix })
}

const VOIX_PUBLIQUES = new Set(['femme', 'homme', 'fille', 'garcon'])
const TYPES_SON = new Set([
  'audio/webm', 'audio/webm;codecs=opus', 'audio/ogg', 'audio/ogg;codecs=opus', 'audio/mp4',
  'audio/mpeg', 'audio/aac', 'audio/x-m4a', 'audio/wav', 'audio/x-wav',
])

async function son(req, res) {
  const id = Number(req.query?.i)
  const voix = VOIX_PUBLIQUES.has(req.query?.v) ? req.query.v : null
  if (!Number.isInteger(id) || !voix) return res.status(400).json({ error: 'paramètres invalides' })
  if (!serverReady()) return res.status(404).json({ error: 'introuvable' })
  const [a] = await sql()`
    SELECT audio_b64, audio_type FROM lexique_audio
    WHERE lexique_id = ${id} AND voix = ${voix} AND valide`
  if (!a?.audio_b64) {
    res.setHeader('Cache-Control', 'no-store')
    return res.status(404).json({ error: 'introuvable' })
  }
  const corps = Buffer.from(a.audio_b64, 'base64')
  res.setHeader('Content-Type', TYPES_SON.has(a.audio_type) ? a.audio_type : 'audio/webm')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  // L'adresse change à chaque nouvelle prise (`t`) : on peut garder un an.
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
  // Safari/iOS sonde les médias en `Range:` et exige un 206.
  const plage = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers?.range || ''))
  if (plage && (plage[1] || plage[2])) {
    const total = corps.length
    let debut = plage[1] ? Number(plage[1]) : total - Number(plage[2])
    let fin = plage[1] && plage[2] ? Number(plage[2]) : total - 1
    debut = Math.max(0, debut)
    fin = Math.min(total - 1, fin)
    if (debut > fin) {
      res.setHeader('Content-Range', `bytes */${total}`)
      return res.status(416).end()
    }
    res.setHeader('Accept-Ranges', 'bytes')
    res.setHeader('Content-Range', `bytes ${debut}-${fin}/${total}`)
    return res.status(206).send(corps.subarray(debut, fin + 1))
  }
  res.setHeader('Accept-Ranges', 'bytes')
  return res.status(200).send(corps)
}

/* ------------------------------------------------------------------ */
/* ?r=film: one more visit, or one more first lesson, for a promo video. */
/*                                                                      */
/* Public and anonymous: neither the session nor the address is read    */
/* into the database, only a daily total goes up. The limit per address */
/* lives in the instance's memory (same weak, accepted guard as         */
/* api/feedback.js) and is wide, because a whole mobile network can     */
/* share one address. These are orders of magnitude, not an audit.      */
/* ------------------------------------------------------------------ */

const FILM_MAX_PAR_HEURE = 300
let filmHeure = 0
const filmVus = new Map() // address -> count in the current hour

function tropDeFilms(req) {
  const heure = Math.floor(Date.now() / 3600_000)
  if (heure !== filmHeure) {
    filmHeure = heure
    filmVus.clear()
  }
  const ip = req.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || 'inconnu'
  const n = (filmVus.get(ip) || 0) + 1
  filmVus.set(ip, n)
  return n > FILM_MAX_PAR_HEURE
}

async function film(req, res) {
  const { film: code, etape } = req.body || {}
  if (!CODES_FILMS.has(code) || (etape !== 'visite' && etape !== 'lecon'))
    return res.status(400).json({ error: 'film ou étape inconnus' })
  if (!serverReady()) return notConfigured(res)
  if (tropDeFilms(req)) return res.status(429).json({ error: 'trop de visites d’un coup' })
  await assurerSchema()
  const visite = etape === 'visite' ? 1 : 0
  await sql()`
    INSERT INTO films_compteurs (film, visites, lecons)
    VALUES (${code}, ${visite}, ${1 - visite})
    ON CONFLICT (film, jour) DO UPDATE SET
      visites = films_compteurs.visites + EXCLUDED.visites,
      lecons = films_compteurs.lecons + EXCLUDED.lecons`
  return res.status(200).json({ ok: true })
}

export default async function handler(req, res) {
  if (req.query?.r === 'film') {
    if (req.method !== 'POST') return res.status(405).json({ error: 'méthode non autorisée' })
    return film(req, res)
  }
  if (req.query?.r === 'voix' || req.query?.r === 'son') {
    if (req.method !== 'GET') return res.status(405).json({ error: 'méthode non autorisée' })
    return req.query.r === 'voix' ? voixListe(res) : son(req, res)
  }
  if (req.query?.r === 'dictionnaire') {
    if (req.method !== 'GET') return res.status(405).json({ error: 'méthode non autorisée' })
    return dictionnaire(res)
  }

  if (!serverReady()) return notConfigured(res)
  const session = await sessionOf(req)
  if (!session) return res.status(401).json({ error: 'non connecté' })
  const userId = session.user.id

  if (req.method === 'GET') {
    const rows = await sql()`
      SELECT store, updated_at FROM progress_snapshots WHERE user_id = ${userId}`
    return res.status(200).json(rows[0] || { store: null, updated_at: null })
  }

  if (req.method === 'POST') {
    const store = req.body?.store
    if (!store || typeof store !== 'object') return res.status(400).json({ error: 'store manquant' })
    if (JSON.stringify(store).length > MAX_STORE_BYTES)
      return res.status(413).json({ error: 'store trop volumineux' })
    await sql()`
      INSERT INTO progress_snapshots (user_id, store, updated_at)
      VALUES (${userId}, ${JSON.stringify(store)}::jsonb, NOW())
      ON CONFLICT (user_id) DO UPDATE SET store = EXCLUDED.store, updated_at = NOW()`
    return res.status(200).json({ ok: true })
  }

  /**
   * DELETE — effacer l'instantané, en gardant le compte.
   *
   * Il manquait, et son absence produisait un bug que Selim a vécu : effacer
   * sa progression EN LOCAL ne servait à rien. La fusion est max/union et ne
   * connaît pas la notion d'effacement ; à la connexion suivante, le GET
   * ci-dessus rendait l'ancien instantané et `mergeStores` le réinstallait.
   * Le zéro était donc silencieusement annulé — l'utilisateur croit avoir
   * tout effacé et retrouve tout.
   *
   * C'est aussi la sortie de secours quand quelqu'un veut repartir à zéro
   * sans supprimer son compte : cela ne demande aucun email de confirmation,
   * puisque rien n'est détruit d'autre que ses propres données de
   * progression, et qu'il faut déjà être connecté pour arriver ici.
   */
  if (req.method === 'DELETE') {
    await sql()`DELETE FROM progress_snapshots WHERE user_id = ${userId}`
    return res.status(200).json({ ok: true })
  }

  return res.status(405).json({ error: 'méthode non autorisée' })
}
