(() => {
  const F = globalThis.Farejo, centro = location.hostname === 'ads.tiktok.com', tiktok = centro || location.hostname === 'library.tiktok.com', ads = new Map(), feitos = new WeakMap()
  let totais = {}, conf = {}, conta = null, filtro = { nivel: '', dias: 0 }, fechado = false, cola = 0
  const el = (t, c, x, f) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (f) e.addEventListener('click', (v) => { v.preventDefault(); v.stopPropagation(); f(e) }); return e }
  const fala = (m) => new Promise((ok) => { try { chrome.runtime.sendMessage(m, (r) => ok(chrome.runtime.lastError ? { erro: 'Recarregue a página: a extensão foi atualizada.' } : r || {})) } catch { ok({ erro: 'Recarregue a página: a extensão foi atualizada.' }) } })
  const chaves = (a) => [a.anunciante_id, a.perfil].filter(Boolean), limpo = ({ nredes, ...a }) => a
  const dePagina = (a) => { const k = chaves(a), t = k.map((x) => totais[x]).find(Boolean); return { certo: t?.n ?? null, vistos: [...ads.values()].filter((b) => b.ativo && chaves(b).some((x) => k.includes(x))).length } }
  const verPagina = (a) => { const u = new URL('https://www.facebook.com/ads/library/'); for (const [k, v] of Object.entries({ active_status: 'active', ad_type: 'all', country: 'ALL', media_type: 'all', ...(/^\d+$/.test(a.anunciante_id) ? { search_type: 'page', view_all_page_id: a.anunciante_id } : { search_type: 'keyword_exact_phrase', q: `"${a.anunciante}"` }) })) u.searchParams.set(k, v); return u.href }
  async function acao(b, texto, m) { const t = b.textContent; b.disabled = true; b.textContent = texto; const r = await fala(m); b.textContent = r.erro ? 'Falhou' : r.texto || 'Feito'; if (r.erro) b.title = r.erro; aviso(r.erro || ''); setTimeout(() => { b.disabled = false; b.textContent = t }, 2200); return r }
  const DIA = (n) => (n === 1 ? '1 dia' : `${n} dias`)
  function pintar(c, a) {
    const p = dePagina(a); a.total = p.certo ?? p.vistos; const f = F.forca(a), n = F.nivel(f), d = F.diasDe(a), marca = [a.id, f, a.total, p.certo, a.links.length, a.media.length].join()
    c.classList.toggle('farejo-vencedor', n === 'vencedor'); c.classList.toggle('farejo-promissor', n === 'promissor'); c.classList.toggle('farejo-fora', (filtro.nivel === 'vencedor' && n !== 'vencedor') || (filtro.nivel === 'promissor' && n === 'teste') || (a.inicio && d < filtro.dias))
    if (c.querySelector(':scope > [data-farejo]') && (feitos.get(c) === marca || c.querySelector('.f-ls'))) return
    c.querySelector(':scope > [data-farejo]')?.remove(); feitos.set(c, marca)
    const b = el('div', 'farejo-barra'); b.dataset.farejo = ''
    const s = el('b', 'f-n', `${n === 'vencedor' ? '🔥 Vencedor' : n === 'promissor' ? '📈 Promissor' : 'Em teste'}`); s.title = 'Pelos dias no ar, versões, anúncios da página e redes. É uma estimativa.'; b.append(s)
    b.append(el('p', '', a.top ? `${a.top.ctr != null ? `Nos ${Math.max(1, Math.round(a.top.ctr * 100))}% com mais cliques` : 'Escolhido pelo TikTok'}${a.top.gostos != null ? ` · ${a.top.gostos.toLocaleString('pt-PT')} gostos` : ''} · ${a.anunciante}` : `${a.ativo ? (d ? `${DIA(d)} no ar` : 'Começou hoje') : `Parado. Correu ${DIA(d)}`} · ${a.versoes === 1 ? '1 versão' : `${a.versoes} versões`} · ${p.certo != null ? `${p.certo.toLocaleString('pt-PT')} anúncios desta página` : `${p.vistos} desta página neste ecrã`}`))
    const bs = el('div', 'f-bs'); b.append(bs); bs.append(el('button', 'f-p', 'Abrir na minha conta', (x) => acao(x, 'A abrir…', { faz: 'abrir', ad: limpo(a) })), el('button', '', 'Guardar', (x) => acao(x, 'A guardar…', { faz: 'guardar', guardar: true, ads: [limpo(a)] })))
    if (a.media.length) bs.append(el('button', '', `Descarregar${a.media.length > 1 ? ` (${a.media.length})` : ''}`, (x) => acao(x, 'A descarregar…', { faz: 'descarregar', nome: a.anunciante, id: a.id, media: a.media })))
    bs.append(el('button', '', `Ligações (${a.links.length})`, () => { const o = b.querySelector('.f-ls'); if (o) return o.remove(); const l = el('ul', 'f-ls'); if (!a.links.length) l.append(el('li', '', 'Não há ligação à vista. Costuma levar a uma conversa.')); for (const u of a.links) { const i = el('li'), k = el('a', '', u); k.href = u; k.target = '_blank'; k.rel = 'noreferrer noopener'; i.append(k, el('br'), el('button', '', 'Copiar', (x) => navigator.clipboard.writeText(u).then(() => { x.textContent = 'Copiada' })), ' ', el('button', '', 'Modelar esta página', (x) => acao(x, 'A abrir…', { faz: 'modelar', url: u, nome: a.titulo || a.anunciante, ad: limpo(a) })), ' ', el('button', '', 'Seguir até ao fim', async (x) => { const r = await acao(x, 'A seguir…', { faz: 'seguir', url: u }); if (r.passos) for (const [n, y] of r.passos.entries()) i.append(el('div', '', `${n + 1}. ${y}`)) })); l.append(i) } l.append(el('li', '', '')); l.lastChild.append(el('button', '', 'Percurso de todas as versões', (x) => acao(x, 'A abrir…', { faz: 'abrir', ad: limpo(a), onde: '#percurso' }))); b.append(l) }))
    if (!tiktok && a.anunciante) { const k = el('a', 'f-b', 'Ver todos da página'); k.href = verPagina(a); k.target = '_blank'; k.rel = 'noopener'; bs.append(k) }
    c.prepend(b)
  }
  let pn, corpo, recado
  function aviso(t) { if (recado) recado.textContent = t }
  function painel() {
    if (!pn?.isConnected) {
      pn = el('section', 'farejo-painel'); pn.dataset.farejo = ''; pn.setAttribute('aria-label', 'Farejo'); const h = el('header', '', ''); h.append(el('span', '', conta.marca), el('button', '', fechado ? 'Abrir' : 'Fechar', (x) => { fechado = !fechado; corpo.hidden = fechado; corpo.style.display = fechado ? 'none' : ''; x.textContent = fechado ? 'Abrir' : 'Fechar' })); corpo = el('div', 'f-c'); if (fechado) corpo.style.display = 'none'; pn.append(h, corpo)
      const sel = (r, o, f) => { const l = el('label', '', r), s = el('select'); for (const [v, t] of o) { const k = el('option', '', t); k.value = v; s.append(k) } s.addEventListener('change', () => { f(s.value); correr() }); l.append(s); return l }
      recado = el('p'); recado.setAttribute('role', 'status'); corpo.append(el('p', 'f-r'), sel('Realçar', [['', 'Todos'], ['promissor', 'Promissores e vencedores'], ['vencedor', 'Só vencedores 🔥']], (v) => { filtro.nivel = v }), sel('No ar há', [['0', 'Qualquer tempo'], ['7', '7 dias ou mais'], ['30', '30 dias ou mais'], ['60', '60 dias ou mais'], ['90', '90 dias ou mais']], (v) => { filtro.dias = +v }), el('ol', 'f-t'))
      const bs = el('div', 'f-bs'); bs.append(el('button', 'f-p', 'Mandar os que vejo', (x) => acao(x, 'A mandar…', { faz: 'guardar', ads: visiveis().map(limpo) })), el('button', '', 'Tabela', () => { const u = URL.createObjectURL(new Blob([F.csv(visiveis())], { type: 'text/csv' })), a = el('a'); a.href = u; a.download = 'anuncios.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000) })); corpo.append(bs, recado); document.body.append(pn)
    }
    const l = [...ads.values()], v = l.filter((a) => F.nivel(F.forca(a)) === 'vencedor').length, r = `${l.length} anúncios lidos, ${v} ${v === 1 ? 'vencedor' : 'vencedores'}. Desça a página para ler mais.`, x = pn.querySelector('.f-r'); if (x.textContent !== r) x.textContent = r
    const m = new Map(); for (const a of l) if (a.anunciante) m.set(a.anunciante, Math.max(m.get(a.anunciante) || 0, a.total || 0)); const t = [...m].sort((p, q) => q[1] - p[1]).slice(0, 5).map(([n, k]) => `${n}: ${k}`), o = pn.querySelector('.f-t'); if (o.dataset.t !== t.join('|')) { o.dataset.t = t.join('|'); o.replaceChildren(...t.map((y) => el('li', '', y))) }
  }
  const visiveis = () => [...ads.values()].filter((a) => { const n = F.nivel(F.forca(a)); return !((filtro.nivel === 'vencedor' && n !== 'vencedor') || (filtro.nivel === 'promissor' && n === 'teste') || (a.inicio && F.diasDe(a) < filtro.dias)) }), mandados = new Set()
  let onde = '', extra = new Map()
  function correr() {
    cola = 0; if (onde !== location.href) { onde = location.href; ads.clear(); extra = centro ? extra : tiktok ? new Map() : F.escondidos(document) }
    const cs = centro ? F.cartoesCentro(document) : tiktok ? F.cartoesTikTok(document) : F.cartoesMeta(document), novos = []
    for (const c of cs) { try { const velho = c.cartao.querySelector(':scope > [data-farejo]'); const a = (centro ? F.lerCentro : tiktok ? F.lerTikTok : F.lerMeta)(c, extra, location.href, document); void velho; if (!ads.has(a.id)) novos.push(a); ads.set(a.id, a); c.a = a } catch { /* um cartão estranho não pára os outros */ } }
    // Só quando a página mostra um único anunciante é que o número de resultados é dele.
    const u = new URL(location.href), pag = u.searchParams.get('view_all_page_id'), n = pag && !u.searchParams.get('q') && u.searchParams.get('active_status') === 'active' && (u.searchParams.get('country') || 'ALL') === 'ALL' ? F.resultados(document) : null
    if (n != null && totais[pag]?.n !== n) { const t = { n, em: Date.now() }; totais[pag] = t; for (const a of ads.values()) for (const k of chaves(a)) totais[k] = t; fala({ faz: 'totais', totais: Object.fromEntries([pag, ...[...ads.values()].flatMap(chaves)].map((k) => [k, t])) }) }
    for (const c of cs) if (c.a) pintar(c.cartao, c.a)
    painel()
    if (conf.auto) { const l = [...ads.values()].filter((a) => !mandados.has(a.id)); if (l.length) { l.forEach((a) => mandados.add(a.id)); fala({ faz: 'guardar', ads: l.map(limpo) }).then((r) => aviso(r.erro || `${mandados.size} enviados para a sua conta.`)) } }
  }
  if (centro) window.addEventListener('message', (e) => { if (e.source !== window || e.origin !== location.origin || !Array.isArray(e.data?.farejoCentro)) return; let novo = false; for (const x of e.data.farejoCentro.slice(0, 200)) if (x && /^\d{8,25}$/.test(x.id) && !extra.has(x.id)) { extra.set(x.id, x); novo = true } if (novo) marcar() })
  const marcar = () => { if (!cola && conta) cola = setTimeout(correr, 500) }
  /** Sem conta não há nada: nem marcas, nem contas, nem botões. Só o convite para entrar. */
  function porta(t) {
    pn?.remove(); document.querySelectorAll('[data-farejo]').forEach((x) => x.remove()); document.querySelectorAll('.farejo-vencedor,.farejo-promissor,.farejo-fora').forEach((x) => x.classList.remove('farejo-vencedor', 'farejo-promissor', 'farejo-fora'))
    pn = el('section', 'farejo-painel'); pn.dataset.farejo = ''; const h = el('header'); h.append(el('span', '', 'Farejo')); const c = el('div', 'f-c'), cod = el('p', 'f-cod'); recado = el('p'); recado.setAttribute('role', 'status'); c.append(el('p', '', t || 'Entre com a sua conta para ver os vencedores, seguir as ligações e modelar páginas.'), el('button', 'f-p', 'Entrar com a minha conta', async (b) => { b.disabled = true; const r = await fala({ faz: 'entrar' }); b.disabled = false; if (r.erro) return aviso(r.erro); cod.textContent = r.codigo; aviso('Confirme este número na página que abriu.') }), cod, recado); pn.append(h, c); document.body.append(pn)
  }
  async function comecar() { const r = await fala({ faz: 'conta' }); if (!r.nome) { conta = null; return porta(r.erro) } if (conta) return; conta = r; pn?.remove(); pn = null; onde = ''; const x = await chrome.storage.local.get(['totais', 'auto']); totais = x.totais || {}; conf = x; correr() }
  new MutationObserver((l) => { if (l.some((m) => !m.target.closest?.('[data-farejo]') && [...m.addedNodes].some((n) => n.nodeType === 1 && !n.dataset?.farejo && !n.hasAttribute?.('data-farejo')))) marcar() }).observe(document.body, { childList: true, subtree: true })
  chrome.storage.onChanged.addListener((x) => { if ('codigo' in x) { if (!x.codigo.newValue) conta = null; return void comecar() } for (const k in x) if (k === 'totais') totais = x[k].newValue || {}; else conf[k] = x[k].newValue; marcar() }); comecar()
})()
