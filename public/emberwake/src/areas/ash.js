// The ash desert, land of chapter 5: black dunes under a volcano, cut in two by a river of fire that parts round an island. Six ways over it, open ground on every side.
// createAsh(group, opts) answers to the game like every other land. Fire carries nobody: she cannot walk into it, it does nothing else.
import { THREE, Kit, noise, fbm, lerp, clamp, smooth, mulberry, L } from './wood-kit.js';
import { road, roadAt, segD, finish } from './engine.js';
import { landSteps } from './land.js';
import { MIST, dome, volcano } from './ash-kit.js';
const { sin, cos, abs, hypot, max, min, sqrt, PI } = Math, BOX = [-64, -152, 128, 176], ARRIVE = { x: 0, z: 8 }, NEXT = { x: 1, z: -110 };
// ---- the river of fire: it comes from the west, parts round the island and goes on to the east
const RIVERS = [[[-90, -28], [-60, -31], [-34, -33], [-16, -40], [-9, -52], [12, -58], [26, -50], [44, -56], [62, -51], [90, -54]], [[-16, -40], [-22, -56], [-16, -71], [2, -78], [20, -74], [31, -63], [28, -51]]];
export const riverD = (x, z) => { let d = 99; for (const r of RIVERS) for (let i = 0; i < r.length - 1; i++) d = min(d, segD(x, z, r[i], r[i + 1])[0]); return d < 12 ? d - 2.6 + (noise(x * .3, z * .3) - .5) * 2.4 : d - 2.6; };
// the ways over it, slabs of black stone from south to north: [x, about where the river is]; how long each must be is measured
const HALF = 1.45, TOP = .96, BRIDGES = [[-4.8, -53.5], [-31, -34], [17, -55.5], [37, -54], [-6, -75.5], [14, -75.5]].map(([x, z]) => { let z0 = z, z1 = z; const wet = q => [-1.6, 0, 1.6].some(o => riverD(x + o, q) < 1.15); while (wet(z1)) z1 += .25; while (wet(z0)) z0 -= .25; return { x, z0: z0 - .9, z1: z1 + .9 }; });
const bridgeD = (x, z) => { let d = 99; for (const b of BRIDGES) d = min(d, max(abs(x - b.x) - HALF, b.z0 - z, z - b.z1)); return d; }; // below 0: on the slabs
// ---- faint trails; everything between them is open ground too
const R = [road(1.2, [[0, 28, 0], [0, 8, 0], [2.2, -3, .2], [3.6, -10, .3], [4, -24, .5], [-1, -38, .4], [-4.8, -47, .15], [-4.8, -60, .15], [-5.6, -68, .15], [-6, -83, .15], [-3, -94, .5], [1, -104, .8], [1, -114, 1], [1, -156, 1.4]]),
  road(.85, [[3.4, -15, .4], [-10, -20, .5], [-22, -20, .5], [-30, -25, .2], [-31, -29, .15], [-31, -41, .15], [-33, -55, .4], [-29, -73, .6], [-17, -88, .6], [-3, -96, .5]]),
  road(.85, [[4, -17, .4], [17, -21, .6], [28, -31, .6], [36, -42, .2], [37, -48, .15], [37, -61, .15], [37, -75, .5], [28, -89, .6], [14, -98, .7], [1, -104, .8]]),
  road(.7, [[27, -30, .6], [19, -41, .3], [17, -48, .15], [17, -61, .15], [15, -66, .15], [14, -70, .15], [14, -83, .15], [10, -93, .5], [2, -102, .8]]), road(.7, [[-5.2, -64, .15], [4, -66.5, .2], [15, -66, .15]])];
export const camps = [[-22, -9], [24, -11], [-13, -31], [28, -39], [5, -67], [-32, -65], [-21, -96], [25, -96]].map(([x, z]) => ({ x, z, r: 3.4, kinds: [] })); // creatures of this land are not decided yet
// bundles of basalt: [x, z, how many columns, height]; those past the rim only stand against the sky
const BASALT = [[-13, -10, 22, 5.5], [15.5, -8, 24, 6], [-36, -12, 26, 8], [38, -20, 28, 9], [11, -36, 26, 7], [-39, -47, 26, 9], [23.5, -64, 14, 5], [-35, -83, 28, 10], [40, -84, 28, 11], [5.5, -90, 18, 6], [-10, -107, 26, 8], [15, -108, 28, 9]], AFAR = [[-52, -26, 30, 14], [53, -38, 30, 13], [-51, -68, 34, 15], [54, -70, 34, 14], [-34, -121, 34, 13], [31, -122, 34, 14], [-52, 2, 24, 9], [52, 0, 24, 9]], wide = n => .694 * sqrt(n) + .35;
const GATE = { x: 3.6, z: -10 }, FALLEN = [[2.8, 1.1, .4], [7.6, .9, 1.1], [6.2, .6, 2]].map(([x, w, a]) => ({ x, z: GATE.z + 3.2 + a, w, a })); // the two pillars, and what fell from the arch
// how far it is to the rim of the land, below 0 beyond it. Where she comes in and where she goes on the ground runs through
const pass = (x, z) => z > -50 ? abs(x - ARRIVE.x) - 4.4 : abs(x - NEXT.x) - 4.6;
const rim0 = (x, z) => min(41.5 + (noise(z * .13, 3) - .5) * 7 - x, x + 41.5 + (noise(z * .13, 17) - .5) * 7, z + 110.5 + (noise(x * .2, 9) - .5) * 6, 10.6 + (noise(x * .3, 5) - .5) * 1.4 - max(0, abs(x) - 6) * .06 - z);
const rim = (x, z) => max(rim0(x, z), z > 5 || z < -100 ? -pass(x, z) : -99);
const land = (x, z) => max(.6 - rim(x, z), z - ARRIVE.z - 4.4, NEXT.z - 2.6 - z);
const roomD = (x, z) => max(land(x, z), min(.4 - riverD(x, z), bridgeD(x, z))); // below 0: where she may go
const ledge = v => { const b = Math.floor(v); return b + smooth(.1, .8, v - b); };
function at(x, z) {
  const [rd, ry] = roadAt(R, x, z), r = riverD(x, z), s = rim(x, z), du = sin(x * .055 + z * .10 + fbm(x * .03, z * .03) * 7), lee = du > 0 ? du : du * .4; let y = lee * 1.9 + (fbm(x * .05, z * .05) - .5) * 2.5 + 1;
  for (const c of camps) { const d = hypot(x - c.x, z - c.z); if (d < 9) y = lerp(y, 1.1, smooth(9, 3, d) * .7); }
  y = lerp(y, ry + .8, smooth(8, .5, rd) * .75); let near = 0; for (const b of BRIDGES) { const d = max(0, hypot(max(0, abs(x - b.x) - HALF), max(0, b.z0 - z, z - b.z1))); if (d < 5) { const k = smooth(5, .8, d); near = max(near, k); } } y = lerp(y, TOP - .03, near);
  if (s < .9) { const e = .9 - s, n = noise(x * .3, z * .3 + 8), low = z > -5 ? smooth(-5, 3, z) : 0; y += min((ledge(e * .75 + n * 1.4) - ledge(n * 1.4)) * 1.25 + e * .18, 7 + n * 4) * lerp(1, .10, low); } // black ledges round the land; low in the south, where the camera stands
  y = lerp(-.55, y, smooth(-.3, lerp(2.6, 1, near), r));
  return { y, path: smooth(.35, -.3, rd + (fbm(x * .7 + 30, z * .7) - .5) * 1.9), pave: 0, water: clamp(r, -2.9, 2.9) };
}
const LIGHTS = RIVERS.flatMap(r => { const o = []; let left = 6; for (let i = 0; i < r.length - 1; i++) { const [a, b] = [r[i], r[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); for (; left < l; left += 13) o.push({ x: lerp(a[0], b[0], left / l), z: lerp(a[1], b[1], left / l) }); left -= l; } return o; }).filter(l => abs(l.x) < 60);
function* build(ctx) {
  const { map, lamps, scene } = ctx, y = map.ground, q = mulberry(23), kits = new Map(), kit = (x, z) => { const k = Math.floor(x / 28) + ',' + Math.floor(z / 28); return kits.get(k) || kits.set(k, new Kit()).get(k); }; let id = 0;
  yield; ctx.sky = dome(ctx); ctx.far = yield* volcano(ctx); yield;
  const BLACK = ['#4a3c40', '#3c3238', '#54444a'], rock = (x, z, s, sy = .9, up = .1) => kit(x, z).rock(x, y(x, z) + s * up, z, s, sy, ++id * 1.7, BLACK[id % 3]), solid = (x, z, r) => map.solids.push({ x, z, r });
  // kept clear: ways, bridges, camps, both ends, the gate
  const clear = (x, z, s) => roadAt(R, x, z)[0] > .5 + s && bridgeD(x, z) > 2 + s && !camps.some(c => hypot(x - c.x, z - c.z) < c.r + 1.5 + s) && !(abs(z - GATE.z) < 5 && abs(x - GATE.x) < 7), apart = (x, z, r) => !map.solids.some(o => { const d = hypot(o.x - x, o.z - z) - o.r - r; return d < 1.3; }); // either no gap or one she fits through
  // basalt: bundles of six-sided columns, broken off at different heights
  for (const [X, Z, n, h] of [...BASALT, ...AFAR]) { yield; for (let i = 0; i < n; i++) { const a = i * 2.4, d = .694 * sqrt(i), x = X + sin(a) * d, z = Z + cos(a) * d, H = max(.5, h * (1 - (d / 4.9) ** 2) * (.42 + q() * .75)), g = min(y(X, Z), y(x, z)) - .8; kit(X, Z).at(x, g, z, .2, (q() - .5) * .05, (q() - .5) * .05).cyl(0, 0, 0, .66, .62, H + .8, ['#6a5a64', '#584a56', '#77656c'][i % 3], L.rock, 6).end(); } solid(X, Z, wide(n)); }
  yield;
  // the gate: two pillars of black glass and what is left of the arch between them
  { const { x: rx, z } = GATE, K = kit(rx, z), GL = ['#4a4254', '#3a3444', '#5a5064']; for (const m of [-1, 1]) { const x = rx + m * 4.3, g = y(x, z); K.at(x, g - .5, z, 0, 0, -m * .05).cyl(0, 0, 0, 1.5, 1.35, 1.1, GL[0], L.stone, 8).cyl(0, 1.1, 0, 1.0, .82, 7.4, GL[1], L.stone, 8).cyl(0, 8.5, 0, 1.2, 1.3, .7, GL[2], L.stone, 8).end(); solid(x, z, 1.45); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; K.at(x + sin(a) * .93, g + 1.4 + i * .95, z + cos(a) * .93, a).box(0, 0, 0, .08, .5, .08, '#ff4a10', L.soft, { e: .9, shade: 0 }).end(); } lamps.push({ x, y: g + 4, z: z + .8, size: 7, c: [.13, .03, .004], k: .5, hex: '#ff6a20' }); }
    for (let i = 0; i < 11; i++) { if (i === 6 || i === 7) continue; const a = PI * (i + .5) / 11, x = rx - cos(a) * 4.3, Y = y(rx, z) + 8.6 + sin(a) * 3.5; K.at(x, Y - .6, z, 0, 0, a - PI / 2).box(0, 0, 0, 1.12, 1.25, 1.5, GL[i % 3], L.stone).end(); } for (const { x, z, w, a } of FALLEN) { K.at(x, y(x, z) - .15, z, a, .3, .2).box(0, 0, 0, w, w, w * 1.2, GL[1], L.stone).end(); solid(x, z, w * .72); } }
  yield;
  // the slabs over the fire
  for (const b of BRIDGES) { const n = Math.ceil((b.z1 - b.z0) / 1.12), st = (b.z1 - b.z0) / n, K = kit(b.x, (b.z0 + b.z1) / 2); for (let i = 0; i < n; i++) K.at(b.x + (q() - .5) * .3, TOP - .34, b.z1 - (i + .5) * st, (q() - .5) * .26, (q() - .5) * .05).box(0, 0, 0, 3.1 + q() * .55, .34, st * .95, BLACK[i % 3], L.stone).end(); yield; }
  // splinters of black glass, warm inside
  for (let i = 0; i < 90; i++) { if (i % 6 === 5) yield; const x = -40 + q() * 80, z = 6 - q() * 114, s = .5 + q() * 1.1, r = .75 * s; if (land(x, z) > -1.2 - r || !clear(x, z, r) || riverD(x, z) < 2.2 + r || !apart(x, z, r)) continue; for (let j = 0; j < 4; j++) { const g = new THREE.ConeGeometry(.30 * s, (1.6 + q() * 1.8) * s, 4); g.translate(0, .7 * s, 0); g.rotateZ((q() - .5) * 1.1); g.rotateX((q() - .5) * 1.1); g.translate(x + (q() - .5) * s, y(x, z), z + (q() - .5) * s); kit(x, z).add(g, j === 2 ? '#8a2f1e' : '#2a2430', L.metal, { e: j === 2 ? .25 : 0 }); } solid(x, z, r); }
  // stones: over the plain, along the river, along the rim
  for (let i = 0; i < 260; i++) { if (i % 8 === 7) yield; const x = -42 + q() * 84, z = 11 - q() * 122, s = .12 + q() * q() * .9, big = s > .3; if (riverD(x, z) < .5 + s || roadAt(R, x, z)[0] < .4 + s || big && (!clear(x, z, s) || riverD(x, z) < 2.2 + s || land(x, z) > -1.3 - s || !apart(x, z, s * .85))) continue; rock(x, z, s); if (big) solid(x, z, s * .85); }
  for (let i = 0; i < 420; i++) { if (i % 8 === 7) yield; const x = -58 + q() * 116, z = -26 - q() * 58, d = riverD(x, z); if (d > .05 && d < .75 && bridgeD(x, z) > .9) rock(x, z, .22 + q() * .3, .8, -.1); }
  for (let i = 0, n = 0; i < 5000 && n < 150; i++) { if (i % 40 === 39) yield; const x = -46 + q() * 92, z = 12.5 - q() * 128, d = rim(x, z); if (d < -1 || d > .45 || riverD(x, z) < .6 || abs(x) < 5.6 && (z > 5 || z < -100)) continue; const south = z > -2; n++; rock(x, z, south ? .3 + q() * .45 : .5 + q() * q() * 1.5, .9, .05); if (n % 4 === 3) yield; }
  yield;
  for (const l of LIGHTS) lamps.push({ x: l.x, y: .4, z: l.z, size: 9, c: [.10, .024, .003], k: .5, hex: '#ff6a20' });
  for (const [x, z] of [[8.5, -12], [-9, -24], [10, -45], [-19, -3], [9, 1], [-34, -72], [31, -79], [2, -99]]) lamps.push({ x, y: y(x, z) + .3, z, size: 4, c: [.09, .02, .004], k: .3, hex: '#ff6a20' });
  // the pieces are put together here, one at a time, not in after(), which cannot wait
  const mat = ctx.stuff('ash-rock', 1, { nfrag: `{ vec3 wN = inverseTransformDirection(normal, viewMatrix); vec2 q = floor(vW.xz * 24.) / 24.; float m = texture2D(uNoise, q * .16 + floor(vW.y * 24.) / 24. * .11).b * .7 + texture2D(uNoise, q * .05).r * .3, up = smoothstep(.35, .85, wN.y); if (vU.w < .01) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.090, .064, .062), step(1. - .42 * up, m) * .85); }` });
  for (const k of kits.values()) if (k.p.length) { yield; const o = new THREE.Mesh(k.geo(), mat); o.castShadow = o.receiveShadow = true; scene.add(o); }
}
export const spots = { arrive: ARRIVE, spawn: ARRIVE, next: NEXT, chests: [], beacons: [], climbs: [], bossGate: { x: 0, z: 9999 }, bossCentre: { x: 0, z: 9999 } };
const CRACK = `float cw = abs(texture2D(uNoise, px * .052 + (nB.rb - .5) * .02).r - .5), hot = smoothstep(.55, .72, texture2D(uNoise, px * .016 + .37).b);`;
const NAME = { id: 'ash', name: 'The Burning Sands' };
const ash = { id: 'ash', name: NAME.name, areaAt: () => NAME, box: BOX, spots, camps, roomD, dry: 1, tall: 1, void: 999, seed: 12, night: 1, fire: 1, shadow: 25, east: 1, pitch: 46, grain: .85, lean: 1, at, build, mist: MIST, fog: ['#0a1a20', 900, 1200, '#0a1a20'], flowers: [], uniforms: { uAir: { value: 60 } }, wind: [.12, .2, .5, 0], leaves: ['#3c705c'],
  sun: ['#b9a8d8', 2.6, [-6, 8, -3]], sky: ['#4c4668', '#3c1c18', 1.5], cover: ['#3a2c30', .5, 0],
  ground: `c = mix(vec3(.062, .052, .062), vec3(.135, .110, .118), smoothstep(.28, .72, big + rnd * .1)) * mix(vec3(1.), lay(px, 10.), .4); float rp = sin((px.y * 1.5 + px.x * .5 + (nA.r - .5) * 16.) * 2.4); c *= 1. + rp * .13 * (1. - m.g); ${CRACK} c = mix(c, c * .35, smoothstep(.030, .012, cw) * hot); float pt = smoothstep(.35, .62, m.g + rnd * .2); c = mix(c, mix(vec3(.150, .105, .092), vec3(.215, .152, .128), nB.r), floor(pt * 3. + .5) / 3. * .75); float cl = step(wn.y, .80 + (nB.b - .5) * .16); c = mix(c, mix(vec3(.055, .043, .048), vec3(.125, .095, .095), nB.r) * lay(side * .8, 3.), cl);`,
  groundGlow: `{ vec2 px = floor(vW.xz * 24.) / 24.; vec4 nB = texture2D(uNoise, px * .21); ${CRACK} float ho = hot * (1. - smoothstep(.2, .5, texture2D(uMask, maskUv(px)).g)); totalEmissiveRadiance += mix(vec3(1.0, .13, .012), vec3(2.0, .85, .18), smoothstep(.010, .0, cw)) * smoothstep(.017, .006, cw) * ho * 1.15 + vec3(.42, .06, .005) * smoothstep(.075, .0, cw) * ho * .45; float wd = texture2D(uMask, maskUv(vW.xz)).r * 6. - 3.; float l = smoothstep(.45, -.25, wd); if (l > 0.) { vec2 fl = vec2(-uTime * .012, uTime * .004); float a = texture2D(uNoise, px * .045 + fl).r, b = texture2D(uNoise, px * .13 + fl * 1.8).b, cr = smoothstep(.055, .006, abs(a - .5)) + smoothstep(.60, .78, b) * .45; diffuseColor.rgb *= 1. - l; totalEmissiveRadiance = mix(totalEmissiveRadiance, mix(vec3(.34, .030, .002), vec3(1.7, .52, .07), clamp(cr * cr, 0., 1.)), l); } }`,
  after(ctx) { ash.ctx = ctx; },
  air: [{ n: 300, size: .07, vert: 'p += vec3(sin(t + s * 40.) * .8 + t * .8, t * (.7 + s), cos(t * .7 + s * 50.) * .6); k = .6 + s * .8; c = vec4(vec3(1.6, .50, .10), .55 + .4 * sin(t * 5. + s * 60.));' }, { n: 420, size: .05, solid: 1, vert: 'p += vec3(t * (1.2 + s), -t * (.5 + s * .4), t * .3); k = .7 + s * .8; c = vec4(vec3(.34, .29, .29), .5);' }] };
export const createAsh = (...a) => finish(steps(...a));
export function* steps(scene, opts) {
  const w = yield* landSteps(scene, ash, opts), { ctx } = ash, { U } = w, D = new THREE.Vector3(), GLOW = new THREE.Color('#ff5a14'), near = LIGHTS.map(l => ({ ...l, d: 0 })); ash.ctx = null; let warm = false; yield;
  { const c = w.minimap, g = c.getContext('2d'), m = g.createImageData(c.width, c.height); for (let j = 0, i = 0; j < c.height; j++) for (let k = 0; k < c.width; k++, i += 4) { if (k % 64 === 63) yield; const x = BOX[0] + k / 2, z = BOX[1] + j / 2, d = roomD(x, z), n = ((k + j) & 1) * 4, o = riverD(x, z) < .4 && rim(x, z) > 0 && bridgeD(x, z) > 0 ? [214, 92, 30] : d > .5 ? [16, 14, 20] : d > -.3 ? [58, 46, 58] : ctx.map.sample(ctx.map.path, x, z) > .5 ? [140, 112, 104] : [88, 70, 84]; m.data.set([o[0] + n, o[1] + n, o[2] + n, 255], i); } g.putImageData(m, 0, 0); } // the small map in the colours of ash and fire
  const api = { far: 400, safe: () => null, warm() { warm = true; },
    heightAt: (x, z) => bridgeD(x, z) < .2 ? max(TOP, w.heightAt(x, z)) : w.heightAt(x, z),
    // 0..1: how far the camera of the game comes down when she arrives, so that she sees the gate and the volcano
    vista: p => smooth(-5, 2, p.z) * smooth(17, 9, abs(p.x)), view: { pitch: 51, fov: 36, up: 5.3, back: -20, far: 400 },
    update(dt, p, camera, h) { w.update(dt, p, camera, h);
      const e = warm || !camera || (camera.getWorldDirection(D), Math.asin(clamp(D.y, -1, 1)) + (camera.fov * .5 + 1) * PI / 180 > -.12); ctx.sky.visible = ctx.far.visible = e; warm = false; // from the play camera neither can be seen
      for (const l of near) l.d = hypot(l.x - p.x, l.z - p.z + 3); near.sort((a, b) => a.d - b.d); [0, 1, 2, 5].forEach((s, i) => { const l = near[i]; U.uDyn.value[s].set(l.x, 1, l.z, 13); U.uDynC.value[s].copy(GLOW).multiplyScalar(.75 * smooth(27, 18, l.d)); }); } }; // 4 is the flash of a blow
  const own = Object.getOwnPropertyDescriptors(api); return new Proxy(api, { get: (o, k) => k in own ? o[k] : w[k], has: (o, k) => k in own || k in w, set: (o, k, v) => { w[k] = v; return true; } });
}
