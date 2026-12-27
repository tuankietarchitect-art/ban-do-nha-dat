// Giữ bộ khung trang trên máy để mở lại gần như tức thì; có mạng thì hỏi bản mới trước, chậm quá 1,5 giây hoặc mất mạng thì dùng bản đang giữ.
// Ô nền bản đồ không giữ ở đây, trình duyệt tự nhớ theo quy định của OpenStreetMap.
const KHO = 'nhadat-6', QH = 'quyhoach-1', KHUNG = ['./', 'index.html', 'app.js', 'toado.js', 'leaflet.js', 'leaflet.css', 'manifest.json', 'bieu-tuong.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(KHO).then(c => c.addAll(KHUNG.map(u => new Request(u, { cache: 'reload' }))))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^(nhadat|quyhoach)-/.test(x) && x !== KHO && x !== QH).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), nha = u.origin === location.origin;
  if (e.request.method !== 'GET' || !(nha || /fonts\.(googleapis|gstatic)\.com/.test(u.host))) return;
  // Ô quy hoạch không đổi giữa các bản: xem rồi thì lấy từ máy, đổi dữ liệu thì đổi tên kho QH
  if (nha && u.pathname.includes('/quy-hoach/')) return e.respondWith(caches.open(QH).then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  e.respondWith(caches.open(KHO).then(async c => {
    const cu = await c.match(e.request); if (cu && !nha) return cu; // phông chữ ít đổi
    const moi = fetch(nha ? new Request(u.href, { cache: 'no-cache' }) : e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; });
    if (!cu) return moi; e.waitUntil(moi.catch(() => { }));
    return Promise.race([moi.catch(() => cu), new Promise(ok => setTimeout(() => ok(cu), 1500))]);
  }));
});
