/**
 * The blog's search: words and topics, in the page, nothing sent anywhere. The state is kept in
 * the address (?q=…&tag=…), so a search can be shared and the back button works from an article.
 */
!(function () {
  const form = document.querySelector('.cherche')
  if (!form) return
  const input = form.q
  const list = document.querySelector('#articles')
  const items = [...list.children]
  const status = form.querySelector('.nb')
  const empty = document.querySelector('.vide')
  const buttons = [...form.querySelectorAll('[data-tag]')]
  // Typed on an ordinary keyboard: accents and dots do not count, ɣ is "gh", ɛ is "e".
  const fold = (s) => s.toLowerCase().replace(/ɣ/g, 'gh').replace(/ɛ/g, 'e').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’ʼ]/g, "'")
  const data = items.map((li) => ({
    li,
    title: fold(li.querySelector('h2').textContent),
    head: fold(li.textContent),
    tags: li.dataset.tags.split(' '),
    body: '',
  }))
  let loading
  const load = () =>
    (loading ??= fetch(form.dataset.index)
      .then((r) => r.json())
      .then((texts) => { data.forEach((d) => (d.body = fold(texts[d.li.dataset.slug] || ''))); render() })
      .catch(() => {})) // offline: titles, summaries and topics are still searched

  const params = new URLSearchParams(location.search)
  let tag = buttons.some((b) => b.dataset.tag === params.get('tag')) ? params.get('tag') : ''
  input.value = params.get('q') || ''

  function render() {
    const words = fold(input.value).split(/[\s,;.?!]+/).filter(Boolean)
    // Every word must be found; a word in the title counts more than one in the summary or text.
    const score = (d) => {
      let total = 0
      for (const w of words) {
        const s = (d.title.includes(w) && 8) || (d.head.includes(w) && 4) || (d.body.includes(w) && 1)
        if (!s) return 0
        total += s
      }
      return total || 1
    }
    const found = data
      .map((d, i) => ({ d, i, s: tag && !d.tags.includes(tag) ? 0 : score(d) }))
      .filter((x) => x.s)
      .sort((a, b) => b.s - a.s || a.i - b.i)
    items.forEach((li) => (li.hidden = true))
    found.forEach(({ d }) => { d.li.hidden = false; list.append(d.li) })
    empty.hidden = found.length > 0
    status.textContent = `${found.length} ${found.length > 1 ? status.dataset.many : status.dataset.one}`
    buttons.forEach((b) => b.setAttribute('aria-pressed', b.dataset.tag === tag))
    const p = new URLSearchParams(location.search)
    input.value.trim() ? p.set('q', input.value.trim()) : p.delete('q')
    tag ? p.set('tag', tag) : p.delete('tag')
    history.replaceState(null, '', location.pathname + (p.size ? `?${p}` : ''))
  }

  input.addEventListener('focus', load)
  input.addEventListener('input', () => { load(); render() })
  form.addEventListener('submit', (e) => { e.preventDefault(); input.blur() })
  buttons.forEach((b) => b.addEventListener('click', () => { tag = b.dataset.tag; render() }))
  document.querySelector('[data-clear]').addEventListener('click', () => { input.value = ''; tag = ''; render(); input.focus() })
  if (input.value) load()
  if (input.value || tag) render()
})()
