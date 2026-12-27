// Đổi toạ độ VN-2000 (múi 3°, k = 0,9999) sang WGS84. Tham số theo Quyết định 05/2007/QĐ-BTNMT.
const ToaDo = (() => {
  const a = 6378137, f = 1 / 298.257223563, e2 = f * (2 - f), R = Math.PI / 180;
  const S = 0.252906278e-6, D = [-191.90441429, -39.30318279, -111.45032835], W = [-0.00928836, 0.01975479, -0.00427372].map(s => -s / 3600 * R);
  function nguoc(E, N, kt) { // lưới -> kinh vĩ VN-2000
    const ep = e2 / (1 - e2), n = f / (2 - f), k0 = 0.9999, M = N / k0;
    const mu = M / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256));
    const p = mu + (3 * n / 2 - 27 * n ** 3 / 32) * Math.sin(2 * mu) + (21 * n ** 2 / 16 - 55 * n ** 4 / 32) * Math.sin(4 * mu) + 151 * n ** 3 / 96 * Math.sin(6 * mu) + 1097 * n ** 4 / 512 * Math.sin(8 * mu);
    const s = Math.sin(p), c = Math.cos(p), t = Math.tan(p), C = ep * c * c, T = t * t, N1 = a / Math.sqrt(1 - e2 * s * s), R1 = a * (1 - e2) / (1 - e2 * s * s) ** 1.5, d = (E - 500000) / (N1 * k0);
    const la = p - N1 * t / R1 * (d * d / 2 - (5 + 3 * T + 10 * C - 4 * C * C - 9 * ep) * d ** 4 / 24 + (61 + 90 * T + 298 * C + 45 * T * T - 252 * ep - 3 * C * C) * d ** 6 / 720);
    const lo = kt * R + (d - (1 + 2 * T + C) * d ** 3 / 6 + (5 - 2 * C + 28 * T - 3 * C * C + 8 * ep + 24 * T * T) * d ** 5 / 120) / c;
    return [la, lo];
  }
  function vn2000(E, N, kt = 105.75) {
    const [la, lo] = nguoc(E, N, kt), n = a / Math.sqrt(1 - e2 * Math.sin(la) ** 2);
    const X = n * Math.cos(la) * Math.cos(lo), Y = n * Math.cos(la) * Math.sin(lo), Z = n * (1 - e2) * Math.sin(la), [wx, wy, wz] = W, k = 1 + S;
    const x = D[0] + k * (X - wz * Y + wy * Z), y = D[1] + k * (wz * X + Y - wx * Z), z = D[2] + k * (-wy * X + wx * Y + Z);
    const r = Math.hypot(x, y); let q = Math.atan2(z, r * (1 - e2));
    for (let i = 0; i < 5; i++) q = Math.atan2(z + e2 * a / Math.sqrt(1 - e2 * Math.sin(q) ** 2) * Math.sin(q), r);
    return [q / R, Math.atan2(y, x) / R];
  }
  const laVN = (x, y) => (x > 1e5 && x < 9e5 && y > 9e5 && y < 2.7e6);
  // Nhận: "10.79, 106.68", link Google Maps đầy đủ, hoặc X/Y VN-2000 trên sổ
  // Chỉ nhận toạ độ viết rõ (ít nhất 4 số lẻ), để số nhà hay diện tích trong link tin không bị hiểu nhầm
  function tim(s) {
    s = String(s).replace(/%2C/gi, ','); const la = s.match(/[?&#]lat(?:itude)?=(-?\d{1,2}\.\d+)/i), lo = s.match(/[?&#](?:lng|lon|long|longitude)=(-?\d{2,3}\.\d+)/i);
    const m = s.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || (la && lo ? [0, la[1], lo[1]] : 0) || s.match(/(?:^|[^\d.])(\d{1,2}\.\d{4,}),\s*(\d{3}\.\d{4,})/); if (!m) return null;
    const u = +m[1], v = +m[2]; return u > 6 && u < 25 && v > 100 && v < 118 ? [u, v] : null;
  }
  function doc(s, kt) {
    s = String(s).trim(); const t = tim(s); if (t) return { ll: t };
    let m = s.match(/[@=](-?\d{1,2}\.\d+),\s*(-?\d{2,3}\.\d+)/); if (!m && /^https?:/i.test(s)) return null;
    if (!m) { const n = (s.replace(/(\d{6,7}),(\d{1,3})(?!\d)/g, '$1.$2').match(/-?\d+(?:\.\d+)?/g) || []); if (n.length < 2) return null; m = [0, n[0], n[1]]; }
    let u = +m[1], v = +m[2];
    if (laVN(v, u)) return { ll: vn2000(v, u, kt), vn: true };
    if (laVN(u, v)) return { ll: vn2000(u, v, kt), vn: true };
    if (u > 100 && u < 112 && v > 6 && v < 25) [u, v] = [v, u];
    return u > 6 && u < 25 && v > 100 && v < 118 ? { ll: [u, v] } : null;
  }
  return { vn2000, laVN, doc, tim };
})();
if (typeof module !== 'undefined') module.exports = ToaDo;
