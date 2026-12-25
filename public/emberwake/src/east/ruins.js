// The night places in detail: the walled yard with its tall door, the open tower over the ravine.
import { L } from './tex.js';
import { YARD, TOWER, mulberry } from './map.js';
const OLD = '#6d4a30', DARKW = '#4a3122', STONE = '#a08c72', PALE = '#b8a68c', HOLE = '#0b0a10', IVY = '#4c6a2c';
export function dressRuins(K, map) {
  const r = mulberry(303), y = (x, z) => map.ground(x, z), Y = YARD, [d0, d1] = Y.door, X = Y.x0;
  const rubble = (cx, cz, n, sx, sz, big = 1, hill = 0.75) => { for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()), x = cx + Math.cos(a) * q * sx, z = cz + Math.sin(a) * q * sz, s = (0.24 + r() * 0.5) * big * (1.15 - q * 0.5), h = (1 - q) * hill * big; K(z).at(x, y(x, z) - 0.08 + h * r(), z, r() * 3, r() * 0.9 - 0.4, r() * 0.7 - 0.3).box(0, 0, 0, s * 1.35, s * 0.8, s, r() < 0.3 ? PALE : STONE, L.soft, { shade: 0.35 }).end(); } };
  const beam = (x, z, l, ry, lift = 0.1, tilt = 0) => K(z).at(x, y(x, z) + lift, z, ry, 0, tilt).box(0, 0, 0, l, 0.16, 0.3, r() < 0.5 ? OLD : DARKW, L.bark).end();
  const ivy = (x, y0, z, w, h, side) => { for (let i = 0; i < 26 * w; i++) { const a = (r() - 0.5) * w, u = r() * r(), s = 0.1 + r() * 0.13, H = y0 + h * (1 - u); K(z).at(x + (side[0] ? side[0] * 0.02 : a), H, z + (side[1] ? side[1] * 0.02 : a)).box(0, 0, 0, side[0] ? 0.07 : s, s, side[0] ? s : 0.07, IVY, L.grass, { shade: 0 }).end(); } };

  { // the door: jambs, lintel, tall leaf folded back inside, worn threshold
    const zc = (d0 + d1) / 2, w = d1 - d0, g = y(X, zc) - 0.05, k = K(zc);
    for (const z of [d0 - 0.05, d1 + 0.05]) k.box(X, g, z, 1.4, 5, 0.42, PALE, L.brick);
    k.box(X, g + 5, zc, 1.2, 3, w + 0.3, STONE, L.brick, { fix: 1 }).box(X, g + 4.9, zc, 1.45, 0.34, w + 0.6, PALE, L.soft);
    k.at(X + 0.82, g, d1 + 0.12, -Math.PI / 2 + 0.55); for (let i = 0; i < 5; i++) k.box(0.24 + i * 0.48, 0.04, 0, 0.46, [4.6, 5.2, 5.5, 5.3, 4.2][i], 0.15, i & 1 ? OLD : '#7a5436', L.plank); for (const h of [0.8, 2.6, 4.2]) k.box(1.2, h, -0.11, 2.4, 0.24, 0.08, DARKW, L.bark); k.end();
    k.box(X, g, d1 + 0.02, 1.45, 0.84, 0.5, PALE, L.soft).box(X, g, d0 - 0.02, 1.45, 0.84, 0.5, PALE, L.soft);
    for (let i = 0; i < 4; i++) k.box(X - 0.68 + i * 0.45, g - 0.02, zc, 0.43, 0.09, w - 0.2, i & 1 ? '#8f7a60' : '#9c876a', L.flag);
    for (let i = 0; i < 9; i++) k.at(X - 0.02 - (0.85 + i * 1.7) * 0.177, 0.56, d1 + 0.85 + i * 1.7, -0.175).box(0, 0, 0, 1.24, 0.06, 1.62, i % 3 ? '#7c6650' : '#6a5340', L.plank).end(); // the walkway one sees when the wall steps aside
  }
  // slab caps on the wall and on the great half columns
  for (const [x, z, h, s] of [[1.3, -56.4, 10.5, 2.1], [0.5, -51.6, 10.5, 2.1]]) { const g = y(x, z); K(z).box(x, g + h, z, s, 0.75, s, '#8f979f', L.rock, { e: 0.05 }).cyl(x, g + h - 0.8, z, 0.6, 0.98, 0.8, PALE, L.soft, 14).box(x, g - 0.1, z, 1.7, 0.7, 1.7, PALE, L.soft); }
  { const zN = Y.z0 + 0.12, k = K(zN); // north side: dark chapels between the columns
    for (const [x, w] of [[13, 2.7], [17.5, 2.6]]) { const g = y(x, zN + 0.4) - 0.05; k.box(x, g, zN, w, 3.6, 0.08, HOLE, L.soft, { shade: 0 }).box(x, g + 3.6, zN + 0.12, w + 0.7, 0.4, 0.45, PALE, L.soft).box(x, g, zN + 0.35, w + 0.5, 0.26, 0.6, PALE, L.soft); for (const s of [-1, 1]) k.box(x + s * (w / 2 + 0.16), g, zN + 0.12, 0.34, 3.6, 0.42, PALE, L.brick); }
    for (const x of [10.7, 15.3, 19.6]) { const g = y(x, -71.7); k.box(x, g + 5.2, -71.7, 1.3, 0.4, 1.3, PALE, L.soft).box(x, g - 0.1, -71.7, 1.3, 0.5, 1.3, PALE, L.soft); } }
  { const urn = (x, z, s) => { const g = y(x, z), k = K(z); k.cyl(x, g, z, 0.14 * s, 0.27 * s, 0.34 * s, '#7d6a5c', L.soft, 9).cyl(x, g + 0.34 * s, z, 0.27 * s, 0.13 * s, 0.4 * s, '#7d6a5c', L.soft, 9).cyl(x, g + 0.74 * s, z, 0.13 * s, 0.18 * s, 0.1 * s, '#94806e', L.soft, 9); }; urn(9.4, -71.3, 1.8); urn(14.4, -70.9, 1.4); urn(21.6, -70.9, 1.6); urn(20.6, -71, 1.2);
    for (const [x, z] of [[2.9, -59.1], [3.4, -71.4], [12.6, -59.8]]) { const g = y(x, z), k = K(z); k.cyl(x, g - 0.02, z, 0.55, 0.55, 0.06, '#3a3034', L.metal, 12); for (let i = -2; i <= 2; i++) k.box(x + i * 0.19, g + 0.03, z, 0.055, 0.035, 0.92 - Math.abs(i) * 0.13, HOLE, L.soft, { shade: 0 }); }
    beam(5.2, -70.9, 2.7, 0.3, 0.1, 0.06); beam(7.4, -70.6, 2.4, -0.35, 0.1); beam(8.6, -69.9, 1.9, 0.1, 0.08); beam(6, -69.7, 1.6, -0.9, 0.1); beam(9.6, -70.6, 1.7, 0.7, 0.1); beam(6.6, -71.6, 2.2, 0.05, 0.5, -0.2); rubble(7, -71, 22, 2.8, 0.9, 0.72, 0.4); rubble(12.6, -70.6, 7, 1.2, 0.5, 0.6, 0.2); rubble(22, -55, 14, 0.9, 2.4, 0.9);
    ivy(X - 0.62, 0.5, -71.4, 1.6, 5, [-1, 0]); ivy(7.6, 1, -72.32, 1.6, 4.6, [0, 1]); ivy(12, 4, -72.32, 1.6, 2.6, [0, 1]); 
    for (let i = 0; i < 17; i++) { const z = -63 + i * 0.75, g = y(2.5, z); for (let q = 0; q < 5; q++) K(z).at(2.3 - (z + 66.2) * 0.177 + r() * 0.45, g, z + r() * 0.7, r() * 3).box(0, 0, 0, 0.05, 0.25 + r() * 0.3, 0.05, IVY, L.grass, { shade: 0.5 }).box(0, 0.34 + r() * 0.2, 0, 0.13, 0.1, 0.13, r() < 0.55 ? '#efe9d6' : IVY, L.soft, { shade: 0 }).end(); } }
  { // tower: a broken shell, tall and black inside, its western edge torn down in steps
    const T = TOWER, g = y(T.x, T.z) - 0.4, n = 40; for (let i = 0; i <= n; i++) { const a = -2.32 + i / n * 4.64, px = T.x - Math.sin(a) * T.r, pz = T.z - Math.cos(a) * T.r, west = a > 0 ? Math.max(0, (a - 1.55) / 0.77) : 0, east = a < 0 ? Math.max(0, (-a - 1.9) / 0.42) : 0;
      let h = 11.5 - west * 3 + Math.sin(i * 2.7) * 0.5; if (i === n) h = 2.9; else if (i === n - 1) h = 5.6; else if (i === n - 2) h = 8.4; if (east > 0.6) h = 9.4;
      if (i > n - 4) { const k = K(pz); let q = 0; while (q < h) { const u = 0.55 + r() * 0.4, b = 0.62 + r() * 0.34; k.at(px + (r() - 0.5) * 0.24, g + q, pz + (r() - 0.5) * 0.24, a + (r() - 0.5) * 0.25).box(0, 0, 0, b, u - 0.03, 0.72 + r() * 0.3, ['#a88c70', '#8f7a66', '#b99c7c', '#85776c'][r() * 4 | 0], L.soft, { shade: 0.3 }).end(); q += u; } continue; }
      const k = K(pz), cell = T.r * 4.64 / n + 0.06; k.at(px, g, pz, a); const cut = Math.round(h * 3) / 3; k.box(0, 0, 0.16, cell, cut, 0.34, STONE, L.brick, { fix: 1 }).box(0, 0, -0.2, cell, cut, 0.42, STONE, L.brick, { fix: 1 }); if (i % 6 === 3 && west < 0.8) k.box(0, 0, 0.42, 0.34, Math.min(cut, 10), 0.24, '#7d6c5b', L.soft); k.end(); }
    { const a = 2.32, k = K(-126); k.at(T.x - Math.sin(a) * T.r - 0.25, g, T.z - Math.cos(a) * T.r + 0.35, 0.12).box(0, 0, 0, 1.5, 1.7, 1.1, PALE, L.brick).box(0.1, 1.7, -0.1, 1.2, 1, 0.9, STONE, L.brick).box(0.75, 0, 0.35, 1.2, 0.9, 0.9, PALE, L.soft).end(); }
    const k = K(-129), z1 = -129.72, gy = g + 0.3; k.box(8.2, gy, z1, 5.1, 3.3, 0.07, HOLE, L.soft, { shade: 0 }); for (const x of [5.9, 7.7, 9.4, 10.6]) k.rod([x, gy, z1 + 0.08], [x, gy + 3.3, z1 + 0.08], 0.09, DARKW, L.bark);
    k.rod([6.55, g, -126.1], [6.5, 8.6, -127.6], 0.085, DARKW, L.bark).rod([9.3, g, -127.2], [9.2, 5.2, -128.4], 0.045, DARKW, L.bark).rod([5.4, 7.4, -128.2], [6.6, 7.1, -127.5], 0.09, DARKW, L.bark); for (let h = 0.5; h < 3.6; h += 0.36) k.box(6.52, h, -126.2 - h * 0.17, 0.46, 0.06, 0.07, OLD, L.bark);
    rubble(5.7, -125.6, 34, 1.9, 0.6, 1, 0.45); rubble(8.4, -125.5, 30, 2, 0.7, 1.15, 0.5); rubble(11.5, -126, 46, 1.4, 1.3, 1.35, 1); rubble(7.2, -128.4, 8, 1.6, 0.8, 0.6, 0.2); ivy(T.x - 3.0, 4, -126.7, 0.6, 3.6, [0, 1]);
  }
}
