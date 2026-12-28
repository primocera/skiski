// What nobody shows her at the Frozen Lake: a warm spring in the wood between the two waters, and a gap between the splinters of the grotto in the far east, with a hole in the rock behind it.
import { THREE, L } from './swords-kit.js';
import { hidden } from './hidden.js';
import { smooth, mulberry, lerp } from './engine.js';
import { ice } from './peaks-ice.js';
import { things } from './winter-kit.js';
import { fallen, mouth } from './fallen.js';
import { pondWater, makePond } from './pond.js';
const { sin, cos, max, min } = Math, SPRING = [43.6, -11.2, 4.5, .85];
export const MOUTH = { x: 129.8, z: -66.2, y: .4 };
const S = hidden([
  { ways: [[1, [[34.6, -12.6, .2], [37.2, -11.4, .4], [40.6, -11.8, .8]]]], glades: [SPRING], reach: 3, rise: () => null },
  { ways: [[1.5, [[-43, 21.6, -10], [-38, 22.5, -10], [-32, 21.2, -10.1], [-26, 22.5, -10.1], [-20, 22, -10]]], [.95, [[-43, 21, -10], [-43, 18.3, -10]]], [.95, [[-17.9, 21.6, -10], [-17.5, 18.7, -10]]]], glades: [[-18.6, 22.6, 2.5, -10]], reach: 3, rise: () => null },
  { ways: [[.8, [[123.8, -56.2, .7], [126.75, -57.75, .75], [129.2, -60.4, .7], [129.9, -63.4, .5], [129.8, -66, .4]]]], reach: 5, rise: (x, z) => z < -58 ? 4.4 + 2.6 * smooth(-65, -68, z) : null },
]);
export const pool = makePond({ x: 43.5, z: -12.1, a: 2.15, b: 1.55 }, () => SPRING[3]), { before } = S, wet = (x, z) => pool.near(x, z) ? pool.D(x, z) : 9;
// the street under the ice: a corner of the drowned town that the water has left, deep below the bank in the south-west. Two cracks behind two islets lead down to it (game/tunnel.js)
export const STREET = { a: { x: -43, z: 18.2, y: -10 }, b: { x: -17.5, z: 18.6, y: -10 } }, CRACKS = [[-15.5, -55], [14, -73.4]];
export const below = (x, z) => x < -10 && z > 15; // she is down there
export const d = (x, z) => max(S.d(x, z), .12 - wet(x, z));
export const ground = (x, z, old, room) => { let y = S.ground(x, z, old, room); if (x < -12 && z > 22) y = lerp(y, min(y, -9.7), smooth(-12, -14.5, x) * smooth(22.4, 24, z) * smooth(0, 1, S.d(x, z))); /* nothing bright before the street */ const e = wet(x, z); return e > 1.3 ? y : min(y, SPRING[3] - .24 + .24 * smooth(-.1, .7, e) - 1.3 * smooth(.2, -1.4, e)); };
export const chests = [{ x: 46.4, z: -13.4, secret: 1 }, { x: -16.9, z: 23.7, secret: 1 }];
export function* build(ctx) {
  let i = 73421; const r = () => (i = i * 16807 % 2147483647) / 2147483647, T = things(ctx, r, S.d), F = ctx.fallen = fallen(ctx, T, 3), { fir, cold, rock, y } = T, { lamps, kit, map } = ctx;
  yield;
  // ---- the spring: warm water, bare stones round it, and one who sat down here and did not want to go on
  { const { x, z, a, b } = pool; for (let i = 0; i < 17; i++) { const t = (i + r() * .4) / 17 * 6.283, X = x + sin(t) * (a + .3), Z = z + cos(t) * (b + .3), s = .2 + r() * .26; kit(Z, X).rock(X, y(X, Z) + s * .1, Z, s, .7, i + 60, i % 3 ? '#6b5f5a' : '#857468'); } map.solids.push({ x, z, r: 1.4 }, { x: x - .8, z, r: 1.35 }, { x: x + .8, z, r: 1.35 });
    lamps.push({ x, y: .9, z, size: 6.5, c: [.10, .13, .09] }, { x: x - .6, y: 1.8, z: z - .3, size: 4.5, c: [.10, .09, .05] }); ctx.fires.push({ x, y: .8, z, size: 0, r: 8, k: .55 });
    rock(43.4, -15.5, .8, 71, 1); F.sitting(43.4, -14.8, .15, { cloak: '#5c4a6e', hood: 1 }); F.sword(44.8, -14.9, .4, { rx: -.3, sd: 61 }); F.helmet(42.3, -14.4, .5); F.shield(41.5, -14.7, .1, { lean: .35 }); for (const [X, Z, s] of [[39.4, -8.6, .8], [47.8, -9.2, .85], [47.2, -15.4, .95], [39.9, -15.6, .9], [44.4, -16.4, 1]]) fir(X, Z, s, 1); F.steps([[35.4, -12.4], [37.2, -11.5], [40.2, -11.6]]); }
  yield;
  // ---- the grotto: the one who kneels there looks at the gap, not at the chest
  F.kneeling(121.9, -56.6, 1.25, .64, { sd: 7, cape: 3 }); F.steps([[123.4, -56.1], [126.6, -57.7], [128.3, -59.4]]); for (const [x, z, s] of [[126.2, -61.4, .8], [132.4, -61, .85], [127, -65, .9]]) fir(x, z, s, 1); cold(129.6, -62.4, 1, 5); mouth(ctx, MOUTH, 4);
  yield;
  // ---- the pass: three spears against whoever came up it, a shield that did not hold
  F.spear(41.2, -70.7, -.6, .42, .1); F.spear(42.2, -71.2, -.3, .36, -.12); F.spear(43.0, -71.0, .1, .45, .05); F.shield(42.6, -69.7, .5, { split: 1, lean: 1.3 }); F.sword(41.0, -69.3, 1.2, { rx: -.5, len: .8, sd: 66 }); F.helmet(43.6, -69.6, 2.2);
  yield;
  // ---- the last glade of the wood: a camp the snow has pressed in, and steps that go out of it on one side only
  F.camp(92.3, 13.2); F.steps([[91.5, 16.1], [89.6, 16], [87.6, 14.6], [85.4, 13.8]]);
  yield;
  // ---- out on the ice: a blade with a scarf on it where the ice has broken, and one the lake has caught standing
  { const [x, z] = [82, -27.4]; F.sword(x, z, .5, { rx: -.14, len: 1.35, scarf: 1, sd: 44 }); for (let i = 0; i < 9; i++) { const t = i * .7 + .2, o = .9 + r() * .7, X = x + sin(t) * o, Z = z + cos(t) * o, w = .3 + r() * .35; kit(Z, X).at(X, -.05, Z, t, -.28 - r() * .3, 0).box(0, -.1, 0, w * 1.7, .2, w * 1.2, ['#8fc4e6', '#a9d4ee', '#6fa9d2'][i % 3], L.soft, { shade: .3, e: .05 }).end(); } solid2(map, x, z, .5); }
  F.inIce(-28.4, -52.6, .35, { s: 1.05 }); cold(-28.4, -52, 1.6, 8, 1.2);
}
// The street: fronts of houses in the rock, a cold light still in the windows, stones underfoot; and the two cracks up on the ice
export function* street(ctx) {
  const { kit, map, lamps } = ctx, q = mulberry(515), T = things(ctx, q, S.d, -99), F = fallen(ctx, T, 9), C = ['#6fb0bd', '#7cb8c0', '#62a2b4'], R = ['#5fa6c0', '#4f93b0', '#6db2c4'];
  for (const [x, z] of CRACKS) { const k = kit(z, x); for (let i = 0; i < 9; i++) { const t = i * .698, o = 1.2 + q() * .3, w = .22 + q() * .22; k.at(x + sin(t) * o * 1.15, -.04, z + cos(t) * o * .85, t, -.3 - q() * .35, 0).box(0, -.08, 0, w * 1.8, .16, w * 1.2, ['#8fc4e6', '#a9d4ee', '#6fa9d2'][i % 3], L.soft, { shade: .3, e: .05 }).end(); } lamps.push({ x, y: .5, z, size: 3, c: [.03, .13, .16] }); }
  yield;
  for (const [x, z0, w, h, tower] of [[-39.6, 18.6, 3, 4.2], [-35.9, 18, 3.2, 3.4], [-32.4, 17.4, 2.6, 5.6, 1], [-29, 17.7, 3.2, 3.8], [-25.4, 18.6, 3, 4.6], [-22, 18.4, 2.8, 3.4]]) { let e = z0 + 3.4; while (S.d(x, e) < .1 && e > z0) e -= .1; const z = e - 1.3, k = kit(z, x), g = -10.2, i = q() * 3 | 0, rh = tower ? w * 1.1 : w * .62; k.at(x, g, z, (q() - .5) * .1).box(0, 0, 0, w, h, 2.6, C[i], L.brick, { e: .16 }).box(0, h, 0, w + .4, .22, 3, '#8fd0da', L.soft, { e: .2 }); { const e = new THREE.ConeGeometry(.7072, 1, 4); e.rotateY(Math.PI / 4); e.scale(w + .4, rh, 3); e.translate(0, h + .2 + rh / 2, 0); k.add(e, R[i], L.shingle, { e: .2 }); }
    k.box(-w * .22, 0, 1.3, .8, 1.7, .08, '#0a1c26', L.plank, { shade: 0 }).box(-w * .22, 1.7, 1.32, 1, .16, .14, '#8fd0da', L.soft); for (let v = 1; v < h - .6; v += 1.5) for (const s of v < 2 ? [.27] : [-.27, .27]) if (q() < .8) k.box(s * w, v, 1.3, .42, .72, .08, '#9ff3e6', L.soft, { e: 1.3, shade: 0 }); k.end(); lamps.push({ x: x + w * .27, y: g + 1.5, z: z + 1.5, size: 3, c: [.04, .15, .15] }); }
  yield;
  for (let x = -43.5; x < -16; x += .84) for (let o = -1; o < 2; o++) { const X = x + (q() - .5) * .1, Z = 21.9 + o * .84 + sin(x * .5) * .3; if (S.d(X, Z) > -.1 || q() < .14) continue; kit(Z, X).at(X, T.y(X, Z) - .13, Z, (q() - .5) * .12).box(0, 0, 0, .78, .17, .76, ['#3f6b78', '#4a7986', '#375f6c'][q() * 3 | 0], L.flag, { e: .05 }).end(); }
  mouth(ctx, STREET.a, 7); mouth(ctx, STREET.b, 8); F.deadLantern(-36.6, 21.2, 1); F.deadLantern(-27.4, 21, 1); F.sitting(-20.9, 21.7, .3, { cloak: '#3f5a6a' }); for (const [x, z, h] of [[-41, 23.6, 1], [-29.6, 23.6, .8], [-23.6, 24.2, .9]]) F.spire(x, z + .5, h, .3);
}
// what is over her head down there: the ice with its cracks, the light that falls through it, and once something long that swims across
export function roof(ctx, uIce) {
  const u = { uIce, uTime: ctx.U.uTime, uS: { value: -1 } }, o = new THREE.Group(), g = new THREE.PlaneGeometry(70, 64); g.rotateX(-Math.PI / 2); g.translate(-30, -4.2, 26); const lid = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'varying vec3 w; void main() { w = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D uIce; uniform float uS; varying vec3 w; void main() { vec4 t = texture2D(uIce, w.xz * .05), v = texture2D(uIce, w.xz * .03 + .4); float c = (1. - smoothstep(0., .09, t.r)) * .12 + (1. - smoothstep(0., .1, v.g)) * .05; float X = (w.x + 62. - uS * 64.) / 13., z = w.z - 24.2 - sin(w.x * .28 + uS * 9.) * 1.1, r = 1.5 * sqrt(max(0., 1. - X * X)) * mix(.45, 1.1, X * .5 + .5), e = uS < 0. ? 0. : smoothstep(.5, -.4, abs(z) - r) * step(abs(X), 1.); float a = .05 + c; gl_FragColor = vec4(mix(vec3(.45, .78, .88), vec3(.002, .012, .02), min(1., e * 5.)), mix(a, .72, e)); }' })); lid.renderOrder = 800; lid.frustumCulled = false;
  const P = [], K = []; for (const [x, w] of [[-40, 1.4], [-33.6, 2], [-27.2, 1.3], [-20.6, 1.9]]) { const A = [x - w * .4 + 1.6, -4, 20], B = [x + w * .4 + 1.6, -4, 20], D = [x + w, -10, 21.6], E = [x - w, -10, 21.6]; P.push(...A, ...E, ...B, ...B, ...E, ...D); K.push(0, 1, 0, 0, 1, 0, 0, 1, 1, 1, 1, 1); K.splice(-12, 12, 0, 1, 0, 0, 1, 1, 1, 1, 0, 0, 1, 0); } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(K, 2));
  const rays = new THREE.Mesh(b, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform float uTime; varying vec2 q; void main() { gl_FragColor = vec4(vec3(.30, .62, .70) * smoothstep(0., .35, q.x) * smoothstep(1., .65, q.x) * smoothstep(0., .25, q.y) * (.20 + .04 * sin(uTime * .7 + q.x * 5.)), 1.); }' })); rays.renderOrder = 7; { const V = [], H = [], r = mulberry(29); for (const [x, z] of CRACKS) { const n = 12, y = max(.05, ctx.map.ground(x, z) + .05), E = Array.from({ length: n }, (_, i) => { const t = i / n * 6.283, d = i % 2 ? .62 + r() * .2 : .95 + r() * .25; return [x + sin(t) * d * 1.35, y, z + cos(t) * d * .72]; }), I = E.map(e => [x + (e[0] - x) * .72, y, z + (e[2] - z) * .72]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; V.push(x, y, z, ...I[i], ...I[j], ...I[i], ...E[i], ...E[j], ...I[i], ...E[j], ...I[j]); for (const c of [0, 0, 0, 0, 1, 1, 0, 1, 0]) H.push(...(c ? [.04, .20, .27] : [.001, .004, .008])); } } // the cracks themselves: black, no snow lies on them
    const c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); c.setAttribute('color', new THREE.Float32BufferAttribute(H, 3)); ctx.scene.add(new THREE.Mesh(c, new THREE.MeshBasicMaterial({ vertexColors: true }))); }
  o.add(lid, rays); ctx.scene.add(o); let done = false, was = false;
  return { get swims() { return u.uS.value; }, show() { o.visible = true; }, update(dt, p) { const on = below(p.x, p.z); o.visible = on; if (!on) { was = false; return; } if (!done && was && p.x > -35 && p.x < -24) { done = true; u.uS.value = 0; } was = true; if (u.uS.value >= 0) { u.uS.value += dt / 7; if (u.uS.value > 1.4) u.uS.value = -1; } } };
}
const solid2 = (map, x, z, r) => map.solids.push({ x, z, r });
// a curtain of ice before the hole: it goes down with the wall in the north
export function curtain(k) { const g = mulberry(91); for (let i = 0; i < 8; i++) ice.spire(k, (i - 3.5) * .42, -.6, (i % 2) * .4 - .2, 3.1 + g() * 1.2, .42, i + 90, g); return k; }
// steam over the warm water: a few soft squares that rise and fade
export function steam(ctx) { const n = 9, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4), r = mulberry(17); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; for (let i = 0; i < n; i++) { const t = r() * 6.283, d = r(); A.set([pool.x + sin(t) * d * 1.7, .75, pool.z + cos(t) * d * 1.1, r()], i * 4); } g.setAttribute('iP', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(pool.x, 2, pool.z), 4);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: ctx.U, vertexShader: 'attribute vec4 iP; uniform float uTime; varying vec2 vUv; varying float vK, vS; void main() { vUv = uv; float t = fract(uTime * .085 + iP.w); vK = smoothstep(0., .25, t) * smoothstep(1., .4, t); vS = iP.w; vec4 v = viewMatrix * vec4(iP.xyz + vec3(-t * .7 + sin(uTime * .5 + iP.w * 9.) * .15, t * 2.7, 0.), 1.); v.xy += position.xy * (1.2 + t * 1.7); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying float vK, vS; void main() { vec2 q = (floor(vUv * 26.) + .5) / 26.; float n = texture2D(uNoise, q * .16 + vec2(vS, vS * 3. - uTime * .02)).r, r = length(q - .5) * 2., a = smoothstep(1., .1, r + (n - .5) * 1.1) * vK; gl_FragColor = vec4(vec3(.62, .68, .74), a * .42); }' })); m.renderOrder = 6; ctx.scene.add(m); return m; }
export const water = ctx => pondWater(ctx, pool, { shallow: [.10, .22, .20], deep: [.02, .11, .12], glow: [.05, .10, .075], order: 2, step: .25 });
