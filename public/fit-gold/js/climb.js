// The climb: a goal of so many workouts in 30 days, shown as a trail up the mountain. Every workout moves the light one stretch higher.
// climbInfo and newClimb are plain numbers (tested in tests/climb.test.mjs); mountClimb draws the scene on a canvas.
const DAY = 864e5, TOP = 2864;   // metres, as high as Triglav
export const DAYS = 30;
const plus = (t, n) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return +d; };
export const newClimb = (n, now) => ({ n, from: plus(now, 0), seen: 0 });
export function climbInfo(s, now) {
  const c = s.climb; if (!c) return null;
  const end = plus(c.from, DAYS), got = [...s.sessions, ...s.acts].filter(x => x.t >= c.from && x.t < end && x.t <= now).length, at = Math.min(got, c.n);
  return { n: c.n, got, at, seen: Math.min(c.seen, c.n), left: c.n - at, days: Math.max(0, Math.round((end - plus(now, 0)) / DAY)), top: got >= c.n, over: now >= end, metres: height(at / c.n) };
}
export const height = k => Math.round(TOP * k);

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, TAU = Math.PI * 2;
const rng = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// Mountain coordinates: x is a share of its width from the middle, y runs from 0 (summit) to 1 (foot). The summit stands right of the middle.
const ASPECT = 2.6, lean = v => .11 * (1 - v), half = v => .012 + .60 * v ** .78;
function trail() {
  const p = [[.05, .95]], N = 9, out = [];
  for (let i = 0; i < N; i++) { const v = mix(.885, .115, i / (N - 1)); p.push([lean(v) + (i % 2 ? -1 : 1) * Math.min(.20, .27 * v ** .72 + .01) * (.8 + .2 * Math.sin(i * 2.3)), v]); }
  p.push([lean(0), .016]);
  for (let i = 0; i < p.length - 1; i++) { const b = p[i], c = p[i + 1]; for (let k = 0; k < 22; k++) { const t = k / 22; out.push([mix(b[0], c[0], t * t * (3 - 2 * t)), mix(b[1], c[1], t)]); } }
  out.push(p.at(-1)); return out;
}
// A soft round spot, drawn once and reused: blurring on every frame would be too slow on a phone.
function spot(stops) { const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d'), l = q.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([a, v]) => l.addColorStop(a, v)); q.fillStyle = l; q.fillRect(0, 0, 128, 128); return c; }
const halo = rgb => spot([[0, `rgb(${rgb} / .9)`], [.16, `rgb(${rgb} / .5)`], [.48, `rgb(${rgb} / .13)`], [1, `rgb(${rgb} / 0)`]]);

// The still part of the picture: a dark silhouette in a few close tones. W and H in screen pixels.
function paint(W, H, pr) {
  const c = document.createElement('canvas'); c.width = Math.round(W * pr); c.height = Math.round(H * pr); const g = c.getContext('2d'), R = rng(91); g.scale(pr, pr); g.translate(W / 2, 0);
  const side = s => { const l = [[lean(0) * W + s * 3, 6]]; let v = .004; while (v < 1.01) { const x = (lean(v) + s * half(v)) * W; l.push([x + (R() - .5) * 13 * Math.min(1, v * 9), v * H]); v += .006 + R() * .011; if (R() < .22) { l.push([x + s * (6 + R() * 15) * Math.min(1, v * 6), v * H]); v += .003 + R() * .005; } } return l; };
  const L = side(-1), Q = side(1), run = l => l.forEach(p => g.lineTo(p[0], p[1])), all = () => { g.beginPath(); run(L); run([...Q].reverse()); g.closePath(); };
  const f = g.createLinearGradient(0, 0, 0, H); f.addColorStop(0, '#2a2030'); f.addColorStop(.28, '#1d1728'); f.addColorStop(.6, '#201c31'); f.addColorStop(1, '#2a273d'); all(); g.fillStyle = f; g.fill(); g.save(); all(); g.clip();
  const teeth = (v0, drop, x0, x1, style) => { g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1, 0); for (let x = x1, up = true; x > x0; x -= 9 + R() * 13, up = !up) g.lineTo(x, (v0 + .02 * Math.sin(x / W * 9)) * H + (up ? 0 : drop * (.4 + R() * .9))); g.lineTo(x0, v0 * H); g.closePath(); g.fillStyle = style; g.fill(); };
  teeth(.335, 62, -W * .6, W * .6, 'rgb(74 48 58 / .30)'); teeth(.15, 34, -W * .6, W * .6, 'rgb(120 104 128 / .22)');
  g.beginPath(); g.moveTo(lean(0) * W + 4, 0); for (let v = .01; v <= 1; v += .016) g.lineTo((lean(v) + half(v) * (.40 + .06 * Math.sin(v * 21)) + (R() - .5) * .02) * W, v * H); g.lineTo(W, H); g.lineTo(W, 0); g.closePath(); const r = g.createLinearGradient(0, 0, 0, H); r.addColorStop(0, 'rgb(17 24 62 / .62)'); r.addColorStop(.7, 'rgb(17 22 54 / .34)'); r.addColorStop(1, 'rgb(17 22 54 / 0)'); g.fillStyle = r; g.fill();
  g.lineCap = 'round'; for (let i = 0; i < 210; i++) { const v = .05 + R() * .9, x = (lean(v) + (R() * 2 - 1) * half(v)) * W, l = 14 + R() * 46, k = (x - lean(v) * W) / W; g.beginPath(); g.moveTo(x, v * H); g.quadraticCurveTo(x - 4 + k * 16, v * H + l * .5, x - 9 + k * 44, v * H + l); g.strokeStyle = R() < .72 ? 'rgb(9 8 20 / .34)' : 'rgb(170 160 200 / .07)'; g.lineWidth = .8 + R() * 1.2; g.stroke(); }
  g.restore(); return c;
}

export function mountClimb(canvas, { n, at, still = false, stops = 0, whole = false }) {   // stops: lamps on the trail when it is not one for each step; whole: start with the whole mountain in view
  const g = canvas.getContext('2d'), T = trail(), len = [0]; for (let i = 1; i < T.length; i++) len.push(len[i - 1] + Math.hypot(T[i][0] - T[i - 1][0], (T[i][1] - T[i - 1][1]) * ASPECT)); const L = len.at(-1);
  const point = k => { const d = clamp(k) * L; let i = 1; while (i < len.length - 1 && len[i] < d) i++; const t = (d - len[i - 1]) / (len[i] - len[i - 1] || 1); return [mix(T[i - 1][0], T[i][0], t), mix(T[i - 1][1], T[i][1], t), i]; };
  const R = rng(77), stars = Array.from({ length: 110 }, () => [R(), R() * 1.4, .4 + R() * .8, R() * TAU]), sparks = [];
  const gold = halo('244 214 150'), amber = halo('214 150 80'), star = halo('206 196 246');
  const hill = Array.from({ length: 41 }, (_, i) => .5 + .28 * Math.sin(i * .19 + 4) + .1 * Math.sin(i * .5)), firs = Array.from({ length: 16 }, () => [R(), 9 + R() * 17]);
  let w = 0, h = 0, pr = 1, W = 0, H = 0, cx = 0, art = null, k = at / n, cam = 0, from = null, last = performance.now(), raf = 0, dead = false, ring = 0, onStep = null, sweep = null, z = 1, bW = 0, bH = 0, zoom = null; const focus = .60, zAll = () => h * .60 / bH, scale = v => { z = v; W = bW * z * (1 + .75 * (1 - z) / Math.max(.05, 1 - zAll())); H = bH * z; };
  function size() { const b = canvas.getBoundingClientRect(); w = b.width; h = b.height; pr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.round(w * pr); canvas.height = Math.round(h * pr); const wide = w > 800; W = wide ? Math.min(w * .62, h * .95) : Math.max(w * 1.5, h * .8); H = W * ASPECT; bW = W; bH = H; cx = wide ? w * .66 : w * .5; art = paint(W, H, pr); if (whole) scale(zAll()); }
  const camAll = () => -h * .30, camFor = q => whole ? camAll() : clamp(point(q)[1] * H - h * focus, -h * .36, H - h * .86), X = x => cx + x * W, Y = y => y * H - cam;
  function stroke(a, b, style, width, dash) {   // the stretch of trail between two shares of its length
    if (b <= a) return; const p = point(a), q = point(b); g.beginPath(); g.moveTo(X(p[0]), Y(p[1])); for (let i = p[2]; i < q[2]; i++) if (len[i] > a * L) g.lineTo(X(T[i][0]), Y(T[i][1])); g.lineTo(X(q[0]), Y(q[1])); g.strokeStyle = style; g.lineWidth = width; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]);
  }
  const lamp = (im, x, y, r, a = 1) => { g.globalAlpha = a; g.globalCompositeOperation = 'lighter'; g.drawImage(im, x - r, y - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; };
  function burst(m, big) { const p = point(k); for (let i = 0; i < m; i++) { const a = Math.random() * TAU, v = (big ? 150 : 95) * (.15 + Math.random()); sparks.push({ im: star, x: p[0] * W, y: p[1] * H, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 14, t: 0, life: 1.6 + Math.random() * 2.2, r: 5 + Math.random() * 9 }); } }
  function bank(v, s, a) {   // a bank of cloud: a bumpy top that fades out below
    const y = Y(v); if (y < -190 || y > h + 60) return; const l = g.createLinearGradient(0, y - 26, 0, y + 150); l.addColorStop(0, `rgb(112 112 146 / ${a})`); l.addColorStop(.4, `rgb(84 82 116 / ${a * .55})`); l.addColorStop(1, 'rgb(84 82 116 / 0)'); g.fillStyle = l;
    for (const [m, dy] of [[1, 0], [.7, 13]]) { g.beginPath(); g.moveTo(-10, y + 160); for (let x = -10; x <= w + 10; x += 6) { const q = x * .021 * m + s * .035 * m + v * 40; g.lineTo(x, y + dy - 11 * Math.abs(Math.sin(q)) - 7 * Math.abs(Math.sin(q * 2.3 + 1)) - 5 * Math.sin(q * .37)); } g.lineTo(w + 10, y + 160); g.closePath(); g.fill(); }
  }

  function draw(now) {
    const s = now / 1000; g.setTransform(pr, 0, 0, pr, 0, 0);
    const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#050817'); sky.addColorStop(.45, '#0e1638'); sky.addColorStop(1, '#1d2b62'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
    const l = g.createRadialGradient(0, h * .6, 0, 0, h * .6, Math.max(w, h) * .6); l.addColorStop(0, 'rgb(44 66 158 / .55)'); l.addColorStop(1, 'rgb(44 66 158 / 0)'); g.fillStyle = l; g.fillRect(0, 0, w, h);
    g.fillStyle = '#dfe6ff'; for (const [x, y, r, p] of stars) { const yy = y * h - cam * .10; if (yy < -5 || yy > h) continue; g.globalAlpha = .25 + .4 * Math.sin(s * .9 + p) ** 2; g.beginPath(); g.arc(x * w, yy, r, 0, TAU); g.fill(); } g.globalAlpha = 1;
    if (z < .98 || whole) moon(1 - clamp((z - zAll()) / (1 - zAll()))); g.drawImage(art, cx - W / 2, Y(0), W, H); bank(.40, s, .34); bank(.74, -s, .36); if (z < .98) { const a = clamp((1 - z) * 2), y0 = Y(.80), y1 = Y(1.02), q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, 'rgb(21 23 46 / 0)'); q.addColorStop(1, `rgb(21 23 46 / ${a})`); g.fillStyle = q; g.fillRect(0, y0, w, h - y0); } summit(s); foot(s);
    g.lineCap = g.lineJoin = 'round'; const far = g.createLinearGradient(0, h * .16, 0, h * .5); far.addColorStop(0, `rgb(226 216 204 / ${w > 800 ? .46 : .1})`); far.addColorStop(1, 'rgb(226 216 204 / .5)'); stroke(k, 1, far, 1.7, [6, 8]);   // quiet behind the words
    const m = stops || n; for (let i = 1; i < m; i++) { const p = point(i / m), x = X(p[0]), y = Y(p[1]); if (y < -40 || y > h + 40) continue; const on = i / m <= k + 1e-4, q = .45 + .55 * z; lamp(on ? gold : amber, x, y, (on ? 24 : 19) * q, on ? .75 : .42); }
    g.globalCompositeOperation = 'lighter'; stroke(0, k, 'rgb(226 180 96 / .10)', 13); stroke(0, k, 'rgb(226 180 96 / .22)', 6.5); g.globalCompositeOperation = 'source-over'; stroke(0, k, '#e6cb8c', 2.9); stroke(0, k, 'rgb(255 246 220 / .75)', 1);
    const p = point(k), x = X(p[0]), y = Y(p[1]), be = 1 + .04 * Math.sin(s * 2.2); lamp(gold, x, y, 92 * be, .8); g.strokeStyle = 'rgb(232 206 146 / .85)'; g.lineWidth = 1.7; g.beginPath(); g.arc(x, y, 22 * be, 0, TAU); g.stroke();
    if (ring > 0) { g.globalAlpha = ring; g.beginPath(); g.arc(x, y, 22 + (1 - ring) * 100, 0, TAU); g.stroke(); g.globalAlpha = 1; }
    g.fillStyle = '#fbf6ea'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 - TAU / 4, r = i % 2 ? 5 : 15; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); g.fillRect(x - 5.2, y - 5.2, 10.4, 10.4);
    for (const q of sparks) { const a = Math.min(1, q.t * 6) * (1 - q.t / q.life); lamp(q.im, cx + q.x, q.y - cam, q.r * 1.9, a); }
  }
  function moon(a) { const x = w > 800 ? w * .84 : w * .80, y = h * .19, r = Math.min(30, w * .075); lamp(star, x, y, r * 4.2, .5 * a); g.save(); g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, .32 * TAU - 1.05, .32 * TAU + 2.62, false); g.arc(x + r * .42, y - r * .22, r * .84, .32 * TAU + 2.30, .32 * TAU - .74, true); g.closePath(); g.fillStyle = '#cfcaf0'; g.fill(); g.restore(); }
  function foot(s) {   // the camp where the trail starts, and dark hills in front
    const y = Y(.962); if (y > h + 200) return; const p = T[0], x = X(p[0]), yy = Y(p[1]); lamp(amber, x - 34, yy + 6, 74, .75 + .06 * Math.sin(s * 6)); lamp(gold, x - 34, yy + 6, 14, .9); g.fillStyle = '#17142a'; if (z > .7) for (const [dx, z] of [[-74, 1], [40, 1.25], [70, .8]]) { g.beginPath(); g.moveTo(x + dx - 17 * z, yy + 13); g.lineTo(x + dx, yy + 13 - 22 * z); g.lineTo(x + dx + 17 * z, yy + 13); g.closePath(); g.fill(); }
    const l = g.createLinearGradient(0, y, 0, y + 150); l.addColorStop(0, '#15172e'); l.addColorStop(1, '#0c0e20'); g.fillStyle = l; g.beginPath(); g.moveTo(0, h + 4); hill.forEach((v, i) => g.lineTo(i / 40 * w, y + 62 - v * 46)); g.lineTo(w, h + 4); g.closePath(); g.fill(); for (const [q, z] of firs) { const v = hill[Math.round(q * 40)], a = y + 66 - v * 46; g.beginPath(); g.moveTo(q * w - z * .26, a); g.lineTo(q * w, a - z); g.lineTo(q * w + z * .26, a); g.closePath(); g.fill(); }
  }
  function summit(s) {   // a small round tower on the top; its light grows when you get there
    const x = X(lean(0)), y = Y(.008), on = k > .999; if (y < -120 || y > h + 60) return; if (on) { const b = g.createLinearGradient(0, y - h * .5, 0, y); b.addColorStop(0, 'rgb(240 210 140 / 0)'); b.addColorStop(1, 'rgb(240 210 140 / .26)'); g.fillStyle = b; g.beginPath(); g.moveTo(x - 4, y - 12); g.lineTo(x - 54, y - h * .5); g.lineTo(x + 54, y - h * .5); g.lineTo(x + 4, y - 12); g.fill(); }
    lamp(gold, x, y - 13, on ? 120 : 56, on ? .9 : .7 + .06 * Math.sin(s * 2)); g.fillStyle = '#1b1626'; g.fillRect(x - 7, y - 18, 14, 24); g.beginPath(); g.moveTo(x - 9.5, y - 18); g.lineTo(x, y - 29); g.lineTo(x + 9.5, y - 18); g.closePath(); g.fill(); g.fillStyle = '#f0d596'; g.fillRect(x - 2.3, y - 13, 4.6, 7); g.strokeStyle = '#e6cb8c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y - 29); g.lineTo(x, y - 41); g.stroke();
  }
  function frame(now) {
    if (dead) return; const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
    if (from) { const t = clamp((now - from.t) / from.ms); k = mix(from.a, from.b, ease(t)); if (t > .04 && t < .96 && Math.random() < dt * 34) { const p = point(k); sparks.push({ im: gold, x: p[0] * W, y: p[1] * H, vx: (Math.random() - .5) * 26, vy: 8 + Math.random() * 24, t: 0, life: .7 + Math.random() * .8, r: 3 + Math.random() * 4 }); } onStep?.(k); if (t >= 1) { k = from.b; const done = from.done; from = null; ring = 1; burst(k > .999 ? 80 : 38, k > .999); done?.(); } }
    if (zoom) { const t = clamp((now - zoom.t) / zoom.ms), e = ease(t), p0 = camAll(); scale(mix(zoom.a, 1, e)); const u = clamp(point(k)[1] * H - h * focus, -h * .36, H - h * .86); cam = mix(p0, u, e); if (t >= 1) { const d = zoom.done; zoom = null; scale(1); d?.(); } } else if (sweep) { const t = clamp((now - sweep.t) / sweep.ms); cam = mix(sweep.a, camFor(k), ease(t)); if (t >= 1) { const d = sweep.done; sweep = null; d?.(); } } else cam += (camFor(k) - cam) * Math.min(1, dt * 7);
    ring = Math.max(0, ring - dt * .8); for (let i = sparks.length; i--;) { const q = sparks[i]; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= .97; q.vy = q.vy * .97 + 5 * dt; if (q.t > q.life) sparks.splice(i, 1); }
    draw(still ? 0 : now); raf = requestAnimationFrame(frame);
  }
  size(); cam = camFor(k); const fit = () => { const a = w, b = h; canvas.isConnected && size(); if (a !== w || b !== h) cam = camFor(k); }; addEventListener('resize', fit); raf = requestAnimationFrame(frame);
  return {
    // look: start at the summit and come down to where the person stands
    look(ms = 2600) { return new Promise(ok => { if (still) return ok(); cam = -h * .36; sweep = { t: performance.now() + 350, ms, a: cam, done: ok }; }); },
    to(m, step) { return new Promise(ok => { const b = clamp(m / n); if (still || Math.abs(b - k) < 1e-6) { k = b; step?.(k); return ok(); } sweep = null; onStep = step; from = { a: k, b, t: performance.now() + 500, ms: clamp(Math.abs(b - k) * 9000, 2200, 4600), done: ok }; }); },
    // near: from the whole mountain down to the person on the trail
    near(ms = 2400) { return new Promise(ok => { whole = false; if (still) { scale(1); cam = camFor(k); return ok(); } sweep = null; zoom = { t: performance.now(), ms, a: z, done: ok }; }); },
    goal(m, a = 0) { n = m; k = a / m; },
    destroy() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', fit); },
  };
}
