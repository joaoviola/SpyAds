// Corre fora das páginas: entra na conta, guarda, descarrega e fala com o site.
importScripts('casa.js')
const CASAS = ['fbcdn.net', 'cdninstagram.com', 'tiktokcdn.com', 'tiktokcdn-eu.com', 'tiktokcdn-us.com', 'ibyteimg.com']
const boa = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && CASAS.some((c) => x.hostname === c || x.hostname.endsWith('.' + c)) } catch { return false } }
const ler = (k) => chrome.storage.local.get(k)
async function capa(a) {
  const m = a.media?.[0], u = m && (m.tipo === 'video' ? m.capa : m.url); if (!u || !boa(u)) return null
  try { const b = await (await fetch(u, { credentials: 'omit' })).blob(), i = await createImageBitmap(b), k = Math.min(1, 560 / Math.max(i.width, i.height)), c = new OffscreenCanvas(Math.max(1, Math.round(i.width * k)), Math.max(1, Math.round(i.height * k))); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); const f = new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.8 })).arrayBuffer()); let s = ''; for (let n = 0; n < f.length; n += 8192) s += String.fromCharCode(...f.subarray(n, n + 8192)); return btoa(s) } catch { return null }
}
const casa = async () => globalThis.FAREJO_CASA || (await ler('site')).site || ''
class Fora extends Error {}
/** Todos os pedidos ao site levam o código da conta. Se o site o recusar, a extensão fecha-se no mesmo instante. */
async function pedir(caminho, o = {}) {
  const c = await casa(), { codigo } = await ler('codigo'); if (!c || !codigo) throw new Fora('Entre com a sua conta para usar a extensão.')
  const r = await fetch(c + caminho, { method: o.metodo || 'GET', credentials: 'omit', headers: { Authorization: `Bearer ${codigo}`, ...(o.corpo ? { 'Content-Type': 'application/json' } : {}) }, ...(o.corpo ? { body: JSON.stringify(o.corpo) } : {}) }).catch(() => null), j = await r?.json().catch(() => null)
  if (r?.status === 401) { await chrome.storage.local.remove(['codigo', 'conta']); throw new Fora(j?.erro || 'A sua conta foi desligada desta extensão.') }
  if (!r?.ok) throw new Error(j?.erro || 'O site não respondeu. Tente outra vez.'); return j
}
/** Quem está dentro. Volta a perguntar ao site de cinco em cinco minutos. */
async function conta() { const { conta: c } = await ler('conta'); if (c && Date.now() - c.em < 3e5) return c; const j = await pedir('/api/extensao'), n = { nome: j.nome, marca: j.marca, cor: j.cor, em: Date.now() }; await chrome.storage.local.set({ conta: n }); return n }
async function entrar() {
  const c = await casa(); if (!c) return { erro: 'Abra a janela da extensão e escreva primeiro o endereço do seu site.' }
  const b = crypto.getRandomValues(new Uint8Array(32)), segredo = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), fala = (x) => fetch(`${c}/api/extensao/entrar`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(x) }).then(async (r) => { const j = await r.json(); if (!r.ok) throw new Error(j.erro); return j })
  const p = await fala({ segredo, nome: /Edg\//.test(navigator.userAgent) ? 'Edge' : 'Chrome' }).catch((e) => ({ erro: e.message || 'O site não respondeu.' })); if (p.erro) return p
  await chrome.storage.local.set({ pedido: p.codigo }); await chrome.tabs.create({ url: `${c}/ligar/${p.id}` })
  ;(async () => { for (let i = 0; i < 240; i++) { await new Promise((ok) => setTimeout(ok, 2000)); await ler('pedido'); const r = await fala({ id: p.id, segredo }).catch((e) => ({ erro: e.message })); if (r.erro) { if (/Failed|fetch/i.test(r.erro)) continue; break } if (r.codigo) { await chrome.storage.local.set({ codigo: r.codigo, conta: null }); break } } await chrome.storage.local.remove('pedido') })()
  return { codigo: p.codigo }
}
async function sair() { await pedir('/api/extensao', { metodo: 'DELETE' }).catch(() => {}); await chrome.storage.local.remove(['codigo', 'conta', 'auto', 'soAnuncios']); return {} }
let fila = Promise.resolve()
async function guardar(ads, guardados = false) {
  if (!ads.length) return { texto: 'Nada para mandar' }; let n = 0
  for (let i = 0; i < ads.length; i += 12) n += (await pedir('/api/extensao', { metodo: 'POST', corpo: { guardar: guardados, ads: await Promise.all(ads.slice(i, i + 12).map(async (a) => ({ ...a, thumb: await capa(a) }))) } })).guardados
  return { texto: guardados ? 'Guardado' : `${n} na sua conta` }
}
async function abrir(ad, onde = '') { await guardar([ad]); await chrome.tabs.create({ url: `${await casa()}/anuncio/${encodeURIComponent(`${ad.rede}:${ad.id}`)}${onde}` }); return { texto: 'Aberto' } }
async function procurar(m) { await conta(); const u = new URL(`${await casa()}/explorar`); if (m.link) u.searchParams.set('link', m.link.slice(0, 400)); else { u.searchParams.set('q', (m.q || '').slice(0, 120)); u.searchParams.set('regiao', 'todas') } u.searchParams.set('vivo', '1'); await chrome.tabs.create({ url: u.href }); return { texto: 'Aberto' } }
async function modelar(m) { await conta(); if (m.ad) await guardar([m.ad]); const u = new URL(`${await casa()}/modelar`); u.searchParams.set('url', m.url); u.searchParams.set('nome', (m.nome || '').slice(0, 120)); if (m.ad) u.searchParams.set('ad', `${m.ad.rede}:${m.ad.id}`); await chrome.tabs.create({ url: u.href }); return { texto: 'Aberto' } }
/** Lê a página que a pessoa tem à frente e manda-a para o editor. Só corre quando ela carrega no botão. */
async function modelarAberta(id, nome) {
  await conta(); await chrome.scripting.executeScript({ target: { tabId: id }, files: ['captura.js'] })
  const [r] = await chrome.scripting.executeScript({ target: { tabId: id }, func: () => FarejoCaptura() }); if (!r?.result) return { erro: 'Não consegui ler esta página.' }; if (r.result.erro) return { erro: 'Esta página pede palavra-passe ou cartão. Escolha a página de venda.' }
  const j = await pedir('/api/extensao/modelo', { metodo: 'POST', corpo: { ...r.result, nome } }); await chrome.tabs.create({ url: `${await casa()}/modelos/${j.id}` }); return { texto: 'Aberta no editor' }
}
const nome = (s) => (s || 'anuncio').normalize('NFKD').replace(/[^\w -]/g, '').trim().slice(0, 40).replace(/\s+/g, '-') || 'anuncio'
async function descarregar(m) { await conta(); let n = 0; for (const [i, x] of m.media.entries()) { if (!boa(x.url)) continue; await chrome.downloads.download({ url: x.url, filename: `Farejo/${nome(m.nome)}-${String(m.id).replace(/\D/g, '')}-${i + 1}.${x.tipo === 'video' ? 'mp4' : 'jpg'}`, saveAs: false }).then(() => n++).catch(() => {}) } return n ? { texto: `${n} descarregado${n > 1 ? 's' : ''}` } : { erro: 'Não consegui descarregar. Toque no vídeo para ele carregar e tente outra vez.' } }
// Abre a ligação no próprio navegador do dono, como ele faria à mão, e aponta por onde passou.
async function seguir(url) {
  await conta()
  if (!/^https?:\/\//.test(url)) return { erro: 'Ligação inválida.' }
  if (!(await chrome.permissions.contains({ permissions: ['tabs'] }))) return { erro: 'Ligue primeiro "Seguir ligações" na janela da extensão.' }
  const passos = [url]
  return new Promise(async (ok) => {
    let t = await chrome.tabs.create({ url, active: false }), fim, feito = false; const acaba = () => { if (feito) return; feito = true; chrome.tabs.onUpdated.removeListener(ve); clearTimeout(tudo); clearTimeout(fim); ok({ texto: passos.length > 1 ? `${passos.length} passos` : 'Vai direto', passos }) }
    const ve = (id, c) => { if (id !== t.id) return; if (c.url && c.url !== passos.at(-1) && /^https?:/.test(c.url)) passos.push(c.url); if (c.status === 'complete') { clearTimeout(fim); fim = setTimeout(acaba, 3500) } }
    const tudo = setTimeout(acaba, 25000); chrome.tabs.onUpdated.addListener(ve)
  })
}
chrome.runtime.onMessage.addListener((m, de, resp) => {
  if (de.id !== chrome.runtime.id) return
  const f = { conta, entrar, sair, abrir: () => abrir(m.ad, m.onde), modelar: () => modelar(m), procurar: () => procurar(m), aberta: () => modelarAberta(m.aba, m.nome), guardar: () => (fila = fila.then(() => guardar(m.ads, m.guardar), () => guardar(m.ads, m.guardar))), descarregar: () => descarregar(m), seguir: () => seguir(m.url), totais: async () => { const { totais = {} } = await ler('totais'), l = Object.entries({ ...totais, ...m.totais }).sort((a, b) => b[1].em - a[1].em).slice(0, 5000); await chrome.storage.local.set({ totais: Object.fromEntries(l) }); return {} } }[m.faz]
  if (!f) return; Promise.resolve().then(f).then(resp, (e) => resp({ erro: e?.message || 'Não foi possível.' })); return true
})

// Acabada de instalar, pede logo a conta: abre a página de ligação do site ou, se ainda não sabe qual é, a janela onde se escreve o endereço.
chrome.runtime.onInstalled.addListener(async ({ reason }) => { if (reason !== 'install' || (await ler('codigo')).codigo) return; const r = await casa() ? await entrar().catch(() => ({ erro: 1 })) : { erro: 1 }; if (r.erro) chrome.tabs.create({ url: chrome.runtime.getURL('janela.html') }) })
