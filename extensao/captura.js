// Lê uma página já montada, tal como uma pessoa a vê, e devolve a estrutura e os estilos. A mesma função corre no servidor e na extensão.
async function FarejoCaptura() {
  const dorme = (n) => new Promise((ok) => setTimeout(ok, n)), abs = (u, b) => { try { return new URL(u, b || document.baseURI).href } catch { return '' } }
  if (document.querySelector('input[type=password],input[autocomplete^="cc-"],input[name*="cardnumber" i],iframe[src*="js.stripe.com"],iframe[src*="checkout.paypal"]')) return { erro: 'privada' }
  // Desce até ao fim, para aparecer o que só carrega quando se chega lá.
  const alto = Math.max(500, innerHeight); for (let i = 0; i < 24 && scrollY + alto < document.documentElement.scrollHeight; i++) { scrollTo(0, (i + 1) * alto * .9); await dorme(160) } scrollTo(0, 0); await dorme(350)
  const css = (t, b) => t.replace(/url\(\s*(['"]?)(?!data:|#)([^'")]+)\1\s*\)/g, (_, q, u) => `url("${abs(u.trim(), b)}")`)
  const folhas = [], regras = (s, b) => { let t = ''; for (const r of s.cssRules) { if (r.type === 3) { try { t += regras(r.styleSheet, r.styleSheet.href || b) } catch { folhas.push({ href: r.styleSheet?.href || abs(r.href, b) }) } } else t += r.cssText + '\n' } return t }
  for (const s of [...document.styleSheets, ...(document.adoptedStyleSheets || [])]) { if (s.disabled) continue; const m = s.media?.mediaText; if (m === 'print') continue; try { const b = s.href || document.baseURI, t = css(regras(s, b), b); folhas.push({ css: m && m !== 'all' ? `@media ${m}{${t}}` : t }) } catch { if (s.href) folhas.push({ href: s.href, media: m || '' }) } }
  const marca = 'data-fj-c', els = [...document.body.querySelectorAll('*')]; els.forEach((e, i) => e.setAttribute(marca, i)); const copia = document.body.cloneNode(true); els.forEach((e) => e.removeAttribute(marca)); const de = (c) => els[+c.getAttribute(marca)]
  for (const c of copia.querySelectorAll('*')) {
    const e = de(c); if (!e || !c.isConnected && !copia.contains(c)) continue; const t = e.localName
    if (/^(script|noscript|template|link|meta|base|object|embed)$/.test(t)) { c.remove(); continue }
    if (t === 'style') { c.remove(); continue }
    const s = getComputedStyle(e), r = e.getBoundingClientRect()
    if (s.position === 'fixed' && /cookie|consent|consentimento|privacidade|gdpr|lgpd/i.test(`${e.id} ${e.className?.baseVal ?? e.className} ${(e.innerText || '').slice(0, 400)}`) && r.height < innerHeight) { c.remove(); continue }
    // O que esperava por uma animação para aparecer fica já à vista.
    if (+s.opacity < .05 && r.width > 40 && r.height > 12 && s.visibility !== 'hidden' && s.position !== 'fixed' && (e.innerText || '').trim()) { c.style.opacity = '1'; if (s.transform !== 'none') c.style.transform = 'none'; c.style.animation = 'none' } else if (s.visibility === 'hidden' && s.animationName !== 'none' && r.height > 12) { c.style.visibility = 'visible'; c.style.animation = 'none' }
    if (t === 'img') { const u = e.currentSrc || e.src || e.dataset.src || ''; for (const k of ['srcset', 'sizes', 'loading']) c.removeAttribute(k); if (u) c.setAttribute('src', u.startsWith('data:') ? u : abs(u)); }
    else if (t === 'source') c.remove()
    else if (t === 'video') { const i = document.createElement('img'); for (const k of ['class', 'style', 'id']) if (c.hasAttribute(k)) i.setAttribute(k, c.getAttribute(k)); let p = e.poster; if (!p) try { const v = document.createElement('canvas'); v.width = Math.min(1280, e.videoWidth); v.height = Math.round(v.width * e.videoHeight / e.videoWidth); v.getContext('2d').drawImage(e, 0, 0, v.width, v.height); p = v.toDataURL('image/jpeg', .8) } catch { /* vídeo de outra casa */ } i.setAttribute('data-fj-video', '1'); i.setAttribute('alt', 'Vídeo'); if (p) i.setAttribute('src', p); i.setAttribute('width', Math.round(r.width) || 640); i.setAttribute('height', Math.round(r.height) || 360); c.replaceWith(i) }
    else if (t === 'iframe') { const i = document.createElement('div'), y = /(?:youtube(?:-nocookie)?\.com\/embed\/|youtu\.be\/)([\w-]{6,15})/.exec(e.src)?.[1]; if (r.width < 60 || r.height < 60) { c.remove(); continue } i.setAttribute('data-fj-video', '1'); i.setAttribute('style', `width:100%;max-width:${Math.round(r.width)}px;aspect-ratio:${Math.round(r.width)}/${Math.round(r.height)};background:#15120f${y ? ` url("https://i.ytimg.com/vi/${y}/hqdefault.jpg")` : ''} center/cover;margin:auto`); c.replaceWith(i) }
    else if (t === 'canvas') { try { const i = document.createElement('img'); i.setAttribute('src', e.toDataURL('image/png')); i.setAttribute('width', Math.round(r.width)); for (const k of ['class', 'style']) if (c.hasAttribute(k)) i.setAttribute(k, c.getAttribute(k)); c.replaceWith(i) } catch { c.remove() } }
    else if (t === 'a') c.setAttribute('href', abs(e.getAttribute('href') || '#'))
    if (c.getAttribute('style')?.includes('url(')) c.setAttribute('style', css(c.getAttribute('style')))
  }
  for (const c of [copia, ...copia.querySelectorAll('*')]) c.removeAttribute(marca)
  const at = (e) => ({ class: e.getAttribute('class') || '', style: css(e.getAttribute('style') || ''), id: e.id || '' })
  return { titulo: document.title.slice(0, 200), url: location.href, lang: document.documentElement.lang || '', html: copia.innerHTML, raiz: at(document.documentElement), corpo: at(document.body), folhas }
}
