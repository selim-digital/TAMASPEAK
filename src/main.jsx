import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { ErrorBoundary, EcranDeSecours } from './components/ErrorBoundary.jsx'
import './index.css'
import { warmAudioCache } from './lib/audio.js'
import { chargerVoixServeur, rechaufferVoixServeur } from './lib/voixServeur.js'

// Installation PWA (Android/Chrome) : l'événement part TRÈS tôt, souvent
// avant que React ne soit monté — on le capture ici et l'app le rejouera
// quand elle voudra proposer « Installer l'app ». Sans cette capture, le
// navigateur ne re-propose jamais et l'utilisateur ne voit AUCUN moyen
// d'installer.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  window.__installPrompt = e
  window.dispatchEvent(new CustomEvent('tama-installable'))
})

// Les voix validées au backoffice : la liste part tôt, pour que le premier
// mot écouté ait déjà la bonne voix. Sans serveur (dev, singlefile), inerte.
chargerVoixServeur()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* Last resort. The screens have their own safety net inside the frame (App.jsx); this one
        catches what happens outside it — the frame, the tab bar, App itself — so that even then
        the page is never left blank. Only way out from here: reload. */}
    <ErrorBoundary
      secours={() => (
        <div className="flex h-dvh flex-col">
          <EcranDeSecours />
        </div>
      )}
    >
      <App />
    </ErrorBoundary>
  </StrictMode>,
)

// PWA : réchauffe le cache audio quand le navigateur est au repos.
if (import.meta.env.PROD) {
  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 2500))
  window.addEventListener(
    'load',
    () =>
      idle(() => {
        warmAudioCache()
        rechaufferVoixServeur()
      }),
    { once: true },
  )
}
