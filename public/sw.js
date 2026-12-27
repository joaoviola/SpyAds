// Só para a aplicação abrir depressa e dizer com clareza quando não há internet.
// Nunca guarda páginas, pesquisas nem respostas da conta: só os ficheiros do desenho, que são iguais para toda a gente.
const N = 'desenho-1', FORA = '/fora.html'
self.addEventListener('install', (e) => e.waitUntil(caches.open(N).then((c) => c.add(FORA)).then(() => self.skipWaiting())))
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k !== N).map((k) => caches.delete(k)))).then(() => self.clients.claim())))
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || u.origin !== location.origin) return
  if (r.mode === 'navigate') return e.respondWith(fetch(r).catch(() => caches.match(FORA)))
  if (u.pathname.startsWith('/_next/static/')) e.respondWith(caches.open(N).then(async (c) => { const g = await c.match(r); if (g) return g; const v = await fetch(r); if (v.ok) { c.put(r, v.clone()); c.keys().then((l) => l.length > 160 && Promise.all(l.slice(1, l.length - 120).map((k) => c.delete(k)))) } return v }))
})
