const $ = (i) => document.getElementById(i), diz = (t) => { $('m').textContent = t || '' }, fala = (m) => new Promise((ok) => chrome.runtime.sendMessage(m, (r) => ok(chrome.runtime.lastError ? { erro: 'Tente outra vez.' } : r || {}))), P = { AO: 'Angola', BR: 'Brasil', MZ: 'Moçambique', PT: 'Portugal', CV: 'Cabo Verde', US: 'Estados Unidos', GB: 'Reino Unido', ES: 'Espanha', FR: 'França', MX: 'México', AR: 'Argentina', CO: 'Colômbia', ZA: 'África do Sul', NG: 'Nigéria', AE: 'Emirados Árabes', ALL: 'Todos os países' }
for (const [k, v] of Object.entries(P)) $('p').append(new Option(v, k))
let aba
async function ver() {
  const x = await chrome.storage.local.get(['site', 'auto', 'pais', 'pedido', 'codigo']), r = x.codigo ? await fala({ faz: 'conta' }) : {}, dentro = !!r.nome
  $('fora').hidden = dentro; $('dentro').hidden = !dentro; $('ls').hidden = !!globalThis.FAREJO_CASA; $('site').required = !globalThis.FAREJO_CASA; $('site').value = x.site || ''; $('cod').textContent = dentro ? '' : x.pedido || ''; if (r.erro) diz(r.erro)
  if (!dentro) { if (x.pedido) diz('Confirme este número na página que abriu.'); return }
  document.querySelector('header').textContent = r.marca; $('quem').textContent = `Conta de ${r.nome}`; $('auto').checked = !!x.auto; $('p').value = x.pais || 'AO'; $('seguir').checked = await chrome.permissions.contains({ permissions: ['tabs'] })
  ;[aba] = await chrome.tabs.query({ active: true, currentWindow: true }); $('nome').value = (aba?.title || '').slice(0, 120)
}
$('s').onsubmit = async (e) => {
  e.preventDefault(); diz('')
  if (!globalThis.FAREJO_CASA) { let u; try { u = new URL($('site').value); if (u.protocol !== 'https:' && u.hostname !== 'localhost') throw 0 } catch { return diz('O endereço tem de começar por https://') } if (!(await chrome.permissions.request({ origins: [u.hostname === 'localhost' ? 'http://localhost/*' : `${u.origin}/*`] }))) return diz('Sem essa autorização não posso falar com o seu site.'); await chrome.storage.local.set({ site: u.origin }) }
  const r = await fala({ faz: 'entrar' }); if (r.erro) diz(r.erro); else ver()
}
$('mo').onsubmit = async (e) => { e.preventDefault(); if (!/^https?:/.test(aba?.url || 'http:')) return diz('Abra primeiro a página da oferta.'); const b = e.target.querySelector('button'); b.disabled = true; diz('A percorrer a página até ao fim…'); const r = await fala({ faz: 'aberta', aba: aba.id, nome: $('nome').value.trim() }); b.disabled = false; diz(r.erro || r.texto) }
$('v').onsubmit = (e) => { e.preventDefault(); chrome.storage.local.set({ pais: $('p').value }); const u = new URL('https://www.facebook.com/ads/library/'); for (const [k, v] of Object.entries({ active_status: 'active', ad_type: 'all', country: $('p').value, media_type: 'all', q: $('q').value.trim() || 'entrega' })) u.searchParams.set(k, v); chrome.tabs.create({ url: u.href }) }
$('auto').onchange = (e) => chrome.storage.local.set({ auto: e.target.checked })
$('seguir').onchange = async (e) => { e.target.checked = e.target.checked ? await chrome.permissions.request({ permissions: ['tabs'] }) : !(await chrome.permissions.remove({ permissions: ['tabs'] })) }
$('abre').onclick = async () => chrome.tabs.create({ url: globalThis.FAREJO_CASA || (await chrome.storage.local.get('site')).site })
$('sai').onclick = async () => { await fala({ faz: 'sair' }); diz('Saiu. A extensão fica parada até voltar a entrar.'); ver() }
chrome.storage.onChanged.addListener((x) => { if (x.codigo || x.pedido) ver() }); ver()

$('so').onclick = () => chrome.tabs.create({ url: 'https://www.facebook.com/#so-anuncios' })

$('mk').onclick = () => chrome.tabs.create({ url: 'https://www.facebook.com/marketplace/' })
