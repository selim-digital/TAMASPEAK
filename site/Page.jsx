/**
 * The public website, rendered to plain HTML at build time (see plugin.mjs): search engines and
 * visitors get the whole text without waiting for any script. The app's own drawings and data are
 * reused as they are, so the site cannot promise a price or a lesson count the app does not have.
 */
import { createHash } from 'node:crypto'
import { renderToStaticMarkup } from 'react-dom/server'
import { T, SITE } from './content.js'
import { ARTICLES } from './articles.jsx'
import { TAGS, tagsDe } from './tags.js'
import { LEGAL, complet, visible } from './legal.jsx'
import { LANGUES_STABLES } from '../src/data/languages.js'
import { getCourse } from '../src/data/courses.js'
import { TARIFS, ESSAI_JOURS, FAMILLE_TAILLE } from '../src/data/tarifs.js'
import { LETTRES } from '../src/data/tifinagh.js'
import { NB_HISTOIRES } from '../src/data/histoires.js'
import { YazMark, Wordmark } from '../src/components/Logo.jsx'
import { Akermus } from '../src/components/mascots/Akermus.jsx'
import { Setti, YemmaFam, Taqcict } from '../src/components/mascots/Family.jsx'
import { Titiche, Tomatiche } from '../src/components/mascots/TiticheTomatiche.jsx'

const nbLecons = (id) => getCourse(id).units.flatMap((u) => u.lessons).filter((l) => l.type !== 'chest').length
const LECONS = Object.fromEntries(LANGUES_STABLES.map((l) => [l.id, nbLecons(l.id)]))
const TOTAL = Object.values(LECONS).reduce((a, b) => a + b, 0)

const APP = '/app'
const other = (lang) => (lang === 'fr' ? 'en' : 'fr')
const blogPath = (lang) => (lang === 'fr' ? '/blog' : '/en/blog')
const articlePath = (lang, a) => `${blogPath(lang)}/${a[lang].slug}`
const euro = (lang, prix) => (lang === 'fr' ? prix : `€${prix.replace(/\s*€/, '').replace(',', '.')}`)

/** Delay step for the reveal cascade. */
const d = (n) => ({ '--d': n })

/** One line per part; the last one is underlined with a brush of colour. */
function Title({ as: H = 'h2', parts }) {
  return (
    <H className="t">
      {parts.map((p, i) => (
        <span key={i} className="r" style={d(i)}>
          {i === parts.length - 1 ? <mark>{p}</mark> : p}{' '}
        </span>
      ))}
    </H>
  )
}

/** `closed`: the label this button takes when the shop is closed (script.js). */
const Cta = ({ children, className = '', href = APP, closed }) => <a className={`btn ${className}`} href={href} data-closed={closed}>{children}</a>

/** The install button stays hidden until the script is there to answer it. */
const Installer = ({ lang, className = '' }) => (
  <button type="button" className={`btn ghost ${className}`} data-install hidden>{T[lang].install.btn}</button>
)

function PanneauInstaller({ lang }) {
  const t = T[lang].install
  const Etapes = ({ l }) => <ol>{l.map((x) => <li key={x}>{x}</li>)}</ol>
  return (
    <dialog id="installer" className="inst" aria-labelledby="inst-t">
      <form method="dialog"><button aria-label={t.close}>×</button></form>
      <span className="tile"><YazMark size={34} /></span>
      <h2 id="inst-t">{t.title}</h2>
      <div data-m="ios" hidden><Etapes l={t.ios} /><p>{t.iosNote}</p></div>
      <div data-m="android" hidden><Etapes l={t.android} /></div>
      <div data-m="inside" hidden><Etapes l={t.inside} /></div>
      <div data-m="desktop" hidden>
        <p>{t.desktop}</p><img src="/site/qr.svg" alt={t.qr} width="190" height="190" loading="lazy" />
        <p>{t.desktopNote}</p><Cta>{t.open}</Cta>
      </div>
      <div data-m="done" hidden><p><b>{t.done}</b></p></div>
    </dialog>
  )
}

function Head({ lang, path, alt, title, desc, ld, type = 'website', home }) {
  const url = SITE + path
  return (
    <head>
      <meta charSet="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <title>{title}</title>
      <meta name="description" content={desc} />
      <link rel="canonical" href={url} />
      <link rel="alternate" hrefLang={lang} href={url} />
      {alt && <link rel="alternate" hrefLang={other(lang)} href={SITE + alt} />}
      <link rel="alternate" hrefLang="x-default" href={SITE + (lang === 'fr' || !alt ? path : alt)} />
      <meta name="robots" content="index, follow, max-image-preview:large" />
      <meta name="theme-color" content="#062F2B" />
      <link rel="icon" href="/favicon.ico" sizes="48x48" />
      <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
      <link rel="icon" href="/icons/favicon-96.png" type="image/png" sizes="96x96" />
      {/* With it, the app can be installed from any page of the site; it opens on /app. */}
      <link rel="manifest" href="/manifest.webmanifest" />
      <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />
      <meta property="og:type" content={type} />
      <meta property="og:site_name" content="Tama Speak" />
      <meta property="og:title" content={home ? T[lang].og.title : title} />
      <meta property="og:description" content={home ? T[lang].og.desc : desc} />
      <meta property="og:url" content={url} />
      <meta property="og:image" content={`${SITE}/site/og-${lang}.jpg`} />
      <meta property="og:image:type" content="image/jpeg" />
      <meta property="og:image:alt" content={T[lang].og.alt} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />
      <meta property="og:locale" content={T[lang].ogLocale} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={home ? T[lang].og.title : title} />
      <meta name="twitter:description" content={home ? T[lang].og.desc : desc} />
      <meta name="twitter:image" content={`${SITE}/site/og-${lang}.jpg`} />
      <link rel="preload" href="/site/marque.woff2" as="font" type="font/woff2" crossOrigin="" />
      {/* __JS_ROUTE__, __JS_HEAD__, __CSS__ and __JS__ are filled in by plugin.mjs. */}
      <script dangerouslySetInnerHTML={{ __html: home && lang === 'fr' ? '__JS_ROUTE____JS_HEAD__' : '__JS_HEAD__' }} />
      <style dangerouslySetInnerHTML={{ __html: '__CSS__' }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
    </head>
  )
}

function Top({ lang, alt }) {
  const t = T[lang]
  return (
    <header className="top">
      <a className="brand" href={t.path} aria-label="TamaSpeak">
        <span className="tile"><YazMark size={20} /></span><Wordmark />
      </a>
      <nav>
        <a className="navl" href={blogPath(lang)}>{t.nav.blog}</a>
        <span className="langs">
          {['fr', 'en'].map((l) => (
            l === lang ? <span key={l} aria-current="true">{l.toUpperCase()}</span> : <a key={l} href={alt} hrefLang={l} lang={l}>{l.toUpperCase()}</a>
          ))}
        </span>
        <a className="btn sm" href={APP} data-resume={t.nav.resume}>{t.nav.cta}</a>
      </nav>
    </header>
  )
}

const Slide = ({ id, tone, cls = '', children }) => (
  <section id={id} className={`slide ${tone} ${cls}`} data-tone={tone}><div className="wrap">{children}</div></section>
)

function Home({ lang }) {
  const t = T[lang]
  const faq = t.faq.items({ kab: LECONS.kab })
  const alt = T[other(lang)].path
  const org = { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'Tama Speak', url: SITE, logo: `${SITE}/icons/icon-512.png` }
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      org,
      { '@type': 'WebSite', '@id': `${SITE}/#site`, url: SITE + t.path, name: 'Tama Speak', inLanguage: lang, publisher: { '@id': org['@id'] },
        potentialAction: { '@type': 'SearchAction', target: `${SITE}${blogPath(lang)}?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
      },
      {
        '@type': 'WebApplication', name: 'Tama Speak', url: `${SITE}/app`, applicationCategory: 'EducationalApplication',
        operatingSystem: 'Web, Android, iOS', inLanguage: 'fr', description: t.description,
        offers: [
          { '@type': 'Offer', price: '0', priceCurrency: 'EUR', name: t.price.free.name },
          { '@type': 'Offer', price: (TARIFS.nord.solo.centimes / 100).toFixed(2), priceCurrency: 'EUR', name: t.price.solo.name },
        ],
      },
      ...LANGUES_STABLES.map((l) => ({
        '@type': 'Course', name: `${t.langs.names?.[l.id] || l.name} (${l.autonym})`, description: t.langs.items[l.id],
        inLanguage: 'fr', url: SITE + t.path, provider: { '@id': org['@id'] },
      })),
      {
        '@type': 'VideoObject', name: t.film.h2.join(' '), description: t.film.alt, inLanguage: 'fr', uploadDate: '2026-12-27T12:00:00Z', duration: 'PT25S',
        thumbnailUrl: `${SITE}/site/grand-mere.jpg`, contentUrl: `${SITE}/site/grand-mere.mp4`,
      },
      { '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    ],
  }
  const ph = t.hero.phone
  return (
    <html lang={lang}>
      <Head lang={lang} path={t.path} alt={alt} title={t.title} desc={t.description} ld={ld} home />
      <body className="deck on-night">
        <a className="skip" href="#s2">{t.nav.skip}</a>
        <div className="progress"><i /></div>
        <Top lang={lang} alt={alt} />
        <nav className="dots" aria-label={t.nav.slides}>
          {t.labels.map((l, i) => <a key={l} href={`#s${i + 1}`} aria-label={l}><span>{l}</span></a>)}
        </nav>
        <main>
          <Slide id="s1" tone="night" cls="hero">
            <div className="two">
              <div>
                <p className="tag r"><i />{t.hero.tag}</p>
                <Title as="h1" parts={t.hero.h1} />
                <p className="lead r" style={d(3)}>{t.hero.lead}</p>
                <div className="acts r" style={d(4)}><Cta className="big">{t.hero.cta}</Cta><Installer lang={lang} className="big" /><small>{t.hero.note} {t.install.note}</small></div>
                <dl className="stats r" style={d(5)}>
                  {[LANGUES_STABLES.length, TOTAL, LETTRES.length].map((v, i) => <div key={i}><dt>{t.hero.stats[i]}</dt><dd data-count={v}>{v}</dd></div>)}
                </dl>
              </div>
              <div className="stage r" style={d(2)} aria-hidden="true">
                <span className="halo" />
                {['ⴰ', 'ⵣ', 'ⵓ', 'ⵍ', 'ⵎ'].map((c, i) => <b key={c} className={`float f${i}`}>{c}</b>)}
                <div className="phone"><div className="screen">
                  <div className="bar"><i /></div>
                  <p>{ph.q}</p>
                  <strong>Azul</strong>
                  <div className="wave">{[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}</div>
                  {ph.opts.map((o, i) => <span key={o} className={`opt ${i === 1 ? 'good' : ''}`}>{o}</span>)}
                  <em>{ph.ok}</em>
                </div></div>
                <div className="buddy"><Akermus height={150} /></div>
              </div>
            </div>
          </Slide>

          <Slide id="s2" tone="poche" cls="film">
            <div className="two">
              <div>
                <p className="eyebrow r">{t.film.eyebrow}</p>
                <Title parts={t.film.h2} />
                <p className="lead r" style={d(2)}>{t.film.lead}</p>
                <div className="acts r" style={d(3)}><button type="button" className="btn big" data-play>{t.film.play}</button><small>{t.film.note}</small></div>
              </div>
              {/* Nothing is downloaded before the visitor asks: the poster is enough. */}
              <video className="r" style={d(2)} controls playsInline preload="none" poster="/site/grand-mere.jpg" width="720" height="1280" aria-label={t.film.alt}>
                <source src="/site/grand-mere.mp4" type="video/mp4" />
              </video>
            </div>
          </Slide>

          {/* Real screens of the app. On a phone: cards to swipe. On a wide screen: a list, and one
              telephone that shows the chosen one (script.js). Each says what is free. */}
          <Slide id="s3" tone="cream" cls="feats">
            <p className="eyebrow r">{t.app.eyebrow}</p>
            <Title parts={t.app.h2} />
            <ul className="fl r" style={d(2)}>
              {t.app.items.map(([id, h, p, part, more], i) => (
                <li key={id} className={i ? '' : 'on'}>
                  <button type="button" aria-pressed={i === 0}>
                    <b>{h}</b><span>{p}</span>
                    <small>{part ? <><i>{part}</i> · {t.app.more[more]}</> : <i>{t.app.free}</i>}</small>
                  </button>
                  <img src={`/site/app-${id}.webp`} alt="" loading="lazy" width="540" height="1169" />
                </li>
              ))}
            </ul>
            <p className="fnote r" style={d(3)}>{t.app.note}</p>
          </Slide>

          <Slide id="s4" tone="cream" cls="why">
            <div className="two">
              <div>
                <p className="eyebrow r">{t.why.eyebrow}</p>
                <Title parts={t.why.h2} />
                <p className="lead r" style={d(2)}>{t.why.lead}</p>
              </div>
              <div className="gens" aria-hidden="true">
                <svg className="thread" viewBox="0 0 400 60" preserveAspectRatio="none"><path pathLength="1" d="M10 40C80 5 120 5 200 32S320 55 390 18" /></svg>
                {[<Setti key="a" height={186} />, <YemmaFam key="b" height={190} />, <Taqcict key="c" height={146} />].map((f, i) => (
                  <figure key={i} className="r" style={d(i * 3 + 1)}><span className="say">azul</span>{f}<figcaption>{t.why.gens[i]}</figcaption></figure>
                ))}
              </div>
            </div>
          </Slide>

          <Slide id="s5" tone="night" cls="langues">
            <p className="eyebrow r">{t.langs.eyebrow}</p>
            <Title parts={t.langs.h2} />
            <ul className="cards5">
              {LANGUES_STABLES.map((l, i) => (
                <li key={l.id} className="r" style={{ ...d(i + 2), '--ac': l.accent }}>
                  <img src={`/site/${l.land}.svg`} alt="" loading="lazy" width="320" height="200" />
                  <div>
                    <h3>{t.langs.names?.[l.id] || l.name}</h3>
                    <p className="auto">{l.autonym}</p>
                    <p className="reg">{t.langs.regions?.[l.id] || l.region}</p>
                    <p>{t.langs.items[l.id]}</p>
                    <b>{LECONS[l.id]} {t.langs.lessons}</b>
                  </div>
                </li>
              ))}
            </ul>
          </Slide>

          <Slide id="s6" tone="turq" cls="essai">
            <div className="two">
              <div>
                <p className="eyebrow r">{t.essai.eyebrow}</p>
                <Title parts={t.essai.h2} />
                <p className="lead r" style={d(2)}>{t.essai.lead}</p>
              </div>
              <div className="quiz r" style={d(2)} data-quiz={JSON.stringify(t.essai)}>
                {/* Without JavaScript this stays a readable list of the three words. */}
                <ul>{t.essai.words.map((w) => <li key={w.w}><b>{w.w}</b> {w.ok}</li>)}</ul>
              </div>
            </div>
          </Slide>

          <Slide id="s7" tone="cream" cls="method">
            <p className="eyebrow r">{t.method.eyebrow}</p>
            <Title parts={t.method.h2} />
            <p className="lead r" style={d(2)}>{t.method.lead}</p>
            <ol className="steps">
              {t.method.steps.map(([h, p], i) => <li key={h} className="r" style={d(i * 2 + 2)}><span>{i + 1}</span><h3>{h}</h3><p>{p}</p></li>)}
            </ol>
          </Slide>

          <Slide id="s8" tone="night" cls="tif">
            <div className="two">
              <div>
                <p className="eyebrow r">{t.tif.eyebrow}</p>
                <Title parts={t.tif.h2} />
                <p className="lead r" style={d(2)}>{t.tif.lead}</p>
                <p className="r" style={d(3)}><a className="link" href={articlePath(lang, ARTICLES.find((a) => a.fr.slug === 'alphabet-tifinagh'))}>{t.tif.link}</a></p>
              </div>
              <div>
                <svg className="trace" viewBox="0 0 460 130" role="img" aria-label="azul">
                  {[...'ⴰⵣⵓⵍ'].map((c, i) => <text key={i} x={60 + i * 113} y="105" textAnchor="middle" style={{ '--i': i }}>{c}</text>)}
                </svg>
                <p className="val" aria-live="polite" data-read={t.tif.read}><b lang="zgh">ⴰⵣⵓⵍ</b> {t.tif.read} <strong>azul</strong></p>
                <div className="letters r" style={d(3)}>
                  {LETTRES.map((l) => <button key={l.c} type="button" lang="zgh" data-lat={l.lat} aria-label={`${l.c} ${l.lat}`}>{l.c}</button>)}
                </div>
              </div>
            </div>
          </Slide>

          <Slide id="s9" tone="coral" cls="fam">
            <div className="two">
              <div>
                <p className="eyebrow r">{t.fam.eyebrow}</p>
                <Title parts={t.fam.h2} />
                <p className="lead r" style={d(2)}>{t.fam.lead}</p>
                <ul className="chips r" style={d(3)}>{t.fam.chips.map((c) => <li key={c}>{c}</li>)}</ul>
              </div>
              <div>
                <div className="duo">
                  <span className="book r">{NB_HISTOIRES} {t.fam.stories}</span>
                  <span className="hop"><Titiche height={170} /></span><span className="hop b"><Tomatiche height={174} /></span>
                </div>
                <div className="pair">{t.fam.cards.map(([h, p], i) => <article key={h} className="r" style={d(i + 3)}><h3>{h}</h3><p>{p}</p></article>)}</div>
              </div>
            </div>
          </Slide>

          <Slide id="s10" tone="cream" cls="src">
            <div className="two">
              <div>
                <p className="eyebrow r">{t.src.eyebrow}</p>
                <Title parts={t.src.h2} />
                <p className="lead r" style={d(2)}>{t.src.lead}</p>
                <p className="help r" style={d(5)}>{t.src.help}</p>
              </div>
              <ul className="points">{t.src.points.map(([h, p], i) => <li key={h} className="r" style={d(i * 2 + 1)}><h3>{h}</h3><p>{p}</p></li>)}</ul>
            </div>
          </Slide>

          <Slide id="s11" tone="night" cls="price">
            <p className="eyebrow r">{t.price.eyebrow}</p>
            <Title parts={t.price.h2} />
            <p className="closed" hidden>{t.price.closed}</p>
            <div className="plans">
              {['free', 'solo', 'famille'].map((p, i) => {
                const o = t.price[p]
                return (
                  <article key={p} className={`r ${p}`} style={d(i + 2)}>
                    <h3>{o.name}</h3>
                    {p === 'free' ? <p className="amount">{o.price}</p> : ['nord', 'sud'].map((z) => (
                      <p key={z} className="amount" data-z={z}>{euro(lang, TARIFS[z][p].prix)}<small>{t.price.month} <span>{t.price.zones[z]}</span>
                        {o.each && <em>{o.each(euro(lang, `${(TARIFS[z][p].centimes / 100 / FAMILLE_TAILLE).toFixed(2).replace('.', ',')} €`))}</em>}</small></p>
                    ))}
                    <ul>{o.items.map((x) => <li key={x}>{x}</li>)}</ul>
                    {/* The paid plans open the app on its subscription screen. */}
                    <Cta className={p === 'solo' ? '' : 'ghost'} href={p === 'free' ? APP : `${APP}?abonnement=offre`} closed={p === 'free' ? undefined : t.price.cta}>{p === 'free' ? t.price.cta : t.price.try(ESSAI_JOURS)}</Cta>
                  </article>
                )
              })}
            </div>
            <p className="fine r" style={d(5)}><b>{t.price.trial(ESSAI_JOURS)}</b> {t.price.note}</p>
          </Slide>

          <Slide id="s12" tone="cream" cls="faq">
            <div className="two">
              <div><p className="eyebrow r">{t.faq.eyebrow}</p><Title parts={t.faq.h2} /></div>
              <div className="qa">{faq.map(([q, a], i) => <details key={q} name="faq" className="r" style={d(i)} open={i === 0}><summary>{q}</summary><p>{a}</p></details>)}</div>
            </div>
          </Slide>

          <Slide id="s13" tone="night" cls="end">
            <div className="buddy" aria-hidden="true"><Akermus height={150} /></div>
            <Title parts={t.end.h2} />
            <p className="lead r" style={d(2)}>{t.end.lead}</p>
            <div className="acts r" style={d(3)}><Cta className="big">{t.end.cta}</Cta><Installer lang={lang} className="big" /><a className="link" href={blogPath(lang)}>{t.end.blog}</a></div>
            <ul className="last r" style={d(4)}>{ARTICLES.slice(0, 3).map((a) => <li key={a.fr.slug}><a href={articlePath(lang, a)}>{a[lang].title}</a></li>)}</ul>
            <footer>Tama Speak · {t.end.foot} · <a href={alt} hrefLang={other(lang)}>{lang === 'fr' ? 'English' : 'Français'}</a><LiensLegaux lang={lang} /></footer>
          </Slide>
        </main>
        <div className="ctrl"><button type="button" data-go="-1" aria-label={t.nav.prev}>↑</button><button type="button" data-go="1" aria-label={t.nav.next}>↓</button></div>
        <p className="count" aria-hidden="true"><b>01</b> / {t.labels.length}</p>
        <PanneauInstaller lang={lang} />
        <script dangerouslySetInnerHTML={{ __html: '__JS__' }} />
      </body>
    </html>
  )
}

/** In French only: the English pages say so. Absent as long as legal.jsx keeps them back. */
const LiensLegaux = ({ lang }) =>
  visible && (
    <span className="legaux">
      {LEGAL.map((p) => <a key={p.slug} href={`/${p.slug}`} hrefLang="fr">{p.title}</a>)}
      {lang === 'en' && ' (in French)'}
    </span>
  )

const Foot = ({ lang }) => (
  <aside className="cta-end"><Akermus height={110} /><div><h2>{T[lang].blog.ctaT}</h2><p>{T[lang].blog.ctaP}</p><div className="acts"><Cta>{T[lang].hero.cta}</Cta><Installer lang={lang} /></div></div></aside>
)
const jour = (lang, date) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString(lang === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function BlogIndex({ lang }) {
  const b = T[lang].blog
  const alt = blogPath(other(lang))
  const ld = { '@context': 'https://schema.org', '@type': 'Blog', name: b.title, url: SITE + blogPath(lang), inLanguage: lang, keywords: Object.values(TAGS).map((t) => t[lang]).join(', ') }
  const nb = (id) => ARTICLES.filter((a) => tagsDe(a).includes(id)).length
  return (
    <html lang={lang}>
      <Head lang={lang} path={blogPath(lang)} alt={alt} title={b.title} desc={b.desc} ld={ld} />
      <body className="read"><Top lang={lang} alt={alt} />
        <main><h1>{b.h1}</h1><p className="lead">{b.desc}</p>
          {/* Needs the script (blog.js): hidden without it, and the full list stays below. */}
          <form className="cherche" role="search" action={blogPath(lang)} data-index={`/site/recherche-${lang}.json?v=${createHash('md5').update(recherche(lang)).digest('hex').slice(0, 8)}`}>
            <label htmlFor="q">{b.search}</label>
            <input id="q" name="q" type="search" placeholder={b.hint} autoComplete="off" enterKeyHint="search" />
            <div className="tags" role="group" aria-label={b.topics}>
              <button type="button" data-tag="" aria-pressed="true">{b.all}</button>
              {Object.keys(TAGS).map((id) => <button key={id} type="button" data-tag={id} aria-pressed="false">{TAGS[id][lang]} <i>{nb(id)}</i></button>)}
            </div>
            <p className="nb" role="status" data-one={b.count[0]} data-many={b.count[1]}>{ARTICLES.length} {b.count[1]}</p>
          </form>
          <ul className="list" id="articles">{ARTICLES.map((a) => (
            <li key={a.fr.slug} data-slug={a[lang].slug} data-tags={tagsDe(a).join(' ')}><a href={articlePath(lang, a)}>
              <h2>{a[lang].title}</h2><p>{a[lang].desc}</p>
              <small>{a[lang].min} {b.words} · {tagsDe(a).map((t) => TAGS[t][lang]).join(', ')}</small>
            </a></li>
          ))}</ul>
          <div className="vide" hidden><p>{b.none}</p><button type="button" className="btn" data-clear>{b.clear}</button></div>
          <Foot lang={lang} /><footer className="bas"><LiensLegaux lang={lang} /></footer></main>
        <PanneauInstaller lang={lang} />
        <script dangerouslySetInnerHTML={{ __html: '__JS__' }} />
      </body>
    </html>
  )
}

function Article({ lang, a }) {
  const b = T[lang].blog
  const x = a[lang]
  // The three closest by topic; among equals, those that follow in the list, so links spread out.
  const k = ARTICLES.indexOf(a)
  const n = ARTICLES.length
  const tags = tagsDe(a)
  const communs = (o) => tagsDe(o).filter((t) => tags.includes(t)).length
  const suite = ARTICLES.filter((o) => o !== a)
    .sort((p, q) => communs(q) - communs(p) || ((ARTICLES.indexOf(p) - k + n) % n) - ((ARTICLES.indexOf(q) - k + n) % n))
    .slice(0, 3)
  const path = articlePath(lang, a)
  const alt = articlePath(other(lang), a)
  const org = { '@type': 'Organization', name: 'Tama Speak', url: SITE, logo: { '@type': 'ImageObject', url: `${SITE}/icons/icon-512.png` } }
  const ld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BlogPosting', headline: x.title, description: x.desc, inLanguage: lang, datePublished: a.date, dateModified: a.date, keywords: tags.map((t) => TAGS[t][lang]).join(', '), mainEntityOfPage: SITE + path, image: `${SITE}/site/og-${lang}.jpg`, author: org, publisher: org },
      { '@type': 'BreadcrumbList', itemListElement: [[b.home, T[lang].path], [b.h1, blogPath(lang)], [x.title, path]].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + p })) },
    ],
  }
  return (
    <html lang={lang}>
      <Head lang={lang} path={path} alt={alt} title={x.title.length > 47 ? x.title : `${x.title} | Tama Speak`} desc={x.desc} ld={ld} type="article" />
      <body className="read"><Top lang={lang} alt={alt} />
        <main>
          <a className="link" href={blogPath(lang)}>← {b.back}</a>
          <article><h1>{x.title}</h1><p className="meta"><time dateTime={a.date}>{jour(lang, a.date)}</time> · {x.min} {b.words}</p><x.Body />
            <p className="tags">{tags.map((t) => <a key={t} href={`${blogPath(lang)}?tag=${t}`}>{TAGS[t][lang]}</a>)}</p></article>
          <Foot lang={lang} />
          <h2>{b.more}</h2>
          <ul className="list">{suite.map((o) => <li key={o.fr.slug}><a href={articlePath(lang, o)}><h3>{o[lang].title}</h3><p>{o[lang].desc}</p></a></li>)}</ul>
          <footer className="bas"><LiensLegaux lang={lang} /></footer>
        </main>
        <PanneauInstaller lang={lang} />
        <script dangerouslySetInnerHTML={{ __html: '__JS__' }} />
      </body>
    </html>
  )
}

function Legale({ p }) {
  const path = `/${p.slug}`
  const ld = { '@context': 'https://schema.org', '@type': 'WebPage', name: p.title, url: SITE + path, inLanguage: 'fr' }
  return (
    <html lang="fr">
      <Head lang="fr" path={path} title={`${p.title} | Tama Speak`} desc={p.desc} ld={ld} />
      <body className="read"><Top lang="fr" alt="/en" />
        <main>
          {!complet && <p className="brouillon">Brouillon, visible sur l’aperçu seulement : des informations sur l’éditeur manquent, et le texte doit être relu par un juriste.</p>}
          <article><h1>{p.title}</h1><p.Body /></article>
          <footer className="bas"><LiensLegaux lang="fr" /></footer>
        </main>
        <script dangerouslySetInnerHTML={{ __html: '__JS__' }} />
      </body>
    </html>
  )
}

/** Every page of the site. `path` is also its canonical address, `alt` its translation. */
export function pages() {
  const out = []
  for (const lang of ['fr', 'en']) {
    const o = other(lang)
    out.push({ path: T[lang].path, alt: T[o].path, lang, el: <Home lang={lang} /> })
    out.push({ path: blogPath(lang), alt: blogPath(o), lang, el: <BlogIndex lang={lang} /> })
    for (const a of ARTICLES) out.push({ path: articlePath(lang, a), alt: articlePath(o, a), lang, date: a.date, el: <Article lang={lang} a={a} /> })
  }
  if (visible) for (const p of LEGAL) out.push({ path: `/${p.slug}`, alt: null, lang: 'fr', el: <Legale p={p} /> })
  return out.map(({ el, ...p }) => ({ ...p, html: `<!doctype html>${renderToStaticMarkup(el)}` }))
}
/** The text the blog search looks through, one entry per article (loaded only when searching). */
export const recherche = (lang) =>
  JSON.stringify(Object.fromEntries(ARTICLES.map((a) => {
    const { Body } = a[lang]
    return [a[lang].slug, renderToStaticMarkup(<Body />).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()]
  })))
export const LANDS = LANGUES_STABLES.map((l) => l.land)
