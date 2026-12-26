import { useCallback, useLayoutEffect, useState } from 'react'

/**
 * Games sized on the room there really is.
 *
 * CSS alone sizes a grid on its width, and lets the height follow: the wider the screen, the taller
 * the board, until it no longer fits (a 12-card Memory overflowed a 1440px laptop by 480px). A game
 * is played with the whole board in view, so here the board is measured against both sides.
 */

/**
 * The inner size of an element, kept up to date (rotation, resized window, a browser toolbar that
 * comes and goes). Returns `[ref, { l, h }]`; both are 0 until the element is on screen.
 *
 * The ref is a callback, not an object: the element may appear after the first render.
 */
export function useBoite() {
  const [noeud, setNoeud] = useState(null)
  const [boite, setBoite] = useState({ l: 0, h: 0 })
  const ref = useCallback((n) => setNoeud(n), [])
  useLayoutEffect(() => {
    if (!noeud) return undefined
    const mesurer = () => {
      const l = noeud.clientWidth
      const h = noeud.clientHeight
      setBoite((b) => (b.l === l && b.h === h ? b : { l, h }))
    }
    mesurer()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', mesurer)
      return () => window.removeEventListener('resize', mesurer)
    }
    const o = new ResizeObserver(mesurer)
    o.observe(noeud)
    return () => o.disconnect()
  }, [noeud])
  return [ref, boite]
}

/** One rem in px, today, on this screen: the root size changes with the screen and the reader. */
export const unRem = () => (typeof window === 'undefined' ? 16 : parseFloat(getComputedStyle(document.documentElement).fontSize) || 16)

/** A card is never smaller than this, in px: below, a finger misses it and its word is cut. */
const CARTE_MIN = 44

/**
 * The arrangement of `n` cards that gives the largest cards in a box of `l` by `h`.
 *
 * Cards go from upright (3 by 4) to square, whichever fills the box best. Arrangements that end on
 * a full row are preferred: they are only given up when the cards would lose more than a fifth of
 * their surface.
 *
 * `deborde` tells that even the smallest cards do not fit: only then may the board scroll. Left to
 * the browser, a scrollbar would flash while the cards slide in.
 *
 * @returns {{ colonnes: number, largeur: number, hauteur: number, deborde: boolean }}
 */
export function tapisAjuste(n, l, h, ecart) {
  let mieux = null
  for (let colonnes = 2; colonnes <= Math.min(n, 10); colonnes++) {
    const lignes = Math.ceil(n / colonnes)
    const placeL = (l - ecart * (colonnes - 1)) / colonnes
    const placeH = (h - ecart * (lignes - 1)) / lignes
    const largeur = Math.floor(Math.min(placeL, placeH))
    const hauteur = Math.floor(Math.min(placeH, (largeur * 4) / 3))
    if (largeur <= 0 || hauteur <= 0) continue
    const note = largeur * hauteur * (n % colonnes === 0 ? 1 : 0.8)
    if (!mieux || note > mieux.note) mieux = { colonnes, largeur, hauteur, note }
  }
  if (!mieux) return { colonnes: 4, largeur: CARTE_MIN, hauteur: CARTE_MIN, deborde: false }
  return {
    colonnes: mieux.colonnes,
    largeur: Math.max(CARTE_MIN, mieux.largeur),
    hauteur: Math.max(CARTE_MIN, mieux.hauteur),
    deborde: mieux.largeur < CARTE_MIN || mieux.hauteur < CARTE_MIN,
  }
}

/**
 * The one place where text goes under the 12px floor of the type scale: cards narrower than 64px,
 * that is the 30-card board on a 320px phone. A card carries up to three words; at 12px they were
 * cut on both sides, and a cut word is worse than a small one. Everywhere else, nothing changes.
 */
export const texteDesCartes = (largeur) => (largeur < 64 ? { '--text-caption': '0.625rem', '--text-small': '0.6875rem' } : {})
