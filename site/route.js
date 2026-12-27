/**
 * Runs first on `/`, the address the app had until December 2026. Whoever comes for the app is
 * sent to /app before anything shows: phones where it is installed, links already shared
 * (challenge, circle, family), returns from payment or sign-in, and learners who have started.
 * Everyone else sees the website. `/?site` always shows the website.
 */
!(function () {
  var l = location
  var q = l.search
  try {
    if (/[?&]site\b/.test(q)) return
    var go =
      navigator.standalone ||
      matchMedia('(display-mode: standalone)').matches ||
      /[?&](cercle|famille|abonnement|error|compte-supprime)\b/.test(q) ||
      /^#d=/.test(l.hash)
    if (!go) {
      // A learner who types the address. Not when browsing within the site, nor with the back
      // button: it would send them straight back to where they come from.
      var nav = performance.getEntriesByType('navigation')[0]
      var inside = document.referrer.indexOf(l.origin) === 0
      var s = JSON.parse(localStorage.getItem('tama-speak:v3') || 'null')
      var started = s && Object.values(s.byLang || {}).some(function (p) { return p && p.xp > 0 })
      go = started && !inside && !(nav && nav.type === 'back_forward')
    }
    if (go) l.replace('/app' + q + l.hash)
  } catch (e) { /* storage blocked: show the website */ }
})()
