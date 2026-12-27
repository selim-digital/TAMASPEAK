import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { VitePWA } from 'vite-plugin-pwa'
import { siteVitrine } from './site/plugin.mjs'

// SINGLEFILE=1 npm run build  → produit un seul fichier HTML autonome
// (tout le JS/CSS inliné) pour partage/démo hors-ligne.
// Build normal → PWA installable (manifest + service worker, leçons et
// audio pré-cachés pour un usage hors-ligne).
const singleFile = process.env.SINGLEFILE === '1'

// Maintenance note. With `injectRegister: 'script-defer'`, the generated sw.js calls neither
// skipWaiting nor clientsClaim by itself, despite `registerType: 'autoUpdate'` (checked in the build
// output): a new version waits until the app is fully closed, or until the learner taps
// "Actualiser" (src/lib/miseAJour.js sends SKIP_WAITING). If you change either option, replay that
// journey. If one day the PWA is replaced on the same origin, ship a last version with
// `selfDestroying: true`.
const pwa = VitePWA({
  registerType: 'autoUpdate',
  injectRegister: 'script-defer',
  includeManifestIcons: false,
  manifest: {
    // The app used to start at `/`, and that address was also its identity. Keeping the same `id`
    // makes phones that already installed it see an update, not a second app.
    id: '/',
    start_url: '/app',
    scope: '/',
    name: 'Tama Speak — Apprends les langues amazighes',
    short_name: 'Tama Speak',
    description: 'Kabyle, tachelhit, tarifit, tamazight, amazighe standard — un mot après l’autre.',
    lang: 'fr',
    display: 'standalone',
    orientation: 'portrait',
    theme_color: '#10C4A8',
    background_color: '#FFFAF1',
    icons: [
      { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  workbox: {
    // Shell pré-caché. L'audio passe par une route runtime CacheFirst avec
    // rangeRequests — Safari/iOS sonde les médias en `Range:` et exige un
    // 206, que la route precache ne sait pas produire. Le cache est
    // réchauffé côté page (warmAudioCache) pour garder le hors-ligne.
    globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
    // Le tableau de bord admin ne voyage PAS dans la poche des élèves : ni
    // pré-caché (il pèserait pour rien chez tout le monde), ni servi depuis
    // le cache (on veut les chiffres du jour, jamais ceux d'avant-hier).
    globIgnores: ['**/admin.html', 'index.html', 'en/**', 'blog/**', 'site/**', 'mentions-legales/**', 'confidentialite/**', 'conditions/**'],
    // `/` is now the public website. The app shell only answers under /app.
    navigateFallback: '/app.html',
    navigateFallbackAllowlist: [/^\/app\/?(\?.*)?$/],
    // ⚠️ LA LIGNE QUI A COÛTÉ DES HEURES. Sans elle, le repli de navigation
    // (navigateFallback → index.html) intercepte AUSSI le retour OAuth
    // `GET /api/auth/callback/google?code=…` : le service worker sert
    // l'app à la place du serveur, le code n'est JAMAIS échangé, aucune
    // session, aucune erreur — la connexion Google « tourne en rond » en
    // silence. curl ne passe pas par le SW, donc toutes les sondes serveur
    // juraient que le rappel fonctionnait. Rien sous /api ne doit être
    // servi par le shell.
    // Même piège que /api ci-dessus : sans /admin dans cette liste, ouvrir
    // /admin.html servirait l'APP depuis le shell pré-caché au lieu de la
    // page admin — un « clic qui ne fait rien », impossible à diagnostiquer.
    navigateFallbackDenylist: [/^\/api\//, /^\/admin/],
    runtimeCaching: [
      {
        // iPhones keep the start address of the day the app was installed: `/`. Online, the website
        // sends them to /app. Offline, the app itself is served there, as it always was.
        urlPattern: ({ request, url }) => request.mode === 'navigate' && url.pathname === '/',
        handler: 'NetworkOnly',
        options: { precacheFallback: { fallbackURL: '/app.html' } },
      },
      {
        urlPattern: /\/audio\/.*\.(mp3|json)$/,
        handler: 'CacheFirst',
        options: {
          cacheName: 'tama-audio',
          rangeRequests: true,
          expiration: { maxEntries: 400 },
        },
      },
      {
        // Les voix validées au backoffice (lib/voixServeur.js). Leur adresse
        // change à chaque nouvelle prise (`t=`) : CacheFirst ne sert donc
        // jamais une prise périmée, et le mot reste audible hors ligne.
        urlPattern: ({ url }) => url.pathname === '/api/sync' && url.searchParams.get('r') === 'son',
        handler: 'CacheFirst',
        options: {
          cacheName: 'tama-voix',
          rangeRequests: true,
          cacheableResponse: { statuses: [200] },
          expiration: { maxEntries: 2000 },
        },
      },
    ],
    maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
  },
})

// The standalone demo keeps its documented name, dist/index.html.
const renommerDemo = {
  name: 'tama-demo-index',
  enforce: 'post',
  generateBundle(_, bundle) {
    if (bundle['app.html']) bundle['app.html'].fileName = 'index.html'
  },
}

// https://vite.dev/config/
export default defineConfig({
  build: { rollupOptions: { input: 'app.html' } },
  base: singleFile ? './' : '/',
  plugins: [react(), tailwindcss(), ...(singleFile ? [viteSingleFile(), renommerDemo] : [siteVitrine(), pwa])],
})
