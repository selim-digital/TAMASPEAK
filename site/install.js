/**
 * "Télécharger l'app": the browser's own install dialog when it offers one, otherwise the steps
 * for this device. Runs on every page of the site. The app's own screen follows the same rules
 * (iPhones never send the install signal; nothing installs from inside Instagram or TikTok).
 */
!(function () {
  const box = document.querySelector('#installer')
  if (!box) return
  const ua = navigator.userAgent
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
  const inside = /FBAN|FBAV|FB_IAB|Instagram|WhatsApp|Snapchat|Line\/|musical_ly|BytedanceWebview|; wv\)/.test(ua) || (ios && !/Safari\//.test(ua))
  const mode = inside ? 'inside' : ios ? 'ios' : /Android/.test(ua) ? 'android' : 'desktop'
  let signal = null
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); signal = e })
  addEventListener('appinstalled', () => show('done'))
  function show(m) {
    box.querySelectorAll('[data-m]').forEach((x) => (x.hidden = x.dataset.m !== m))
    if (!box.open) box.showModal()
  }
  document.querySelectorAll('[data-install]').forEach((b) => {
    b.hidden = false
    b.addEventListener('click', async () => {
      if (!signal) return show(mode)
      const e = signal
      signal = null // the browser lets us use it once
      e.prompt()
      const { outcome } = await e.userChoice
      if (outcome === 'accepted') show('done')
    })
  })
  // A tap outside the panel closes it.
  box.addEventListener('click', (e) => e.target === box && box.close())
  // The QR code of the computer version leads here: the phone gets its own steps at once.
  if (location.hash === '#installer') show(mode)
})()
