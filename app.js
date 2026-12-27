{
const $ = i => document.getElementById(i);
const h = (t, p = {}, ...k) => { const e = document.createElement(t); for (const [a, v] of Object.entries(p)) a in e && a !== 'list' ? e[a] = v : e.setAttribute(a, v); e.append(...k.flat().filter(x => x != null)); return e; };
const kho = { get(k, d) { try { return JSON.parse(localStorage.getItem('bdnd-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bdnd-' + k, JSON.stringify(v)); return true; } catch { return false; } } };
// Trong trang xem thử của Claude, trình duyệt không cho tải nền từ ngoài và không cho định vị; đăng ở chỗ khác thì chạy đủ.
const THU = !!window.claude || /claude/.test(location.hostname) || new URLSearchParams(location.search).has('thu');
const so = n => n.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const giaChu = t => t.l === 'ban' ? (t.gia >= 1000 ? so(+(t.gia / 1000).toFixed(2)) + ' tỷ' : so(t.gia) + ' tr') : so(t.gia) + ' tr';
const giaDu = t => giaChu(t).replace(/ tr$/, ' triệu') + (t.l === 'thue' ? '/tháng' : '');
const kc = m => m < 1000 ? Math.round(m / 10) * 10 + ' m' : so(+(m / 1000).toFixed(1)) + ' km';

/* ---------- Dữ liệu mẫu ---------- */
const MAU = (() => {
  const khu = [['Phú Nhuận', 10.7992, 106.6803], ['Cầu Kiệu', 10.8003, 106.6877], ['Tân Định', 10.7905, 106.6907], ['Xuân Hòa', 10.7806, 106.6863], ['Bàn Cờ', 10.7683, 106.6810], ['Hòa Hưng', 10.7790, 106.6680], ['Nhiêu Lộc', 10.7855, 106.6745], ['Tân Hòa', 10.7800, 106.6560], ['Bảy Hiền', 10.7915, 106.6535], ['Gia Định', 10.8020, 106.6960], ['Bình Thạnh', 10.8090, 106.7020], ['Bình Lợi Trung', 10.8180, 106.6990], ['Hạnh Thông', 10.8175, 106.6830], ['Đức Nhuận', 10.8055, 106.6760], ['Vườn Lài', 10.7665, 106.6720], ['Diên Hồng', 10.7660, 106.6620], ['Cầu Ông Lãnh', 10.7630, 106.6885], ['Bến Thành', 10.7705, 106.6930], ['Vĩnh Hội', 10.7575, 106.6950], ['An Đông', 10.7575, 106.6680]];
  let s = 20261227; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, ra = [];
  const kieuB = [['Nhà trong hẻm', 28, 70, 105, 175], ['Nhà mặt tiền', 45, 120, 210, 380], ['Căn hộ', 50, 95, 55, 105]], kieuT = [['Phòng trọ', 16, 30, .16, .24], ['Căn hộ', 45, 90, .2, .36], ['Nhà nguyên căn', 40, 130, .2, .4]];
  for (let i = 0; i < 280; i++) {
    const [ten, la, lo] = khu[i % khu.length], l = r() < .6 ? 'ban' : 'thue', q = r(), k = (l === 'ban' ? kieuB : kieuT)[q < .55 ? 0 : q < .78 ? 1 : 2];
    const dt = Math.round(k[1] + r() * (k[2] - k[1])), g = dt * (k[3] + r() * (k[4] - k[3])), goc = r() * 6.283, d = Math.sqrt(r()) * .0068;
    ra.push({ id: 'm' + i, mau: 1, l, gia: l === 'ban' ? Math.round(g / 50) * 50 : Math.max(2.5, Math.round(g * 2) / 2), dt, ten: k[0], khu: ten, ll: [la + Math.sin(goc) * d, lo + Math.cos(goc) * d] });
  }
  return ra;
})();

/* ---------- Trạng thái ---------- */
const st = Object.assign({ l: 'ban', bk: 2, muc: 0, vt: [10.7905, 106.6862], mo: .75 }, kho.get('st', {}));
if (st.anMau) st.hienMau = 0; delete st.anMau;
const luu = () => kho.set('st', st);
const MUC = { ban: [['Mọi mức giá', 0, 1e9], ['Dưới 3 tỷ', 0, 3000], ['3 đến 5 tỷ', 3000, 5000], ['5 đến 10 tỷ', 5000, 10000], ['Trên 10 tỷ', 10000, 1e9]], thue: [['Mọi mức giá', 0, 1e9], ['Dưới 5 triệu', 0, 5], ['5 đến 10 triệu', 5, 10], ['10 đến 20 triệu', 10, 20], ['Trên 20 triệu', 20, 1e9]], het: [['Mọi mức giá', 0, 1e9]] };
let ghim = kho.get('ghim', []), db = null;
const anMau = () => st.hienMau == null ? ghim.length > 0 : !st.hienMau; // có căn thật thì tự ẩn tin mẫu, trừ khi anh bật lại

/* ---------- Bản đồ ---------- */
const map = L.map('map', { zoomControl: false, attributionControl: true, minZoom: THU ? 12 : 5, maxZoom: THU ? 17 : 19, zoomSnap: .5 });
map.attributionControl.setPrefix(false);
const GHICONG = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
const ANH = [['z13', 0, [[10.7152108, 106.5351556], [10.8604492, 106.8440246]]], ['z14', 13.2, [[10.7528577, 106.6110778], [10.8254766, 106.7655123]]], ['z15a', 14.2, [[10.7893906, 106.6490389], [10.8256978, 106.7262562]]], ['z15b', 14.2, [[10.7539684, 106.6490389], [10.7902798, 106.7262562]]]];
// Ba nền, tự chuyển khi nền trước không tải được: ô ảnh OpenStreetMap, nền vector OpenFreeMap, ảnh có sẵn trong trang.
let nenDang = '', bo = () => { };
function lotAnh() { // trả về hàm gỡ
  const lop = ANH.map(([f, z, b], i) => [z, L.imageOverlay('nen/' + f + '.webp', b, { attribution: GHICONG, zIndex: i - 9, pane: 'tilePane' })]), chon = () => lop.forEach(([z, o]) => map.getZoom() >= z ? o.addTo(map) : o.remove());
  map.on('zoomend', chon); map.whenReady(chon); return () => { map.off('zoomend', chon); lop.forEach(x => x[1].remove()); };
}
function nenAnh(vi) {
  bo(); nenDang = 'anh'; bo = lotAnh();
  if (vi) bao('Máy chưa tải được bản đồ từ mạng, nên đang hiện ảnh có sẵn của trung tâm TP.HCM. Anh thử đổi Wi-Fi sang 4G, hoặc tắt chặn quảng cáo.', 'Tải lại', () => nenOSM(), true);
}
function nenOSM() {
  bo(); nenDang = 'osm'; let duoc = 0, loi = 0, xong = false, goLot = null; // mạng chậm thì lót ảnh có sẵn trước, có ô thật thì gỡ
  const o = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: GHICONG, referrerPolicy: 'strict-origin-when-cross-origin' });
  const hong = () => { if (!xong && nenDang === 'osm') { xong = true; nenVector(true); } };
  o.on('tileload', () => duoc++); o.on('load', () => { if (duoc) { clearTimeout(h2); goLot?.(); goLot = null; } }); o.on('tileerror', () => { if (++loi >= 4 && !duoc) hong(); }); o.addTo(map);
  const h1 = setTimeout(() => duoc || hong(), 8000), h2 = setTimeout(() => { if (!duoc) goLot = lotAnh(); }, 1500); bo = () => { xong = true; clearTimeout(h1); clearTimeout(h2); goLot?.(); o.remove(); };
  // Máy chủ có thể trả về ảnh báo "Access blocked" mà trình duyệt vẫn coi là tải được, nên hỏi thẳng một ô để biết
  const p = map.project(map.getCenter(), 13).divideBy(256).floor();
  fetch(`https://tile.openstreetmap.org/13/${p.x}/${p.y}.png`, { referrerPolicy: 'strict-origin-when-cross-origin' }).then(r => { if (!r.ok) hong(); }).catch(() => { });
}
const nap = (t, u) => new Promise((ok, sai) => { const e = document.createElement(t); if (t === 'link') { e.rel = 'stylesheet'; e.href = u; } else e.src = u; e.onload = ok; e.onerror = sai; document.head.append(e); });
async function nenVector(tuDong) {
  bo(); nenDang = 'vector'; let goLot = lotAnh(); bo = () => goLot(); let g = null, h1; const con = () => nenDang === 'vector';
  try {
    if (!window.maplibregl) { await Promise.all([nap('link', 'vector/maplibre-gl.css'), nap('script', 'vector/maplibre-gl.js')]); await nap('script', 'vector/leaflet-maplibre-gl.js'); }
    if (!con()) return;
    g = L.maplibreGL({ style: 'https://tiles.openfreemap.org/styles/liberty', pane: 'tilePane', attributionControl: false }); g.addTo(map); map.attributionControl.addAttribution(GHIVEC);
    bo = () => { goLot(); clearTimeout(h1); map.attributionControl.removeAttribution(GHIVEC); g.remove(); };
    const m = g.getMaplibreMap(); await new Promise((ok, sai) => { h1 = setTimeout(sai, 12000); m.once('load', ok); }); clearTimeout(h1); goLot();
    if (con() && tuDong) bao('Đã đổi sang nền dự phòng vì nền chính không tải được.');
  } catch { if (con()) { try { bo(); } catch { } bo = () => { }; nenAnh(true); } }
}
const GHIVEC = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © OpenMapTiles, ' + GHICONG;
const chonNen = k => k === 'vector' ? nenVector() : nenOSM();
map.createPane('qh').style.zIndex = 350;
map.setView(st.vt, 13);
if (THU) { nenAnh(); map.setMaxBounds([[10.70, 106.52], [10.875, 106.86]]); } else setTimeout(() => chonNen(st.nen));
if (matchMedia('(min-width:900px)').matches) L.control.zoom({ position: 'bottomright' }).addTo(map);

const vong = L.circle(st.vt, { radius: st.bk * 1000, color: '#1463e0', weight: 2, fillOpacity: .04, interactive: false }).addTo(map);
const toi = L.marker(st.vt, { icon: L.divIcon({ className: 'toi', iconSize: [20, 20] }), interactive: false, zIndexOffset: -2000 }).addTo(map);
const nhan = L.layerGroup().addTo(map);

/* ---------- Lọc, gom nhóm, vẽ nhãn ---------- */
// Tin mẫu nằm ở trung tâm TP.HCM. Đứng ở nơi khác thì dời cả cụm mẫu về quanh chỗ đó để vẫn thử được.
function mauQuanh() {
  const G = [10.7905, 106.6862]; if (map.distance(G, st.vt) < 4000) return MAU;
  const a = st.vt[0] - G[0], b = st.vt[1] - G[1]; return MAU.map(t => ({ ...t, khu: '', ll: [t.ll[0] + a, t.ll[1] + b] }));
}
let ds = [], ngoai = []; // ngoai: căn đã ghim nằm ngoài vòng, vẫn vẽ trên bản đồ
function loc() {
  const m = MUC[st.l][st.muc] || MUC[st.l][0], c = L.latLng(st.vt);
  ds = [...(anMau() ? [] : mauQuanh()), ...ghim].filter(t => (st.l === 'het' || t.l === st.l) && t.gia >= m[1] && t.gia < m[2]).map(t => ({ ...t, d: map.distance(c, t.ll) })).sort((a, b) => a.d - b.d);
  ngoai = ds.filter(t => !t.mau && t.d > st.bk * 1000); ds = ds.filter(t => t.d <= st.bk * 1000);
  const nB = ds.filter(t => t.l === 'ban').length, nT = ds.length - nB;
  $('dem').textContent = st.l === 'het' ? nB + ' bán, ' + nT + ' cho thuê' : ds.length + ' căn ' + (st.l === 'ban' ? 'đang bán' : 'cho thuê');
  $('ghi').textContent = anMau() ? 'Căn anh đã ghim' : 'Dữ liệu mẫu, chạm để xem danh sách';
  ve(); if (dang === 'ds') danhSach();
}
function ve() {
  nhan.clearLayers();
  const z = map.getZoom(), nh = [];
  for (const t of [...ds, ...ngoai]) {
    const p = map.project(t.ll, z), g = !t.mau && z >= 15 ? null : nh.find(n => n.l === t.l && Math.abs(n.p.x - p.x) < 60 && Math.abs(n.p.y - p.y) < 23);
    if (g) g.t.push(t); else nh.push({ l: t.l, p, t: [t] });
  }
  for (const n of nh) {
    const chu = giaChu(n.t.reduce((a, b) => a.mau && !b.mau ? b : a)) + (n.t.length > 1 ? ' +' + (n.t.length - 1) : ''), w = 26 + chu.length * 7.4;
    const icon = L.divIcon({ className: 'ten ' + n.l + (n.t.length > 1 ? ' n' : '') + (n.t.some(t => !t.mau) ? ' g' : ''), html: chu, iconSize: [w, 28] });
    L.marker(n.t.find(t => !t.mau)?.ll || n.t[0].ll, { icon, keyboard: true, alt: chu, title: chu, zIndexOffset: n.t.some(t => !t.mau) ? 1000 : 0 }).on('click', () => chonDiem ? 0 : n.t.length > 1 ? nhom(n.t) : the(n.t[0])).addTo(nhan);
  }
}
map.on('zoomend', ve);

/* ---------- Khung nội dung ---------- */
let dang = '', rong = matchMedia('(min-width:900px)');
function mo(ten, tieu, ...k) { dang = ten; $('to-t').textContent = tieu; $('nd').replaceChildren(...k.flat(3).filter(x => x != null)); $('nd').scrollTop = 0; $('to').hidden = false; }
function dong() { dang = ''; $('to').hidden = true; if (rong.matches) danhSach(); }
$('dong').onclick = dong; $('dong').hidden = false;
let hen; function bao(t, nut, viec, lau) { clearTimeout(hen); $('bao-t').textContent = t; $('bao-n').hidden = !nut; $('bao-n').textContent = nut || ''; $('bao-n').onclick = () => { $('bao').hidden = true; viec?.(); }; $('bao').hidden = false; if (!lau) hen = setTimeout(() => $('bao').hidden = true, 6000); }
const nut = (t, f, c = '') => h('button', { className: 'b ' + c, textContent: t, onclick: f });
const lk = (t, u, c = '') => h('a', { className: 'b ' + c, textContent: t, href: u, target: '_blank', rel: 'noopener' });
const GULAND = 'https://guland.vn/soi-quy-hoach';
const TIN = () => { const t = st.l === 'thue'; return [['Batdongsan.com.vn', t ? 'https://batdongsan.com.vn/nha-dat-cho-thue-tp-hcm' : 'https://batdongsan.com.vn/nha-dat-ban-tp-hcm'], ['Nhà Tốt', t ? 'https://www.nhatot.com/thue-nha-dat-tp-ho-chi-minh' : 'https://www.nhatot.com/mua-ban-nha-dat-tp-ho-chi-minh'], ['Guland', GULAND]]; };
const chep = async (t, b) => { try { await navigator.clipboard.writeText(t); b.textContent = 'Đã chép'; } catch { b.textContent = t; } };
const hang = t => h('button', { className: 'dong', onclick: () => { map.setView(t.ll, Math.max(map.getZoom(), 15), { animate: false }); the(t); } }, h('b', { className: t.l, textContent: giaDu(t) }), h('small', { textContent: kc(t.d) }), h('small', { textContent: t.ten + (t.dt ? ', ' + so(t.dt) + ' m²' : '') + (t.khu ? ', ' + t.khu : '') }), h('small', { textContent: t.mau ? 'Mẫu' : 'Anh ghim' }));
function nhom(t) { mo('nhom', t.length + ' căn gần nhau', nut('Phóng gần chỗ này', () => map.fitBounds(L.latLngBounds(t.map(x => x.ll)).pad(.3), { maxZoom: 17 })), h('div', { style: 'height:12px' }), t.map(hang)); }
function danhSach() {
  mo('ds', 'Quanh vị trí đang chọn', h('p', { textContent: ds.length ? ds.length + ' căn trong ' + st.bk + ' km, gần nhất ở trên.' + (anMau() ? '' : ' Tin có chữ Mẫu là dữ liệu mẫu, không phải nhà thật.') : 'Chưa có căn nào khớp. Nới bán kính, đổi mức giá, hoặc bấm dấu cộng để ghim một căn.' }),
    ds.slice(0, 60).map(hang), ngoai.length ? [h('h3', { textContent: 'Đã ghim, nằm ngoài vòng' }), ngoai.map(hang)] : null,
    ds.length > 60 ? h('p', { textContent: 'Còn ' + (ds.length - 60) + ' căn xa hơn. Thu nhỏ bán kính để xem gọn hơn.' }) : null,
    h('h3', { textContent: st.l === 'thue' ? 'Tìm tin cho thuê thật' : 'Tìm tin bán thật' }), h('div', { className: 'nuts' }, TIN().map(([t, u]) => lk(t, u))), h('h3', { textContent: 'Căn anh đã ghim' }),
    THU ? null : h('p', { textContent: 'Căn anh ghim nằm trên máy này. Muốn xem ở máy khác thì chép ra rồi dán vào máy đó.' }),
    THU ? null : h('div', { className: 'nuts' }, nut('Chép căn đã ghim', e => ghim.length ? chep(MA + JSON.stringify(ghim.map(sach)), e.target) : bao('Anh chưa ghim căn nào.')), nut('Dán từ máy khác', dan)),
    h('div', { className: 'nuts' }, nut(anMau() ? 'Hiện tin mẫu' : 'Ẩn tin mẫu', () => { st.hienMau = anMau() ? 1 : 0; luu(); loc(); danhSach(); })));
}
function the(t) {
  const td = t.ll.map(x => x.toFixed(6)).join(', ');
  mo('the', t.ten + (t.khu ? ', ' + t.khu : ''), h('div', { className: 'gia ' + t.l, textContent: giaDu(t) }),
    h('div', { className: 'so' }, t.dt ? h('span', {}, h('b', { textContent: so(t.dt) }), ' m²') : null, t.dt && t.l === 'ban' ? h('span', {}, h('b', { textContent: so(Math.round(t.gia / t.dt)) }), ' triệu/m²') : null, h('span', {}, 'cách ', h('b', { textContent: kc(map.distance(st.vt, t.ll)) }))),
    h('p', { textContent: t.mau ? 'Đây là dữ liệu mẫu để xem cách trang chạy, không phải nhà thật.' : t.gc || 'Căn anh tự ghim.' }),
    h('div', { className: 'nuts' }, lk('Mở Google Maps', 'https://www.google.com/maps/search/?api=1&query=' + t.ll.map(x => x.toFixed(6)).join(','), 'c'), /^https:\/\//.test(t.link || '') ? lk('Mở tin gốc', t.link) : null, nut('Chép toạ độ', e => chep(td, e.target)), lk('Soi quy hoạch ở Guland', GULAND), lk('Tra ở cổng quy hoạch', 'https://gisxaydung.tphcm.gov.vn'), t.mau ? null : nut('Sửa', () => form(t)), t.mau ? null : nut('Xoá căn này', () => { xoa(t.id); dong(); bao('Đã xoá căn ' + giaDu(t) + '.', 'Hoàn tác', () => them(t)); })));
  if (!rong.matches) map.panInside(t.ll, { paddingTopLeft: [50, 150], paddingBottomRight: [80, $('to').offsetHeight + 30] });
}

/* ---------- Ghim căn của anh, lưu đồng bộ nếu có ---------- */
const sach = ({ id, l, gia, dt, ten, khu, link, gc, ll }) => ({ id, l, gia, dt: dt || 0, ten, khu: khu || '', link: link || '', gc: gc || '', ll });
async function them(t) {
  t = sach(t); ghim = ghim.filter(x => x.id !== t.id).concat(t); kho.set('ghim', ghim); loc();
  if (db) try { await db.doc('ghim/' + t.id).set(t); } catch { cho(t.id); bao('Căn này mới lưu trên máy này, chưa đồng bộ.'); } else cho(t.id);
}
async function xoa(id) { ghim = ghim.filter(x => x.id !== id); kho.set('ghim', ghim); kho.set('cho', kho.get('cho', []).filter(x => x !== id)); loc(); if (db) try { await db.doc('ghim/' + id).delete(); } catch { bao('Chưa xoá được trên máy khác, anh thử lại khi có mạng.'); } }
const cho = id => kho.set('cho', [...new Set([...kho.get('cho', []), id])]);
(async () => {
  const d = await window.claude?.use?.('db').catch(() => null); if (!d) return; db = d;
  for (const id of kho.get('cho', [])) { const t = ghim.find(x => x.id === id); if (t) try { await db.doc('ghim/' + id).set(sach(t)); kho.set('cho', kho.get('cho', []).filter(x => x !== id)); } catch { } }
  db.collection('ghim').onSnapshot(s => {
    if (s.metadata?.fromCache) return; const c = kho.get('cho', []), m = s.docs.map(x => x.data()).filter(x => Array.isArray(x?.ll) && isFinite(x.gia)).map(x => ({ ...sach(x), ll: [+x.ll[0], +x.ll[1]], gia: +x.gia, l: x.l === 'thue' ? 'thue' : 'ban' }));
    ghim = m.concat(ghim.filter(t => c.includes(t.id) && !m.some(x => x.id === t.id))); kho.set('ghim', ghim); loc();
  }, () => { });
})();

const MA = 'NHADAT1:';
function dan() {
  const f = h('form', { onsubmit: e => {
    e.preventDefault();
    try {
      const s = $('d-t').value.trim(); if (!s.startsWith(MA)) throw 0;
      const m = JSON.parse(s.slice(MA.length)).filter(x => x && Array.isArray(x.ll) && isFinite(x.ll[0]) && isFinite(x.ll[1]) && x.gia > 0).map(x => ({ ...sach(x), id: String(x.id).slice(0, 40), l: x.l === 'thue' ? 'thue' : 'ban', gia: +x.gia, dt: +x.dt || 0, ten: String(x.ten || 'Nhà'), ll: [+x.ll[0], +x.ll[1]] }));
      ghim = ghim.filter(t => !m.some(x => x.id === t.id)).concat(m); kho.set('ghim', ghim); loc(); danhSach(); bao('Đã nhận ' + m.length + ' căn.');
    } catch { $('d-loi').textContent = 'Đoạn này không đúng. Anh bấm Chép căn đã ghim ở máy kia rồi dán nguyên vào đây.'; }
  } }, h('label', { className: 'o' }, 'Dán đoạn đã chép từ máy kia', h('textarea', { id: 'd-t', rows: 5 })), h('p', { id: 'd-loi', className: 'ban', role: 'alert' }), h('button', { className: 'b c', style: 'width:100%', textContent: 'Nhận các căn này' }));
  mo('dan', 'Dán từ máy khác', f);
}
// Đọc đoạn anh vừa dán: link, giá, diện tích, vị trí. Chỉ giữ các số này, không giữ phần chữ của tin.
function docTin(s) {
  s = s.normalize('NFC'); const link = (s.match(/https:\/\/[^\s"'<>]+/) || [''])[0].replace(/[.,;)]+$/, ''), c = s.replace(/https?:\/\/\S+/g, ' '), n = x => parseFloat(x.replace(',', '.')), ra = { link, q: ToaDo.tim(s) };
  const ty = c.match(/(\d+(?:[.,]\d+)?)\s*t[ỷỉyi](?!\p{L})(?:(\d{1,3})(?!\d)|\s+(\d{1,3})\s*tr(?:iệu)?(?!\p{L})|\s+(\d{1,3})(?=\s*[,.;](?!\d)|\s*\n|\s*$|\s+\d))?/iu), tr = c.match(/(\d+(?:[.,]\d+)?)\s*tr(?:iệu)?(?!\p{L})(?!\s*\/\s*m)/iu), dt = c.match(/(\d+(?:[.,]\d+)?)\s*m(?:2|²)/i);
  if (ty) { ra.l = 'ban'; const le = ty[2] || ty[4], trieu = ty[3]; ra.gia = n(ty[1]) + (trieu ? +trieu / 1000 : le ? parseFloat('0.' + le) : 0); }
  else if (tr) { ra.l = /thuê|\/\s*th|một tháng|mỗi tháng/i.test(c) || n(tr[1]) < 200 ? 'thue' : 'ban'; ra.gia = ra.l === 'ban' ? n(tr[1]) / 1000 : n(tr[1]); }
  if (dt) ra.dt = n(dt[1]); return ra;
}
function form(t = {}) {
  const o = (i, ten, tt = {}, k) => h('label', { className: 'o' }, ten, h(k ? 'select' : 'input', { id: i, ...tt }, k?.map(([v, c]) => h('option', { value: v, textContent: c }))));
  const l = t.l || (st.l === 'thue' ? 'thue' : 'ban'), v = i => $(i).value.trim(), td = p => (p.lat ?? p[0]).toFixed(6) + ', ' + (p.lng ?? p[1]).toFixed(6);
  const loi = s => { $('g-loi').textContent = s; if (s) $('g-loi').scrollIntoView({ block: 'center' }); };
  const giuO = () => { const cu = [...f.querySelectorAll('input,select,textarea')].map(x => [x.id, x.value]); return () => { form(t); cu.forEach(([i, x]) => $(i).value = x); }; };
  const dien = s => { const m = docTin(s), co = []; if (m.link) { $('g-link').value = m.link; co.push('link'); } if (m.gia) { $('g-l').value = m.l; $('g-gia').value = so(m.gia); co.push('giá'); } if (m.dt) { $('g-dt').value = so(m.dt); co.push('diện tích'); } if (m.q) { $('g-td').value = td(m.q); co.push('vị trí'); }
    $('g-tb').textContent = co.length ? 'Đã điền ' + co.join(', ') + '. Anh xem lại' + (m.gia ? '' : ' và nhập giá') + ' rồi bấm Ghim.' : 'Đoạn vừa chép không có link hay giá. Anh nhập tay bên dưới.'; if (co.length && !m.gia) $('g-gia').focus(); };
  const f = h('form', { onsubmit: e => {
    e.preventDefault(); const so1 = s => parseFloat(s.replace(/\s/g, '').replace(',', '.')), L2 = v('g-l'), g = so1(v('g-gia')), q = ToaDo.doc(v('g-td')), k = v('g-link');
    if (!(g > 0)) return loi('Anh nhập giá bằng số, ví dụ 6,9.'); if (v('g-td') && !q) return loi('Chưa đọc được vị trí. Link rút gọn maps.app.goo.gl không có toạ độ, anh xoá ô này rồi bấm Ghim để chạm trên bản đồ.'); if (k && !/^https:\/\//.test(k)) return loi('Link tin cần bắt đầu bằng https://');
    const m = { id: t.id || 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), l: L2, gia: L2 === 'ban' ? Math.round(g * 1e5) / 100 : g, dt: so1(v('g-dt')) || 0, ten: v('g-ten') || 'Nhà', link: k, gc: v('g-gc'), khu: t.khu }, dau = !ghim.length && !anMau();
    const ghimVao = ll => {
      m.ll = ll; if (st.l !== 'het' && st.l !== m.l) st.l = m.l; st.muc = 0; const xa = map.distance(st.vt, m.ll); nuts(); luu(); them(m); map.setView(m.ll, Math.max(15, map.getZoom()), { animate: false }); the(m);
      if (xa > st.bk * 1000) bao('Đã ghim. Căn này nằm ngoài vòng ' + st.bk + ' km.', 'Dời vòng tới', () => datVT(m.ll)); else if (dau && anMau()) bao('Đã ghim. Tin mẫu tự ẩn, cần thì bật lại trong danh sách.'); };
    if (q) return ghimVao(q.ll);
    const lai = giuO(); $('to').hidden = true; cham('Chạm vào chỗ căn nhà, là ghim xong.', p => ghimVao([p.lat, p.lng]), lai);
  } },
    t.id ? null : [h('div', { className: 'nuts', style: 'margin-top:4px' }, lk('Mở Guland', GULAND), nut('Dán tin vừa chép', async e => { e.preventDefault(); try { dien(await navigator.clipboard.readText()); } catch { $('g-tb').textContent = 'Máy chưa cho đọc phần vừa chép. Anh giữ ngón tay vào ô bên dưới rồi chọn Dán.'; } }, 'c')), h('p', { id: 'g-tb', role: 'status', textContent: 'Thấy căn hay trên Guland, anh chép link hoặc đoạn tin, về đây bấm Dán.' })],
    o('g-link', 'Link tin gốc', { value: t.link || '', placeholder: 'Dán link hoặc đoạn tin vào đây', autocomplete: 'off', oninput: e => { const x = e.target.value; if (!t.id && /https:\/\/\S/.test(x) && e.inputType !== 'insertText' && e.inputType !== 'deleteContentBackward') dien(x); } }),
    h('div', { className: 'hai' }, o('g-l', 'Loại tin', {}, [['ban', 'Bán (tỷ)'], ['thue', 'Cho thuê (triệu/tháng)']]), o('g-gia', 'Giá', { inputMode: 'decimal', value: t.gia ? so(t.l === 'ban' ? t.gia / 1000 : t.gia) : '', placeholder: '6,9', autocomplete: 'off' }), o('g-ten', 'Loại nhà', { value: t.ten || '', placeholder: 'Nhà trong hẻm' }), o('g-dt', 'Diện tích m²', { inputMode: 'decimal', value: t.dt ? so(t.dt) : '', placeholder: '52', autocomplete: 'off' })),
    o('g-td', 'Vị trí: để trống thì chạm trên bản đồ sau', { value: t.ll ? td(t.ll) : '', placeholder: 'Toạ độ hoặc link Google Maps', autocomplete: 'off' }),
    h('div', { className: 'nuts' }, nut('Chạm trên bản đồ', e => { e.preventDefault(); const lai = giuO(); $('to').hidden = true; cham('Chạm vào chỗ căn nhà trên bản đồ.', p => { lai(); $('g-td').value = td(p); }, lai); }),
      THU || !navigator.geolocation ? null : nut('Chỗ tôi đang đứng', e => { e.preventDefault(); const b = e.target; b.textContent = 'Đang định vị'; navigator.geolocation.getCurrentPosition(p => { b.textContent = 'Chỗ tôi đang đứng'; if ($('g-td')) $('g-td').value = td([p.coords.latitude, p.coords.longitude]); }, () => { b.textContent = 'Chưa định vị được'; }, { enableHighAccuracy: true, timeout: 12000 }); })),
    h('label', { className: 'o' }, 'Ghi chú', h('textarea', { id: 'g-gc', rows: 2, value: t.gc || '' })),
    h('p', { id: 'g-loi', className: 'ban', role: 'alert' }), h('button', { className: 'b c', style: 'width:100%', textContent: t.id ? 'Lưu thay đổi' : 'Ghim căn này' }));
  mo('form', t.id ? 'Sửa căn đã ghim' : 'Ghim căn nhà', f); $('g-l').value = l;
}

/* ---------- Chọn một điểm, đặt vị trí ---------- */
let chonDiem = null;
function cham(t, xong, thoi) { chonDiem = xong; bao(t, 'Thôi', () => { chonDiem = null; thoi?.(); }, true); }
map.on('click', e => { if (!chonDiem) return; const f = chonDiem; chonDiem = null; $('bao').hidden = true; f(e.latlng); });
function datVT(ll, xem = true) { st.vt = [ll[0], ll[1]]; luu(); vong.setLatLng(st.vt); toi.setLatLng(st.vt); if (xem) vua(); loc(); }
const vua = () => map.fitBounds(L.latLng(st.vt).toBounds(st.bk * 2000), { paddingTopLeft: rong.matches ? [400, 10] : [6, 118], paddingBottomRight: rong.matches ? [70, 10] : [6, 74], maxZoom: 16 });
function viTri() {
  if (!THU && navigator.geolocation) { bao('Đang tìm vị trí của anh.', '', null, true); return navigator.geolocation.getCurrentPosition(p => { $('bao').hidden = true; datVT([p.coords.latitude, p.coords.longitude]); }, () => { $('bao').hidden = true; bangVT('Máy chưa cho định vị. Anh đặt tay bằng một trong hai cách dưới đây.'); }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }); }
  bangVT(THU ? 'Trang xem thử này không được dùng định vị của máy. Anh đặt tay bằng một trong hai cách dưới đây.' : 'Đặt vị trí bằng một trong hai cách dưới đây.');
}
function bangVT(t) {
  const f = h('form', { onsubmit: e => { e.preventDefault(); const q = ToaDo.doc($('v-td').value, +$('v-kt').value); if (!q) return $('v-loi').textContent = 'Chưa đọc được toạ độ này.'; dong(); datVT(q.ll); if (q.vn) bao('Đã đổi từ VN-2000 sang toạ độ bản đồ.'); } },
    h('label', { className: 'o' }, 'Toạ độ, link Google Maps, hoặc X, Y VN-2000 trên sổ', h('input', { id: 'v-td', placeholder: '10.7905, 106.6870', autocomplete: 'off' })), h('label', { className: 'o' }, 'Kinh tuyến trục, chỉ dùng cho VN-2000', h('select', { id: 'v-kt' }, h('option', { value: '105.75', textContent: '105°45′, TP.HCM và Bình Dương cũ' }), h('option', { value: '107.75', textContent: '107°45′, Bà Rịa - Vũng Tàu cũ' }))), h('p', { id: 'v-loi', className: 'ban', role: 'alert' }), h('button', { className: 'b c', style: 'width:100%', textContent: 'Đặt vị trí này' }));
  mo('vt', 'Đặt vị trí', h('p', { textContent: t }), h('div', { className: 'nuts' }, nut('Chạm trên bản đồ', () => { $('to').hidden = true; cham('Chạm vào chỗ anh muốn xem quanh đó.', p => datVT([p.lat, p.lng])); }), nut('Về giữa thành phố', () => { dong(); datVT([10.7905, 106.6862]); })), f);
}

/* ---------- Lớp quy hoạch ---------- */
const TR = map.options.crs; // ảnh được đặt bằng phép dời, xoay, phóng trên mặt phẳng bản đồ (giữ góc)
const AnhQH = L.Layer.extend({
  initialize(url, T) { this.u = url; this.T = T; },
  onAdd(m) { this.i = h('img', { className: 'anhqh leaflet-zoom-animated', src: this.u, alt: 'Ảnh quy hoạch' }); m.getPane('qh').append(this.i); this.dat(); },
  onRemove() { this.i.remove(); }, getEvents() { return { zoom: this.dat, viewreset: this.dat, zoomanim: e => this.ap(e.zoom, this._map._getNewPixelOrigin(e.center, e.zoom)) }; },
  dat() { this._map && this.ap(this._map.getZoom(), this._map.getPixelOrigin()); },
  ap(z, g) { const k = 2 ** z, [a, b, x, y] = this.T; this.i.style.transform = `matrix(${a * k},${b * k},${-b * k},${a * k},${x * k - g.x},${y * k - g.y})`; },
  anh(ll) { const p = TR.latLngToPoint(ll, 0), [a, b, x, y] = this.T, u = p.x - x, v = p.y - y, n = a * a + b * b; return [(a * u + b * v) / n, (a * v - b * u) / n]; }
});
// P: các cặp [điểm trên ảnh, điểm trên bản đồ]. Từ 3 cặp trở lên thì lấy vị trí lệch ít nhất, và cho biết lệch bao nhiêu mét.
const tinhKhop = P => {
  const n = P.length, tb = f => P.reduce((c, x) => c + f(x), 0) / n, px = tb(x => x[0][0]), py = tb(x => x[0][1]), qx = tb(x => x[1].x), qy = tb(x => x[1].y); let m = 0, a = 0, b = 0;
  for (const [p, q] of P) { const u = p[0] - px, v = p[1] - py, X = q.x - qx, Y = q.y - qy; m += u * u + v * v; a += u * X + v * Y; b += u * Y - v * X; }
  a /= m; b /= m; return [a, b, qx - a * px + b * py, qy - b * px - a * py];
};
const lech = (P, [a, b, x, y]) => Math.sqrt(P.reduce((c, [p, q]) => c + (a * p[0] - b * p[1] + x - q.x) ** 2 + (b * p[0] + a * p[1] + y - q.y) ** 2, 0) / P.length) * 156543.034 * Math.cos(TR.pointToLatLng(L.point(P[0][1]), 0).lat * Math.PI / 180);
const MAUSD = [[/xanh|công viên|cây/i, '#4c9a3f'], [/mặt nước|sông|rạch|kênh|hồ/i, '#5aa9d6'], [/giao thông|đường|bãi xe|bến/i, '#8b9096'], [/công nghiệp|kho|cảng/i, '#8a5fa8'], [/giáo dục|trường/i, '#d8579b'], [/y tế|bệnh viện/i, '#e06a6a'], [/công cộng|dịch vụ|thương mại|hỗn hợp/i, '#d9482b'], [/ở|dân cư/i, '#e9b32a']];
const mauO = p => { const s = Object.entries(p || {}).filter(([k]) => /ch.c.?n.ng|loai|loại|su.?dung|sử dụng|landuse|ten|tên|qh/i.test(k)).map(x => x[1]).join(' '); return (MAUSD.find(([r]) => r.test(s)) || [0, '#6b7178'])[1]; };
const veQH = L.canvas({ pane: 'qh', padding: .3 });
function lopGeo(g) {
  return L.geoJSON(g, { renderer: veQH, coordsToLatLng: c => { if (ToaDo.laVN(c[0], c[1])) { const [a, b] = ToaDo.vn2000(c[0], c[1]); return L.latLng(a, b); } return L.latLng(c[1], c[0]); }, style: f => ({ color: '#17191b', weight: 1, fillColor: mauO(f.properties), fillOpacity: .75 }), pointToLayer: (f, ll) => L.circleMarker(ll, { radius: 5 }),
    onEachFeature: (f, l) => { l.on('click', e => { if (chonDiem) return; L.DomEvent.stop(e); const p = Object.entries(f.properties || {}).filter(([, v]) => v !== null && v !== '' && typeof v !== 'object').slice(0, 14); mo('o', 'Ô quy hoạch', p.map(([k, v]) => h('div', { className: 'lop' }, h('span', {}, h('small', { textContent: k }), String(v)))), h('p', { textContent: 'Chỉ để tham khảo. Cần căn cứ chính thức thì xin văn bản ở Sở Quy hoạch - Kiến trúc.' })); }); } });
}
const idb = f => new Promise((ok, sai) => { const r = indexedDB.open('bdnd', 1); r.onupgradeneeded = () => r.result.createObjectStore('lop', { keyPath: 'id' }); r.onerror = () => sai(r.error); r.onsuccess = () => { const t = r.result.transaction('lop', 'readwrite'), q = f(t.objectStore('lop')); t.oncomplete = () => { ok(q.result); r.result.close(); }; t.onerror = t.onabort = () => sai(t.error); }; });
const giu = async x => { try { await idb(s => s.put({ id: x.id, ten: x.ten, k: x.k, d: x.d, T: x.o?.T, P: x.P, bat: x.bat })); } catch { bao('Lớp này chỉ giữ tới khi anh đóng trang, vì máy không cho lưu.'); } };
let lops = [];
const dung = x => { x.o = x.k === 'anh' ? new AnhQH(URL.createObjectURL(x.d), x.T) : lopGeo(x.d); if (x.bat) x.o.addTo(map); return x; };
const datMo = () => { map.getPane('qh').style.opacity = st.mo; };
datMo();
idb(s => s.getAll()).then(a => { for (const x of a || []) try { lops.push(dung(x)); } catch { } if (dang === 'lop') bangLop(); }).catch(() => { });
// Lớp quy hoạch có sẵn: bản vẽ nhà nước đã công bố, đã khớp toạ độ và cắt thành ô nhỏ, bật lớp nào mới tải lớp đó
const SO = 'Sở Quy hoạch - Kiến trúc TP.HCM', TT = { so: 'Quyết định 7308/QĐ-UBND, ngày 31/10/2026', do: 'Quy hoạch tổng thể TP.HCM thời kỳ 2025 đến 2050, tầm nhìn 100 năm', dv: SO, link: 'https://qhkt.hochiminhcity.gov.vn/quy-hoach-tong-the-tphcm-thoi-ky-2025-2050-tam-nhin-100-nam/26-ban-ve-gioi-thieu-tai-hoi-nghi-cong-bo-quy-hoach-tong-the-tphcm-giai-doan-2025-2050-tam-nhin-100-nam-3784.html', lech: 'khoảng 50 đến 100 m', luu: 'Bản vẽ tỉ lệ toàn thành phố, chỉ để xem hướng phát triển, không dùng để xét một thửa. Sở ghi hồ sơ đang tiếp tục rà soát để đóng dấu xác nhận.', z: [8, 12], b: [[10.30, 106.25], [11.33, 107.62]] };
const QH = [
  { id: 'phan-khu-trung-tam', ten: 'Phân khu 1/2000 trung tâm 930 ha', phu: 'Từng ô phố, khu Quận 1, 3, 4 cũ', so: 'Quyết định 6708/QĐ-UBND, ngày 29/12/2012', do: 'Quy hoạch phân khu 1/2000 khu trung tâm hiện hữu TP.HCM, bản đồ tổng mặt bằng sử dụng đất, tờ 1 đến 4', dv: 'UBND phường Bến Thành', link: 'https://phuongbenthanh.gov.vn/ban-do-quy-hoach-tong-mat-bang-su-dung-dat-do-an-quy-hoach-chi-tiet-xay-dung-do-thi-ty-le-1-2000-quy-hoach-phan-khu-khu-trung-tam-hien-huu-thanh-pho-ho-chi-minh-930ha/', lech: 'khoảng 2 đến 5 m', luu: 'Duyệt từ năm 2012 nên có thể đã được điều chỉnh từng ô. Khu bờ Tây sông Sài Gòn và Tân Cảng chưa đưa vào. Chỉ tiêu trong vòng tròn mỗi ô thì mở bản vẽ gốc để đọc.', z: [12, 17], b: [[10.7607, 106.6818], [10.7940, 106.7100]] },
  { id: 'su-dung-dat', ten: 'Định hướng sử dụng đất', phu: 'Toàn thành phố, duyệt 31/10/2026', ...TT },
  { id: 'duong-bo', ten: 'Đường bộ, cao tốc, vành đai', phu: 'Toàn thành phố, duyệt 31/10/2026', ...TT },
  { id: 'duong-sat', ten: 'Metro, đường sắt, đường thuỷ', phu: 'Toàn thành phố, duyệt 31/10/2026', ...TT }];
st.qh = st.qh || {}; if (st.mo === .6) st.mo = .75;
function batQH(x, bat) {
  st.qh[x.id] = bat ? 1 : 0; luu(); if (!bat) return x.o?.remove();
  x.o = x.o || L.tileLayer(`quy-hoach/${x.id}/{z}/{x}/{y}.webp`, { pane: 'qh', zIndex: ['su-dung-dat', 'phan-khu-trung-tam', 'duong-bo', 'duong-sat'].indexOf(x.id) + 1, bounds: x.b, minNativeZoom: x.z[0], maxNativeZoom: x.z[1], minZoom: x.z[0], maxZoom: 19, attribution: 'Quy hoạch: ' + x.dv, errorTileUrl: 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==' }); x.o.addTo(map);
}
const thayQH = x => map.getZoom() >= x.z[0] && map.getBounds().intersects(x.b);
const toiQH = x => map.fitBounds(x.z[1] > 13 ? x.b : L.latLng(st.vt).toBounds(16000));
if (!THU) QH.forEach(x => st.qh[x.id] && batQH(x, true));
function bangQH(x) {
  mo('qh', x.ten, h('p', { textContent: x.do + '.' }), [['Quyết định duyệt', x.so], ['Nơi công bố', x.dv], ['Lệch so với bản đồ nền', x.lech]].map(([k, v]) => h('div', { className: 'lop' }, h('span', {}, h('small', { textContent: k }), v))), h('p', { textContent: x.luu + ' Lớp này chỉ để tham khảo. Cần căn cứ thì xin văn bản ở Sở Quy hoạch - Kiến trúc.' }),
    h('div', { className: 'nuts' }, nut('Xem trên bản đồ', () => { batQH(x, true); if (rong.matches) bangLop(); else dong(); if (!thayQH(x)) toiQH(x); }, 'c'), lk('Mở bản vẽ gốc', x.link)), h('h3', { textContent: 'Chú giải' }), h('img', { src: `quy-hoach/cg-${x.id}.webp`, alt: 'Bảng ký hiệu trên bản vẽ gốc', style: 'width:100%;background:#fff;border-radius:12px;padding:8px' }));
}
function bangLop() {
  const dongL = x => h('div', { className: 'lop' }, h('input', { type: 'checkbox', checked: x.bat, id: 'l-' + x.id, onchange: e => { x.bat = e.target.checked; x.bat ? x.o.addTo(map) : x.o.remove(); giu(x); } }), h('label', { htmlFor: 'l-' + x.id, style: 'flex:1' }, h('span', { textContent: x.ten }), h('small', { textContent: x.k === 'anh' ? 'Ảnh anh đưa vào, lưu trên máy này' : 'File dữ liệu anh đưa vào, lưu trên máy này' })),
    x.k === 'anh' ? nut2('Khớp lại', () => khop(x)) : null, nut2('Gỡ', () => { x.o.remove(); lops = lops.filter(y => y !== x); idb(s => s.delete(x.id)).catch(() => { }); bangLop(); bao('Đã gỡ lớp ' + x.ten + '.', 'Hoàn tác', () => { lops.push(x); if (x.bat) x.o.addTo(map); giu(x); if (dang === 'lop') bangLop(); }); }));
  const nut2 = (t, f) => h('button', { textContent: t, onclick: f });
  const dongQ = x => h('div', { className: 'lop' }, h('input', { type: 'checkbox', checked: !!st.qh[x.id], id: 'q-' + x.id, onchange: e => { batQH(x, e.target.checked); if (e.target.checked && !thayQH(x)) toiQH(x); } }), h('label', { htmlFor: 'q-' + x.id, style: 'flex:1' }, h('span', { textContent: x.ten }), h('small', { textContent: x.phu })), nut2('Chú giải', () => bangQH(x)));
  mo('lop', 'Lớp quy hoạch', THU ? null : QH.map(dongQ), lops.length ? [h('h3', { textContent: 'Lớp anh đưa vào' }), lops.map(dongL)] : null, h('label', { className: 'o', htmlFor: 'mo' }, 'Độ đậm của lớp'), h('input', { type: 'range', id: 'mo', min: 0, max: 1, step: .05, value: st.mo, oninput: e => { st.mo = +e.target.value; datMo(); luu(); } }),
    THU ? null : h('h3', { textContent: 'Nền bản đồ' }), THU ? null : h('div', { className: 'nuts' }, [['osm', 'Đầy đủ, nhẹ'], ['vector', 'Nét khi phóng to']].map(([v, t]) => { const b = nut(t, () => { st.nen = v; luu(); chonNen(v); bangLop(); }, nenDang === v ? 'c' : ''); b.setAttribute('aria-pressed', nenDang === v); return b; })),
    h('h3', { textContent: 'Đưa thêm quy hoạch vào' }), h('div', { className: 'nuts' }, nut('Chồng ảnh bản vẽ', () => $('f-anh').click(), 'c'), nut('Mở file GeoJSON', () => $('f-geo').click())), h('p', { textContent: 'Ảnh chụp từ PDF hay từ cổng quy hoạch đều được. Anh chạm 2 điểm trên ảnh và 2 điểm đó ngoài bản đồ, ảnh tự xoay và khớp. File GeoJSON dùng toạ độ VN-2000 105°45′ cũng được.' }),
    h('h3', { textContent: 'Trang chính thức' }), h('div', { className: 'nuts' }, lk('Cổng quy hoạch TP.HCM', 'https://gisxaydung.tphcm.gov.vn'), lk('Dữ liệu mở TP.HCM', 'https://opendata.hochiminhcity.gov.vn/')), h('p', { textContent: 'Thông tin trên cổng chỉ để tham khảo. Cần căn cứ thì xin văn bản ở Sở Quy hoạch - Kiến trúc.' }));
}
async function nhoLai(f) { const u = URL.createObjectURL(f), i = await new Promise((ok, sai) => { const x = new Image(); x.onload = () => ok(x); x.onerror = () => sai(); x.src = u; }), k = Math.min(1, 3000 / Math.max(i.naturalWidth, i.naturalHeight)), c = h('canvas', { width: Math.round(i.naturalWidth * k), height: Math.round(i.naturalHeight * k) }); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); URL.revokeObjectURL(u); const d = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .85)); return [d, c.width, c.height]; }
$('f-anh').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const [d, w, hh] = await nhoLai(f), s = map.getSize(), z = 2 ** map.getZoom(), k = Math.min(s.x * .9 / w, s.y * .6 / hh) / z, c = TR.latLngToPoint(map.getCenter(), 0), x = dung({ id: 'q' + Date.now().toString(36), ten: f.name.replace(/\.\w+$/, '').slice(0, 60) || 'Ảnh quy hoạch', k: 'anh', d, T: [k, 0, c.x - w * k / 2, c.y - hh * k / 2], bat: true }); lops.push(x); giu(x); khop(x); } catch { bao('Không mở được ảnh này. Anh thử lưu lại thành JPG hoặc PNG.'); }
};
$('f-geo').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try { const d = JSON.parse(await f.text()), x = dung({ id: 'q' + Date.now().toString(36), ten: f.name.replace(/\.\w+$/, '').slice(0, 60), k: 'geo', d, bat: true }), b = x.o.getBounds(); if (!b.isValid()) throw 0; lops.push(x); giu(x); bangLop(); map.fitBounds(b); } catch { bao('File này không phải GeoJSON, hoặc không có hình vẽ.'); }
};
async function khop(x, them = false) {
  if (!x.bat) { x.bat = true; x.o.addTo(map); } dang = ''; $('to').hidden = true; nhan.remove();
  const cu = x.o.T, pane = map.getPane('qh'), hoi = (t, anh) => new Promise((ok, sai) => { pane.style.opacity = anh ? 1 : 0; cham(t, ok, sai); });
  const cap = async (a, b) => { const p = x.o.anh(await hoi(a, 1)), q = TR.latLngToPoint(await hoi(b, 0), 0); return [p, { x: q.x, y: q.y }]; };
  try {
    const P = them ? [...x.P, await cap('Chạm thêm một điểm trên ảnh, xa các điểm trước.', 'Chạm đúng điểm đó trên bản đồ.')] : [await cap('1/4. Chạm một điểm dễ nhận trên ảnh, như ngã tư.', '2/4. Chạm đúng điểm đó trên bản đồ.'), await cap('3/4. Chạm điểm thứ hai trên ảnh, càng xa điểm đầu càng khớp.', '4/4. Chạm đúng điểm đó trên bản đồ.')];
    if (!them && (Math.hypot(P[1][0][0] - P[0][0][0], P[1][0][1] - P[0][0][1]) < 10 || Math.hypot(P[1][1].x - P[0][1].x, P[1][1].y - P[0][1].y) < 1e-7)) throw 'gan';
    x.P = P; x.o.T = tinhKhop(P); x.o.dat(); giu(x); const m = Math.round(lech(P, x.o.T));
    bao(P.length < 3 ? 'Đã khớp 2 điểm. Thêm điểm thứ ba thì trang báo được ảnh lệch mấy mét.' : 'Đã khớp ' + P.length + ' điểm, lệch trung bình ' + m + ' m.' + (m > 30 ? ' Lệch nhiều, có thể một điểm chạm nhầm. Vào nút Lớp bấm Khớp lại.' : ''), 'Thêm điểm', () => khop(x, true), true);
    setTimeout(() => { if (/^Đã khớp/.test($('bao-t').textContent)) $('bao').hidden = true; }, 15000);
  } catch (l) { x.o.T = cu; x.o.dat(); if (l === 'gan') bao('Hai điểm gần nhau quá, anh thử lại với hai điểm xa hơn.', 'Khớp lại', () => khop(x)); else if (l) console.error(l); }
  datMo(); nhan.addTo(map);
}

/* ---------- Nút ---------- */
function nuts() {
  document.querySelectorAll('#loai button').forEach(b => b.setAttribute('aria-pressed', b.dataset.l === st.l)); $('bk').value = st.bk;
  $('muc').replaceChildren(...MUC[st.l].map((m, i) => h('option', { value: i, textContent: m[0] }))); if (st.muc >= MUC[st.l].length) st.muc = 0; $('muc').value = st.muc;
}
$('loai').onclick = e => { const l = e.target.dataset.l; if (!l) return; st.l = l; st.muc = 0; nuts(); luu(); loc(); };
$('bk').onchange = e => { st.bk = +e.target.value; luu(); vong.setRadius(st.bk * 1000); vua(); loc(); };
$('muc').onchange = e => { st.muc = +e.target.value; luu(); loc(); };
$('n-them').onclick = () => form(); $('n-lop').onclick = bangLop; $('n-vt').onclick = viTri; $('duoi').onclick = danhSach;
nuts(); vua(); loc(); if (rong.matches) danhSach();
if (!THU) {
  // Đã cho phép định vị từ trước thì mở trang là về đúng chỗ đang đứng
  navigator.permissions?.query({ name: 'geolocation' }).then(p => { if (p.state === 'granted') viTri(); }).catch(() => { });
  navigator.serviceWorker?.register('sw.js').catch(() => { });
}
}
