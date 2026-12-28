// O que lê a página. Não depende das classes da Meta, que mudam sempre: procura o número da biblioteca e sobe até ao cartão.
(function (g) {
  const MESES = { jan: 1, ene: 1, janv: 1, feb: 2, fev: 2, 'fév': 2, 'févr': 2, mar: 3, mars: 3, 'mär': 3, apr: 4, abr: 4, avr: 4, may: 5, mai: 5, mag: 5, jun: 6, juin: 6, giu: 6, jul: 7, juil: 7, lug: 7, aug: 8, ago: 8, 'août': 8, sep: 9, set: 9, sept: 9, oct: 10, out: 10, okt: 10, ott: 10, nov: 11, dec: 12, dez: 12, dic: 12, 'déc': 12 }
  const iso = (a, m, d) => { a = +a; m = +m; d = +d; if (a < 100) a += 2000; if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && a > 2004 && a < 2100)) return null; return `${a}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` }
  const mes = (s) => { s = s.toLowerCase().replace('.', ''); return MESES[s] || MESES[s.slice(0, 4)] || MESES[s.slice(0, 3)] }
  /** Todas as datas de um texto, pela ordem: "Nov 25, 2026", "25 de nov. de 2026", "25/11/2026". */
  function datas(t, mdy) {
    const r = [], R = /(\p{L}{3,10})\.?\s+(\d{1,2}),\s*(\d{4})|(\d{1,2})\.?\s+(?:de\s+)?(\p{L}{3,10})\.?,?\s+(?:de\s+)?(\d{4})|(\d{1,2})[/.](\d{1,2})[/.](\d{4})|(\d{4})-(\d{2})-(\d{2})/gu
    for (const m of t.matchAll(R)) { const d = m[1] ? mes(m[1]) && iso(m[3], mes(m[1]), m[2]) : m[4] ? mes(m[5]) && iso(m[6], mes(m[5]), m[4]) : m[7] ? ((mdy && +m[7] <= 12) || +m[8] > 12 ? iso(m[9], m[7], m[8]) : iso(m[9], m[8], m[7])) : iso(m[10], m[11], m[12]); if (d) r.push(d) }
    return r
  }
  const numero = (s) => { const m = /(\d[\d.,\s\u00a0\u202f]*)\s*([KM]|mil|mi)?\b/i.exec(s || ''); if (!m) return null; const u = (m[2] || '').toLowerCase(); if (u) return Math.round(parseFloat(m[1].replace(',', '.')) * (u === 'm' || u === 'mi' ? 1e6 : 1e3)); return parseInt(m[1].replace(/\D/g, ''), 10) }
  function ligacao(h) { try { let u = new URL(h, 'https://www.facebook.com'); if (/^l\.(facebook|instagram)\.com$/.test(u.hostname)) u = new URL(u.searchParams.get('u')); if (!/^https?:$/.test(u.protocol)) return ''; u.searchParams.delete('fbclid'); return u.toString() } catch { return '' } }
  const hoje = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) }
  const diasDe = (a) => (a.inicio ? Math.max(0, Math.round(((a.ativo || !a.fim ? hoje() : Date.parse(a.fim)) - Date.parse(a.inicio)) / 864e5)) : 0)
  /** A mesma conta do site (função forca, em lib/esquema.ts), sem a posição na lista, que aqui não se sabe. */
  function forca(a) {
    const r = Math.round, t = Math.max(0, a.total || 0)
    if (a.nota) return a.nota
    return Math.min(!a.ativo ? 44 : diasDe(a) < 14 || ((a.versoes || 1) < 3 && t < 10 && (a.alcance || 0) < 1e5) ? 64 : 100, (a.ativo ? 10 : 0) + Math.min(45, r(45 * Math.log(1 + diasDe(a)) / Math.log(91))) + Math.min(25, r(8 * Math.log(Math.max(1, a.versoes || 1)) / Math.LN2)) + Math.min(15, r(6 * Math.log10(1 + t))) + Math.min(5, (a.nredes || (a.plataformas || []).length) * 2) + Math.min(10, r(2 * Math.log10(1 + Math.max(0, a.alcance || 0)))))
  }
  const nivel = (p) => (p >= 65 ? 'vencedor' : p >= 45 ? 'promissor' : 'teste')
  // A Meta deixa, dentro da página, os dados dos primeiros anúncios. O resto lê-se do ecrã.
  function escondidos(doc) {
    const r = new Map(), un = (s) => { try { return JSON.parse('"' + s + '"') } catch { return '' } }
    for (const s of doc.querySelectorAll('script[type="application/json"]')) {
      const t = s.textContent; if (!t.includes('"ad_archive_id"')) continue
      for (const p of t.split('"ad_archive_id":').slice(1)) {
        const id = /^"?(\d{13,20})/.exec(p)?.[1]; if (!id) continue; const x = p.slice(0, 60000), k = (n) => new RegExp(`"${n}":"?(\\d+)`).exec(x)?.[1], u = (n) => [...x.matchAll(new RegExp(`"${n}":"((?:[^"\\\\]|\\\\.)+)"`, 'g'))].map((m) => un(m[1])).filter((y) => /^https:/.test(y))
        r.set(id, { pagina: k('page_id') || '', versoes: +(k('collation_count') || 1), plataformas: (/"publisher_platform":\[([^\]]*)\]/.exec(x)?.[1].match(/[A-Z_]+/g) || []).map((y) => y.toLowerCase()), videos: [...new Set([...u('video_hd_url'), ...u('video_sd_url')])].slice(0, 4), links: [...new Set(u('link_url').map(ligacao))].filter(Boolean).slice(0, 10) })
      }
    }
    return r
  }
  const ID = /^[^\d]{2,60}[:：]?\s*(\d{13,20})$/
  function cartoesMeta(doc) {
    const f = [], w = doc.createTreeWalker(doc.body, 4); let n
    while ((n = w.nextNode())) { const t = n.data.trim(); if (t.length < 14 || t.length > 90 || !/\d{13}/.test(t)) continue; const e = n.parentElement, m = ID.exec((t.length > 24 ? t : e?.textContent || '').trim()); if (m && e && !e.closest('a,script,style,[data-farejo]')) f.push({ id: m[1], e }) }
    const l = []
    for (const x of f) {
      let c = x.e
      for (let i = 0; i < 16 && c.parentElement && c.parentElement !== doc.body; i++) { const p = c.parentElement; if (f.some((y) => y !== x && y.id !== x.id && p.contains(y.e)) || p.querySelector('h1,h2,h3,[role=heading][aria-level="3"],input[type=search],[role=searchbox]')) break; c = p }
      if (c.querySelector('a[href],video,img') && !l.some((y) => y.id === x.id)) l.push({ id: x.id, cartao: c, e: x.e })
    }
    return l
  }
  const linhas = (e) => (e?.innerText || '').split('\n').map((x) => x.trim()).filter(Boolean)
  function lerMeta({ id, cartao, e }, extra, url) {
    let cab = e; for (let i = 0; i < 5 && cab.parentElement && cab !== cartao && !datas(cab.innerText || '').length; i++) cab = cab.parentElement
    if (cab.parentElement && cab !== cartao && cartao.contains(cab.parentElement) && !cab.parentElement.querySelector('a[href*="facebook.com/"],video')) cab = cab.parentElement
    const h = cab.innerText || '', d = datas(h), x = extra.get(id) || {}, ativo = !/(^|\n)\s*(in(active|ativo|activo)|inactif|inaktiv|inattiva)/i.test(h), vs = /(\d[\d.,]*)\s+(ads|an[úu]ncios|publicit[ée]s|annonces|anzeigen|inserzioni)\b/i.exec(h)
    const dono = [...cartao.querySelectorAll('a[href]')].find((a) => { try { const u = new URL(a.href); return /(^|\.)facebook\.com$/.test(u.hostname) && !u.hostname.startsWith('l.') && a.innerText.trim() && !/^\/(ads|business|help|policies|l\.php)/.test(u.pathname) } catch { return false } })
    const perfil = dono ? dono.href.split('?')[0] : '', slug = perfil.replace(/^https?:\/\/[^/]+\//, '').replace(/\/$/, ''), foto = dono ? [...cartao.querySelectorAll('img')].find((i) => i.alt && i.alt === dono.innerText.trim()) : null
    const fora = [...cartao.querySelectorAll('a[href*="l.php?u="], a[href*="l.php?"]')].filter((a) => ligacao(a.href)), principal = fora.map((a) => ({ a, n: linhas(a) })).sort((p, q) => q.n.length - p.n.length)[0]
    const blocos = [...cartao.querySelectorAll('[style*="pre-wrap"],[role=button]')].filter((b) => !b.closest('a[href*="l.php"]') && !b.closest('[data-farejo]') && !b.querySelector('video,img,a[href*="l.php"] [role=button]')).map((b) => (b.innerText || '').trim()).sort((p, q) => q.length - p.length)
    const pl = principal?.n || [], dom = pl[0] && /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/\S*)?$/i.test(pl[0]) ? pl[0] : '', resto = dom ? pl.slice(1) : pl, cta = resto.length > 1 ? resto.at(-1) : ''
    const media = []; for (const v of cartao.querySelectorAll('video')) { const s = v.currentSrc || v.src, u = /^https:/.test(s) ? s : x.videos?.[0]; if (u) media.push({ tipo: 'video', url: u, ...(/^https:/.test(v.poster) ? { capa: v.poster } : {}) }); else if (/^https:/.test(v.poster)) media.push({ tipo: 'imagem', url: v.poster }) }
    for (const i of cartao.querySelectorAll('img')) { if (i === foto || i.closest('[data-farejo]') || !/^https:/.test(i.src) || (i.naturalWidth && i.naturalWidth < 120)) continue; if (!media.some((m) => m.url === i.src || m.capa === i.src)) media.push({ tipo: 'imagem', url: i.src }) }
    const p = new URL(url), ver = p.searchParams.get('view_all_page_id') || '', pais = p.searchParams.get('country') || '', filtro = [...p.searchParams].filter(([k]) => k.startsWith('publisher_platforms')).map(([, v]) => v)
    const icones = [...cab.querySelectorAll('svg,i,[style*="mask"]')].length
    return { id, rede: 'meta', anunciante: dono ? dono.innerText.trim() : '', perfil, anunciante_id: x.pagina || ver || (slug ? `u:${slug}`.slice(0, 60) : ''), texto: (blocos[0] || '').slice(0, 6000), titulo: (resto[0] && resto[0] !== cta ? resto[0] : '').slice(0, 400), cta: (cta || '').slice(0, 60), legenda: dom.slice(0, 300),
      link: principal ? ligacao(principal.a.href) : x.links?.[0] || '', links: [...new Set([...fora.map((a) => ligacao(a.href)), ...(x.links || []), ...((blocos[0] || '').match(/(?:https?:\/\/|www\.)[^\s)"']+/gi) || []).map((u) => ligacao(/^http/i.test(u) ? u : `https://${u}`))])].filter(Boolean).slice(0, 20),
      plataformas: x.plataformas?.length ? x.plataformas : filtro, nredes: x.plataformas?.length || filtro.length || Math.min(3, Math.max(1, icones - 1)), paises: /^[A-Z]{2}$/.test(pais) ? [pais] : [], inicio: d[0] || null, fim: ativo ? null : d[1] || null, ativo, versoes: Math.max(vs ? numero(vs[1]) : 1, x.versoes || 1, /multiple versions|v[áa]rias vers[õo]es|varias versiones|plusieurs versions/i.test(h) ? 2 : 1), media: media.slice(0, 10), formato: media.some((m) => m.tipo === 'video') ? 'video' : media.length > 1 ? 'carrossel' : media.length ? 'imagem' : '', total: null }
  }
  /** "~11,000 results": quantos anúncios a rede encontrou nesta página. */
  function resultados(doc) { for (const h of doc.querySelectorAll('h1,h2,h3,[role=heading]')) { const m = /^[~>≈<]?\s*([\d.,\s\u00a0\u202f]+)\s*(results?|resultados?|r[ée]sultats?|ergebnisse|risultati)/i.exec((h.innerText || '').trim()); if (m) return numero(m[1]) } return null }
  function cartoesTikTok(doc) { const l = []; for (const a of doc.querySelectorAll('a[href*="ad_id="]')) { const id = /[?&]ad_id=(\d{8,20})/.exec(a.href)?.[1]; if (!id || l.some((x) => x.id === id)) continue; let c = a; for (let i = 0; i < 6 && c.parentElement && c.parentElement !== doc.body; i++) { const p = c.parentElement; if (new Set([...p.querySelectorAll('a[href*="ad_id="]')].map((x) => /ad_id=(\d+)/.exec(x.href)?.[1])).size > 1) break; c = p } l.push({ id, cartao: c, e: a }) } return l }
  function lerTikTok({ id, cartao }, _, url, doc) {
    const t = cartao.innerText || '', d = datas(t, /^en/i.test(doc.documentElement.lang || 'en')), ls = linhas(cartao).filter((x) => !/^(ad|an[úu]ncio)$/i.test(x)), fim = d[1] || d[0] || null, ativo = !!fim && hoje() - Date.parse(fim) < 3 * 864e5, a = /(?:users?|utilizadores|usu[áa]rios)[^\d<>]*([<>]?\s*\d[\d.,]*\s*[KM]?)/i.exec(t), pais = new URL(url).searchParams.get('region') || '', media = []
    for (const v of cartao.querySelectorAll('video')) { const s = v.currentSrc || v.src; if (/^https:/.test(s)) media.push({ tipo: 'video', url: s, ...(/^https:/.test(v.poster) ? { capa: v.poster } : {}) }) } for (const i of cartao.querySelectorAll('img')) if (/^https:/.test(i.src)) media.push({ tipo: 'imagem', url: i.src })
    return { id, rede: 'tiktok', anunciante: (ls[0] || '').slice(0, 200), anunciante_id: ls[0] ? `n:${ls[0]}`.slice(0, 60) : '', perfil: '', texto: '', titulo: '', cta: '', legenda: '', link: '', links: [], plataformas: ['tiktok'], nredes: 1, paises: /^[A-Z]{2}$/.test(pais) ? [pais] : [], inicio: d[0] || null, fim: ativo ? null : fim, ativo, versoes: 1, alcance: a ? numero(a[1]) : null, media, formato: media.some((m) => m.tipo === 'video') ? 'video' : 'imagem', total: null }
  }
  function cartoesCentro(doc) { const l = []; for (const c of doc.querySelectorAll('[data-farejo-id]')) if (/^\d{8,25}$/.test(c.dataset.farejoId)) l.push({ id: c.dataset.farejoId, cartao: c, e: c }); return l }
  /** Anúncio do Creative Center. O TikTok não diz desde quando corre: a nota vem da posição em cliques, como no site. */
  function lerCentro({ id }, extra) {
    const x = extra.get(id); if (!x) throw new Error('por ler'); const bom = (u) => (/^https:\/\//.test(u) ? u : ''), c = x.ctr, media = bom(x.video) ? [{ tipo: 'video', url: x.video, ...(bom(x.capa) ? { capa: x.capa } : {}) }] : bom(x.capa) ? [{ tipo: 'imagem', url: x.capa }] : []
    return { id, rede: 'tiktok', anunciante: x.marca || 'Marca não indicada', anunciante_id: x.marca ? `n:${x.marca}`.slice(0, 60) : '', perfil: '', texto: '', titulo: x.titulo, cta: '', legenda: '', link: '', links: [], plataformas: ['tiktok'], nredes: 1, paises: /^[A-Z]{2}$/.test(x.pais) ? [x.pais] : [], inicio: null, fim: null, ativo: true, versoes: 1, alcance: null, media, formato: 'video', total: null, nota: c == null ? 46 : c <= 0.1 ? 78 : c <= 0.2 ? 68 : c <= 0.5 ? 56 : 46, top: { ctr: c, gostos: x.gostos, orcamento: x.orcamento, objetivo: x.objetivo, setor: '' } }
  }
  const csv = (l) => { const c = (x) => { const s = String(x ?? '').replace(/\r?\n/g, ' '); return `"${(/^[=+\-@\t]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"` }; return '\ufeff' + [['Força', 'Anunciante', 'Anúncios da página', 'Dias', 'Início', 'Ativo', 'Versões', 'Ligação', 'Todas as ligações', 'Título', 'Texto', 'Biblioteca'], ...l.map((a) => [forca(a), a.anunciante, a.total, diasDe(a), a.inicio, a.ativo ? 'sim' : 'não', a.versoes, a.link, a.links.join(' '), a.titulo, a.texto, a.rede === 'meta' ? `https://www.facebook.com/ads/library/?id=${a.id}` : `https://library.tiktok.com/ads/detail/?ad_id=${a.id}`])].map((x) => x.map(c).join(';')).join('\r\n') }
  g.Farejo = { datas, numero, ligacao, forca, nivel, diasDe, escondidos, cartoesMeta, lerMeta, resultados, cartoesTikTok, lerTikTok, cartoesCentro, lerCentro, csv }
})(globalThis)
