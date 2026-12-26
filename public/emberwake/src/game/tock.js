// Tock runs about in Locke Town. He comes round a corner, stops, looks at her and runs off; when she gets near him his glove pulls him back along his own way and he stands where he was three seconds ago, with a blow of light, and runs off another way. After the third time he waits for her and talks (S.f.tock counts, S.f.tockT: they have talked).
// createTock({ sprites, H, G, talk }): enter(world), leave(), spots(add), update() once a frame. He walks on a net of points a metre apart, only where she could walk too, and nothing of him stands in her way.
const SIZE = .58, RUN = 6.4, NEAR = 5, TIMES = 3, rnd = (a, b) => a + Math.random() * (b - a), any = l => l[Math.random() * l.length | 0], key = (x, z) => (x + 200) * 1000 + z + 200;
export function createTock({ sprites, H, G, talk }) {
  let W = null, a = null, net = null, todo = null, st = 'gone', t = 0, wait = 0, x = 0, z = 0, way = [], after = null, trail = [], back = 0, ghosts = [], ticks = 0, last = 0, safe = 0;
  const count = () => G.S.f.tock || 0, tame = () => count() >= TIMES, P = { x: 0, y: 0, z: 0 }, free = (x, z) => { P.x = x; P.z = z; P.y = W.heightAt(x, z); W.collide(P, .4); return Math.hypot(P.x - x, P.z - z) < .06; };
  const clean = () => { for (const g of ghosts) g.remove(); ghosts = []; };
  function leave() { clean(); a?.remove(); a = W = net = todo = null; st = 'gone'; }
  function enter(world) { leave(); W = world; a = sprites.make('tock'); a.scale = SIZE; a.glow = .3; a.group.visible = false; net = new Map(); const s = world.spots.spawn, x = Math.round(s.x), z = Math.round(s.z); todo = [[x, z]]; net.set(key(x, z), [x, z]); wait = 1.2; t = 0; last = G.T; }
  // the net grows a little every frame, from where she comes in
  function grow() { for (let n = 0; n < 40 && todo.length; n++) { const [i, j] = todo.pop(), h = W.heightAt(i, j); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = i + u, q = j + v, k = key(p, q); if (net.has(k) || q > 9 || !free(p, q) || !free(i + u / 2, j + v / 2) || Math.abs(W.heightAt(p, q) - h) > .6) continue; const c = [p, q]; net.set(k, c); todo.push(c); } } }
  const clear = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / .15); for (let i = 1; i < n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; }, far = c => Math.hypot(c[0] - H.p.x, c[1] - H.p.z);
  // all points one can reach from c, nearest first, without coming close to her
  function flood(c, keep) { const from = new Map([[key(...c), null]]), q = [c]; for (let n = 0; n < q.length; n++) for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(q[n][0] + u, q[n][1] + v), d = net.get(k); if (!d || from.has(k) || far(d) < keep) continue; from.set(k, q[n]); q.push(d); } return { q, from }; }
  function path(f, c) { const l = [c]; for (let n; (n = f.from.get(key(...l.at(-1)))) ; ) l.push(n); const o = [l[0]]; for (let i = 0; i < l.length - 1;) { let j = Math.min(l.length - 1, i + 9); while (j > i + 1 && !clear(l[i], l[j])) j--; o.push(l[i = j]); } return o; } // from c back to the start, corners cut where the ground is free
  function plan() {
    const half = Math.min(8, 4.2 * G.size.w / G.size.h / .46), l = [...net.values()].filter(c => { const d = far(c), dx = Math.abs(c[0] - H.p.x), dz = c[1] - H.p.z; return d > 6 && d < 9.5 && dx < half && dz < 4 && clear([H.p.x, H.p.z], c); }); if (!l.length) return false;
    const A = any(l), f = flood(A, NEAR + .7), out = f.q.filter(c => far(c) > 13 && far(c) < 26).slice(0, 260); if (out.length < 8) return false; const S = any(out), rest = out.filter(c => Math.hypot(c[0] - S[0], c[1] - S[1]) > 7), B = any(rest.length ? rest : out);
    way = path(f, S); after = path(f, B).reverse(); [x, z] = way.shift(); after.shift(); trail = [[x, z]]; return true;
  }
  const show = on => { a.group.visible = on; a.alpha = 1; }, pose = (n, speed = 1) => a.setAnim(n, { loop: true, speed }), put = () => a.group.position.set(x, W.heightAt(x, z), z);
  function gone(s) { st = 'gone'; t = 0; wait = s; show(false); clean(); }
  function walk(dt) { let d = RUN * dt; while (d > 0 && way.length) { const [u, v] = way[0], l = Math.hypot(u - x, v - z); if (l > .01) a.face((u - x) / l, (v - z) / l); if (l <= d) { x = u; z = v; way.shift(); d -= l; } else { x += (u - x) / l * d; z += (v - z) / l * d; d = 0; } const e = trail.at(-1); if (Math.hypot(e[0] - x, e[1] - z) > .3) { trail.push([x, z]); if (trail.length > 65) trail.shift(); } } return !way.length; }
  let own = false, urge = 0; // own: he did it for himself, nobody had come near
  function rewind(self) {
    own = !!self; st = 'back'; t = 0; back = trail.length - 1; ticks = 0; if (!own) { G.S.f.tock = count() + 1; G.save?.(); } const p = { x, y: W.heightAt(x, z) + 1, z }; a.flash('#ffd05c', .9); G.fx.pulse(p, '#ffae34', 3.2, 8); G.fx.flat({ x, y: p.y - .9, z }, 1.5, 5, '#ffc04a', .45, 0, 1, .08); for (let i = 0; i < 12; i++) { const q = i / 12 * 6.283; G.fx.bit({ x: x + Math.sin(q) * .7, y: p.y + Math.cos(q) * .7, z, vx: -Math.sin(q) * 1.6, vy: -Math.cos(q) * 1.6, life: .4, size: .13, c: G.fx.c3('#ffd05c'), cells: [4] }); } G.audio.sfx('evade', { pan: G.pan(p) });
    pose('tockR', 1.6); for (let i = 0; i < 4; i++) { const g = sprites.make('tock'); g.scale = SIZE; g.glow = .8; g.alpha = .9 - i * .15; g.aura('#8cc8ff', .42); g.setAnim('tockR', { loop: true, speed: .01 }); g.group.visible = false; ghosts.push(g); }
  }
  function update() {
    const dt = Math.min(.05, Math.max(0, G.T - last)); last = G.T; if (!W || !a) return; if (todo?.length) return grow(); if (a.waiting || !dt) return; t += dt; const d = Math.hypot(H.p.x - x, H.p.z - z), look = () => a.face((H.p.x - x) / (d || 1), (H.p.z - z) / (d || 1));
    if (st === 'gone') { if (t > wait) { if (G.calm || !plan()) { t = 0; wait = 1; return; } st = 'come'; t = 0; show(true); pose('tockR'); put(); } return; }
    if (st === 'back') { // the way he came, much faster, and paler and paler
      const T = .95, u = Math.min(1, t / T), at = i => trail[Math.max(0, Math.min(trail.length - 1, Math.round(i)))], i = back * (1 - u * u * (3 - 2 * u)); if (t > ticks * (.15 - ticks * .011)) { G.audio.sfx('ready', { pitch: (ticks % 2 ? 1.25 : 1.7) + ticks * .09, vol: 1.2 - u * .5, pan: G.pan({ x, z }) }); ticks++; }
      const [u0, v0] = at(i), [u1, v1] = at(i + 2), l = Math.hypot(u1 - u0, v1 - v0); x = u0; z = v0; if (l > .1) a.face((u1 - u0) / l, (v1 - v0) / l); put(); a.alpha = 1 - u * .5; ghosts.forEach((g, n) => { const m = i + (n + 1) * 3.2, [p, q] = at(m), [r, s] = at(m + 2), l = Math.hypot(r - p, s - q); g.group.visible = m < back + 1; g.group.position.set(p, W.heightAt(p, q), q); if (l > .1) g.face((r - p) / l, (s - q) / l); g.alpha = (.9 - n * .15) * (1 - u * .7); });
      if (u >= 1) { // there he stands, three seconds younger
        clean(); a.alpha = 1; const p = { x, y: W.heightAt(x, z), z }; G.fx.pulse({ ...p, y: p.y + 1 }, '#ffae34', 4, 9); G.fx.flat(p, 2.6, 7, '#ffc04a', .6, 0, 1, .1); a.flash('#ffd05c', .8); G.audio.sfx('slam', { pitch: 1.5, vol: .7, pan: G.pan(p) }); if (d < 7) G.shake?.(.25);
        const c = [Math.round(x), Math.round(z)]; if (!own && count() === TIMES || !net.has(key(...c))) { gone(2.5); return; } const f = flood(c, 2.5), l = f.q.filter(q => far(q) > 12), e = l.length ? any(l) : null; if (!e || f.q.length < 8) { gone(1.5); return; } way = path(f, e).reverse(); way.shift(); trail = [[x, z]]; st = 'off'; safe = G.T + 1.5; pose('tockR'); }
      return; }
    if (d < NEAR && !tame() && G.T > safe) return rewind();
    if (st === 'off' && trail.length > 24 && d < 15 && (urge += dt) > .5) { urge = 0; if (Math.random() < .5) return rewind(true); }
    if (st === 'come') { if (walk(dt)) { st = 'stand'; t = 0; wait = tame() && !G.S.f.tockT ? 10 : rnd(1.2, 2.2); pose('tock'); look(); } put(); }
    else if (st === 'stand') { look(); if (t > wait && !(tame() && !G.S.f.tockT && d < 6 && t < 25)) { st = 'off'; way = after; pose('tockR'); } }
    else if (st === 'off') { if (walk(dt) || d > 16) return gone(rnd(1.5, 4)); put(); }
  }
  // for the others who walk about: a way from where one is to a far place, or to a certain one; [] while the net is not ready
  function route(x, z, to) { if (!net || todo?.length) return []; const near = (x, z) => { let b = null, m = 1e9; for (const c of net.values()) { const l = Math.hypot(c[0] - x, c[1] - z); if (l < m) { m = l; b = c; } } return b; }, a = near(x, z); if (!a) return []; const f = flood(a, 0), l = to ? null : f.q.filter(c => { const l = Math.hypot(c[0] - x, c[1] - z); return l > 7 && l < 24; }), e = to ? near(to.x, to.z) : l.length ? any(l) : null; return !e || !f.from.has(key(...e)) ? [] : [...path(f, e).reverse(), ...(to ? [[to.x, to.z]] : [])]; }
  return { enter, leave, update, route, get state() { return { st, x, z, t, count: count(), net: net?.size, ready: !todo?.length, ghosts: ghosts.length, trail: trail.length, way: way.length, a }; }, soon() { if (st === 'gone') wait = 0; }, free: (u, v) => free(u, v),
    spots(add) { if (st === 'stand' && tame()) add({ x, z }, 2.4, 'Talk', () => talk(a, () => { G.S.f.tockT = 1; G.save?.(); t = 0; wait = 3; }), .5); } };
}
