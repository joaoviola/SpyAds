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
// Avisos: chegam mesmo com o site fechado. Ao tocar, abre-se a oferta.
self.addEventListener('push', (e) => { let d = {}; try { d = e.data.json() } catch { /* aviso sem texto */ } e.waitUntil(self.registration.showNotification(d.titulo || d.casa || 'Farejo', { body: d.corpo || '', icon: '/icone/192.png', badge: '/icone/192.png', tag: d.tag || undefined, renotify: !!d.tag, data: { url: d.url || '/' } })) })
self.addEventListener('notificationclick', (e) => { e.notification.close(); let u = new URL('/', location.origin); try { const x = new URL(e.notification.data?.url || '/', location.origin); if (x.origin === location.origin) u = x } catch { /* abre o início */ } e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then((l) => { const c = l.find((x) => 'focus' in x); return c ? c.focus().then((w) => w.navigate(u.href).catch(() => clients.openWindow(u.href))) : clients.openWindow(u.href) })) })
