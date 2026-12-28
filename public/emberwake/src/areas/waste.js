// The Storm Plain: a wide dead plain under a storm with one hole in it. Pale crags far apart, broken towers of a forgotten people, faint trails that part and meet again, room everywhere.
// createWaste(group, opts) answers to the game like every other land. No fires, no chests: she comes in from the south, crosses it whichever way she likes and leaves in the north on foot.
import { THREE, Kit, noise, fbm, lerp, clamp, smooth, mulberry, L } from './wood-kit.js';
import { road, roadAt, finish } from './engine.js';
import { landSteps } from './land.js';
import { dome, ridges, tower, MIST, TINT } from './waste-kit.js'; import * as SECRET from './waste-secret.js'; // the ways nobody shows her
const { sin, cos, abs, hypot, max, min } = Math, BOX = [-80, -180, 178, 208];
const NAME = { id: 'waste', name: 'The Storm Plain' }, ARRIVE = { x: 0, z: 8 }, NEXT = { x: 6, z: -157 };
// the places of the camps; no creatures yet (kinds: []). Planned: lance | maul | lance, lance | maul, lance | lance, maul | maul, lance, lance | maul, maul
export const camps = [[29, -21, 3], [-14, -35, 3], [-46, -50, 3.6], [12, -63, 3.6], [50, -58, 3.6], [-35, -129, 4], [33, -144, 3.8]].map(([x, z, r], i) => ({ x, z, r, kinds: { 1: ['bearer'], 2: ['long'], 4: ['bearer', 'shaman'], 5: ['long'] }[i] || [] })); // the others belong to the shamans
// the trails: one through the middle, one round the west, one round the east, and two that join them
const R = [
  road(1.1, [[0, 26, .4], [0, 14, .4], [1, 6, .6], [4, -10, .9], [5, -28, 1.2], [-2, -46, 1.5], [-10, -64, 1.8], [-8, -84, 2.2], [2, -104, 2.8], [8, -130, 3.4], [6, -148, 3.8], [6, -176, 4]]),
  road(.7, [[1.5, 0, .7], [-8, -14, .9], [-15, -30, 1.1], [-28, -44, 1.4], [-26, -60, 1.7], [-25, -74, 2], [-36, -90, 2.3], [-36, -110, 2.7], [-33, -128, 3.1], [-16, -148, 3.6], [5, -152, 3.9]]),
  road(.7, [[3.5, -8, .9], [15, -15, .9], [30, -22, 1], [46, -28, 1.2], [51, -44, 1.5], [49, -60, 1.7], [41, -78, 2.1], [32, -96, 2.6], [42, -110, 2.9], [43, -128, 3.3], [32, -144, 3.6], [7, -151, 3.9]]),
  road(.6, [[-28, -44, 1.4], [-37, -48, 1.4], [-46, -50, 1.4]]), road(.6, [[-25, -73, 2], [-9, -74, 2], [10, -65, 1.8], [24, -74, 2], [40, -79, 2.1]])];
// crags: [x, z, radius, height]
const CRAGS = [[-27, -26, 7, 9], [-35, -20, 5, 6], [31, -44, 8, 11], [39, -37, 5, 7], [-39, -66, 9, 13], [21, -84, 6, 7], [-22, -104, 8, 11], [47, -92, 9, 14], [-54, -34, 7, 10], [54, -10, 8, 10], [-50, -104, 9, 13], [30, -120, 8, 12], [-20, 9, 5, 4.5], [24, 6, 4.4, 4], [-3, -122, 5, 6], [-13, -137, 5, 7], [51, -134, 7, 10], [-55, -140, 7, 11]];
const TOWERS = [[14.5, -31, 0, 1], [-15, -52, .5, .62], [33, -66, 1, 1.25], [-30, -86, .2, 1.1], [12, -112, .7, 1.5], [-52, -78, .3, 1.2], [19, -137, 1.7, 1.2]]; // [x, z, turn, size]
const crag = (x, z) => { let y = 0, k = 9; for (const [a, b, r, h] of CRAGS) { const dx = x - a, dz = z - b, d0 = hypot(dx, dz); if (d0 > r * 2.2) continue; const an = Math.atan2(dx, dz), d = d0 / (r * (.74 + noise(cos(an) * 1.7 + a, sin(an) * 1.7 + b) * .52)); k = min(k, (d - 1) * r); if (d < 1.06) { const lump = .62 + noise(x * .42 + a, z * .42) * .5 + noise(x * 1.1, z * 1.1 + b) * .18; y = max(y, h * lump * smooth(1.06, .22, d)); } } return [y, k]; };
// above 0: beyond the rim of broken rock that ends the plain; two mouths lead through it, one in the south and one in the north
const smax = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return max(a, b) + h * h * k * .25; };
const rim = (x, z) => { const w = (noise(z * .07 + 9, x > 0 ? 5 : 31) - .5) * 13 + (noise(z * .33, x > 0 ? 15 : 41) - .5) * 3, v = (noise(x * .09 + 3, z > -70 ? 7 : 27) - .5) * (z > -70 ? 4 : 11) + (noise(x * .4, z > -70 ? 17 : 37) - .5) * 2, s = max(abs(x - ARRIVE.x) - 4.2, z - 15), n = max(abs(x - NEXT.x) - 4.2, -165 - z);
  return min(smax(abs(x) - 62 + w, max(z - 7.5 + v, -149 - z + v), 14), s < 9 && z > -20 ? s : 9, n < 9 && z < -120 ? n : 9); };
const roomD0 = (x, z) => max(.2 - crag(x, z)[1], rim(x, z), ...TOWERS.map(([a, b, , s]) => 2.2 * s - hypot(x - a, z - b))), roomD = (x, z) => min(roomD0(x, z), SECRET.d(x, z)); // below 0: where she may go
// The camera looks down from the south: rock may only be so high that it does not hide the ground behind it. South faces stand steep, the backs fall away
const CLEAR = .92, behind = (x, z, h) => { for (let k = .5; k < h / CLEAR; k += .6) if (rim(x, z - k) < 0 && crag(x, z - k)[1] > .2) return min(h, k * CLEAR + .25); return h; };
const plain = (x, z) => 1.2 + max(0, -z) * .024 + (fbm(x * .028 + 3, z * .028) - .5) * 7 + (noise(x * .14, z * .14 + 5) - .5) * .8;
for (const c of camps) c.y = plain(c.x, c.z);
function at0(x, z) {
  const [rd, ry] = roadAt(R, x, z), [cy, ck] = crag(x, z), e = rim(x, z); let y = lerp(plain(x, z), ry + .6, smooth(7.5, .5, rd) * .7), h = ck < .6 ? cy : 0;
  for (const c of camps) { const d = hypot(x - c.x, z - c.z); if (d < 9) y = lerp(y, c.y, smooth(9, 4, d) * .7); }
  if (e > 0) { const lump = noise(x * .10 + 60, z * .10) * .8 + noise(x * .38, z * .38 + 20) * .45, up = (1.2 + 8.5 * lump * lump) * smooth(0, 4.5, e); h = max(h, z > 2 ? min(1.1, up * .3) + smooth(10, 24, e) * .4 : up); }
  if (z < -140) h *= smooth(4.4, 9, abs(x - NEXT.x)); // the way out stays open to the eye as well
  if (h > .3) h = behind(x, z, h);
  return { y: y + h, path: rd > 3 ? 0 : smooth(.35, -.3, rd + (fbm(x * .7 + 30, z * .7) - .5) * 1.9), pave: 0, water: 2.9 };
}
let G0 = null; // the heights before the secret ways were laid over them
function at(x, z) { const o = at0(x, z), i = (x - BOX[0]) * 4, j = (z - BOX[1]) * 4; if (G0 && i % 1 === 0 && j % 1 === 0) G0[j * (BOX[2] * 4 + 1) + i] = o.y; o.y = SECRET.ground(x, z, o.y, roomD0(x, z)); return o; }
const GRASS = [[92, 122, 96], [120, 146, 108], [78, 104, 90]], PALE = ['#b9b7a4', '#c6c3ae', '#a5a493', '#adab9c'];
function* build(ctx) {
  const { map, grass, rnd: r } = ctx, was = (x, z) => map.sample(G0, x, z), y = was, now = map.ground, q = mulberry(41), kits = new Map(), top = new Kit(), kit = (x, z) => { if (SECRET.skip(x, z, was(x, z), now(x, z))) return SECRET.roof(x, z) ? top : new Kit(); const k = Math.floor(x / 36) + ',' + Math.floor(z / 36); return kits.get(k) || kits.set(k, new Kit()).get(k); }; let id = 0;
  ctx.sky = dome(ctx); yield; ctx.far = yield* ridges(ctx);
  // a stone one sees is a stone one walks round; only the small ones are stepped over
  const rock = (x, z, s, sy = .85, up = .1) => { kit(x, z).rock(x, y(x, z) + s * up, z, s, sy, ++id * 1.7, PALE[id % 4]); if (s > .32 && roomD0(x, z) < s) map.solids.push({ x, z, r: s * .8 }); };
  const free = (x, z, s) => roadAt(R, x, z)[0] > .8 + s && !camps.some(c => hypot(x - c.x, z - c.z) < c.r + 3.5) && hypot(x - ARRIVE.x, z - ARRIVE.z) > 5;
  for (const [a, b, rr] of CRAGS) { yield; for (let i = 0; i < 30; i++) { const an = q() * 6.283, d = Math.sqrt(q()) * rr, s = .9 + q() * q() * 2.1; rock(a + sin(an) * d, b + cos(an) * d, s, 1 + q() * .7, -.1); if (i % 10 === 9) yield; } for (let i = 0; i < 12; i++) { const an = q() * 6.283, d = rr * (1.05 + q() * .8), s = .2 + q() * q() * .9, x = a + sin(an) * d, z = b + cos(an) * d; if (free(x, z, s)) rock(x, z, s); } }
  const TD = '#7f8881', TW = '#9fa79f';
  for (const [x, z, ry, s] of TOWERS) { yield; tower(kit(x, z), x, y(x, z), z, ry, s, q); map.stamp(x, z, 1.9 * s); yield;
    for (let i = 0; i < 5; i++) { const a = ry + 1.1 + i * .22, d = (3.6 + i * 1.5) * s, X = x + sin(a) * d, Z = z + cos(a) * d; kit(X, Z).at(X, y(X, Z) + .35 * s, Z, a + q() * .5, 1.5 + q() * .16).cyl(0, -.5, 0, .92 * s, .88 * s, 1.15 * s, TW, L.stone, 8).end(); map.solids.push({ x: X, z: Z, r: .9 * s }); }
    for (let i = 0; i < 9; i++) { const a = q() * 6.283, d = (2 + q() * 4) * s, X = x + sin(a) * d, Z = z + cos(a) * d; kit(X, Z).at(X, y(X, Z) - .1, Z, q() * 6, q() * .4, q() * .4).box(0, 0, 0, .5 + q() * .6, .35 + q() * .3, .5 + q() * .5, TD, L.stone).end(); map.solids.push({ x: X, z: Z, r: .45 }); } }
  // ---- stones lying about on the plain, and broken rock along its rim
  for (let i = 0; i < 270; i++) { if (i % 20 === 0) yield; const x = -64 + q() * 128, z = 12 - q() * 168, s = .12 + q() * q() * .7; if (free(x, z, s) && rim(x, z) < 1) rock(x, z, s); }
  for (let i = 0, n = 0; i < 9000 && n < 300; i++) { if (i % 60 === 0) yield; const x = -76 + q() * 152, z = 18 - q() * 184, e = rim(x, z); if (e < .3 || e > 6 || abs(x - ARRIVE.x) < 7 && z > 0 || abs(x - NEXT.x) < 7 && z < -140) continue; const s = .5 + q() * q() * (z > 2 ? .7 : 2.2); n++; rock(x, z, s, 1 + q() * .5, -.1); }
  for (let i = map.solids.length - 1; i >= 0; i--) { const o = map.solids[i]; if (SECRET.skip(o.x, o.z, was(o.x, o.z), now(o.x, o.z), .1)) map.solids.splice(i, 1); }
  yield* SECRET.build(ctx, { was, kit: (x, z) => { const k = Math.floor(x / 36) + ',' + Math.floor(z / 36); return kits.get(k) || kits.set(k, new Kit()).get(k); }, top, camps }); G0 = null; ctx.top = top.geo();
  ctx.geos = []; for (const k of kits.values()) { yield; ctx.geos.push(k.geo()); }
  for (let i = 0; i < 122000; i++) { if (i % 1500 === 0) yield; const x = -66 + r() * 132, z = 15 - r() * 177, n = noise(x * .10 + 5, z * .10), c = noise(x * .45, z * .45); if (n * .6 + c * .5 < .56 + r() * .12 || map.sample(map.path, x, z) > .25 || crag(x, z)[1] < .2 || rim(x, z) > .3) continue; const v = .8 + r() * .4; grass.push({ x, y: now(x, z) - .03, z, w: r(), a: r() * 6.28, h: .22 + c * .5, c: GRASS[i % 3].map(a => a * v).concat(255) }); }
}
const FAR = { x: 0, z: 9999 }, DOWN = .5; // the whole plain is played with the camera a little lower: 'malo 3D', the user's pick
export const spots = { arrive: ARRIVE, spawn: ARRIVE, next: NEXT, chests: SECRET.chests, beacons: [], climbs: [], bossGate: FAR, bossCentre: FAR };
const def = { ...NAME, areaAt: () => NAME, box: BOX, spots, camps, roomD, mapD: roomD0, dry: 1, tall: 1, void: 999, seed: 12, night: .9, fire: 1, shadow: 25, east: 1, pitch: 46, grain: .85, lean: 1, at, build, mist: MIST, sun: ['#cfeedd', 4.4, [-4, 8, -6]], sky: ['#4c6a70', '#2c3630', 1.35], fog: ['#2a2c18', 900, 1200, '#2a2c18'], cover: ['#3f4f45', .34, 0], wind: [.12, .2, .5, 0], leaves: ['#6c7048', '#747850', '#646840'], flowers: [], uniforms: { uAir: { value: 60 } },
  ground: /* glsl */`c = mix(vec3(.175, .162, .108), vec3(.285, .262, .180), smoothstep(.28, .72, big + rnd * .1)); c = mix(c, vec3(.150, .160, .085), smoothstep(.50, .70, nA.b) * .6) * mix(vec3(1.), lay(px, 10.), .6);
    float ck = smoothstep(.035, .0, abs(texture2D(uNoise, px * .11).r - .5)) * smoothstep(.45, .65, big); c *= 1. - ck * .32;
    float pt = smoothstep(.35, .62, m.g + rnd * .2); c = mix(c, mix(vec3(.33, .295, .21), vec3(.42, .375, .27), nB.r), floor(pt * 3. + .5) / 3. * .7);
    float cl = step(wn.y, .80 + (nB.b - .5) * .16); c = mix(c, mix(vec3(.27, .268, .225), vec3(.50, .49, .42), nB.r) * lay(side * .8, 3.), cl); c *= vec3(${TINT});`,
  after(ctx) { const { scene } = ctx; ctx.blades = scene.children.filter(o => o.geometry?.isInstancedBufferGeometry); // the grass, still without the other instanced things
    const mat = ctx.stuff('waste-rock', 1, { nfrag: `{ vec3 wN = inverseTransformDirection(normal, viewMatrix); vec2 q = floor(vW.xz * 24.) / 24.; float m = texture2D(uNoise, q * .16 + floor(vW.y * 24.) / 24. * .11).b * .7 + texture2D(uNoise, q * .05).r * .3, up = smoothstep(.35, .85, wN.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .20, .10), step(1. - .42 * up, m) * .8); }` });
    for (const g of ctx.geos) { const o = new THREE.Mesh(g, mat); o.castShadow = o.receiveShadow = true; scene.add(o); } ctx.geos = null; ctx.lid = new THREE.Mesh(ctx.top, mat); ctx.lid.castShadow = ctx.lid.receiveShadow = true; scene.add(ctx.lid); ctx.secret = SECRET.after(ctx); def.ctx = ctx; },
  air: [{ n: 260, size: .045, solid: 1, vert: 'p += vec3(t * (1.6 + s), sin(t * .8 + s * 30.) * .4, t * .3); k = .7 + s * .8; c = vec4(vec3(.62, .58, .38), .35);' }] };
export const createWaste = (...a) => finish(steps(...a));
export function* steps(scene, opts) {
  G0 = new Float32Array((BOX[2] * 4 + 1) * (BOX[3] * 4 + 1)); const w = yield* landSteps(scene, def, opts), { ctx } = def, D = new THREE.Vector3(); def.ctx = null; let warm = false, down = DOWN, wide = 1;
  // how far the camera may come down here: a crag or a tower between it and her lifts it again, so that she is always seen
  const open = p => { if (SECRET.inside(p)) return 0; let s = 0; const y = w.heightAt(p.x, p.z) + .6; for (let k = 1; k < 24; k += 1) for (const a of [-1.2, 0, 1.2]) s = max(s, (w.heightAt(p.x + a, p.z + k) + (k > 2 ? .5 : 0) - y) / k); for (const [x, z, , t] of TOWERS) { const k = z - p.z; if (k > 0 && k < 24 && abs(x - p.x) < 1.9 * t + 1) s = max(s, (9 * t + w.heightAt(x, z) - y) / k); } return clamp((46 - Math.atan(s) * 57.3 - 2) / 39, 0, DOWN); };
  const api = { get far() { return wide > .01 ? 420 : 130; }, safe: () => null, look: null, peril: (p, dt) => ctx.secret.storm.step(dt, p), secret: ctx.secret, warm() { warm = true; },
    // 0..1: how far the camera of the game comes down, so that she sees the whole plain and the sky when she arrives
    vista: p => max(down, wide = smooth(-7, 3, p.z) * smooth(20, 11, abs(p.x))), view: { pitch: 39, fov: 24, up: 5.6, back: -9, far: 420 },
    update(dt, p, camera, h) { w.update(dt, p, camera, h); down += (open(p) - down) * (1 - Math.exp(-dt * 3)); ctx.lid.visible = !SECRET.inside(p); const low = warm || !camera || (camera.getWorldDirection(D), Math.asin(clamp(D.y, -1, 1)) + (camera.fov * .5 + 1) * Math.PI / 180 > -.20); warm = false;
      ctx.sky.visible = ctx.far.visible = low; // nothing of the sky can be seen from the play camera
      if (camera) for (const m of ctx.blades) { const c = m.geometry.boundingSphere.center; m.visible = hypot(c.x - p.x, c.z - p.z) < (wide > .01 ? 50 : 40); } } };
  const own = Object.getOwnPropertyDescriptors(api); return new Proxy(api, { get: (o, k) => k in own ? o[k] : w[k], has: (o, k) => k in own || k in w, set: (o, k, v) => { w[k] = v; return true; } });
}
