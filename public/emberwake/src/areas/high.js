// The Highlands, the last piece of forest before the winter: out of the dark wood onto wide open heights over the cloud. Long grass in the wind, loose groves of pine, grey rock, far blue mountains; in the north the grass goes over into the first snow.
// createHigh(group, opts) answers to the game like every other land. No fires, no chests: she walks through.
import { THREE, Kit, noise, fbm, lerp, clamp, smooth, mulberry, L, AIR, sky, cloudSea } from './wood-kit.js';
import { road, roadAt } from './engine.js';
import { landSteps } from './land.js';
import { finish } from './engine.js';
import { north } from './cliff.js'; import { clearPlace, dressPlace, partsOf } from '../game/riddle-places.js';
import { ledges, chests, climbs, build as hiddenWays } from './high-secret.js';
import { makePond, pondWater, pondBank, fishingPlace } from './pond.js';
const { sin, cos, abs, hypot, max, min, exp } = Math;
const CLOUD = -6.2, BOX = [-48, -224, 96, 256];
const R = [road(.8, [[-.4, 15, .2], [.2, 9, .3], [.9, 0, .8], [2.4, -10, 1.2], [.8, -20, 1.6], [-3.4, -30, 2.2], [-4.6, -40, 2.8], [.2, -50, 3.6], [5.6, -58, 4.4], [6.4, -68, 5.2], [3, -77, 5.8], [1, -86, 6.1]])];
export const camps = [{ x: 15, z: -21, r: 3, kinds: ['griffin'] }, { x: -17, z: -41, r: 3.4, kinds: ['griffin', 'griffin'] }, { x: 18, z: -53, r: 3.4, kinds: ['griffin', 'griffin'] }, ...north.camps];
const RAMS = [[13, -6, 1], [-20, -21, 2], [6, -24, 2], [-10, -37, 2], [-20.5, -48, 2], [6.5, -48.5, 2], [10, -58, 3], [24, -57, 2], [3, -71, 3], [-17, -71.5, 2], [0, -79.5, 3]].map(([x, z, n]) => ({ x, z, r: 3, kinds: Array(n).fill('knell') })); // not among `camps`: the ground is laid out by those
const EDGE = { x: .9, z: -84.2 };
// groves of pine and tors of grey rock, both [x, z, radius]; one walks round them on every side, only those on the rim lean out over the cloud
const GROVES = [[-13.5, -12.5, 4.2], [9.5, -33, 4.3], [-8.4, -55, 4.5], [22.5, -36, 3.8], [-20.5, -63, 4.3], [17, -73, 3.8], [-31, -18, 4.6], [33, -45, 4.6], [32, -10, 4.4], [-30, -78, 3.8]];
const TORS = [[-9.4, -27.5, 2.5], [4.6, -43, 2.4], [25.4, -13, 2.7], [-27, -52, 2.6], [-8.6, -76, 2.6], [25.4, -65.5, 2.5], [-24.4, -4.6, 2.5]];
// steps of bare rock that look to the south: [x from, x to, z, height]; round both ends the ground rises gently
const STEPS = [[-27, -11.5, -30.6, 1.9], [10, 26, -42, 2.0], [-13, 2, -64, 1.7]], stepZ = (s, x) => s[2] + sin(x * .5 + s[0]) * .8 + (noise(x * .6, s[2]) - .5) * 1.4, stepK = (s, x) => smooth(s[0], s[0] + 5, x) * smooth(s[1], s[1] - 5, x);
// islands of rock out in the cloud: [x, z, radius, top]
const STACKS = [[-43, -30, 3.4, -.6], [-41.5, -60, 2.8, 1.6], [43, -27, 3.2, -1.2], [43.5, -62, 3.6, 1.2]];
// how far it is to the rim over the cloud, below 0 beyond it
const rim = (x, z) => { const b = 22 * smooth(-7, 5, z), e = 32 + 3 * sin(z * .085 + 1) + (noise(z * .22, 3) - .5) * 5 + b, w = -32 - 3 * sin(z * .075 + 2.4) - (noise(z * .22, 17) - .5) * 5 - b, n = -87.4 + 13 * smooth(9, 30, abs(x - 1)) + (noise(x * .3, 9) - .5) * (1.2 + 3 * smooth(3, 7, abs(x - 1))) + (noise(x * 1.1, 4) - .5) * .7; return min(e - x, x - w, z - n); };
const edgeOfWood = x => -1.4 + 15 * exp(-((x / 8.5) ** 4)) + (noise(x * .35 + 4, 2) - .5) * 4 * smooth(5, 9, abs(x));
const walk1 = (x, z, stand = GROVES) => { let d = max(1.3 - rim(x, z), abs(x) - 34, (z - edgeOfWood(x)) * .7); for (const [a, b, r] of stand) d = max(d, r - hypot(x - a, z - b)); for (const [a, b, r] of TORS) d = max(d, r - hypot(x - a, z - b)); return d + (noise(x * .8 + 4, z * .8) - .5) * .7; };
const stepD = (x, z) => { let d = -9; for (const s of STEPS) if (x > s[0] && x < s[1] && s[3] * stepK(s, x) > .75) d = max(d, .75 - abs(z - stepZ(s, x))); return d; };
const walk = (x, z) => max(walk1(x, z), stepD(x, z)), room0 = (x, z) => min(z < -95 ? 9 : TARN.near(x, z) ? max(walk1(x, z, OPEN), stepD(x, z), .3 - TARN.d(x, z)) : walk(x, z), z < -84 ? north.roomD(x, z) : 9); // below 0: where she may go
const snowAt = (x, z) => smooth(-50, -80, z + (fbm(x * .12 + 7, z * .12) - .5) * 16);
// the tarn lies where the third of the groves would stand, just before the first snow
const OPEN = GROVES.filter((_, i) => i !== 2), TARN = makePond({ x: -8.4, z: -55.2, a: 4.6, b: 3.2 }, (x, z) => at(x, z, true).y), FISH = TARN.fish(1);
function at(x, z, dry) {
  if (z < -160) return north.at(x, z);
  const s = rim(x, z), [rd, ry] = roadAt(R, x, z); let y = .9 + max(0, -z) * .062 + (fbm(x * .055 + 3, z * .055) - .5) * 6.4 + (noise(x * .2, z * .2 + 5) - .5) * .7;
  y = lerp(y, ry, smooth(9, .5, rd) * .85); for (const c of camps) { const d = hypot(x - c.x, z - c.z); if (d < 11) y = lerp(y, 1.2 + -c.z * .062, smooth(11, 5, d) * .8); }
  y = lerp(y, 6, smooth(8, 3, hypot(x - 1, z + 85))); for (const [a, b, r] of TORS) y += .7 * smooth(r + 2.4, r - .8, hypot(x - a, z - b));
  for (const q of STEPS) if (x > q[0] && x < q[1]) { const u = stepZ(q, x) - z; y += q[3] * stepK(q, x) * smooth(-.45, .45, u) * smooth(14, 1.5, u); }
  if (!dry) y = TARN.ground(x, z, y);
  if (s < .9) { const e = .9 - s, n = noise(x * .3, z * .3 + 8), q = floorStep(e * (.95 + n * .6) + n * 1.4) - floorStep(n * 1.4); y = max(y - e * .35 - q * 1.35, -14); }
  for (const [a, b, r, top] of STACKS) { const d = hypot(x - a, (z - b) * 1.1) + (noise(x * .5, z * .5) - .5) * 1.8 - r; if (d < 5) y = max(y, top - max(0, d + r) * .16 - max(0, d) * 4.2); }
  return { y, path: smooth(.3, -.3, rd + (fbm(x * .7 + 30, z * .7) - .5) * 1.5), pave: snowAt(x, z), water: clamp(s, -2.9, 2.9) };
}
const LEDGE = ledges((x, z) => at(x, z).y, north.wall), roomD = (x, z) => min(room0(x, z), LEDGE.d(x, z)); // ways nobody told her about
function floorStep(v) { const b = Math.floor(v); return b + smooth(.1, 1, v - b); } // ledges in the cliff
const ROCK = ['#949ba4', '#a3a9b1', '#838a94'];
// the far mountains: one sheet of ridges in a wide ring round the north
function ridges(ctx) { const A = ctx.mobile ? 170 : 260, N = ctx.mobile ? 20 : 34, P = [], I = [], rid = (a, b) => 1 - abs(noise(a + 60, b + 60) * 2 - 1);
  for (let j = 0; j <= N; j++) for (let i = 0; i <= A; i++) { const a = -2.5 + 5 * i / A, d = lerp(96, 250, (j / N) ** 1.2), x = sin(a) * d, z = -40 - cos(a) * d, k = smooth(96, 158, d) * (1 - .55 * exp(-((a + .10) ** 2) / .035)), h = rid(x * .017, z * .017); P.push(x, -16 + k * (h * h * 58 + rid(x * .045 + 9, z * .045) * 17 + rid(x * .12, z * .12) * 5), z); }
  for (let j = 0; j < N; j++) for (let i = 0; i < A; i++) { const q = j * (A + 1) + i; I.push(q, q + 1, q + A + 1, q + 1, q + A + 2, q + A + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: ctx.U, vertexShader: 'varying vec3 vN, vP; void main() { vN = normal; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: `uniform sampler2D uNoise; varying vec3 vN, vP; ${SKY}
    void main() { vec4 a = texture2D(uNoise, vP.xz * .008 + vP.y * .004), b = texture2D(uNoise, vec2(vP.x + vP.z, vP.y * 1.6) * .022); vec3 n = normalize(normalize(vN) * (vN.y < 0. ? -1. : 1.) + vec3(a.r - .5, 0., b.r - .5) * .9); float k = max(dot(n, normalize(vec3(-.62, .50, -.35))), 0.);
      vec3 c = mix(vec3(.022, .046, .100), vec3(.050, .092, .170), b.r); float str = texture2D(uNoise, vec2((vP.x - vP.z * .6) * .062, vP.y * .021 + .3)).r * .6 + texture2D(uNoise, vec2((vP.x + vP.z) * .11, vP.y * .05)).b * .4, sn = smoothstep(.62, .80, n.y + (str - .5) * 1.2 + vP.y * .005); c = mix(c, vec3(.17, .29, .48), sn); c *= .5 + 1.35 * k;
      vec3 r = vP - cameraPosition; float d = length(r); r /= d; vec3 s = skyAt(normalize(vec3(r.x, .03, r.z))); c = mix(c, s, clamp(.16 + (d - 120.) / 330., 0., .80)); c = mix(c, vec3(.27, .39, .54), smoothstep(17., -6., vP.y + (a.r - .5) * 16.) * .85); gl_FragColor = vec4(c, 1.); }`, side: THREE.DoubleSide })); m.frustumCulled = false; m.renderOrder = -10; ctx.scene.add(m); return m; }
const bluer = s => s.replace('vec3(.150, .215, .290)', 'vec3(.100, .200, .335)').replace('vec3(.020, .045, .100)', 'vec3(.014, .042, .115)').replace('vec3(.20, .27, .32) * pow(d, 7.) * .55', 'vec3(.10, .22, .34) * pow(d, 7.) * .5').replace('vec3(.125, .175, .250), vec3(.46, .56, .66)', 'vec3(.060, .110, .205), vec3(.235, .345, .510)'); // the sky and the cloud of the wood, a little bluer up here
const SKY = bluer(AIR.head.slice(AIR.head.indexOf('vec3 skyAt'), AIR.head.indexOf('vec3 airOver')));
// clear mountain air: only what lies far off goes into the sky, only what hangs over the cloud goes into mist
const MIST = { head: `${SKY} vec3 airOver(vec3 c, vec3 p) { vec3 r = p - cameraPosition; float d = length(r); vec3 q = r / d; c = mix(c, vec3(.20, .28, .37), smoothstep(-1.5, -7., p.y) * .75); return mix(c, skyAt(normalize(vec3(q.x, max(q.y, .02), q.z))), clamp(1. - exp(-pow(max(d - 46., 0.) / 150., 1.2) * 1.5), 0., .9)); }`, frag: 'gl_FragColor.rgb = airOver(gl_FragColor.rgb, vW);' };
const SNOW = 'smoothstep(-52., -78., vW.z + (texture2D(uNoise, vW.xz * .03).r - .5) * 14.)';
function* build(ctx) {
  yield;
  const { map, trees, grass, rnd: r, mobile } = ctx, y = map.ground, q = mulberry(23), kits = new Map(), kit = (x, z) => { const k = Math.floor(x / 32) + ',' + Math.floor(z / 26); return kits.get(k) || kits.set(k, new Kit()).get(k); }; ctx.rocks = kits; let id = 0;
  yield;
  const rock = (x, z, s, sy = .8, up = .15, k = 0) => kit(x, z).rock(x, y(x, z) + s * up, z, s, sy, ++id * 1.7, ROCK[(id + k) % 3]);
  yield;
  ctx.sky = sky(ctx); ctx.far = ridges(ctx); { const n = ctx.scene.children.length; cloudSea(ctx, CLOUD, [0, -999, 0]); ctx.south = ctx.scene.children.slice(n); for (const o of [ctx.sky, ...ctx.south]) o.material.fragmentShader = bluer(o.material.fragmentShader); }
  // ---- tors: slabs of weathered stone lying on each other
  yield;
  for (const [X, Z, w] of TORS) { const g = y(X, Z), k = kit(X, Z); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + w, s = .75 + q() * .45, d = w - s * .8; rock(X + sin(a) * d, Z + cos(a) * d, s, .85, .12); } for (let i = 0; i < 4; i++) { const a = w * 9 + i * 1.7, s = w * (.62 - i * .07), d = w * .30; k.rock(X + sin(a) * d, g + .35 + i * .42, Z + cos(a) * d * .8, s, .95 - i * .1, ++id * 2.3, ROCK[i % 3]); } map.stamp(X, Z, w - .35); }
  // ---- the steps: broken edge, stones that have come down
  yield;
  for (const s of STEPS) for (let x = s[0] + 1.5; x < s[1] - 1.5; x += .9 + q() * .7) { const z = stepZ(s, x), k = stepK(s, x); if (k < .3) continue; const e = .45 + q() * .5 * k; kit(x, z).rock(x, y(x, z - .7) - e * .35, z - .15, e, .9, ++id * 1.3, ROCK[id % 3]); if (q() < .3) { const v = .16 + q() * .2; rock(x + q() - .5, z + 1.3 + q() * 1.6, v); } }
  // ---- grey rock along the rim, and stones lying about in the grass
  yield;
  for (let i = 0, n = 0; i < 6000 && n < 120; i++) { const x = -38 + q() * 76, z = 2 - q() * 94, d = rim(x, z); if (d < -.6 || d > 1.15 || hypot(x - EDGE.x, z - EDGE.z) < 3.4 || noise(x * .16 + 40, z * .16) < .40) continue; const s = .35 + q() * q() * 1.25; rock(x, z, s, .85, .05); n++; }
  yield;
  for (let i = 0; i < 130; i++) { const x = -31 + q() * 62, z = 4 - q() * 88, d = walk(x, z), s = .14 + q() * q() * .55; if (d > -.4 || roadAt(R, x, z)[0] < 1 || camps.some(c => hypot(x - c.x, z - c.z) < 9) || hypot(x - EDGE.x, z - EDGE.z) < 4) continue; rock(x, z, s); if (s > .32) map.solids.push({ x, z, r: s * .85 }); }
  // ---- pines. The camera looks down from the south: a tree may only be so high that it does not hide the ground she walks on
  yield;
  const room = (x, z, w) => { for (let k = .5; k < 22; k += .75) for (const o of [-w, 0, w]) if (walk1(x + o, z - k) < .2) return max(0, k * 1.02 + (y(x + o, z - k) - y(x, z)) - .2); return 99; };
  yield;
  const pine = (x, z, big, gap) => { if (walk1(x, z) < .9 || rim(x, z) < .5 || trees.some(t => t.k === 'pine' && hypot(t.x - x, t.z - z) < gap)) return 0; const sy = 1.12 + q() * .28, a = min(big, room(x, z, 1) / (6.6 * sy)), s = min(a, room(x, z, 1.1 * a) / (6.6 * sy)); if (s < .34) return 0; trees.push({ k: 'pine', x, z, s, sy, ry: q() * 6, tone: q(), lean: [.05, .02], far: z > 13 }); return 1; };
  yield;
  for (const [X, Z, w] of GROVES) { for (let i = 0, n = 0; i < 260 && n < w * 2.1; i++) { const a = q() * 6.283, d = Math.sqrt(q()) * (w - .7); n += pine(X + sin(a) * d, Z + cos(a) * d, 1.2 + q() * .7, 1.35); } for (let i = 0; i < w * 4.2; i++) { const a = q() * 6.283, d = w - .35 - q() * .9, x = X + sin(a) * d, z = Z + cos(a) * d; if (rim(x, z) > .8) trees.push({ k: 'bush', x, z, s: .42 + q() * .42, ry: q() * 6, tone: q() }); } }
  yield;
  for (let i = 0; i < 2600; i++) i % 40 === 39 && (yield), pine(-44 + q() * 88, 23 - q() * 26, 1.7 + q() * 1.1, 2.1); // the wood she comes out of
  yield;
  for (let i = 0, n = 0; i < 4000 && n < 70; i++) { const x = -40 + q() * 80, z = 13 - q() * 17, d = walk1(x, z); if (d < .3 || d > 1.3 || rim(x, z) < 2 || z < edgeOfWood(x) - 1) continue; trees.push({ k: 'bush', x, z, s: .5 + q() * .5, ry: q() * 6, tone: q() }); n++; }
  for (let i = trees.length; i--;) if (TARN.d(trees[i].x, trees[i].z) < (trees[i].k === 'bush' ? .7 : 1.4) || hypot(trees[i].x - FISH.x, trees[i].z - FISH.z) < 2.8) trees.splice(i, 1); pondBank(ctx, TARN, FISH, { stone: ROCK, reed: [118, 142, 118], reeds: 60, seed: 9 }); fishingPlace(ctx, FISH);
  // ---- long grass, thinner and paler towards the snow
  yield;
  ctx.north = yield* north.build(ctx);
  yield;
  const st = mobile ? .35 : .25; for (let z = -89; z < 17; z += st) for (let x = -36; x < 36; x += st) { const X = x + (r() - .5) * st * 1.7, Z = z + (r() - .5) * st * 1.7, k = r(), e = rim(X, Z); if (e < .3 + k * .5 || Z > edgeOfWood(X) + 4) continue; const cl = noise(X * .32, Z * .32) * .65 + noise(X * .09 + 5, Z * .09) * .45, sn = snowAt(X, Z); if (k > (.10 + cl * .92) * (1 - .86 * sn) || map.sample(map.path, X, Z) > .3 || map.sample(map.solidD, X, Z) < .05 || stepD(X, Z) > .1 || TARN.d(X, Z) < .25) continue;
    const v = .74 + fbm(X * .1, Z * .1) * .55, dry = smooth(.5, .72, noise(X * .13 + 30, Z * .13)); grass.push({ x: X, y: y(X, Z) - .03, z: Z, w: r(), a: r() * 6.28, h: (.34 + cl * .98) * (1 - .35 * sn), c: [[104, 150, 196], [146, 152, 212], [116, 104, 226]].map(([a, b, c]) => min(255, lerp(lerp(a, b, dry), c, sn) * v)).concat(255) }); }
  hiddenWays({ top: (x, z) => north.heightAt(x, z, y) }, LEDGE, kit);
  clearPlace('high', ctx); dressPlace('high', kit, L, y); // the two stone figures: game/riddles.js
}
export const spots = { arrive: { x: .2, z: 8.6 }, spawn: { x: .2, z: 8.6 }, next: north.next, chests, beacons: [], fish: [FISH], climbs, bossGate: { x: 0, z: 9999 }, bossCentre: { x: 0, z: 9999 } };
const high = { id: 'high', name: 'The Highlands', areaAt: (x, z) => z < -88 ? north.NAME : { id: 'high', name: 'The Highlands' }, box: BOX, spots, camps: [...camps, ...RAMS, ...north.field], roomD, mapD: room0, dry: 1, tall: 1, void: 999, seed: 8, night: 1, fire: 1.6, shadow: 23, east: 1, pitch: 46, grain: .85, lean: 1, dim: z => lerp(1, .62, smooth(-76, -96, z)), at, build, parts: (scene, o) => ({ riddle: partsOf('high', { ...o, THREE, scene, L, mat: o.stuff('chest', 0), y: o.map.ground }), update() {} }), mist: MIST, lantern: [6, '#ffa050', .42],
  sun: ['#b4cdf6', 3.9, [-8, 10, -6]], sky: ['#5a80ab', '#3a4a50', 1.95], fog: ['#0f1e30', 900, 1200, '#16222f'], cover: ['#48624a', .5, 0], wind: [.16, .20, .55, 0], leaves: ['#3c705c', '#457c5e', '#34655d'], flowers: [], uniforms: { uAir: { value: 60 }, uFlash: { value: 0 }, uDeck: { value: -9 } },
  treeTop: `if (vK > .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.50, .60, .74), smoothstep(.42, .85, vS) * .7 * ${SNOW});`,
  // the wind is seen on the ground as well: the same waves that bend the blades run over it as a paler sheen
  ground: /* glsl */`if (vW.z < -140.) { ${north.ground.trim().replace(/^ground: `|`,$/g, '')} } else { float sn = m.b; c = mix(vec3(.062, .112, .074), vec3(.122, .180, .094), smoothstep(.3, .7, big + rnd * .1)); c = mix(c, vec3(.150, .152, .098), smoothstep(.52, .70, nA.b) * .55) * mix(vec3(1.), lay(px, 9.), .7);
    float gu = sin(dot(vW.xz, vec2(.30, .17)) - uTime * 1.5 + sin(vW.z * .21 + uTime * .3) * 1.6); c *= 1. + .34 * smoothstep(.1, 1., gu) * (1. - sn);
    vec3 st = mix(vec3(.150, .165, .185), vec3(.27, .29, .315), nB.r) * mix(vec3(1.), lay(px, 3.), .8); c = mix(c, st, smoothstep(.76, .81, nB.r * .45 + nA.b * .62) * .5);
    float pt = smoothstep(.35, .62, m.g + rnd * .2); c = mix(c, mix(vec3(.150, .135, .118), vec3(.225, .205, .180), nB.r) * mix(vec3(1.), lay(px, 10.), .6), floor(pt * 3. + .5) / 3. * .8); c = mix(c, st, smoothstep(1.5, .5, wd + (nB.r - .5) * 1.3));
    float sk = smoothstep(.46, .54, sn * 1.05 + ((nB.r - .5) * .9 + (nA.b - .5) * .9) * (1. - sn * .75) - pt * .08) * smoothstep(.05, .22, sn); vec3 sc = mix(vec3(.34, .43, .57), vec3(.52, .61, .74), smoothstep(.25, .75, nB.r * .6 + big * .4)) * mix(vec3(1.), lay(px, 0.), .4); c = mix(c, sc, sk * smoothstep(.60, .78, wn.y));
    float cl = step(wn.y, .74 + (nB.b - .5) * .14); c = mix(c, mix(vec3(.135, .150, .175), vec3(.27, .29, .32), nB.r) * mix(.7, 1., smoothstep(.0, .07, abs(texture2D(uNoise, side * .09).b - .5))) * lay(side * .8, 3.), cl); }`,
  after(ctx) { const { scene } = ctx; pondWater(ctx, TARN, { shallow: [.045, .110, .135], deep: [.004, .024, .052], glow: [.016, .044, .062] }); ctx.blades = scene.children.filter(o => o.geometry?.isInstancedBufferGeometry); // the long grass, still without the other instanced things
    const mat = ctx.stuff('high-rock', 1, { nfrag: `{ vec3 wN = inverseTransformDirection(normal, viewMatrix); vec2 q = floor(vW.xz * 24.) / 24.; float m = texture2D(uNoise, q * .16 + floor(vW.y * 24.) / 24. * .11).b * .7 + texture2D(uNoise, q * .05).r * .3, up = smoothstep(.25, .75, wN.y), s = ${SNOW}; diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.065, .122, .070) * (.75 + .4 * tx.g), vec3(.50, .59, .72), s), step(1. - mix(.44, .95, s) * up, m)); }` });
    for (const k of ctx.rocks.values()) { const o = new THREE.Mesh(k.geo(), mat); o.castShadow = o.receiveShadow = true; scene.add(o); } high.ctx = ctx; },
  air: [{ n: 420, size: .05, solid: 1, vert: 'p += vec3(t * (1.1 + s * .8), -t * (.5 + s * .5), t * .35) + vec3(sin(t * 1.3 + s * 40.) * .4, 0., 0.); k = .7 + s * .9; c = vec4(vec3(.74, .83, .96), .65 * step(s, smoothstep(-48., -76., uHero.z)));' }], // a few flakes, more of them the further north she is
};
export const createHigh = (...a) => finish(steps(...a));
export function* steps(scene, opts) {
  const w = yield* landSteps(scene, high, opts), { ctx } = high, { U } = w, N = ctx.north, V = new THREE.Vector3(), GLOW = new THREE.Color('#ff9d45').multiplyScalar(1.1), MOSS = new THREE.Color('#48624a'), SNOWY = new THREE.Color('#b4c8e4'), S = ctx.south; let far = null, first = true, warm = false; const mount = N.high, gorge = N.scene.children.filter(o => !mount.includes(o));
  const beyond = ctx.scene.children.filter(o => { const g = o.geometry; if (!o.isMesh || g.isInstancedBufferGeometry || S.includes(o) || o === ctx.sky || o === ctx.far) return false; g.boundingSphere || g.computeBoundingSphere(); const b = o.boundingSphere || g.boundingSphere; return b.center.z < -92; }); // not in the picture from the wood
  const south = { pitch: 30, fov: 20, up: 3.2, back: -5, far: 330 }, up = { pitch: 41, fov: 24, up: 6.4, back: -8, far: 400 }; let view = south;
  const api = { far: 400, safe: () => null, look: null, wares: () => ctx.stuff('chest', 0), get view() { return view; }, warm() { warm = true; }, lair(on, instant) { N.lair.set(!!on, instant); },
    heightAt: (x, z) => LEDGE.heightAt(x, z, z < -82 ? north.heightAt(x, z, w.heightAt) : w.heightAt(x, z)),
    // 0..1: how far the camera of the game may come down, so that the long view is seen: once when she comes out of the wood, once at the edge where the bridges begin
    vista: p => max(smooth(5, -2, p.z) * smooth(-17, -9, p.z) * smooth(9, 5, abs(p.x - 1)), smooth(-73, -80, p.z) * smooth(-96, -87, p.z) * smooth(12, 6, abs(p.x - 1))),
    update(dt, p, camera, h) { w.update(dt, p, camera, h); view = p.z < -45 ? up : south; const no = p.z < -56, e = warm || !camera || (camera.getWorldDirection(V), Math.asin(clamp(V.y, -1, 1)) + (camera.fov * .5 + 1) * Math.PI / 180 > -.12);
      for (const o of S) o.visible = !no || warm; ctx.sky.visible = ctx.far.visible = e && !no || warm; for (const o of mount) o.visible = e && no || warm; for (const o of beyond) o.visible = p.z < -46 || warm; for (const o of gorge) o.visible = no || warm; warm = false; if (e && no) N.lair.update(min(dt, .1));
      const k = smooth(-70, -90, p.z), goal = min(p.y - 15, 60); U.uCover.value.copy(MOSS).lerp(SNOWY, no ? 1 : 0); U.uCoverK.value.x = no ? .74 : .5; U.uDeck.value = first ? goal : lerp(U.uDeck.value, goal, min(1, dt * 1.5)); first = false; // the cloud comes up after her
      for (const l of N.lights) l.d = hypot(l.x - p.x, l.z - p.z); N.lights.sort((a, b) => a.d - b.d); [0, 1, 2, 5].forEach((s, i) => { const l = N.lights[i]; U.uDyn.value[s].set(l.x, l.y, l.z, l.r); U.uDynC.value[s].copy(GLOW).multiplyScalar(smooth(22, 14, l.d)); });
      if (camera) for (const m of ctx.blades) { const c = m.geometry.boundingSphere.center; m.visible = hypot(c.x - p.x, c.z - p.z) < (e ? 27 : 36); } } };
  const own = Object.getOwnPropertyDescriptors(api); return new Proxy(api, { get: (o, k) => k in own ? o[k] : w[k], has: (o, k) => k in own || k in w, set: (o, k, v) => { w[k] = v; return true; } });
}
