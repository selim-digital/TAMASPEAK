/**
 * Vite plugin: builds the public website next to the app.
 *
 * Page.jsx is bundled with esbuild (it reuses the app's JSX drawings), run once in Node, and each
 * page is written as a finished HTML file with its styles and its small script inside: one request,
 * nothing to wait for. In dev, the same pages are rendered again at each request.
 */
import { build, transform } from 'esbuild'
import { readFile, rm, writeFile, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const lireSrc = (f) => readFile(join(root, f), 'utf8')
const SITE = 'https://tamaspeak.com'
let n = 0

async function charger() {
  const r = await build({
    entryPoints: [join(root, 'site/Page.jsx')], bundle: true, write: false, format: 'esm', platform: 'node',
    jsx: 'automatic', packages: 'external', logLevel: 'error', loader: { '.svg': 'empty', '.css': 'empty' },
  })
  // Written inside node_modules so that `react` resolves, and removed right after.
  const dir = join(root, 'node_modules/.tama-site')
  await mkdir(dir, { recursive: true })
  const f = join(dir, `page-${process.pid}-${n++}.mjs`)
  await writeFile(f, r.outputFiles[0].text)
  try {
    return await import(pathToFileURL(f).href)
  } finally {
    await rm(f, { force: true })
  }
}

async function rendre() {
  const min = async (f, loader) => (await transform(await lireSrc(f), { loader, minify: true })).code.trim()
  const [{ pages, LANDS, recherche }, css, js, install, blog, route] = await Promise.all([
    charger(), min('site/style.css', 'css'), min('site/script.js', 'js'), min('site/install.js', 'js'), min('site/blog.js', 'js'), min('site/route.js', 'js'),
  ])
  const files = new Map()
  const all = pages()
  for (const p of all) {
    // Function replacers: a `$` in the code must not be read as a replacement pattern.
    // French punctuation never starts a line: done on the text, before any code is added.
    const texte = p.lang === 'fr' ? p.html.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : p.html
    const html = texte
      .replace('__JS_ROUTE__', () => route)
      .replace('__JS_HEAD__', () => "document.documentElement.className='js'")
      .replace('__CSS__', () => css)
      .replace('__JS__', () => install + js + (/\/blog$/.test(p.path) ? blog : ''))
    files.set(p.path === '/' ? 'index.html' : `${p.path.slice(1)}/index.html`, html)
  }
  const lien = (p, l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${SITE}${p}"/>`
  const urls = all.map(
    (p) => `<url><loc>${SITE}${p.path}</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ''}${p.alt ? lien(p.path, p.lang) + lien(p.alt, p.lang === 'fr' ? 'en' : 'fr') : ''}</url>`,
  )
  files.set(
    'sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`,
  )
  files.set('robots.txt', `User-agent: *\nDisallow: /api/\nDisallow: /admin.html\n\nSitemap: ${SITE}/sitemap.xml\n`)
  for (const l of ['fr', 'en']) files.set(`site/recherche-${l}.json`, recherche(l))
  for (const l of LANDS) files.set(`site/${l}.svg`, await readFile(join(root, `src/assets/landscapes/${l}.svg`)))
  files.set('site/marque.woff2', await readFile(join(root, 'src/fonts/m-plus-rounded-1c-latin-800.woff2')))
  files.set('site/marque-ext.woff2', await readFile(join(root, 'src/fonts/m-plus-rounded-1c-latin-ext-800.woff2')))
  // The Tifinagh face only exists inlined in the app's stylesheet: same file, decoded.
  const b64 = (await lireSrc('src/fonts/tifinagh.css')).match(/base64,([A-Za-z0-9+/=]+)/)[1]
  files.set('site/tifinagh.woff2', Buffer.from(b64, 'base64'))
  return files
}

const TYPES = { html: 'text/html; charset=utf-8', xml: 'application/xml', txt: 'text/plain', svg: 'image/svg+xml', json: 'application/json', woff2: 'font/woff2' }

export function siteVitrine() {
  return {
    name: 'tama-site',
    async generateBundle() {
      for (const [fileName, source] of await rendre()) this.emitFile({ type: 'asset', fileName, source })
    },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const p = req.url.split('?')[0].replace(/^\/|\/$/g, '')
        if (p && !/^(en|blog|site|mentions-legales|confidentialite|conditions|sitemap\.xml|robots\.txt)(\/|$)/.test(p)) return next()
        try {
          const files = await rendre()
          const f = [p, p ? `${p}/index.html` : 'index.html'].find((k) => files.has(k))
          if (!f) return next()
          res.setHeader('Content-Type', TYPES[f.split('.').pop()])
          res.end(files.get(f))
        } catch (e) {
          next(e)
        }
      })
    },
  }
}
