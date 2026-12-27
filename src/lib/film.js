/**
 * Which video brought this visit? Two anonymous counters per film: visits, and first lessons done.
 *
 * NOTHING is written on the device (no cookie, no localStorage) and nothing about the person is
 * sent: the server receives "film 2, one more visit" and adds one to a daily total.
 * The price, accepted: a lesson finished in a later visit is not credited to the film.
 */
import { CODES_FILMS } from '../data/films.js'

let film = null

function compter(etape) {
  // keepalive: the request survives a page that closes right away. Failure is silent, always.
  fetch('/api/sync?r=film', {
    method: 'POST',
    keepalive: true,
    credentials: 'omit',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ film, etape }),
  }).catch(() => {})
}

/** Call once, when the app module loads. Reads ?f=CODE and counts the visit. */
export function lireFilm() {
  const url = new URL(window.location.href)
  const code = url.searchParams.get('f')?.toLowerCase()
  if (!code) return
  // Only `f` leaves the address, so that a reload is not a second visit; the rest stays.
  url.searchParams.delete('f')
  window.history.replaceState(null, '', url.pathname + url.search + url.hash)
  if (!CODES_FILMS.has(code)) return
  film = code
  compter('visite')
}

/** The visitor has just finished the very first lesson of their life here. Counted once. */
export function premiereLeconFinie() {
  if (!film) return
  compter('lecon')
  film = null
}
