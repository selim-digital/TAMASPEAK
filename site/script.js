/**
 * The website's only script, inlined in every page (blog pages stop after the first part).
 * Without it, everything stays readable.
 */
!(function () {
  const $ = (s, el = document) => el.querySelector(s)
  const $$ = (s, el = document) => [...el.querySelectorAll(s)]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

  // A learner who already started is offered to resume rather than to begin.
  try {
    const s = JSON.parse(localStorage.getItem('tama-speak:v3') || 'null')
    if (s && Object.values(s.byLang || {}).some((p) => p && p.xp > 0)) $$('[data-resume]').forEach((a) => (a.textContent = a.dataset.resume))
  } catch { /* storage blocked */ }

  // A promo link (/?f=CODE) keeps its label up to the app, which is the one that counts it.
  const film = new URLSearchParams(location.search).get('f')
  if (film)
    $$('a[href^="/"]').forEach((a) => {
      const u = new URL(a.href)
      u.searchParams.set('f', film)
      a.href = u.pathname + u.search + u.hash
    })

  const slides = $$('.slide')
  if (!slides.length) return

  /* ---- slider ---- */
  let cur = 0
  const dots = $$('.dots a')
  const mark = (k) => {
    cur = k
    $('.count b').textContent = String(k + 1).padStart(2, '0')
    $('.progress i').style.transform = `scaleX(${(k + 1) / slides.length})`
    dots.forEach((x, j) => (j === k ? x.setAttribute('aria-current', 'true') : x.removeAttribute('aria-current')))
    document.body.className = `deck on-${slides[k].dataset.tone}`
  }
  const go = (k) => slides[Math.max(0, Math.min(slides.length - 1, k))].scrollIntoView({ behavior: calm ? 'auto' : 'smooth' })
  const seen = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return
    e.target.classList.add('in')
    seen.unobserve(e.target)
    if (e.target.id === 's1') countUp()
  }), { threshold: 0.12 })
  // The slide crossing the middle of the screen is the current one, however tall it is.
  const mid = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && mark(slides.indexOf(e.target))), { rootMargin: '-50% 0px -50% 0px' })
  slides.forEach((s) => { seen.observe(s); mid.observe(s) })

  $$('[data-go]').forEach((b) => b.addEventListener('click', () => go(cur + +b.dataset.go)))
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const s = slides[cur].getBoundingClientRect()
    // A slide taller than the screen is first read to its end with the normal scroll.
    if ((e.key === 'ArrowDown' || e.key === 'PageDown') && s.bottom <= innerHeight + 4) { e.preventDefault(); go(cur + 1) }
    if ((e.key === 'ArrowUp' || e.key === 'PageUp') && s.top >= -4) { e.preventDefault(); go(cur - 1) }
  })

  function countUp() {
    if (calm) return
    $$('[data-count]').forEach((el) => {
      const to = +el.dataset.count
      const t0 = performance.now()
      const step = (t) => {
        const p = Math.max(0, Math.min(1, (t - t0) / 1400))
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)))
        if (p < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
  }

  /* ---- light parallax on the opening scene ---- */
  const stage = $('.stage')
  if (!calm && matchMedia('(pointer: fine)').matches)
    slides[0].addEventListener('pointermove', (e) => {
      stage.style.setProperty('--mx', (e.clientX / innerWidth - 0.5).toFixed(3))
      stage.style.setProperty('--my', (e.clientY / innerHeight - 0.5).toFixed(3))
    })

  /* ---- the film: plays with sound, on request only, and stops when the visitor moves on ---- */
  const film5 = $('.film video')
  $('[data-play]').addEventListener('click', () => film5.play().then(() => film5.scrollIntoView({ block: 'center', behavior: calm ? 'auto' : 'smooth' })).catch(() => {}))
  new IntersectionObserver(([e]) => e.isIntersecting || film5.pause()).observe(film5)

  /* ---- features: the telephone shows the chosen one ---- */
  const feats = $$('.fl li')
  feats.forEach((li) => $('button', li).addEventListener('click', () => feats.forEach((o) => {
    o.classList.toggle('on', o === li)
    $('button', o).setAttribute('aria-pressed', o === li)
  })))

  /* ---- three-word lesson ---- */
  const box = $('[data-quiz]')
  const t = JSON.parse(box.dataset.quiz)
  const el = (tag, cls, txt) => {
    const x = document.createElement(tag)
    if (cls) x.className = cls
    if (txt) x.textContent = txt
    if (tag === 'button') x.type = 'button'
    return x
  }
  /**
   * The SAME voices as the app (src/lib/voixServeur.js): the recordings validated in the back
   * office, the man's voice first since these are words on their own, then any other. The file in
   * /audio/ is only the app's own last resort. The list is fetched as the lesson comes near, so
   * that the first tap plays at once.
   */
  const ORDRE = ['homme', 'femme', 'garcon', 'fille']
  let prises = {}
  let liste
  const voix = () =>
    (liste ??= fetch('/api/sync?r=voix', { credentials: 'omit' })
      .then((r) => r.json())
      .then((d) => (d.voix || []).forEach((e) => { if (e.l === 'kab') (prises[e.m] ??= {})[e.v] = e }))
      .catch(() => {}))
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { voix(); o.disconnect() } }, { rootMargin: '150% 0px' }).observe(box)
  let son
  let demande = 0
  async function play(w) {
    const moi = ++demande
    if (son) son.pause()
    await voix()
    if (moi !== demande) return // another word was asked for meanwhile
    const p = prises[w.a]
    const e = p && p[ORDRE.find((v) => p[v])]
    son = new Audio(e ? `/api/sync?r=son&i=${e.i}&v=${e.v}&t=${e.t}` : `/audio/${w.a}.mp3`)
    const ia = $('.ia', box)
    if (ia) ia.hidden = !e?.ia
    son.play().catch(() => {})
  }
  function question(i, focus) {
    const w = t.words[i]
    const last = i === t.words.length - 1
    const bar = el('div', 'bar')
    const fill = el('i')
    fill.style.width = `${(i / t.words.length) * 100}%`
    bar.append(fill)
    const line = el('p', 'word')
    const ear = el('button', 'ear', t.listen)
    ear.onclick = () => play(w)
    line.append(el('b', '', w.w), ear)
    const opts = el('div', 'opts')
    const say = el('p', 'res')
    say.setAttribute('aria-live', 'polite')
    // The right answer moves from one word to the next.
    const all = [...w.no]
    all.splice((i + 1) % 3, 0, w.ok)
    all.forEach((o) => {
      const c = el('button', '', o)
      c.onclick = () => {
        const ok = o === w.ok
        ;[...opts.children].forEach((x) => {
          x.disabled = true
          if (x.textContent === w.ok) x.classList.add('good')
        })
        if (!ok) c.classList.add('bad')
        fill.style.width = `${((i + 1) / t.words.length) * 100}%`
        say.textContent = ok ? t.right : t.wrong
        const next = el('button', 'btn', last ? t.last : t.next)
        next.onclick = () => (last ? end() : question(i + 1, true))
        box.append(next)
        next.focus({ preventScroll: true })
      }
      opts.append(c)
    })
    const ia = el('p', 'ia', t.ia)
    ia.hidden = true
    box.replaceChildren(bar, el('p', 'q', t.q), line, ia, opts, say)
    if (focus) {
      // The visitor has already tapped once: from here the word is heard by itself, as in the app.
      play(w)
      opts.firstChild.focus({ preventScroll: true })
    }
  }
  function end() {
    const a = el('a', 'btn', t.cta)
    a.href = film ? `/app?f=${encodeURIComponent(film)}` : '/app'
    const again = el('button', 'again', t.again)
    again.onclick = () => question(0, true)
    box.replaceChildren(el('p', 'yaz', 'ⵣ'), el('h3', '', t.done), el('p', '', t.doneLead), a, again)
    a.focus({ preventScroll: true })
  }
  question(0)

  /* ---- tifinagh letters ---- */
  const val = $('.val')
  $$('.letters button').forEach((b) => b.addEventListener('click', () => {
    $$('.letters .on').forEach((x) => x.classList.remove('on'))
    b.classList.add('on')
    const c = el('b', '', b.textContent)
    c.lang = 'zgh'
    val.replaceChildren(c, ` ${val.dataset.read} `, el('strong', '', b.dataset.lat))
  }))

  /* ---- prices: the visitor's region, and whether the shop is open ---- */
  const price = $('.price')
  // First guess from the device's time zone, so that a price shows at once…
  let tz = ''
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '' } catch { /* keep the default */ }
  price.dataset.show = /^Africa\/(?!Ceuta)/.test(tz) ? 'sud' : 'nord'
  // …then the server's answer, the one that decides at checkout.
  fetch('/api/billing?r=etat')
    .then((r) => (r.ok ? r.json() : null))
    .then((e) => {
      if (!e) return
      if (e.zone) price.dataset.show = e.zone
      if (e.paiementOuvert !== false) return
      // Shop closed: nothing is for sale, everything is open (src/lib/abonnement.js). Say so.
      $('.closed').hidden = false
      $('.fine').hidden = true
      $$('[data-closed]').forEach((a) => { a.textContent = a.dataset.closed; a.href = a.href.replace(/\?abonnement=offre/, '') })
    })
    .catch(() => {})
})()
