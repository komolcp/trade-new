// แคชไฟล์แอปไว้ให้เปิดเร็ว ข้อมูลหวยดึงจาก Supabase ทุกครั้ง
const CACHE = 'trade-new-v37';
const FILES = ['./', './index.html', './engine.js', './top3.js', './config.js', './manifest.json', './icon.svg', './icon-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== 'tn-share').map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // แชร์ข้อความจากแอปอื่นบน Android → เก็บไว้ในเครื่องแล้วเปิดหน้ากรอกผล
  if (e.request.method === 'POST' && u.origin === location.origin && u.pathname.endsWith('/share')) {
    e.respondWith((async () => {
      const f = await e.request.formData(), txt = ['text', 'title', 'url'].map(k => f.get(k)).filter(Boolean).join('\n');
      await (await caches.open('tn-share')).put('shared-text', new Response(txt));
      return Response.redirect(new URL('./#shared', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // network-first: ได้ไฟล์ใหม่เสมอเมื่อออนไลน์
  e.respondWith(fetch(e.request).then(r => { const c = r.clone(); caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
