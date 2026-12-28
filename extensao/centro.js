// Corre dentro da página do TikTok Creative Center. Só lê o que a página já mostra em cada cartão e passa-o à extensão.
(() => {
  const vistos = new Map()
  const doCartao = (c) => { const k = Object.keys(c).find((x) => x.startsWith('__reactFiber')); for (let f = c[k], i = 0; f && i < 12; f = f.return, i++) for (const v of Object.values(f.memoizedProps || {})) if (v && typeof v === 'object' && (v.videoInfo || v.video_info) && /^\d{8,25}$/.test(String(v.id || v.material_id || ''))) return v }
  const n = (x) => (x != null && x !== '' && Number.isFinite(Number(x)) ? Number(x) : null), t = (x, m) => String(x ?? '').slice(0, m)
  const ler = () => {
    const pais = new URL(location.href).searchParams.get('region') || ''
    for (const c of document.querySelectorAll('[class*="TopadsVideoCard_card__"]')) try {
      const a = doCartao(c); if (!a) continue; const id = String(a.id || a.material_id), v = a.videoInfo || a.video_info, us = v.videoUrl || v.video_url || {}, url = typeof us === 'string' ? us : us['720P'] || us['720p'] || Object.values(us).find((x) => typeof x === 'string') || ''
      c.dataset.farejoId = id
      vistos.set(id, { id, pais, marca: t(a.brandName || a.brand_name, 200), titulo: t(a.adTitle || a.ad_title, 400), capa: t(v.cover, 3000), video: t(url, 3000), ctr: n(a.ctr), gostos: n(a.like), orcamento: ['low', 'medium', 'high'][n(a.cost)] || '', objetivo: t(a.objectiveKey || a.objective_key, 60).replace('campaign_objective_', '') })
    } catch { /* um cartão estranho não pára os outros */ }
    if (vistos.size) window.postMessage({ farejoCentro: [...vistos.values()].slice(-200) }, location.origin)
  }
  let e = 0; new MutationObserver(() => { clearTimeout(e); e = setTimeout(ler, 400) }).observe(document.documentElement, { childList: true, subtree: true }); ler()
})()
