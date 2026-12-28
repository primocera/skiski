// The old hunting path and the rabbit meadow, right of the narrow place between the lake and the ruins (28 Dec). Plain data; map.js lays it out after everything old, so nothing of that moves.
export const OLD_W = 72; // how wide the valley was
export const WAYS = [[[17.5, -17.5], [21, -22.5], [24.5, -28], [28, -35], [31, -39]], [[18, -66], [23.5, -63.5], [28, -58], [31, -52]]]; // from the lake bank, and out again by the first ruins. Overgrown: only patches of the path are left
export const MEADOW = { x: 35, z: -46, rx: 15.5, rz: 12.5 };
export const PERKIN = { x: 31.4, z: -41.2 }, PEN = { x: 34.6, z: -41.6, r: 1.3 }; // he and the great basket
export const HOMES = [[41, -45], [46, -50], [36.5, -53], [27, -49.5], [43.5, -38.5]]; // where the five rabbits eat
export const TRAPS = [[19.4, -23.6, .5], [27.3, -31, -.4], [24.4, -60.4, 1.1]]; // empty, all of them
export const MFIRES = [{ x: 29.4, z: -42.6, y: 1.75, size: .55, r: 8.5, k: 1.1, kind: 'post2' }];
export const PICKS = [['herb', 38, -57], ['berry', 49, -45], ['mushroom', 23.5, -46], ['herb', 44.5, -44], ['root', 28, -53]];
const OAKS = [[40.5, -55.6, .95], [47.6, -44.4, .85], [24.6, -45.8, .9]];
// t: the tools of map.js. shape() is above 0 on the new ground
export const shape = (x, z, t) => { if (x < 13 || z > -14 || z < -72) return -99; const n = t.fbm(x * .13 + 3, z * .16) - .5, m = (1 - Math.hypot((x - MEADOW.x) / MEADOW.rx, (z - MEADOW.z) / MEADOW.rz)) * MEADOW.rz + n * 4; return Math.max(m, 3.1 - wayD(x, z, t) + n * 1.6); };
export const wayD = (x, z, t) => Math.min(t.polyD(x, z, WAYS[0]), t.polyD(x, z, WAYS[1]));
export function plant({ trees, bushes, rocks, mulberry, edge0, edgeD, waterD, cut, extra }) { // cut(x, z) = shape; extra: new stones, built by themselves
  trees.forEach((t, i) => { t.alt = i & 1; }); // keeps every old oak the oak it was
  const old = (l, m) => { for (let i = l.length; i--;) if (cut(l[i].x, l[i].z) > m) l.splice(i, 1); }; old(trees, -1.3); old(bushes, -.2); old(rocks, -.2);
  const q = mulberry(1228), far = (l, x, z, m) => l.every(t => Math.hypot(t.x - x, t.z - z) >= m), clear = (x, z, m) => [PERKIN, PEN, ...MFIRES, ...HOMES.map(([x, z]) => ({ x, z })), ...TRAPS.map(([x, z]) => ({ x, z }))].every(o => Math.hypot(o.x - x, o.z - z) > m);
  for (const [x, z, s] of OAKS) trees.push({ x, z, s, kind: 'oak', ry: q() * 6.283, tone: q(), alt: 0 });
  for (let i = 0; i < 3200; i++) { const x = 9 + q() * 49, z = -14 - q() * 66, e = edgeD(x, z), s = .8 + q() * .45, k = q(), ry = q() * 6.283, tone = q(); if (e < -1.7 && e > -10 && waterD(x, z) > 1.2 && far(trees, x, z, 3.5)) trees.push({ x, z, s, kind: k < .22 ? 'pine' : 'oak', ry, tone, alt: i & 1 }); }
  for (let i = 0; i < 900; i++) { const x = 13 + q() * 41, z = -18 - q() * 50, e = cut(x, z), s = .7 + q() * .5, k = q(), ry = q() * 6.3, tone = q(); if (e > .3 && edge0(x, z) < 0 && (e < 2.2 || k < .07) && clear(x, z, 3) && WAYS.every(w => w.every(p => Math.hypot(p[0] - x, p[1] - z) > 2.3)) && far(trees, x, z, 2.2) && far(bushes, x, z, 2.4)) bushes.push({ x, z, s, ry, tone }); }
  for (let i = 0; i < 260; i++) { const x = 13 + q() * 41, z = -18 - q() * 50, e = cut(x, z), s = .45 + q() * .5, ry = q() * 6.3; if (e > -.4 && edge0(x, z) < 0 && e < 1.6 && clear(x, z, 3) && WAYS.every(w => w.every(p => Math.hypot(p[0] - x, p[1] - z) > 2.4)) && far(trees, x, z, 1.8) && far(bushes, x, z, 1.8) && far(extra, x, z, 4)) extra.push({ x, z, s, ry }); }
}
