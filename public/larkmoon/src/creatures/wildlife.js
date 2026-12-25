// Instanced critters: one draw call per species, limbs move in the vertex shader.
import * as THREE from 'three';
import { U, LAYOUT, REGION, WORLD_R, QUALITY, heightAt, walkable, mulberry, clamp, damp, angleDelta, pathDist } from '../shared.js';
import { sph, lathe, cone, taper, limb, part, merge, creatureMat } from './rig.js';

// aAn = (kind, pivotY, pivotZ, sign): 1 leg swing, 2 neck, 3 wing. aI = (phase, amount, neck, -)
const P = (geo, color, o = {}) => { const g = part(geo, color, o), n = g.attributes.position.count, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set(o.an || [0, 0, 0, 0], i * 4); g.setAttribute('aAn', new THREE.BufferAttribute(a, 4)); return g; };
const HEAD = `attribute vec4 aAn; attribute vec4 aI;`;
const VERT = `
  if(aAn.x>.5){ if(aAn.x<2.5){ float an=aAn.x<1.5?sin(aI.x+aAn.w)*aI.y:aI.z; vec2 q=transformed.yz-aAn.yz; float cs=cos(an),sn=sin(an); transformed.yz=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y)+aAn.yz; }
  else { float an=(sin(aI.x)*aI.y+aI.z)*aAn.w; vec2 q=transformed.xy-vec2(0.,aAn.y); float cs=cos(an),sn=sin(an); transformed.xy=vec2(cs*q.x-sn*q.y,sn*q.x+cs*q.y)+vec2(0.,aAn.y); } }`;
const critterMat = side => creatureMat({ head: HEAD, vertex: VERT, key: 'critter' + (side || 0), side, rim: 0xffffff, rimK: .18, height: 1.4 });

function bunnyGeo() {
  const W = 0xdfd9d6, L = [1, .2, -.12, 0], N = [2, .3, .16, 1], g = [];
  g.push(P(sph(.2, 14, 10), W, { p: [0, .2, -.05], s: [.92, .92, 1.25], grad: [0xd8cdd0, .18, .02] }), P(sph(.07, 8, 6), 0xffffff, { p: [0, .22, -.31] }));
  g.push(P(sph(.145, 14, 10), W, { p: [0, .39, .18], s: [.98, .95, 1.05], an: N }), P(sph(.02, 6, 5), 0xef8f9c, { p: [0, .385, .335], an: N }));
  for (const s of [-1, 1]) {
    g.push(P(taper([[s * .05, .47, .14], [s * .075, .65, .1], [s * .1, .82, .03]], t => .055 * Math.sin(Math.PI * (t * .82 + .15)) + .004, 7, 7), W, { an: N }));
    g.push(P(taper([[s * .055, .5, .17], [s * .078, .65, .132], [s * .1, .77, .075]], t => .032 * Math.sin(Math.PI * (t * .85 + .1)) + .002, 6, 5), 0xf6a9b4, { an: N }));
    g.push(P(sph(.024, 8, 6), 0x2a1a22, { p: [s * .092, .42, .285], an: N }), P(sph(.09, 10, 8), W, { p: [s * .12, .13, -.12], s: [.75, 1.1, 1.3], an: L }), P(sph(.05, 8, 6), W, { p: [s * .11, .035, -.06], s: [.9, .6, 2], an: L }), P(sph(.045, 8, 6), W, { p: [s * .07, .05, .14], s: [.8, 1.1, 1.1], an: [1, .16, .12, 3.14] }));
  }
  return merge(g);
}
function deerGeo() {
  const F = 0xb8743f, L = 0xf3dcb8, D = 0x4a2f22, N = [2, .92, .36, 1], g = [];
  g.push(P(sph(.27, 16, 12), F, { p: [0, .85, 0], s: [.85, .92, 1.75], grad: [L, .72, .6] }), P(sph(.06, 8, 6), 0xffffff, { p: [0, .95, -.48], s: [1, 1.4, .8] }));
  for (let i = 0; i < 12; i++) g.push(P(sph(.022, 6, 5), L, { p: [(i % 2 ? 1 : -1) * (.09 + (i % 3) * .04), 1.055 - (i % 3) * .035, -.34 + i * .055], s: [1, .6, 1] }));
  g.push(P(taper([[0, .9, .34], [0, 1.12, .5], [0, 1.36, .58]], t => .135 - t * .05, 6, 9), F, { an: N }), P(sph(.125, 12, 10), F, { p: [0, 1.42, .64], s: [.9, .9, 1.15], an: N }), P(sph(.075, 10, 8), L, { p: [0, 1.375, .77], s: [.85, .75, 1.25], an: N }), P(sph(.025, 6, 5), D, { p: [0, 1.4, .865], an: N }));
  for (const s of [-1, 1]) {
    g.push(P(sph(.022, 8, 6), 0x1d1210, { p: [s * .1, 1.45, .69], an: N }), P(taper([[s * .09, 1.49, .57], [s * .2, 1.55, .54], [s * .29, 1.53, .53]], t => .05 * Math.sin(Math.PI * (t * .8 + .2)) + .004, 6, 6), F, { an: N }));
    g.push(P(taper([[s * .05, 1.5, .58], [s * .15, 1.7, .48], [s * .2, 1.9, .55]], t => .022 * (1 - t * .7), 7, 5), 0xe8d3a8, { an: N, emit: .12 }), P(taper([[s * .13, 1.67, .49], [s * .2, 1.73, .6], [s * .2, 1.82, .67]], t => .016 * (1 - t * .7), 5, 5), 0xe8d3a8, { an: N, emit: .12 }));
    for (const [z, ph] of [[.3, s > 0 ? 0 : 3.14], [-.33, s > 0 ? 3.14 : 0]]) { const an = [1, .74, z, ph]; g.push(P(limb(.56, .09, .045, .034, 8), F, { p: [s * .12, .74, z], an, grad: [0x8a5230, .5, .2] }), P(lathe([[0, .12], [.045, .12], [.036, .2]].map(p => [p[0], p[1] - .12]), 8), D, { p: [s * .12, .0, z], an }), P(limb(.12, .036, .034, .034, 6), D, { p: [s * .12, .16, z], an })); }
  }
  return merge(g);
}
function wingShape(pts, y, s, an, c1, c2) {
  const v = []; for (let i = 1; i < pts.length - 1; i++) for (const k of s > 0 ? [0, i, i + 1] : [0, i + 1, i]) v.push(pts[k][0] * s, y, pts[k][1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  return P(g, c1, { an: [3, y, 0, s], col: (c, x) => c.lerp(new THREE.Color(c2), clamp(Math.abs(x) * an)) });
}
const flyGeo = () => merge([P(sph(.02, 6, 5), 0x3b2a30, { s: [.7, .7, 3.4] }), ...[1, -1].flatMap(s => [wingShape([[0, .03], [.09, .13], [.17, .12], [.16, .03], [.07, -.01]], 0, s, 5, 0xffffff, 0xffffff), wingShape([[0, 0], [.1, -.02], [.125, -.09], [.06, -.13], [.01, -.05]], 0, s, 5, 0xffffff, 0xffffff)])]);
const birdGeo = () => merge([P(sph(.12, 10, 8), 0xffffff, { s: [.8, .75, 2] }), P(sph(.08, 8, 6), 0xffffff, { p: [0, .05, .24] }), P(cone(.03, .1, 4), 0xf2a33a, { p: [0, .05, .3], r: [Math.PI / 2, 0, 0] }), P(cone(.09, .24, 4), 0xdfe8f2, { p: [0, 0, -.18], r: [-Math.PI / 2, 0, 0], s: [1.3, .3, 1] }), ...[1, -1].map(s => wingShape([[0, .13], [.3, .16], [.68, .0], [.4, -.05], [0, -.1]], .03, s, 1.5, 0xffffff, 0x5f7f9c))]);

function herd(scene, geo, mat, n, shadow) {
  const g = geo, a = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aI', a);
  const m = new THREE.InstancedMesh(g, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = shadow; scene.add(m); return { m, a };
}
const mats = [], SEE_B = (QUALITY ? 90 : 34) ** 2, SEE_D = (QUALITY ? 110 : 56) ** 2;
export function createWildlife(scene) {
  const rnd = mulberry(77), o = new THREE.Object3D(), W = REGION.wild, ox = REGION.ox, oz = REGION.oz, R0 = WORLD_R, blocked = W ? W.blocked.map(b => ({ x: b.x + ox, z: b.z + oz, r: b.r })) : [...LAYOUT.cottages, LAYOUT.windmill, LAYOUT.pond, LAYOUT.cart, { x: LAYOUT.arena.x, z: LAYOUT.arena.z, r: 15 }];
  const solid = mats[0] ||= critterMat(), wings = mats[1] ||= critterMat(THREE.DoubleSide), list = [], hostScene = scene; scene = new THREE.Group(); hostScene.add(scene);
  const push = c => { for (const b of blocked) { const dx = c.x - b.x, dz = c.z - b.z, d = Math.hypot(dx, dz) || 1, r = b.r + 1.2; if (d < r) { c.x = b.x + dx / d * r; c.z = b.z + dz / d * r; } } const R = Math.hypot(c.x - ox, c.z - oz); if (R > R0 - 4) { c.x = ox + (c.x - ox) * (R0 - 4) / R; c.z = oz + (c.z - oz) * (R0 - 4) / R; } };
  const mk = (x, z, r, deer) => { const c = { hx: x, hz: z, x: x + (rnd() - .5) * r, z: z + (rnd() - .5) * r, yaw: rnd() * 6.28, goal: 0, t: rnd() * 3, hop: 0, len: 0, sp: 0, ph: rnd() * 6, neck: 0, nk: 0, s: .85 + rnd() * .35, scared: 0, deer, y: 0 }; push(c); list.push(c); return c; };
  const spots = W ? W.bunnies : [[-7, 37], [5, 43], [-9, 1], [9, -6], [-29, 40], [22, 27], [7, -42], [-44, -6]], per = QUALITY ? 4 : 3;
  const bunnies = spots.flatMap(s => Array.from({ length: per }, () => mk(s[0] + ox, s[1] + oz, 5, false))), deer = (W ? W.deer : [[20, 46], [23, 43], [-34, 62], [-31, 65], [30, -58], [-46, -48], [-43, -46]]).map(s => mk(s[0] + ox, s[1] + oz, 4, true));
  const B = herd(scene, bunnyGeo(), solid, bunnies.length, !!QUALITY), D = herd(scene, deerGeo(), solid, deer.length, true);
  const flies = Array.from({ length: QUALITY ? 48 : 24 }, () => { let x, z; do { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 80; x = ox + Math.cos(a) * r; z = oz + Math.sin(a) * r; } while (pathDist(x, z) > 16); return { x, z, p: rnd() * 60, r: 1 + rnd() * 2, h: .7 + rnd() * 1.1, s: .8 + rnd() * .6 }; });
  const F = herd(scene, flyGeo(), wings, flies.length, false), cols = W?.flies || [0xffffff, 0xffd34d, 0x7cc8ff, 0xff9ac4, 0xffa04d]; flies.forEach((f, i) => F.m.setColorAt(i, new THREE.Color(cols[i % 5])));
  const birds = Array.from({ length: 14 }, (_, i) => ({ f: i % 2, a: rnd() * .5 + (i % 2) * 2, r: 30 + rnd() * 9 + (i % 2) * 22, h: 17 + rnd() * 5 + (i % 2) * 6, p: rnd() * 9 })), V = herd(scene, birdGeo(), wings, birds.length, false);
  let t = 0;
  function walk(c, dt, pp) {
    const dx = c.x - pp.x, dz = c.z - pp.z, d = Math.hypot(dx, dz), fear = c.deer ? 9 : 4.6; c.t -= dt;
    if (d < fear) { c.scared = 1.6; c.goal = Math.atan2(dx, dz) + Math.sin(c.ph) * .4; } c.scared -= dt; const run = c.scared > 0;
    if (c.deer) {
      const want = run ? 7.5 : c.walk ? 1.1 : 0; if (c.t < 0 && !run) { c.walk = !c.walk && rnd() < .6; c.t = 2 + rnd() * 4; c.nk = c.walk ? 0 : rnd() < .65 ? 1.5 : 0; c.goal = Math.hypot(c.x - c.hx, c.z - c.hz) > 9 ? Math.atan2(c.hx - c.x, c.hz - c.z) : rnd() * 6.28; }
      if (run) c.nk = -.12; c.sp = damp(c.sp, want, 5, dt); c.ph += dt * (c.sp > .1 ? 3 + c.sp * 1.7 : 0); c.neck = damp(c.neck, c.nk, 4, dt); c.yaw += angleDelta(c.yaw, c.goal) * (1 - Math.exp(-(run ? 7 : 2) * dt) * 1) * (c.sp > .1 ? 1 : 0);
      c.y = run ? Math.abs(Math.sin(c.ph * .5)) * .35 * clamp(c.sp / 7) : 0;
    } else {
      if (c.hop > 0) { c.hop -= dt; if (c.hop <= 0) { c.hop = 0; c.sp = 0; c.t = run ? .03 : .3 + rnd() * 2.6; } }
      else if (c.t < 0 || (run && c.t < .2)) { c.len = run ? .27 : .34; c.hop = c.len; c.sp = run ? 6.8 : 1.7; if (!run) c.goal = Math.hypot(c.x - c.hx, c.z - c.hz) > 5 ? Math.atan2(c.hx - c.x, c.hz - c.z) + (rnd() - .5) : c.yaw + (rnd() - .5) * 2.4; }
      const k = c.hop > 0 ? 1 - c.hop / c.len : 0; c.y = Math.sin(k * Math.PI) * (run ? .42 : .24); c.yaw += angleDelta(c.yaw, c.goal) * (1 - Math.exp(-14 * dt)); c.ph += dt * .7; c.neck = c.hop > 0 ? -.12 : Math.sin(c.ph * 2.3 + c.hx) > .55 ? .3 : 0; c.k = k;
    }
    if (c.sp > .05) { const ox = c.x, oz = c.z; c.x += Math.sin(c.yaw) * c.sp * dt; c.z += Math.cos(c.yaw) * c.sp * dt; push(c); if (!walkable(c.x, c.z)) { c.x = ox; c.z = oz; c.goal += 2.2; } }
  }
  const put = (H, i, x, y, z, w) => { o.updateMatrix(); H.m.setMatrixAt(i, o.matrix); H.a.setXYZW(i, x, y, z, w); };
  o.rotation.order = 'YXZ';
  return { group: scene, dispose() { scene.removeFromParent(); for (const H of [B, D, F, V]) { H.m.geometry.dispose(); H.m.dispose(); } }, update(dt, pp, seen = () => true) {
    t += dt; const day = clamp(1 - U.uNight.value * 1.3);
    for (const c of list) walk(c, dt, pp);
    let nb = 0, nd = 0, close = !!QUALITY; // only the ones close enough to be seen are drawn
    for (let i = 0; i < bunnies.length; i++) { const c = bunnies[i]; if ((c.x - pp.x) ** 2 + (c.z - pp.z) ** 2 > SEE_B || !seen(c.x, c.z)) continue; const up = c.hop > 0 ? Math.cos(c.k * Math.PI) : 0, st = c.hop > 0 ? 1 + Math.sin(c.k * Math.PI) * .16 : 1 + Math.sin(t * 7 + i) * .012; o.position.set(c.x, heightAt(c.x, c.z) + c.y, c.z); o.rotation.set(-up * .35, c.yaw, 0); o.scale.set(c.s / Math.sqrt(st), c.s / Math.sqrt(st), c.s * st); put(B, nb++, c.hop > 0 ? c.k * 5 + 1 : 0, c.hop > 0 ? .9 : 0, c.neck, 0); }
    for (let i = 0; i < deer.length; i++) { const c = deer[i]; if ((c.x - pp.x) ** 2 + (c.z - pp.z) ** 2 > SEE_D || !seen(c.x, c.z)) continue; if (Math.hypot(c.x - pp.x, c.z - pp.z) < 16) close = true; o.position.set(c.x, heightAt(c.x, c.z) + c.y, c.z); o.rotation.set(c.y ? Math.cos(c.ph) * -.08 : 0, c.yaw, 0); o.scale.setScalar(c.s); put(D, nd++, c.ph, clamp(c.sp * .5) * (.35 + clamp(c.sp / 7) * .45), c.neck, 0); }
    B.m.count = nb; D.m.count = nd; D.m.castShadow = close; B.m.visible = nb > 0; D.m.visible = nd > 0;
    F.m.visible = day > .02; if (F.m.visible) for (let i = 0; i < flies.length; i++) { const f = flies[i], a = t * .45 + f.p, x = f.x + Math.sin(a) * f.r + Math.sin(a * 2.7) * .5, z = f.z + Math.cos(a * 1.3) * f.r + Math.sin(a * 3.1) * .4; o.position.set(x, heightAt(x, z) + f.h + Math.sin(a * 4.3) * .25, z); o.rotation.set(-.25, Math.atan2(Math.cos(a) * f.r, -Math.sin(a * 1.3) * 1.3 * f.r), 0); o.scale.setScalar(f.s * day * 1.25 + .001); put(F, i, t * 17 + f.p * 5, .95, .35, 0); }
    V.m.visible = day > .02; if (V.m.visible) for (let i = 0; i < birds.length; i++) { const b = birds[i], a = t * (b.f ? -.13 : .17) + b.a, cx = ox + (b.f ? 20 : -15), cz = oz + (b.f ? -20 : 8); o.position.set(cx + Math.cos(a) * b.r, b.h + Math.sin(t * .6 + b.p) * 1.2 + 4, cz + Math.sin(a) * b.r); o.rotation.set(0, b.f ? -a + Math.PI : -a, b.f ? .28 : -.28); o.scale.setScalar(1.3 * day + .001); put(V, i, t * 7 + b.p, .6 * clamp(Math.sin(t * .7 + b.p) + .75), .12, 0); }
    for (const H of [B, D, F, V]) { H.m.instanceMatrix.needsUpdate = true; H.a.needsUpdate = true; }
  } };
}
