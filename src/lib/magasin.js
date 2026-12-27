/**
 * Is the app running inside its Google Play version?
 *
 * Google Play lets an app open what was bought elsewhere, as long as nothing is sold in it and
 * no link in it leads to another way of paying. So in that version, and only there, prices,
 * the Stripe checkout and every invitation to subscribe are left out. Subscribers sign in and
 * find their access.
 *
 * How we know: the Android app opens /app?magasin=play, and a link opened by it (a circle
 * invitation, for instance) names the Android app as referrer.
 *
 * The answer is kept for the TAB only (sessionStorage), so that it survives the Google sign-in
 * redirect. Never in localStorage: the Android app shares it with Chrome, and the website opened
 * in Chrome on the same phone would stop selling.
 */
export const PAQUET_ANDROID = 'com.tamaspeak.app'
const CLE = 'tama-speak:magasin'

function lire() {
  if (typeof window === 'undefined') return false
  let play = false
  try {
    play =
      new URLSearchParams(window.location.search).get('magasin') === 'play' ||
      document.referrer.startsWith(`android-app://${PAQUET_ANDROID}`)
    if (play) sessionStorage.setItem(CLE, 'play')
    else play = sessionStorage.getItem(CLE) === 'play'
  } catch {
    /* storage blocked: the address and the referrer have already answered */
  }
  return play
}

/** Read once, when the module loads: the address is cleaned up right after. */
export const DANS_PLAY = lire()
