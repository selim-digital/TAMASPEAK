/**
 * Petits sons de jeu — synthétisés en WebAudio (aucun fichier, fonctionne
 * hors-ligne, léger). Toujours déclenchés par un geste utilisateur (clics),
 * donc l'AudioContext démarre sans blocage. Volume doux, coupable via le
 * bouton son (persisté par la couche de stockage).
 */
import { lire, ecrire } from './storage.js'
import { vibrer, MOTIFS } from './vibrations.js'

const KEY = 'tama-speak:sfx'

let ctx = null
const ac = () => {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

/**
 * Game sounds are ON by default, with a switch in the profile to turn them off (decision of
 * 24 Dec 2026, "like Duolingo"). For a few hours that day a new learner heard nothing until asked;
 * the first lesson was silent, and the rule was dropped. A device left in that pending state
 * ('attente') simply plays sounds again.
 *
 * Game sounds are the small synthesised tones below (click, right answer, reward). The recorded
 * pronunciation of the words is not concerned: it is the lesson itself, and is never muted here.
 */
export const isSfxOn = () => lire(KEY) !== 'off'

export const setSfxOn = (on) => ecrire(KEY, on ? 'on' : 'off')

/** Has the learner made an explicit choice on THIS device? */
export const sfxChoisi = () => {
  const v = lire(KEY)
  return v === 'on' || v === 'off'
}

/** Une note : oscillateur + enveloppe douce. */
function tone(freq, { at = 0, dur = 0.14, type = 'sine', vol = 0.11, to } = {}) {
  const c = ac()
  if (!c) return
  const t0 = c.currentTime + at
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/**
 * A signal = a game sound and, for the moments that matter, a vibration. Each has its own switch,
 * so one can be felt without the other being heard.
 */
const guard = (fn, motif) => (...args) => {
  vibrer(motif)
  if (!isSfxOn()) return
  try {
    fn(...args)
  } catch {
    /* le son est un bonus, jamais bloquant */
  }
}

export const sfx = {
  /** Bonne réponse : deux notes claires ascendantes. */
  correct: guard(() => {
    tone(659, { dur: 0.1, vol: 0.1 })
    tone(988, { at: 0.09, dur: 0.16, vol: 0.11 })
  }, MOTIFS.correct),
  /** Combo : la deuxième note grimpe avec la série. */
  combo: guard((n = 2) => {
    tone(659, { dur: 0.09, vol: 0.1 })
    tone(Math.min(988 + (n - 2) * 120, 1600), { at: 0.08, dur: 0.14, vol: 0.11 })
    tone(1319, { at: 0.17, dur: 0.16, vol: 0.09 })
  }, MOTIFS.combo),
  /** Mauvaise réponse : descente feutrée, jamais punitive. */
  wrong: guard(() => {
    tone(220, { dur: 0.16, type: 'triangle', vol: 0.09, to: 165 })
  }, MOTIFS.wrong),
  /** Fin de leçon : petit arpège de fête. */
  complete: guard(() => {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, { at: i * 0.09, dur: 0.18, vol: 0.1 }))
  }, MOTIFS.complete),
  /** Coffre / médaillon : scintillement. */
  chest: guard(() => {
    ;[1319, 1568, 2093].forEach((f, i) => tone(f, { at: i * 0.06, dur: 0.12, vol: 0.07 }))
    tone(784, { at: 0.2, dur: 0.22, vol: 0.09 })
  }, MOTIFS.chest),
  /** Petit clic d'interface. */
  click: guard(() => {
    tone(880, { dur: 0.05, type: 'triangle', vol: 0.05 })
  }),
  /** « Boing » d'un saut / d'un éloge qui s'envole (glissando montant). */
  pop: guard((at = 0) => {
    tone(300, { at, dur: 0.14, vol: 0.09, to: 560 })
  }),
  /** Glissement du carrousel (swipe / flèches). */
  swish: guard(() => {
    tone(500, { dur: 0.09, type: 'triangle', vol: 0.05, to: 950 })
  }),
  /** Petit salut d'un personnage qui entre en scène. */
  hello: guard(() => {
    tone(660, { dur: 0.09, vol: 0.07 })
    tone(880, { at: 0.1, dur: 0.13, vol: 0.07 })
  }),
}
