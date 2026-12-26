/**
 * Checks that a bad answer from the server — or a screen that fails — never blanks the app.
 *
 *   npm run check:cercle
 *
 * Why it exists: on 24 Dec 2026 the Cercle tab emptied the whole page (no <main> left in the
 * DOM) when /api/distance answered 200 with `{}`. Two things were missing, and this script
 * replays both in a real (headless) browser:
 *
 *   1. an EMPTY answer — every /api/ route says 200 `{}` — must leave the Cercle screen standing,
 *      in its "unavailable" state, and never claim that the circle is empty;
 *   2. a PARTIAL or MALFORMED answer (a missing list, a list that is not one, a game without
 *      scores, a name that is a number) must show what can be shown;
 *   3. a screen that THROWS must be replaced by the fallback screen, with the tab bar still
 *      usable next to it, and both ways out working (another tab, "Revenir à Aujourd'hui");
 *   4. a failure of the FRAME itself must still show something (the last-resort boundary).
 *
 * How: it starts the Vite dev server itself (the `?session-test=ok` hook that fakes a signed-in
 * session only exists in DEV), simulates /api/ with Playwright, and for 3 and 4 swaps a module
 * for one that throws — the app carries no test code for this.
 *
 * Needs the test browser once per machine: `npx playwright install chromium`.
 */
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import { chromium } from 'playwright'

// The store key and shape of src/lib/progress.js (KEY, defaultStore). A learner WITH a profile:
// the welcome screen then leads straight into the app, tab bar included. No `aidesVues` list, so
// the first-visit help of each tab does not cover what we look at.
const CLE_STORE = 'tama-speak:v3'
const STORE = { lang: 'kab', profile: { reason: 'famille', dailyGoalXp: 20 }, byLang: {} }

const DELAI = 8000
const resultats = []
const noter = (ok, texte) => resultats.push({ ok, texte })

/** True when the locator becomes visible in time — a check, not an exception. */
const visible = (locator) =>
  locator
    .first()
    .waitFor({ state: 'visible', timeout: DELAI })
    .then(() => true)
    .catch(() => false)

const json = (corps) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) })

/** A module that exports `nom`, a component that throws as soon as it is rendered. */
const moduleQuiPlante = (nom) => ({
  status: 200,
  contentType: 'text/javascript',
  body: `export function ${nom}() { throw new Error('check:cercle — deliberate crash of ${nom}') }`,
})

/**
 * One scenario = one fresh browser context (its own localStorage), the /api/ answers it asks
 * for, and optionally one source module replaced. Returns the page and the errors it raised.
 */
async function ouvrir(browser, base, { api, remplacer = null }) {
  // No service worker: it would answer in place of the routes simulated here.
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })
  const page = await context.newPage()
  const erreurs = []
  page.on('pageerror', (e) => erreurs.push(e.message))
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) => route.fulfill(api(new URL(route.request().url()))),
  )
  if (remplacer) {
    await page.route((url) => url.pathname === remplacer.chemin, (route) => route.fulfill(moduleQuiPlante(remplacer.nom)))
  }
  await page.addInitScript(([cle, store]) => localStorage.setItem(cle, store), [CLE_STORE, JSON.stringify(STORE)])
  await page.goto(`${base}?session-test=ok`)
  return { context, page, erreurs }
}

const barre = (page) => page.getByRole('navigation', { name: 'Navigation principale' })
const onglet = (page, nom) => barre(page).getByRole('button', { name: nom, exact: true })

/** From the welcome screen to the Cercle tab. */
async function allerAuCercle(page) {
  await page.getByRole('button', { name: /Reprendre|Commencer/ }).first().click({ timeout: DELAI })
  await onglet(page, 'Cercle').click({ timeout: DELAI })
}

const SECOURS = 'Quelque chose s’est mal passé'

/* ---------- 1. every route answers 200 {} ---------- */
async function reponseVide(browser, base) {
  const { context, page, erreurs } = await ouvrir(browser, base, { api: () => json({}) })
  await allerAuCercle(page)
  noter(await visible(page.getByRole('heading', { name: 'Mon cercle' })), 'réponse vide : l’écran Cercle reste affiché')
  noter(
    await visible(page.getByText('Le cercle a besoin d’internet')),
    'réponse vide : l’écran dit « indisponible »',
  )
  noter(
    (await page.getByText('Personne pour l’instant').count()) === 0,
    'réponse vide : l’écran ne prétend pas que le cercle est vide',
  )
  noter((await barre(page).count()) === 1, 'réponse vide : la barre d’onglets est là')
  noter(erreurs.length === 0, `réponse vide : aucune erreur de rendu${erreurs.length ? ` (${erreurs[0]})` : ''}`)
  await context.close()
}

/* ---------- 2. lists missing, malformed, or with holes ---------- */
const REPONSES_TORDUES = {
  // A hole in the list, a name that is a number, no `invitations`.
  cercle: { membres: [{ lienId: 1, userId: 'u1', name: 'Yemma' }, null, { lienId: 2, userId: 'u2', name: 42 }] },
  // `envoyees` is missing.
  demandes: { recues: [{ id: 1, texte: 'azul', de: 'Yemma' }] },
  // Not a list at all.
  defis: { defis: 'bientôt' },
  // A period that is not a list, two periods missing.
  classement: { moi: 'test', classements: { semaine: {} } },
  // A finished game without its scores.
  memory: { parties: [{ id: 7, status: 'fini', avec: 'Yemma' }] },
}

async function reponseTordue(browser, base) {
  const { context, page, erreurs } = await ouvrir(browser, base, {
    api: (url) => json(REPONSES_TORDUES[url.searchParams.get('r')] ?? {}),
  })
  await allerAuCercle(page)
  noter(await visible(page.getByText('Yemma', { exact: true })), 'réponse partielle : le proche reçu est affiché')
  noter(await visible(page.getByText('(2)')), 'réponse partielle : la ligne vide de la liste est ignorée')
  noter(await visible(page.getByText('« azul »')), 'réponse partielle : la demande reçue est affichée')
  noter(await visible(page.getByText('Égalité 0–0')), 'réponse partielle : une partie sans score se lit 0–0')
  noter(erreurs.length === 0, `réponse partielle : aucune erreur de rendu${erreurs.length ? ` (${erreurs[0]})` : ''}`)
  await context.close()
}

/* ---------- 3. a screen throws: the fallback, inside the frame ---------- */
async function ecranQuiPlante(browser, base) {
  const { context, page } = await ouvrir(browser, base, {
    api: () => json({}),
    remplacer: { chemin: '/src/screens/CercleScreen.jsx', nom: 'CercleScreen' },
  })
  await allerAuCercle(page)
  const secours = page.getByRole('heading', { name: SECOURS })
  noter(await visible(secours), 'écran en panne : l’écran de secours remplace la page blanche')
  noter((await barre(page).count()) === 1, 'écran en panne : la barre d’onglets reste en place')

  // Way out 1: another tab.
  await onglet(page, 'Jouer').click({ timeout: DELAI })
  noter(
    (await onglet(page, 'Jouer').getAttribute('aria-current')) === 'page' && (await secours.count()) === 0,
    'écran en panne : un autre onglet s’ouvre normalement',
  )

  // Way out 2: the button of the fallback screen.
  await onglet(page, 'Cercle').click({ timeout: DELAI })
  await visible(secours)
  await page.getByRole('button', { name: 'Revenir à Aujourd’hui' }).click({ timeout: DELAI })
  noter(
    (await onglet(page, 'Aujourd’hui').getAttribute('aria-current')) === 'page' && (await secours.count()) === 0,
    'écran en panne : « Revenir à Aujourd’hui » ramène à Aujourd’hui',
  )
  await context.close()
}

/* ---------- 4. the frame throws: the last resort ---------- */
async function cadreQuiPlante(browser, base) {
  const { context, page } = await ouvrir(browser, base, {
    api: () => json({}),
    remplacer: { chemin: '/src/components/AppShell.jsx', nom: 'AppShell' },
  })
  noter(await visible(page.getByRole('heading', { name: SECOURS })), 'cadre en panne : l’écran de secours s’affiche quand même')
  noter(
    await visible(page.getByRole('button', { name: 'Recharger l’app' })),
    'cadre en panne : « Recharger l’app » est proposé',
  )
  await context.close()
}

/* ---------- run ---------- */
const serveur = await createServer({
  root: fileURLToPath(new URL('..', import.meta.url)),
  logLevel: 'silent',
  server: { open: false },
})
await serveur.listen()
const base = serveur.resolvedUrls.local[0]

let browser
try {
  browser = await chromium.launch()
} catch (e) {
  await serveur.close()
  console.error('Le navigateur de test ne démarre pas. À installer une fois : npx playwright install chromium')
  console.error(String(e.message || e).split('\n')[0])
  process.exit(1)
}

try {
  for (const scenario of [reponseVide, reponseTordue, ecranQuiPlante, cadreQuiPlante]) {
    try {
      await scenario(browser, base)
    } catch (e) {
      // A step that could not even be played (a button never appeared…) is a failure too.
      noter(false, `${scenario.name} : interrompu — ${String(e.message || e).split('\n')[0]}`)
    }
  }
} finally {
  await browser.close()
  await serveur.close()
}

for (const r of resultats) console.log(`  ${r.ok ? '✓' : '✗'} ${r.texte}`)
const rates = resultats.filter((r) => !r.ok).length
if (rates) {
  console.error(`\n${rates} vérification(s) en échec sur ${resultats.length}.`)
  process.exit(1)
}
console.log(`\n✓ ${resultats.length} vérifications : l’app reste affichée, quoi que réponde le serveur.`)
