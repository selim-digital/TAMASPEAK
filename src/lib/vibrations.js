/**
 * Vibrations — the feedback you feel: a short pulse on a right answer, two on a wrong one, a small
 * pattern at the end of a lesson or when a chest opens. They go with the game sounds (lib/sfx.js)
 * but have their own switch: someone who wants no sound can keep the pulse, and the reverse.
 *
 * What a web app can and cannot do here:
 *   • Android browsers vibrate (navigator.vibrate). iPhone and iPad do not: Apple offers no
 *     vibration to web apps, in any browser. On those devices this file does nothing, and the
 *     switch is not shown.
 *   • A web page cannot read the phone's ringer mode (sound / vibrate / silent). We do not turn
 *     sounds into vibrations when the phone is muted: both are sent, and the phone decides what
 *     gets through.
 *
 * On by default, like the game sounds (decision of 24 Dec 2026).
 */
import { lire, ecrire } from './storage.js'

const KEY = 'tama-speak:vibrations'

/** Can this device vibrate from a web page, and is it a hand-held one? */
export const vibrationsPossibles = () =>
  typeof navigator !== 'undefined' &&
  typeof navigator.vibrate === 'function' &&
  // Desktop Chrome has the function too, and no motor behind it.
  typeof window !== 'undefined' &&
  !!window.matchMedia?.('(pointer: coarse)').matches

export const isVibrationsOn = () => lire(KEY) !== 'off'

export const setVibrationsOn = (on) => ecrire(KEY, on ? 'on' : 'off')

/** The patterns, in milliseconds: pulse, pause, pulse… Short on purpose. */
export const MOTIFS = {
  correct: 18,
  combo: [14, 40, 14],
  // Two soft pulses: different from "right", never harsh — a mistake is not punished here.
  wrong: [22, 60, 22],
  complete: [18, 60, 18, 60, 36],
  chest: [14, 40, 14, 40, 28],
}

export function vibrer(motif) {
  if (!motif || !vibrationsPossibles() || !isVibrationsOn()) return
  try {
    navigator.vibrate(motif)
  } catch {
    /* feedback is a bonus, never a blocker */
  }
}
