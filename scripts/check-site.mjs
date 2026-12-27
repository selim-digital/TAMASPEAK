/**
 * Checks the built website (run `npm run build` first): titles, descriptions, canonical addresses,
 * translations pointing at each other, structured data, and every internal link.
 */
import { existsSync, readFileSync } from 'node:fs'

const SITE = 'https://tamaspeak.com'
const xml = readFileSync('dist/sitemap.xml', 'utf8')
const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].slice(SITE.length))
const file = (p) => (p === '/app' ? 'dist/app.html' : [`dist${p}`, `dist${p === '/' ? '' : p}/index.html`].find((f) => /\.\w+$/.test(f) && existsSync(f)))
const read = Object.fromEntries(paths.map((p) => [p, readFileSync(file(p), 'utf8')]))
const errors = []
const seen = new Set()

for (const [p, h] of Object.entries(read)) {
  const bad = (m) => errors.push(`${p} : ${m}`)
  const one = (re) => h.match(re)?.[1]
  const title = one(/<title>(.*?)<\/title>/)
  const desc = one(/<meta name="description" content="(.*?)"/)
  if (!title || title.length > 85) bad(`title missing or too long (${title?.length})`)
  if (!desc || desc.length > 180) bad(`description missing or too long (${desc?.length})`)
  if (seen.has(title)) bad('title used twice')
  seen.add(title)
  if ((h.match(/<h1[ >]/g) || []).length !== 1) bad('needs exactly one h1')
  if (one(/<link rel="canonical" href="(.*?)"/) !== SITE + p) bad('wrong canonical address')
  if (/__(CSS|JS|JS_HEAD|JS_ROUTE)__/.test(h)) bad('placeholder left in the page')
  const [, lang] = h.match(/<html lang="(\w+)"/)
  const alt = [...h.matchAll(/hrefLang="(\w+)" href="(.*?)"/gi)].find((m) => m[1] !== lang && m[2].startsWith(SITE))?.[2].slice(SITE.length)
  // The legal pages exist in French only.
  const seule = ['/mentions-legales', '/confidentialite', '/conditions'].includes(p)
  if (!seule && !read[alt]?.includes(`href="${SITE}${p}"`)) bad(`translation ${alt} does not point back`)
  try {
    JSON.parse(one(/<script type="application\/ld\+json">(.*?)<\/script>/))
  } catch {
    bad('structured data is not valid JSON')
  }
  for (const [, u] of h.matchAll(/(?:href|src)="(\/[^"#?]*)"/g)) if (!file(u)) bad(`dead link ${u}`)
}
for (const f of ['fr', 'en']) if (!existsSync(`dist/site/og-${f}.png`)) errors.push(`og-${f}.png missing`)

if (errors.length) {
  console.error(errors.join('\n'))
  process.exit(1)
}
console.log(`${paths.length} pages checked, nothing to report.`)
