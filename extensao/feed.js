// "Só anúncios": no Facebook da própria pessoa, esconde o que não é anúncio, enquanto ela desce a página.
// Lê apenas os anúncios. Não desce a página sozinha, não mexe na conta e não guarda publicações de amigos.
(() => {
  const F = globalThis.Farejo; let conta = null, ligado = false, filtro = { q: '', destino: '' }, bar, agenda = 0, visto = 0; const lidos = new WeakMap()
  const inicio = () => /^\/(home\.php)?$/.test(location.pathname)
  const fala = (m) => new Promise((ok) => { try { chrome.runtime.sendMessage(m, (r) => ok(chrome.runtime.lastError ? { erro: 'Recarregue a página.' } : r || {})) } catch { ok({ erro: 'Recarregue a página.' }) } })
  const el = (t, c, x, f) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (f) e.addEventListener('click', (v) => { v.preventDefault(); v.stopPropagation(); f(e) }); return e }
  const PALAVRAS = /^(patrocinad[oa]|sponsored|publicidad|publicidade|sponsoris[ée]e?|gesponsert|sponsorizzato|sponsorizzata|gesponsord|sponset|sponsorowane)$/i
  // A palavra vem às vezes partida em letras fora de ordem, com letras invisíveis no meio: juntam-se só as que se veem, pela posição no ecrã.
  function lido(e) { const l = []; const w = document.createTreeWalker(e, 4); let n; while ((n = w.nextNode())) { const p = n.parentElement, t = n.data.replace(/[\u00a0\u200b-\u200f\u2060\ufeff]/g, '').trim(); if (!p || !t) continue; const s = getComputedStyle(p), r = p.getBoundingClientRect(); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0 || r.width < 1 || r.height < 1 || r.left < -999) continue; l.push([t, r.left, l.length]) } return l.sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]).join('') }
  function anuncio(u) {
    if (u.querySelector('a[href*="/ads/about"],a[href*="ad_center"],a[aria-label="Sponsored"],a[aria-label="Patrocinado"],a[aria-label="Publicidad"]')) return true
    for (const e of u.querySelectorAll('[aria-labelledby]')) { const t = e.getAttribute('aria-labelledby').split(' ').map((i) => document.getElementById(i)?.textContent || '').join('').replace(/\s+/g, ''); if (PALAVRAS.test(t)) return true }
    const topo = u.getBoundingClientRect().top; let n = 0
    for (const e of u.querySelectorAll('a[role=link],a[href*="__cft__"],span[id]')) { if (++n > 40) break; const r = e.getBoundingClientRect(); if (r.top - topo > 140 || r.width > 260 || r.height > 40) continue; const t = lido(e).replace(/[·\s]/g, ''); if (t.length < 18 && PALAVRAS.test(t)) return true }
    return false
  }
  function ler(u) {
    const fora = [...u.querySelectorAll('a[href]')].map((a) => { try { const x = new URL(a.href); return /(^|\.)(facebook|fb|messenger|instagram)\.(com|me)$/.test(x.hostname) && !/^l\./.test(x.hostname) ? '' : F.ligacao(a.href) } catch { return '' } }).filter(Boolean)
    const dono = [...u.querySelectorAll('h2 a,h3 a,h4 a,strong a,a strong')].map((x) => x.innerText.trim()).find(Boolean) || ''; const t = (u.innerText || '').slice(0, 4000)
    return { nome: dono.slice(0, 120), link: fora[0] || '', texto: t, video: !!u.querySelector('video'), whatsapp: fora.some((x) => /wa\.me|whatsapp\.com/.test(x)) || /whatsapp/i.test([...u.querySelectorAll('[role=button],a')].map((x) => x.getAttribute('aria-label') || '').join(' ')) }
  }
  const passa = (a) => (!filtro.q || filtro.q.toLowerCase().split(/\s+/).every((p) => `${a.nome} ${a.texto} ${a.link}`.toLowerCase().includes(p))) && (!filtro.destino || (filtro.destino === 'whatsapp' ? a.whatsapp : filtro.destino === 'site' ? !!a.link && !a.whatsapp : a.video))
  const unidades = () => { const l = [...document.querySelectorAll('[aria-posinset],[data-pagelet^="FeedUnit"],[role=feed]>div,[data-tracking-duration-id]')].filter((e) => !e.closest('[data-farejo]') && e.offsetHeight !== 0 | e.classList.contains('farejo-tira')); return l.filter((e) => !l.some((o) => o !== e && o.contains(e))) }
  function barra(u, a) {
    if (u.querySelector(':scope > .farejo-barra')) return
    const b = el('div', 'farejo-barra'); b.dataset.farejo = ''; b.append(el('p', '', a.link ? `Leva a ${new URL(a.link).hostname.replace(/^www\./, '')}` : a.whatsapp ? 'Leva ao WhatsApp' : 'Sem ligação à vista')); const s = el('div', 'f-bs')
    const faz = (t, m, p) => s.append(el('button', p ? 'f-p' : '', t, async (x) => { x.disabled = true; const r = await fala(m); x.disabled = false; if (r.erro) { x.textContent = 'Falhou'; x.title = r.erro } }))
    if (a.nome) faz('Todos os anúncios desta página', { faz: 'procurar', q: a.nome }, true); if (a.link) { faz('Quem anuncia este link', { faz: 'procurar', link: a.link }); faz('Modelar a página', { faz: 'modelar', url: a.link, nome: a.nome }) }
    b.append(s); u.prepend(b)
  }
  function correr() {
    agenda = 0; const on = ligado && conta && inicio(); document.documentElement.classList.toggle('farejo-so', !!on); if (!on) { bar?.remove(); bar = null; document.querySelectorAll('.farejo-tira').forEach((x) => x.classList.remove('farejo-tira')); document.querySelectorAll('.farejo-barra').forEach((x) => x.remove()); return }
    let n = 0
    for (const u of unidades()) { let a = lidos.get(u); if (!a) { if (!u.innerText?.trim() || u.innerText.length < 20) continue; const e = anuncio(u); a = e ? ler(u) : { nao: ++visto }; if (e || (u._f = (u._f || 0) + 1) > 2) lidos.set(u, a) } const mostra = !a.nao && passa(a); u.classList.toggle('farejo-tira', !mostra); if (mostra) { n++; barra(u, a) } }
    topo(n)
  }
  function topo(n) {
    if (!bar?.isConnected) {
      bar = el('section', 'farejo-topo'); bar.dataset.farejo = ''; bar.setAttribute('aria-label', 'Só anúncios'); const q = el('input'); q.placeholder = 'Filtrar por palavra'; q.setAttribute('aria-label', 'Filtrar por palavra'); q.value = filtro.q; q.oninput = () => { filtro.q = q.value.trim(); marcar(100) }
      const s = el('select'); s.setAttribute('aria-label', 'Que anúncios'); for (const [v, t] of [['', 'Todos os anúncios'], ['whatsapp', 'Que levam ao WhatsApp'], ['site', 'Que levam a um site'], ['video', 'Só vídeos']]) { const o = el('option', '', t); o.value = v; s.append(o) } s.value = filtro.destino; s.onchange = () => { filtro.destino = s.value; marcar(50) }
      bar.append(el('b', '', conta.marca || 'Farejo'), q, s, el('span', 'f-n'), el('button', '', 'Ver o feed normal', () => chrome.storage.local.set({ soAnuncios: false }))); document.body.append(bar)
    }
    const t = n ? `${n} ${n === 1 ? 'anúncio' : 'anúncios'}` : 'Desça a página para aparecerem'; const e = bar.querySelector('.f-n'); if (e.textContent !== t) e.textContent = t
  }
  // Marketplace: a Meta não diz em lado nenhum que anúncios passaram aqui. Apontam-se os patrocinados que a pessoa vê, e só esses: os artigos à venda de outras pessoas ficam de fora.
  const noMercado = () => /^\/marketplace(\/|$)/.test(location.pathname), levados = new Set()
  const numero = (s) => { let a = 0x811c9dc5, b = 0x1000193; for (const c of s) { a = Math.imul(a ^ c.charCodeAt(0), 16777619); b = Math.imul(b ^ c.charCodeAt(0), 2246822519) } return '77' + String((a >>> 0) % 1e7).padStart(7, '0') + String((b >>> 0) % 1e7).padStart(7, '0') }
  function mercado() {
    if (!conta || !noMercado()) return; const novos = []
    for (const e of document.querySelectorAll('a[href*="l.facebook.com/l.php"]')) {
      let u = e; for (let i = 0; i < 9 && u.parentElement && u.parentElement !== document.body; i++) { const p = u.parentElement; if (p.querySelectorAll('a[href*="/marketplace/item/"]').length || p.offsetWidth > 720) break; u = p }
      if (u._mercado || !u.innerText?.trim()) continue; const rot = [...u.querySelectorAll('span,a,div')].slice(0, 80).some((x) => x.childElementCount < 3 && PALAVRAS.test((x.innerText || '').replace(/[·\s]/g, ''))); if (!rot && !anuncio(u)) continue
      u._mercado = 1; const link = F.ligacao(e.href), ls = u.innerText.split('\n').map((x) => x.trim()).filter((x) => x.length > 1 && !PALAVRAS.test(x.replace(/[·\s]/g, ''))), img = [...u.querySelectorAll('img')].map((x) => x.currentSrc || x.src).find((x) => /fbcdn\.net/.test(x)), nome = ls[0] || new URL(link).hostname, id = numero(nome + link.split('?')[0] + (ls[1] || ''))
      const v = u.querySelector('video')?.src || ''; if (levados.has(id)) continue; levados.add(id)
      novos.push({ id, rede: 'meta', anunciante_id: '', anunciante: nome.slice(0, 200), titulo: (ls[1] || nome).slice(0, 600), texto: ls.slice(1).join('\n').slice(0, 8000), link, plataformas: ['marketplace'], paises: [], ativo: true, inicio: new Date().toISOString().slice(0, 10), formato: /^https:/.test(v) ? 'video' : 'imagem', media: /^https:/.test(v) ? [{ tipo: 'video', url: v, ...(img ? { capa: img } : {}) }] : img ? [{ tipo: 'imagem', url: img }] : [] })
      const b = el('div', 'farejo-barra'); b.dataset.farejo = ''; const s = el('div', 'f-bs'); s.append(el('button', 'f-p', 'Quem anuncia este link', () => fala({ faz: 'procurar', link })), el('button', '', 'Modelar a página', () => fala({ faz: 'modelar', url: link, nome }))); b.append(el('p', '', 'Anúncio no Marketplace. Guardado na sua conta.'), s); u.append(b)
    }
    if (novos.length) fala({ faz: 'guardar', ads: novos }).then((r) => { if (r.erro) for (const a of novos) levados.delete(a.id) })
  }
  let espera = 0; const verMercado = () => { if (noMercado() && !espera) espera = setTimeout(async () => { espera = 0; if (!conta) { const r = await fala({ faz: 'conta' }); conta = r.nome ? r : null } mercado() }, 900) }; verMercado(); new MutationObserver((l) => { if (l.some((m) => !m.target.closest?.('[data-farejo]'))) verMercado() }).observe(document.documentElement, { childList: true, subtree: true })
  const marcar = (t = 350) => { if (!agenda) agenda = setTimeout(correr, t) }
  async function comecar() {
    if (location.hash === '#so-anuncios') { await chrome.storage.local.set({ soAnuncios: true }); history.replaceState(null, '', location.pathname + location.search) }
    ligado = !!(await chrome.storage.local.get('soAnuncios')).soAnuncios; if (!ligado) return correr(); const r = await fala({ faz: 'conta' }); conta = r.nome ? r : null; if (!conta && inicio()) { bar = el('section', 'farejo-topo'); bar.dataset.farejo = ''; bar.append(el('b', '', 'Farejo'), el('span', 'f-n', r.erro || 'Entre com a sua conta na extensão para ver só anúncios.')); document.body.append(bar); return } correr()
  }
  new MutationObserver((l) => { if (ligado && l.some((m) => !m.target.closest?.('[data-farejo]'))) marcar() }).observe(document.documentElement, { childList: true, subtree: true })
  chrome.storage.onChanged.addListener((x) => { if ('soAnuncios' in x || 'codigo' in x) { bar?.remove(); bar = null; if (x.codigo && !x.codigo.newValue) conta = null; comecar() } }); comecar()
})()
