/**
 * Les voix enregistrées au backoffice et VALIDÉES — servies par le serveur
 * (`/api/sync?r=voix`), audibles dans la minute qui suit la validation, sans
 * déploiement.
 *
 * Quatre voix par mot : femme, homme, fille, garçon. Laquelle on entend
 * dépend du PERSONNAGE présent dans l'exercice (champ `qui`) : Aqcic a une
 * voix de garçon, Taqcict de fille, Yemma et Setti de femme, Baba et Jeddi
 * d'homme. Sans personnage — un mot isolé, le dictionnaire, les jeux — c'est
 * toujours la même voix : VOIX_PAR_DEFAUT.
 *
 * Si la voix voulue n'est pas encore enregistrée, on prend la voix par
 * défaut, puis n'importe quelle autre : un mot qui a une voix ne reste
 * jamais muet parce que ce n'est pas la bonne.
 *
 * La voix homme est transformée par IA (ElevenLabs) à partir d'un
 * enregistrement humain — c'est dit à l'élève (mode 'ia').
 */
import { cleMot } from './slug.js'
import { langueDeBase } from '../data/languages.js'

/** La voix de chaque personnage de la famille (components/mascots/Family.jsx). */
export const VOIX_DU_PERSONNAGE = {
  aqcic: 'garcon',
  taqcict: 'fille',
  yemma: 'femme',
  setti: 'femme',
  baba: 'homme',
  jeddi: 'homme',
}

/** La voix des exercices sans personnage — toujours la même (décision de Selim). */
export const VOIX_PAR_DEFAUT = 'homme'

const ORDRE = ['homme', 'femme', 'garcon', 'fille']
const MEMO = 'tama-voix-serveur'

/** `${lang}:${clé du mot}` → { [voix]: { i, t, ia } } */
let index = new Map()
let charge = null

function construire(liste) {
  const m = new Map()
  for (const e of liste || []) {
    if (!e?.l || !e?.m || !e?.v) continue
    const k = `${e.l}:${e.m}`
    if (!m.has(k)) m.set(k, {})
    m.get(k)[e.v] = { i: e.i, t: e.t, ia: !!e.ia }
  }
  return m
}

/**
 * Charge la liste (une fois par ouverture d'app). Hors ligne, on garde la
 * dernière liste connue : les sons déjà écoutés sont dans le cache du
 * service worker et restent jouables.
 */
export function chargerVoixServeur() {
  if (charge) return charge
  try {
    const memo = JSON.parse(localStorage.getItem(MEMO) || 'null')
    if (Array.isArray(memo)) index = construire(memo)
  } catch {
    /* pas de mémoire locale — on attend le réseau */
  }
  charge = (async () => {
    try {
      const base = import.meta.env.BASE_URL || '/'
      const r = await fetch(`${base}api/sync?r=voix`, { credentials: 'omit' })
      if (!r.ok) return
      const { voix } = await r.json()
      if (!Array.isArray(voix)) return
      index = construire(voix)
      try {
        localStorage.setItem(MEMO, JSON.stringify(voix))
      } catch {
        /* stockage plein ou refusé : la liste vit le temps de la session */
      }
    } catch {
      /* hors ligne : la dernière liste connue fait foi */
    }
  })()
  return charge
}

const adresse = (i, v, t) => {
  const base = import.meta.env.BASE_URL || '/'
  return `${base}api/sync?r=son&i=${i}&v=${v}&t=${t}`
}

/**
 * L'adresse du son à jouer pour ce mot, selon le personnage — ou null.
 * @returns {{ url: string, voix: string, ia: boolean } | null}
 */
export function voixServeur(lang, word, qui) {
  const l = langueDeBase(lang)
  const prises = index.get(`${l}:${cleMot(word)}`)
  if (!prises) return null
  const voulue = VOIX_DU_PERSONNAGE[qui] || VOIX_PAR_DEFAUT
  const ordre = [voulue, VOIX_PAR_DEFAUT, ...ORDRE]
  for (const v of ordre) {
    const p = prises[v]
    if (p) return { url: adresse(p.i, v, p.t), voix: v, ia: p.ia }
  }
  return null
}

/** Pour le dictionnaire : ce mot a-t-il au moins une voix validée ? */
export const aVoixServeur = (lang, word) => !!index.get(`${langueDeBase(lang)}:${cleMot(word)}`)

/**
 * Réchauffe le cache hors ligne : chaque voix PAR DÉFAUT est demandée une
 * fois, en basse priorité. Les autres voix se mettent en cache à la
 * première écoute.
 */
export async function rechaufferVoixServeur() {
  try {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return
    await navigator.serviceWorker.ready
    await chargerVoixServeur()
    for (const prises of index.values()) {
      const p = prises[VOIX_PAR_DEFAUT]
      if (p) fetch(adresse(p.i, VOIX_PAR_DEFAUT, p.t), { priority: 'low' }).catch(() => {})
    }
  } catch {
    /* bonus, jamais bloquant */
  }
}
