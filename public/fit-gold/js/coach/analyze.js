// Pure maths: landmarks in, reps, numbers and grades out. No DOM, so node can test it.
import { COACH } from './rules.js';

export const IDX = { nose: [0, 0], ear: [7, 8], mouth: [9, 10], sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], kn: [25, 26], an: [27, 28], he: [29, 30], to: [31, 32] };
export const NAMES = Object.keys(IDX);
const VIS = 0.5, DEG = 180 / Math.PI;
export const median = a => { const s = [...a].filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[s.length >> 1] : NaN; };
export const pct = (a, p) => { const s = [...a].filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : NaN; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const angle = (ax, ay, bx, by, cx, cy) => { const u = Math.atan2(ay - by, ax - bx), v = Math.atan2(cy - by, cx - bx); let d = Math.abs(u - v) * DEG; return d > 180 ? 360 - d : d; };

/** Savitzky-Golay, quadratic, evaluated at every point (edges use a shorter one-sided fit). order 0 smooths, 1 gives the slope per sample. */
export function savgol(y, half, order = 0) {
  const n = y.length, out = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - half), b = Math.min(n - 1, i + half);
    let s0 = 0, s1 = 0, s2 = 0, s3 = 0, s4 = 0, t0 = 0, t1 = 0, t2 = 0;
    for (let j = a; j <= b; j++) { const x = j - i, x2 = x * x, v = y[j]; s0++; s1 += x; s2 += x2; s3 += x2 * x; s4 += x2 * x2; t0 += v; t1 += v * x; t2 += v * x2; }
    const D = s0 * (s2 * s4 - s3 * s3) - s1 * (s1 * s4 - s3 * s2) + s2 * (s1 * s3 - s2 * s2);
    if (s0 < 3 || Math.abs(D) < 1e-9) { out[i] = order ? 0 : y[i]; continue; }
    out[i] = order
      ? (s0 * (t1 * s4 - s3 * t2) - t0 * (s1 * s4 - s3 * s2) + s2 * (s1 * t2 - t1 * s2)) / D
      : (t0 * (s2 * s4 - s3 * s3) - s1 * (t1 * s4 - s3 * t2) + s2 * (t1 * s3 - s2 * t2)) / D;
  }
  return out;
}
/** Drops single-frame jumps: a point far from the median of its neighbours counts as missing. */
function despike(x, y, ok, limit) {
  const n = x.length, bad = [];
  for (let i = 0; i < n; i++) {
    if (!ok[i]) continue; const xs = [], ys = [];
    for (let j = Math.max(0, i - 3); j <= Math.min(n - 1, i + 3); j++) if (ok[j]) { xs.push(x[j]); ys.push(y[j]); }
    if (xs.length >= 5 && Math.hypot(x[i] - median(xs), y[i] - median(ys)) > limit) bad.push(i);
  }
  for (const i of bad) ok[i] = 0;
}
/** Uneven samples with holes -> even grid. Returns null when the joint was hardly ever seen. */
function regrid(ts, x, y, ok, t0, fps, N) {
  const idx = []; for (let i = 0; i < ts.length; i++) if (ok[i]) idx.push(i);
  if (idx.length < 4) return null;
  const ox = new Float64Array(N), oy = new Float64Array(N), good = new Uint8Array(N); let k = 0;
  for (let i = 0; i < N; i++) {
    const t = t0 + i / fps; while (k < idx.length - 2 && ts[idx[k + 1]] < t) k++;
    const a = idx[k], b = idx[k + 1], f = clamp((t - ts[a]) / Math.max(1e-6, ts[b] - ts[a]));
    ox[i] = x[a] + (x[b] - x[a]) * f; oy[i] = y[a] + (y[b] - y[a]) * f;
    good[i] = ts[b] - ts[a] <= 0.45 && t >= ts[a] - 0.1 && t <= ts[b] + 0.1 ? 1 : 0;
  }
  return { x: ox, y: oy, good };
}

/** track = { w, h, t:[s], pts: Float32Array(n*33*3) x px, y px, visibility, seen:[bool], luma:[0..255], back?: Float32Array(n*BACK*2) } */
export function build(track, { heightCm = null, bar = null } = {}) {
  const n = track.t.length, P = track.pts, at = (i, j, c) => P[(i * 33 + j) * 3 + c];
  const vis = [0, 0], z = [0, 0]; let seen = 0;
  for (let i = 0; i < n; i++) { if (!track.seen[i]) continue; seen++; for (const j of ['sh', 'el', 'wr', 'hip', 'kn', 'an']) for (const s of [0, 1]) vis[s] += at(i, IDX[j][s], 2); if (track.z) for (const s of [0, 1]) z[s] += track.z[i * 2 + s]; }
  const side = Math.abs(vis[0] - vis[1]) < 0.03 * Math.max(...vis) && track.z ? (z[0] <= z[1] ? 0 : 1) : vis[0] >= vis[1] ? 0 : 1;
  const dts = []; for (let i = 1; i < n; i++) dts.push(track.t[i] - track.t[i - 1]);
  const fps = clamp(Math.round(1 / (median(dts) || 1 / 30)), 10, 60), t0 = track.t[0] || 0, dur = Math.max(0, (track.t[n - 1] || 0) - t0), N = Math.max(1, Math.floor(dur * fps + 1e-6) + 1);
  // rough body size first, for the outlier limit
  const torso = median(Array.from({ length: n }, (_, i) => track.seen[i] ? Math.hypot(at(i, IDX.sh[side], 0) - at(i, IDX.hip[side], 0), at(i, IDX.sh[side], 1) - at(i, IDX.hip[side], 1)) : NaN)) || 100;
  const J = {}, share = {};
  for (const name of NAMES) {
    const id = IDX[name][side], x = new Float64Array(n), y = new Float64Array(n), ok = new Uint8Array(n); let c = 0;
    for (let i = 0; i < n; i++) { x[i] = at(i, id, 0); y[i] = at(i, id, 1); const inside = x[i] > -0.02 * track.w && x[i] < 1.02 * track.w && y[i] > -0.02 * track.h && y[i] < 1.02 * track.h; ok[i] = track.seen[i] && at(i, id, 2) >= VIS && inside ? 1 : 0; c += ok[i]; }
    share[name] = seen ? c / n : 0; despike(x, y, ok, torso * 0.22);
    const g = regrid(track.t, x, y, ok, t0, fps, N); if (!g) { J[name] = null; continue; }
    const half = Math.max(1, Math.round(fps * 0.09)); J[name] = { x: savgol(g.x, half), y: savgol(g.y, half), good: g.good };
  }
  // facing: toes and nose lead
  const lead = median(Array.from({ length: n }, (_, i) => track.seen[i] ? (at(i, IDX.to[side], 0) - at(i, IDX.he[side], 0)) + (at(i, 0, 0) - at(i, IDX.ear[side], 0)) : NaN));
  const facing = lead >= 0 ? 1 : -1;
  // scale: ankle-knee-hip-shoulder adds up to 0.779 of body height (Winter / Drillis & Contini), whatever the pose
  let ppc = null, scaleFrom = null;
  if (heightCm && J.sh && J.hip) {
    const legs = J.kn && J.an && share.an > 0.4 && share.kn > 0.4, L = [];
    for (let i = 0; i < N; i++) { const a = Math.hypot(J.sh.x[i] - J.hip.x[i], J.sh.y[i] - J.hip.y[i]); if (!legs) { if (J.sh.good[i] && J.hip.good[i]) L.push(a); continue; } if (J.an.good[i] && J.kn.good[i] && J.hip.good[i] && J.sh.good[i]) L.push(a + Math.hypot(J.hip.x[i] - J.kn.x[i], J.hip.y[i] - J.kn.y[i]) + Math.hypot(J.kn.x[i] - J.an.x[i], J.kn.y[i] - J.an.y[i])); }
    if (L.length > 3) { ppc = pct(L, 0.85) / (heightCm * (legs ? 0.779 : 0.288)); scaleFrom = legs ? 'body' : 'torso'; }
  }
  // standing tall gives the best ruler: crown to sole against the height (plus hair and shoes)
  let chain = ppc; if (ppc && track.tall && J.kn && J.an) { const s = []; for (let i = 0; i < n; i++) { const k = clamp(Math.round((track.t[i] - t0) * fps), 0, N - 1), lean = Math.abs(Math.atan2(J.sh.x[k] - J.hip.x[k], J.hip.y[k] - J.sh.y[k])) * DEG; if (lean < 9 && angle(J.hip.x[k], J.hip.y[k], J.kn.x[k], J.kn.y[k], J.an.x[k], J.an.y[k]) > 168) s.push(track.tall[i]); } const good = s.filter(Number.isFinite), p = median(good) / (heightCm + 2.5); if (good.length >= 5 && Math.abs(p / ppc - 1) < 0.12) { ppc = p; scaleFrom = 'standing'; } }
  if (!ppc && J.sh && J.hip) { ppc = torso / (175 * 0.288); scaleFrom = 'guess'; }
  let B = null;
  if (bar && bar.t.length > 3) { const g = regrid(bar.t, bar.x, bar.y, bar.ok, t0, fps, N); if (g) { const half = Math.max(1, Math.round(fps * 0.07)); B = { x: savgol(g.x, half), y: savgol(g.y, half), good: g.good }; } }
  return { fps, N, t0, dur, side, facing, J, share, ppc, scaleFrom, chain, bar: B, torsoPx: torso, seen, frames: n };
}

/** Is the clip good enough? need = joints this exercise cannot do without. */
export function quality(track, body, need = ['sh', 'hip', 'kn']) {
  const out = [], n = track.t.length, P = track.pts, at = (i, j, c) => P[(i * 33 + j) * 3 + c];
  const light = median(track.luma || []); if (light < 38) out.push({ id: 'dark', stop: light < 20 });
  if (body.seen < n * 0.6) out.push({ id: 'lost', stop: body.seen < n * 0.35, n: body.seen, of: n });
  const w = []; for (let i = 0; i < n; i++) if (track.seen[i]) { const t = Math.hypot((at(i, 11, 0) + at(i, 12, 0) - at(i, 23, 0) - at(i, 24, 0)) / 2, (at(i, 11, 1) + at(i, 12, 1) - at(i, 23, 1) - at(i, 24, 1)) / 2); if (t > 5) w.push(Math.hypot(at(i, 11, 0) - at(i, 12, 0), at(i, 11, 1) - at(i, 12, 1)) / t); }
  const turn = median(w); if (turn > 0.42) out.push({ id: 'side', stop: turn > 0.62, turn }); else if (turn > 0.29) out.push({ id: 'angle', stop: false, turn });
  if (track.cuts) out.push({ id: 'cuts', stop: track.cuts > 1 });
  const cut = need.filter(j => body.share[j] < 0.6); if (cut.length && body.seen >= n * 0.35) out.push({ id: 'cut', stop: cut.some(j => body.share[j] < 0.3), joints: cut });
  if (body.dur < 1.5) out.push({ id: 'short', stop: true });
  if (body.fps < 20) out.push({ id: 'fps', stop: false });
  return { issues: out, usable: !out.some(x => x.stop), turn, light };
}

/** Turning points by hysteresis, then every low -> high is one lift. y is height in cm, up is positive. */
export function findReps(y, fps, { first = 'down', minRom = 15, sens = 1, valid = () => true } = {}) {
  const N = y.length, range = pct(y, 0.98) - pct(y, 0.02), thr = Math.max(minRom * 0.5, range * 0.3) * sens;
  if (!(range >= minRom * 0.8)) return [];
  const turns = []; let dir = 0, hi = 0, lo = 0;
  for (let i = 1; i < N; i++) {
    if (y[i] > y[hi]) hi = i; if (y[i] < y[lo]) lo = i;
    if (dir >= 0 && y[hi] - y[i] > thr) { turns.push({ i: hi, hi: true }); dir = -1; lo = i; hi = i; }
    else if (dir <= 0 && y[i] - y[lo] > thr) { turns.push({ i: lo, hi: false }); dir = 1; hi = i; lo = i; }
  }
  turns.push(dir > 0 ? { i: hi, hi: true } : { i: lo, hi: false });
  const v = savgol(y, Math.max(2, Math.round(fps * 0.12)), 1).map(a => a * fps / 100); // m/s
  // the moving part around the fastest frame: ends at 4% from either end, or where it comes to a stop close to the end (slow swaying while standing is not lifting)
  const stretch = (pk, a, b, ya, yb) => { const s = Math.abs(yb - ya), slow = Math.abs(v[pk]) * 0.05, rest = (i, e) => { const d = Math.abs(y[i] - e); return d <= s * 0.04 || (d < s * 0.12 && Math.abs(v[i]) < slow); }; let p = pk, q = pk; while (p > a && !rest(p, ya)) p--; while (q < b && !rest(q, yb)) q++; return [p, q]; };
  const drop = (h, l) => { let k = h; for (let i = h; i <= l; i++) if (v[i] < v[k]) k = i; const w = Math.max(1, Math.round(fps * 0.1)), lv = i => median(y.slice(Math.max(0, i - w), i + w + 1)); return stretch(k, h, l, lv(h), lv(l)); };
  let reps = [];
  for (let k = 0; k < turns.length - 1; k++) {
    if (turns[k].hi || !turns[k + 1].hi) continue; const a = turns[k].i, b = turns[k + 1].i, rom = y[b] - y[a];
    if (rom < minRom * sens || !valid(a, b)) continue;
    let pk = a; for (let i = a; i <= b; i++) if (v[i] > v[pk]) pk = i;
    // a lift runs from 4% to 96% of its travel, so standing still before and after never counts as time. Levels are local medians, not the noisiest frame.
    const w = Math.max(1, Math.round(fps * 0.1)), lvl = i => median(y.slice(Math.max(0, i - w), i + w + 1)), yl = lvl(a), yh = lvl(b), span = yh - yl;
    const [c0, c1] = stretch(pk, a, b, yl, yh);
    const sub = (i, j, level) => i + (Math.abs(y[j] - y[i]) > 1e-6 ? clamp((level - y[i]) / (y[j] - y[i])) : 0), edge = (i, e) => Math.abs(y[i] - e) <= span * 0.04, up = Math.max(1, (edge(c1, yh) ? sub(c1 - 1, c1, yh - span * 0.04) : c1) - (edge(c0, yl) ? sub(c0, c0 + 1, yl + span * 0.04) : c0)) / fps; // between frames
    const p = turns[k - 1], q = turns[k + 2]; let e0 = null, e1 = null;
    if (first === 'down') { const h = p ? p.i : a; if (y[h] - y[a] > rom * 0.6) [e0, e1] = drop(h, a); }
    else { const l = q ? q.i : b; if (y[b] - y[l] > rom * 0.6) [e0, e1] = drop(b, l); }
    let h0 = b, h1 = b; while (h0 > a && y[b] - y[h0 - 1] < rom * 0.06) h0--; while (h1 < N - 1 && y[b] - y[h1 + 1] < rom * 0.06 && h1 - b < fps * 6) h1++;
    reps.push({ up, moved: (edge(c1, yh) ? yh - span * 0.04 : y[c1]) - (edge(c0, yl) ? yl + span * 0.04 : y[c0]), lo: a, hi: b, c0, c1, e0, e1, pk, rom, v, h0, h1 });
  }
  const big = median(reps.map(r => r.rom)); reps = reps.filter(r => r.rom > big * 0.55 * sens);
  for (const [k, r] of reps.entries()) { r.from = Math.min(r.c0, r.e0 ?? r.c0); r.to = Math.max(r.c1, r.e1 ?? r.c1); if (first === 'up') r.from = Math.max(k ? reps[k - 1].to : 0, r.c0 - Math.round(fps * 0.25)); else r.to = Math.min(k < reps.length - 1 ? (reps[k + 1].e0 ?? reps[k + 1].c0) : N - 1, Math.max(r.c1, r.hi)); }
  return reps;
}

/** Does the tapped point really travel with the hands? A spot on the wall is easy to follow and useless. */
export function follows(track, bar, side = 0) {
  const a = [], b = [], id = IDX.wr[side]; for (let i = 0; i < track.t.length; i++) { const o = (i * 33 + id) * 3; if (track.seen[i] && bar.ok[i] && track.pts[o + 2] > 0.4) { a.push(track.pts[o + 1]); b.push(bar.y[i]); } }
  const n = a.length; if (n < 10) return false; const ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n; let ab = 0, aa = 0, bb = 0; for (let i = 0; i < n; i++) { ab += (a[i] - ma) * (b[i] - mb); aa += (a[i] - ma) ** 2; bb += (b[i] - mb) ** 2; }
  return ab / (Math.sqrt(aa * bb) || 1) > 0.8 && bb > aa * 0.3 && bb < aa * 4;
}

/** The near plate is closer to the camera than the body, so it looks bigger and seems to travel further. The hands hold the same bar: their travel gives the true size. */
function truePath(track, body, side) {
  const { bar: B, J, N, fps, t0 } = body, n = track.t.length, P = track.pts, both = [0, 1].map(s => { let c = 0; const y = new Float64Array(N), x = new Float64Array(N), id = IDX.wr[s]; for (let i = 0; i < n; i++) c += P[(i * 33 + id) * 3 + 2]; for (let i = 0; i < N; i++) { const k = clamp(Math.round((i / fps + t0 - track.t[0]) / Math.max(1e-6, track.t[n - 1] - track.t[0]) * (n - 1)), 0, n - 1); x[i] = P[(k * 33 + id) * 3]; y[i] = P[(k * 33 + id) * 3 + 1]; } return { x, y, v: c / n }; });
  const far = both[1 - side].v > 0.6, w = both[side], hy = far ? w.y.map((v, i) => (v + both[1 - side].y[i]) / 2) : J.wr ? J.wr.y : w.y, hx = J.wr ? J.wr.x : w.x, mb = median(B.y), mw = median(hy); let a = 0, b = 0; for (let i = 0; i < N; i++) if (B.good[i]) { const u = B.y[i] - mb, q = hy[i] - mw; a += u * q; b += u * u; }
  const k = b > 0 ? a / b : 1; if (!(k > 0.6 && k < 1.12)) return { path: B, k: 1 }; const mx = median(B.x), wx = median(hx);
  return { path: { x: B.x.map(v => wx + (v - mx) * k), y: B.y.map(v => mw + (v - mb) * k), good: B.good }, k };
}

/** Everything measured on one frame. cm and degrees; forward is positive. */
export function live(body, ex, i) {
  const { J, facing: f, ppc } = body, has = (...n) => n.every(k => J[k] && J[k].good[i]), // a joint out of the picture is not measured
    real = (a, least) => a < least ? NaN : a, // no elbow folds to 10 degrees: that is a hidden joint
    X = p => p.x[i] * f / ppc, Y = p => -p.y[i] / ppc, A = (a, b, c) => has(a, b, c) ? angle(J[a].x[i], J[a].y[i], J[b].x[i], J[b].y[i], J[c].x[i], J[c].y[i]) : NaN;
  const L = body.path || body.load, o = { knee: real(A('hip', 'kn', 'an'), 18), elbow: real(A('sh', 'el', 'wr'), 22), hip: A('sh', 'hip', 'kn'), line: NaN, lean: NaN, shin: NaN, thigh: NaN, upper: NaN, fore: NaN, neck: A('ear', 'sh', 'hip') };
  const from = (a, b) => has(a, b) ? Math.atan2(X(J[a]) - X(J[b]), Y(J[a]) - Y(J[b])) * DEG : NaN;
  o.lean = from('sh', 'hip'); o.shin = from('kn', 'an'); o.fore = Math.abs(from('wr', 'el')); if (o.fore > 90) o.fore = 180 - o.fore; o.upper = has('sh', 'el') ? Math.atan2(X(J.el) - X(J.sh), Y(J.sh) - Y(J.el)) * DEG : NaN;
  if (has('hip', 'kn')) o.thigh = Math.atan2(Y(J.hip) - Y(J.kn), Math.abs(X(J.hip) - X(J.kn))) * DEG;
  if (has('sh', 'hip', 'an')) { const a = A('sh', 'hip', 'an'), t = (J.hip.x[i] - J.sh.x[i]) / ((J.an.x[i] - J.sh.x[i]) || 1e-6), ly = J.sh.y[i] + (J.an.y[i] - J.sh.y[i]) * t; o.line = (180 - a) * (J.hip.y[i] > ly ? 1 : -1); } // + sag, - pike
  if (L) {
    o.lx = X(L); o.ly = Y(L); if (has('sh')) o.vsSh = o.ly - Y(J.sh);
    if (has('he', 'to')) o.foot = o.lx - (X(J.he) + X(J.to)) / 2;
    if (has('kn', 'an', 'hip')) { const y = o.ly, k = Y(J.kn), a = Y(J.an), h = Y(J.hip), t = clamp(y < k ? (y - a) / (k - a || 1e-6) : (y - k) / (h - k || 1e-6)), lx = y < k ? X(J.an) + (X(J.kn) - X(J.an)) * t : X(J.kn) + (X(J.hip) - X(J.kn)) * t; o.leg = o.lx - lx; }
  }
  if (has('hip')) { o.hipX = X(J.hip); o.hipY = Y(J.hip); } if (has('kn')) o.knY = Y(J.kn); if (has('sh')) { o.shX = X(J.sh); o.shY = Y(J.sh); } if (has('el')) { o.elX = X(J.el); o.elY = Y(J.el); }
  if (has('wr')) { o.wrX = X(J.wr); o.wrY = Y(J.wr); } if (has('mouth')) o.moY = Y(J.mouth); if (has('nose')) o.noY = Y(J.nose);
  if (has('sh', 'hip', 'el')) { const dx = X(J.sh) - X(J.hip), dy = Y(J.sh) - Y(J.hip), l = Math.hypot(dx, dy) || 1; o.elBehind = ((X(J.el) - X(J.hip)) * -dy + (Y(J.el) - Y(J.hip)) * dx) / l; } // + elbow past the back side of the trunk
  return o;
}

function measure(body, ex, r, L) {
  const seg = (k, a, b) => { const o = []; for (let i = a; i <= b; i++) if (Number.isFinite(L[i][k])) o.push(L[i][k]); return o; }, max = a => a.length ? pct(a, 0.98) : NaN, min = a => a.length ? pct(a, 0.02) : NaN, rng = a => max(a) - min(a);
  const lo = L[r.lo], hi = L[r.hi], a = r.from, b = r.to, c0 = r.c0, c1 = r.c1, third = Math.round(c0 + (c1 - c0) * 0.4), fps = body.fps;
  const best = (k, i, f) => { const s = seg(k, Math.max(0, i - 2), Math.min(body.N - 1, i + 2)); return s.length ? f(...s) : NaN; }; // extreme positions: best of 5 frames
  const m = {
    rom: r.rom, up: r.up, down: r.e0 === null ? NaN : (r.e1 - r.e0) / fps, hold: (r.h1 - r.h0) / fps, sec: (b - a) / fps,
    peak: r.v[r.pk], avg: r.moved / 100 / r.up,
    knee: [best('knee', r.lo, Math.min), best('knee', r.hi, Math.max)], elbow: ex.key === 'pushup' || ex.key === 'press' ? [best('elbow', r.lo, Math.min), best('elbow', r.hi, Math.max)] : [best('elbow', r.lo, Math.max), best('elbow', r.hi, ex.joint === 'elbow' ? Math.min : Math.max)], hip: [lo.hip, best('hip', r.hi, Math.max)],
    lean: [lo.lean, hi.lean], leanMax: max(seg('lean', a, b)), leanMin: min(seg('lean', a, b)), leanRange: rng(seg('lean', a, b)), leanUp: max(seg('lean', c0, third)) - lo.lean,
    thigh: best('thigh', r.lo, Math.min), kneeRange: rng(seg('knee', a, b)), kneeMin: min(seg('knee', a, b)), hipRange: rng(seg('hip', a, b)),
    drift: rng(seg('lx', c0, c1)), foot: max(seg('foot', c0, c1).map(Math.abs)), footTop: Math.abs(hi.foot), leg: max(seg('leg', c0, c1)), vsShLo: lo.vsSh, vsShHi: hi.vsSh,
    hipSway: rng(seg('hipX', a, b)), hipBack: max(seg('hipX', a, b)) - lo.hipX, elbowMinUp: min(seg('elbow', a, b)), elbowMax: max(seg('elbow', a, b)), elbowMin: min(seg('elbow', a, b)),
    sag: max(seg('line', a, b)), pike: -min(seg('line', a, b)), lineTop: hi.line, neck: median(seg('neck', a, b)), foreLo: lo.fore, upperRange: rng(seg('upper', a, b)), upperMax: max(seg('upper', a, b).map(Math.abs)),
    elShift: rng(L.slice(a, b + 1).map(o => o.elX - o.shX).filter(Number.isFinite)), elBehind: hi.elBehind, chin: hi.moY - hi.wrY, head: hi.wrY - hi.noY, reach: lo.ly - lo.knY, shSway: rng(seg('shX', a, b)),
  };
  // the dip of a push press: knee bend just before the bar leaves the shoulders
  const d0 = Math.max(0, r.c0 - Math.round(fps * 0.6)), dipKnee = min(seg('knee', d0, r.c0 + Math.round((c1 - c0) * 0.35))), stand = max(seg('knee', Math.max(0, d0 - Math.round(fps * 0.3)), r.hi)); m.dip = stand - dipKnee; m.dipKnee = dipKnee; m.dipLean = max(seg('lean', d0, r.c0));
  return m;
}

export function gradeRep(ex, m, cal = null) {
  let got = 0, all = 0; const checks = ex.checks.map(c => {
    const v = c.get(m), hi = c.hi + (cal?.target?.[c.id]?.hi || 0), lo = c.lo - (cal?.target?.[c.id]?.lo || 0); if (!Number.isFinite(v)) return { id: c.id, v: null, state: 'none', credit: 0 };
    const over = v > hi ? v - hi : v < lo ? lo - v : 0, credit = clamp(1 - over / c.soft); all += c.w; got += c.w * credit;
    return { id: c.id, v, state: over === 0 ? 'good' : credit >= 0.5 ? 'near' : 'bad', credit };
  });
  return { score: all ? Math.round(100 * got / all) : null, checks, measured: checks.filter(c => c.state !== 'none').length };
}

export function analyze(track, { exId, heightCm = null, bar = null, cal = null, barTrusted = true } = {}) {
  let ex = COACH[exId]; const body = build(track, { heightCm, bar: barTrusted ? bar : null }), J = body.J;
  const handLoad = J.wr, q = quality(track, body, ex.need);
  body.load = ex.load === 'body' ? J.sh : body.bar || handLoad; body.oblique = q.turn > 0.29; body.loadFrom = ex.load === 'body' ? 'shoulder' : body.bar ? 'bar' : 'hands';
  if (!body.load || !J.sh || !J.hip) return { ex, exId, body, quality: { ...q, usable: false }, reps: [], score: null };
  body.path = body.load; if (body.loadFrom === 'bar') { const r = truePath(track, body, body.side); body.path = r.path; body.barK = r.k; }
  const L = Array.from({ length: body.N }, (_, i) => live(body, ex, i)), src = ex.signal === 'sh' ? J.sh : body.path, y = Float64Array.from(src.y, v => -v / body.ppc);
  const valid = (a, b) => { const s = []; for (let i = a; i <= b; i++) if (Number.isFinite(L[i][ex.joint])) s.push(L[i][ex.joint]); return s.length < 4 || pct(s, 0.95) - pct(s, 0.05) >= ex.minJoint * 0.9 * (cal?.sens || 1); };
  // seen at an angle, a weight in front of or behind the body looks shifted: do not judge where it is over the foot
  if (body.oblique) for (const o of L) o.foot = o.leg = NaN;
  let raw = findReps(y, body.fps, { first: ex.first, minRom: ex.minRom * (heightCm ? heightCm / 175 : 1), sens: cal?.sens || 1, valid });
  // getting into position is not part of the first rep
  if (ex.pose) raw = raw.filter(r => {
    const ok = i => ex.pose(L[i]); let n = 0; for (let i = r.lo; i <= r.hi; i++) if (ok(i)) n++; if (n < (r.hi - r.lo + 1) * 0.6) return false;
    let i = Math.round((r.c0 + r.c1) / 2); while (i > r.from && (ok(i - 1) || (i > 2 && ok(i - 2) && ok(i - 3)))) i--;
    if (i > r.from) { r.from = i; r.lo = Math.max(r.lo, i); r.c0 = Math.max(r.c0, i); if (r.e0 !== null && r.e0 < i) { r.e0 = r.e1 = null; } } return true;
  });
  let ms = raw.map(r => measure(body, ex, r, L));
  // picking the weight up and putting it down looks like a rep: leave out a first or last one that is clearly another movement
  let setup = 0; const odd = k => { const rest = ms.filter((_, j) => j !== k && (ms.length < 4 || (j > 0 && j < ms.length - 1))), M = f => median(rest.map(f)), m = ms[k]; const far = [Math.abs(m.leanMax - M(q => q.leanMax)) > 28, Math.abs(m.knee[0] - M(q => q.knee[0])) > 32, Math.abs(m.elbow[0] - M(q => q.elbow[0])) > 45, Math.abs(m.rom / M(q => q.rom) - 1) > 0.18].filter(Boolean).length; return rest.length >= 2 && far >= 2; };
  if (ex.load !== 'body') { const bad = [0, raw.length - 1].filter((k, j, l) => l.indexOf(k) === j && raw.length > 2 && odd(k)); setup = bad.length; raw = raw.filter((_, k) => !bad.includes(k)); ms = ms.filter((_, k) => !bad.includes(k)); }
  if (ex.variant && ms.length) ex = ex.variant(ms) || ex; // strict press or push press, decided by the legs
  const reps = raw.map((r, k) => ({ ...r, m: ms[k], ...gradeRep(ex, ms[k], cal) }));
  const scored = reps.filter(r => r.score !== null), score = scored.length ? Math.round(scored.reduce((n, r) => n + r.score, 0) / scored.length) : null;
  const speedLoss = reps.length > 1 ? Math.round((1 - reps.at(-1).m.avg / reps[0].m.avg) * 100) : null;
  return { ex, exId, body, L, y, v: savgol(y, Math.max(2, Math.round(body.fps * 0.12)), 1).map(a => a * body.fps / 100), quality: q, setup, reps, score, speedLoss, advice: advise(ex, reps) };
}

/** Two strong points and the one fix worth the most points. */
export function advise(ex, reps) {
  if (!reps.length) return { good: [], fix: null };
  const sum = ex.checks.map((c, k) => { const s = reps.map(r => r.checks[k]).filter(x => x.state !== 'none'); return { c, n: s.length, credit: s.reduce((a, x) => a + x.credit, 0) / (s.length || 1), clean: s.filter(x => x.state === 'good').length }; }).filter(x => x.n);
  const good = sum.filter(x => x.clean === x.n).sort((a, b) => b.c.w - a.c.w), spare = sum.filter(x => x.clean < x.n && x.clean > x.n / 2).sort((a, b) => b.credit - a.credit);
  const bad = sum.filter(x => x.clean < x.n).sort((a, b) => (1 - b.credit) * b.c.w - (1 - a.credit) * a.c.w);
  return { good: [...good, ...spare].slice(0, 2).map(x => x.c.id), fix: bad[0]?.c.id || null, inReps: bad[0] ? bad[0].n - bad[0].clean : 0 };
}
