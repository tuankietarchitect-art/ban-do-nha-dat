// Giữ bộ khung trang trên máy để mở lại gần như tức thì; bản mới tự về ở lần mở sau.
// Ô nền bản đồ không giữ ở đây, trình duyệt tự nhớ theo quy định của OpenStreetMap.
const KHO = 'nhadat-1', KHUNG = ['./', 'index.html', 'app.js', 'toado.js', 'manifest.json', 'bieu-tuong.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(KHO).then(c => c.addAll(KHUNG))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('nhadat-') && x !== KHO).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !(u.origin === location.origin || /cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/.test(u.host))) return;
  e.respondWith(caches.open(KHO).then(async c => { const cu = await c.match(e.request), moi = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }); if (cu) { e.waitUntil(moi.catch(() => { })); return cu; } return moi; }));
});
