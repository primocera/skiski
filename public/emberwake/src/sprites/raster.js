// Small software rasteriser: 3D shapes in, shaded pixel art with palette ramps, outlines and normals out.
export const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
};
// A frame is an origin plus a 3x3 basis given as columns.
export const frame = (o, yaw = 0, pitch = 0, roll = 0) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  // yaw about y, then lean forward about x, then roll about z
  const X = [cy * cr + sy * sp * sr, cp * sr, -sy * cr + cy * sp * sr], Y = [-cy * sr + sy * sp * cr, cp * cr, sy * sr + cy * sp * cr], Z = [sy * cp, -sp, cy * cp];
  return { o, X, Y, Z };
};
export const at = (f, x, y, z) => [f.o[0] + f.X[0] * x + f.Y[0] * y + f.Z[0] * z, f.o[1] + f.X[1] * x + f.Y[1] * y + f.Z[1] * z, f.o[2] + f.X[2] * x + f.Y[2] * y + f.Z[2] * z];
export const dirOf = (f, x, y, z) => [f.X[0] * x + f.Y[0] * y + f.Z[0] * z, f.X[1] * x + f.Y[1] * y + f.Z[1] * z, f.X[2] * x + f.Y[2] * y + f.Z[2] * z];
export const sub = (f, p, yaw = 0, pitch = 0, roll = 0) => { const g = frame([0, 0, 0], yaw, pitch, roll); return { o: at(f, ...p), X: dirOf(f, ...g.X), Y: dirOf(f, ...g.Y), Z: dirOf(f, ...g.Z) }; };
export const ident = o => ({ o, X: [1, 0, 0], Y: [0, 1, 0], Z: [0, 0, 1] });
// frame whose Y axis runs from a to b
export const along = (a, b, hint = [0, 0, 1]) => { const Y = V.norm(V.sub(b, a)); let X = V.cross(Y, hint); if (V.len(X) < 1e-3) X = V.cross(Y, [1, 0, 0]); X = V.norm(X); return { o: a, X, Y, Z: V.cross(X, Y) }; };
export const ik = (a, t, l1, l2, pole) => {
  let d = V.sub(t, a), L = V.len(d) || .001; const m = (l1 + l2) * .995; if (L > m) { t = V.add(a, V.mul(d, m / L)); d = V.sub(t, a); L = m; }
  const u = V.mul(d, 1 / L), k = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)); let p = V.sub(pole, V.mul(u, V.dot(pole, u))); p = V.norm(p);
  return { mid: V.add(V.add(a, V.mul(u, k)), V.mul(p, h)), end: t };
};

export const TONES = 6; // 0 outline, 1 shadow .. 5 highlight
const L = V.norm([-.35, .78, .52]);
export class Raster {
  constructor(w, h) { this.w = w; this.h = h; const n = w * h; this.z = new Float32Array(n); this.m = new Uint8Array(n); this.t = new Uint8Array(n); this.p = new Uint8Array(n); this.nx = new Int8Array(n); this.ny = new Int8Array(n); this.om = new Uint8Array(n); this.soft = []; }
  // cx, cy: where the model origin lands (pixel, y down)
  begin(yaw, pitch, scale, cx, cy) {
    this.z.fill(-1e9); this.m.fill(0); this.s = scale; this.cx = cx; this.cy = cy; this.part = 1; this.edge = null; this.eyes = null; this.c = Math.cos(yaw); this.sn = Math.sin(yaw); this.cp = Math.cos(pitch); this.sp = Math.sin(pitch);
    this.x0 = this.w; this.x1 = 0; this.y0 = this.h; this.y1 = 0;
  }
  look(a) { const A = this.pt(a); (this.eyes ||= []).push([A[0] - this.cx, this.cy - A[1]]); } // where an eye lies in this picture
  mark(a, b) { const A = this.pt(a), B = this.pt(b); this.edge = [A[0] - this.cx, this.cy - A[1], B[0] - this.cx, this.cy - B[1], (A[2] + B[2]) / 2]; } // where the blade lies in this picture
  dir(v) { const x = v[0] * this.c + v[2] * this.sn, z = -v[0] * this.sn + v[2] * this.c; return [x, v[1] * this.cp - z * this.sp, z * this.cp + v[1] * this.sp]; } // y up, z to viewer
  pt(v) { const d = this.dir(v), s = this.s; return [this.cx + d[0] * s, this.cy - d[1] * s, d[2] * s]; }
  put(i, x, y, z, mat, tone, nx, ny) {
    this.z[i] = z; this.m[i] = mat; this.t[i] = tone < 1 ? 1 : tone > 5 ? 5 : tone; this.p[i] = this.part; this.nx[i] = nx * 127; this.ny[i] = ny * 127;
    if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y;
  }
  tone(nx, ny, nz, o) { const d = nx * L[0] + ny * L[1] + nz * L[2]; return (d > .93 ? 5 : d > .66 ? 4 : d > .3 ? 3 : d > -.08 ? 2 : 1) + o; }
  ball(P, r, mat, o = 0, bias = 0) {
    const [px, py, pz] = this.pt(P), R = Math.max(r * this.s, .62), w = this.w, x0 = Math.max(1, Math.ceil(px - R - .5)), x1 = Math.min(w - 2, Math.floor(px + R - .5)), y0 = Math.max(1, Math.ceil(py - R - .5)), y1 = Math.min(this.h - 2, Math.floor(py + R - .5)), b = bias * this.s;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = (x + .5 - px) / R, dy = (py - y - .5) / R, q = 1 - dx * dx - dy * dy; if (q < 0) continue; const nz = Math.sqrt(q), z = pz + nz * R + b, i = y * w + x;
      if (z > this.z[i]) this.put(i, x, y, z, mat, this.tone(dx, dy, nz, o), dx, dy);
    }
  }
  // tapered limb or strand through points
  chain(pts, rs, mat, o = 0, bias = 0) {
    this.part++; for (let k = 0; k < pts.length - 1; k++) {
      const a = pts[k], b = pts[k + 1], ra = rs[k] ?? rs[rs.length - 1], rb = rs[k + 1] ?? rs[rs.length - 1], n = Math.max(1, Math.ceil(V.len(V.sub(b, a)) * this.s / Math.max(.7, Math.min(ra, rb) * this.s * .4)));
      for (let j = k ? 1 : 0; j <= n; j++) { const t = j / n; this.ball(V.mix(a, b, t), ra + (rb - ra) * t, mat, o, bias); }
    }
  }
  // ellipsoid in frame f at local c; pat(u) may return a material and tone change: [mat, dTone] or null to cut a hole
  ell(f, c, r, mat, o = 0, pat = null, bias = 0) {
    this.part++; const O = this.pt(at(f, ...c)), s = this.s, A = [this.dir(f.X), this.dir(f.Y), this.dir(f.Z)], M = A.map((v, i) => V.mul(v, 1 / (r[i] * s)));
    const ex = s * Math.hypot(A[0][0] * r[0], A[1][0] * r[1], A[2][0] * r[2]), ey = s * Math.hypot(A[0][1] * r[0], A[1][1] * r[1], A[2][1] * r[2]);
    const x0 = Math.max(1, Math.ceil(O[0] - ex - .5)), x1 = Math.min(this.w - 2, Math.floor(O[0] + ex - .5)), y0 = Math.max(1, Math.ceil(O[1] - ey - .5)), y1 = Math.min(this.h - 2, Math.floor(O[1] + ey - .5));
    const a = M[0][2] ** 2 + M[1][2] ** 2 + M[2][2] ** 2, b2 = bias * s;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const dx = x + .5 - O[0], dy = O[1] - y - .5, u0 = M[0][0] * dx + M[0][1] * dy, u1 = M[1][0] * dx + M[1][1] * dy, u2 = M[2][0] * dx + M[2][1] * dy;
      const b = u0 * M[0][2] + u1 * M[1][2] + u2 * M[2][2], q = b * b - a * (u0 * u0 + u1 * u1 + u2 * u2 - 1); if (q < 0) continue;
      const dz = (-b + Math.sqrt(q)) / a, z = O[2] + dz + b2, i = y * this.w + x; if (z <= this.z[i]) continue;
      const ux = u0 + dz * M[0][2], uy = u1 + dz * M[1][2], uz = u2 + dz * M[2][2]; let nx = ux * M[0][0] + uy * M[1][0] + uz * M[2][0], ny = ux * M[0][1] + uy * M[1][1] + uz * M[2][1], nz = ux * M[0][2] + uy * M[1][2] + uz * M[2][2];
      const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; let m = mat, oo = o; if (pat) { const g = pat(ux, uy, uz); if (g === null) continue; if (g) { m = g[0] || mat; oo += g[1]; } }
      this.put(i, x, y, z, m, this.tone(nx, ny, nz, oo), nx, ny);
    }
  }
  tri(a, b, c, na, nb, nc, mat, o = 0, bias = 0) {
    const A = this.pt(a), B = this.pt(b), C = this.pt(c), area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-4) return;
    const Na = this.dir(na), Nb = this.dir(nb), Nc = this.dir(nc), x0 = Math.max(1, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(this.w - 2, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(1, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(this.h - 2, Math.ceil(Math.max(A[1], B[1], C[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const px = x + .5, py = y + .5, v = ((px - A[0]) * (C[1] - A[1]) - (py - A[1]) * (C[0] - A[0])) / area, w = ((B[0] - A[0]) * (py - A[1]) - (B[1] - A[1]) * (px - A[0])) / area, u = 1 - v - w; if (u < -.02 || v < -.02 || w < -.02) continue;
      const z = A[2] * u + B[2] * v + C[2] * w + bias * this.s, i = y * this.w + x; if (z <= this.z[i]) continue;
      let nx = Na[0] * u + Nb[0] * v + Nc[0] * w, ny = Na[1] * u + Nb[1] * v + Nc[1] * w, nz = Na[2] * u + Nb[2] * v + Nc[2] * w, oo = o; if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; oo -= 1; } const l = Math.hypot(nx, ny, nz) || 1;
      this.put(i, x, y, z, mat, this.tone(nx / l, ny / l, nz / l, oo), nx / l, ny / l);
    }
  }
  flat(ps, mat, o = 0, bias = 0) { const n = V.norm(V.cross(V.sub(ps[1], ps[0]), V.sub(ps[2], ps[0]))); this.part++; for (let i = 1; i < ps.length - 1; i++) this.tri(ps[0], ps[i], ps[i + 1], n, n, n, mat, o, bias); }
  // box in frame f; taper shrinks the +y end
  box(f, c, h, mat, o = 0, taper = 1) {
    this.part++; const P = []; for (let i = 0; i < 8; i++) { const Y = i & 2 ? 1 : -1, k = Y > 0 ? taper : 1; P.push(at(f, c[0] + (i & 1 ? 1 : -1) * h[0] * k, c[1] + Y * h[1], c[2] + (i & 4 ? 1 : -1) * h[2] * k)); }
    for (const [a, b, d, e, n] of [[4, 5, 7, 6, f.Z], [1, 0, 2, 3, V.mul(f.Z, -1)], [5, 1, 3, 7, f.X], [0, 4, 6, 2, V.mul(f.X, -1)], [6, 7, 3, 2, f.Y], [0, 1, 5, 4, V.mul(f.Y, -1)]]) {
      if (this.dir(n)[2] < -.05) continue; this.tri(P[a], P[b], P[d], n, n, n, mat, o); this.tri(P[a], P[d], P[e], n, n, n, mat, o);
    }
  }
  // sheet of cloth: rows of points; normals from the grid
  sheet(rows, mat, o = 0, edge = 0) {
    this.part++; const R = rows.length, C = rows[0].length, N = rows.map((r, i) => r.map((p, j) => { const a = rows[Math.min(R - 1, i + 1)][j], b = rows[Math.max(0, i - 1)][j], c = r[Math.min(C - 1, j + 1)], d = r[Math.max(0, j - 1)]; return V.norm(V.cross(V.sub(a, b), V.sub(c, d))); }));
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) { const m = edge && i === R - 2 ? edge : mat; this.tri(rows[i][j], rows[i + 1][j], rows[i + 1][j + 1], N[i][j], N[i + 1][j], N[i + 1][j + 1], m, o); this.tri(rows[i][j], rows[i + 1][j + 1], rows[i][j + 1], N[i][j], N[i + 1][j + 1], N[i][j + 1], m, o); }
  }
  // finish: inner lines, outer outline; glow(mat) true = no outline
  finish(glow, thr = 2.4) {
    const { w, h, z, m, t, p, om } = this, T = thr * this.s; if (this.x1 < this.x0) { this.x0 = this.y0 = 1; this.x1 = this.y1 = 1; } const X0 = Math.max(1, this.x0 - 1), X1 = Math.min(w - 2, this.x1 + 1), Y0 = Math.max(1, this.y0 - 1), Y1 = Math.min(h - 2, this.y1 + 1), N = [-w, 1, w, -1];
    om.fill(255);
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
      const i = y * w + x; if (m[i]) { if (glow[m[i]]) continue; let d = 0; for (const n of N) { const j = i + n; if (m[j] && p[j] !== p[i] && z[j] - z[i] > T && !glow[m[j]]) d = Math.max(d, m[j] === m[i] ? 1 : 2); } if (d) om[i] = d === 2 && !this.soft[m[i]] ? 0 : Math.max(1, t[i] - 1); }
      else { let b = -1; for (const n of N) { const j = i + n; if (m[j] && !glow[m[j]] && om[j] !== 254 && (b < 0 || z[j] > z[b])) b = j; } if (b >= 0) { om[i] = 254; this.nx[i] = this.nx[b]; this.ny[i] = this.ny[b]; p[i] = m[b]; } }
    }
    for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) { const i = y * w + x; if (om[i] === 254) { m[i] = p[i]; t[i] = 0; } else if (om[i] !== 255) t[i] = om[i]; }
    this.x0 = X0; this.x1 = X1; this.y0 = Y0; this.y1 = Y1;
  }
}

// ---- poses: keys [time 0..1, partial pose, ease?] sampled into frames
const mixP = (a, b, t) => { const o = {}; for (const k in { ...a, ...b }) { const p = a[k] ?? (typeof b[k] === 'number' ? 0 : b[k]), q = b[k] ?? (typeof p === 'number' ? 0 : p); o[k] = Array.isArray(p) ? p.map((v, i) => v + (q[i] - v) * t) : typeof p === 'number' ? p + (q - p) * t : t < .5 ? p : q; } return o; };
export const sample = (an, base, t) => {
  if (an.fn) return { ...base, ...an.fn(t) };
  const K = an.keys; let i = 0; while (i < K.length - 1 && K[i + 1][0] <= t + 1e-6) i++; const a = { ...base, ...K[i][1] }; if (i === K.length - 1) return a; const b = { ...base, ...K[i + 1][1] }; let u = (t - K[i][0]) / (K[i + 1][0] - K[i][0]);
  const e = K[i + 1][2]; u = e === 'in' ? u * u : e === 'out' ? 1 - (1 - u) * (1 - u) : e === 'hold' ? 0 : u * u * (3 - 2 * u); return mixP(a, b, u);
};
export const timeOf = (an, i) => an.loop ? i / an.n : an.n > 1 ? i / (an.n - 1) : 0;
// ---- hanging things: chains of points pinned at anchors, pushed by the wind of moving
export class Cloth {
  constructor() { this.c = {}; }
  step(name, anchor, lens, rest, wind, opt = {}) {
    let c = this.c[name]; const { grav = .5, damp = .8, stiff = 0, push = null } = opt;
    if (!c) { c = this.c[name] = []; let p = anchor; c.push({ p, q: p }); for (const l of lens) { p = V.add(p, V.mul(V.norm(rest), l)); c.push({ p, q: p }); } }
    c[0].p = anchor; let par = anchor;
    for (let i = 1; i < c.length; i++) {
      const n = c[i], v = V.mul(V.sub(n.p, n.q), damp); n.q = n.p; let p = [n.p[0] + v[0] + wind[0], n.p[1] + v[1] + wind[1] - grav, n.p[2] + v[2] + wind[2]];
      if (stiff) p = V.mix(p, V.add(par, V.mul(V.norm(rest), lens[i - 1])), stiff); if (push) p = push(p, i);
      n.p = V.add(par, V.mul(V.norm(V.sub(p, par)), lens[i - 1])); par = n.p;
    }
    return c;
  }
  get(name) { return this.c[name].map(n => n.p); }
}

export const DIRS = [0, 45, 90, 135, 180].map(d => d * Math.PI / 180); // S, SE, E, NE, N; the west side is mirrored
const palOf = def => { const names = Object.keys(def.mats), id = {}, glow = [], soft = []; names.forEach((n, i) => { id[n] = i + 1; glow[i + 1] = !!def.mats[n].e; soft[i + 1] = !!def.mats[n].soft; }); if (names.length > 41) throw new Error('too many materials'); return { names, id, glow, soft }; };
export function palette(mats) { const pal = new Uint8Array(256 * 4); Object.keys(mats).forEach((n, i) => { const m = mats[n], c = m.c || m, k = i + 1; for (let t = 0; t < 6; t++) { const h = parseInt(c[Math.min(t, c.length - 1)].slice(1), 16), j = (k * 6 + t) * 4; pal[j] = h >> 16; pal[j + 1] = h >> 8 & 255; pal[j + 2] = h & 255; pal[j + 3] = Math.round((m.e || 0) * 255); } }); return pal; }
// def: { mats:{name:[6 hex tones] or {c,e}}, view, scale, cell:[w,h,cx,cy], anims, base, sim(cloth,pose,anim), draw(R,pose,cloth,mats,t,anim,dir), dirs }
export function bake(def, only) { const g = bakeGen(def, only); let r; do r = g.next(); while (!r.done); return r.value; }
export function* bakeGen(def, only) {
  const { id, glow, soft } = palOf(def), [cw, ch, cx, cy] = def.cell, R = new Raster(cw, ch), W = def.atlas || 1024, dirs = def.dirs || DIRS, out = {}, cells = []; R.soft = soft;
  for (const a in def.anims) {
    if (only && !only.includes(a)) continue; const an = def.anims[a], poses = [], cloths = [], cl = new Cloth(), SUB = 4;
    if (def.sim) { // settle first, then record
      const rounds = an.loop ? 3 : 1, first = sample(an, def.base, 0); for (let i = 0; i < 24; i++) def.sim(cl, first, an);
      for (let r = 0; r < rounds; r++) for (let i = 0; i < an.n; i++) { const t1 = timeOf(an, i), t0 = i ? timeOf(an, i - 1) : an.loop ? -1 / an.n : 0; for (let s = 1; s <= SUB; s++) { let t = t0 + (t1 - t0) * s / SUB; if (t < 0) t += 1; def.sim(cl, sample(an, def.base, t), an); } if (r === rounds - 1) { const snap = {}; for (const k in cl.c) snap[k] = cl.get(k); cloths.push(snap); } }
    }
    for (let i = 0; i < an.n; i++) poses.push(sample(an, def.base, timeOf(an, i)));
    out[a] = { n: an.n, fps: an.fps, loop: !!an.loop, hit: an.hit, rects: [] };
    for (let d = 0; d < dirs.length; d++) for (let i = 0; i < an.n; i++) { if (an.dirs && !an.dirs.includes(d)) break; const yaw = dirs[d], pose = poses[i]; yield 0;
      R.begin(yaw + (pose.spin || 0), def.view ?? .46, def.scale || 1, cx, cy); def.draw(R, pose, cloths[i] || {}, id, timeOf(an, i), a, d); R.finish(glow, def.line);
      const w = R.x1 - R.x0 + 1, h = R.y1 - R.y0 + 1, data = new Uint8Array(w * h * 2);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const s = (R.y1 - y) * cw + R.x0 + x, o = (y * w + x) * 2; if (R.m[s]) { data[o] = R.m[s] * 6 + R.t[s]; data[o + 1] = Math.round(R.nx[s] / 127 * 7 + 7) * 16 + Math.round(R.ny[s] / 127 * 7 + 7); } } // rows bottom up
      const c = { a, d, i, w, h, ox: cx - R.x0, oy: R.y1 + 1 - cy, data }; if (R.edge) c.edge = R.edge; if (R.eyes) c.eyes = R.eyes; cells.push(c); (out[a].rects[d] ||= [])[i] = c;
    }
    if (an.dirs) { const own = out[a].rects; out[a].rects = dirs.map((_, d) => own[an.dirs[d]]); } // an.dirs: [1, 1, 1, 3, 3] draws only SE and NE and shares them
  }
  const order = [...cells].sort((a, b) => b.h - a.h); let x = 0, y = 0, row = 0; for (const c of order) { if (x + c.w + 1 > W) { x = 0; y += row + 1; row = 0; } c.x = x; c.y = y; x += c.w + 1; row = Math.max(row, c.h); }
  const H = y + row + 1, data = new Uint8Array(W * H * 2); for (const c of cells) { for (let j = 0; j < c.h; j++) data.set(c.data.subarray(j * c.w * 2, (j + 1) * c.w * 2), ((c.y + j) * W + c.x) * 2); c.data = null; }
  return { data, W, H, pal: palette(def.mats), anims: out, ppm: def.ppm || 28.2, dirs: dirs.length };
}
// one picture as RGBA (portraits, icons)
export function still(def, { w, h, cx, cy, scale, yaw = 0, view = .2, pose = {}, anim = null, t = 0 }) {
  const { names, id, glow, soft } = palOf(def), R = new Raster(w, h), P = { ...(anim ? sample(def.anims[anim], def.base, t) : def.base), ...pose }, cl = new Cloth(), snap = {}; if (def.sim) { for (let i = 0; i < 40; i++) def.sim(cl, P, {}); for (const k in cl.c) snap[k] = cl.get(k); }
  R.soft = soft; R.begin(yaw, view, scale, cx, cy); def.draw(R, P, snap, id, t, anim || 'idle', 0); R.finish(glow, def.line); const o = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) if (R.m[i]) { const m = def.mats[names[R.m[i] - 1]], c = m.c || m, x = parseInt(c[Math.min(R.t[i], c.length - 1)].slice(1), 16); o[i * 4] = x >> 16; o[i * 4 + 1] = x >> 8 & 255; o[i * 4 + 2] = x & 255; o[i * 4 + 3] = 255; }
  return o;
}
