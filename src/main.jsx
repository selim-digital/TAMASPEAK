// First on purpose: it listens for the browser's install signal, sent very early and only once.
import './lib/installation.js'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { warmAudioCache } from './lib/audio.js'
import { chargerVoixServeur, rechaufferVoixServeur } from './lib/voixServeur.js'

// Les voix validées au backoffice : la liste part tôt, pour que le premier
// mot écouté ait déjà la bonne voix. Sans serveur (dev, singlefile), inerte.
chargerVoixServeur()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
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
