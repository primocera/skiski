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
// The street: the front of a drowned citadel along the rock, plates of ice underfoot; and the two cracks up on the ice
export function* street(ctx) {
  const { kit, map, lamps } = ctx, q = mulberry(515), T = things(ctx, q, S.d, -99), F = fallen(ctx, T, 9), C = ['#6fb0bd', '#7cb8c0', '#62a2b4'], R = ['#5fa6c0', '#4f93b0', '#6db2c4'];
  for (const [x, z] of CRACKS) { const k = kit(z, x); for (let i = 0; i < 9; i++) { const t = i * .698, o = 1.2 + q() * .3, w = .22 + q() * .22; k.at(x + sin(t) * o * 1.15, -.04, z + cos(t) * o * .85, t, -.3 - q() * .35, 0).box(0, -.08, 0, w * 1.8, .16, w * 1.2, ['#8fc4e6', '#a9d4ee', '#6fa9d2'][i % 3], L.soft, { shade: .3, e: .05 }).end(); } lamps.push({ x, y: .5, z, size: 3, c: [.03, .13, .16] }); }
  yield;
  // the front of a drowned citadel along the back: black iron walls with ribs and thorns, towers with a crown of horns, in the middle a gate between two jagged pylons with a line of cold light down its seam. The light runs out over the floor in cracks
  { const edge = x => { let e = 22.4; while (S.d(x, e) < .1 && e > 17) e -= .1; while (map.ground(x, e - .25) > -9.8 && e < 22) e += .05; return e; }, G = -10.25, IRON = '#3d5468', DEEP = '#22303e', EDGE = '#7f9fb8', CYAN = '#62e6f4';
    // a horn: four sides, thick at the foot, its point carried off by bx; the left faces catch the light, the right ones are black
    const horn = (k, x, y, z, h, w, bx = .001, d = .8) => { const R = [[0, .8], [.2, 1], [.5, .72], [.78, .38], [1, .02]], at = (j, i) => { const [t, q] = R[j], v = (i % 4) * 1.5708; return [x + cos(v) * w * q + bx * t * t, y + h * t, z + sin(v) * w * d * q]; }, A = [[], []];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) A[i === 1 || i === 2 ? 0 : 1].push(...at(j, i), ...at(j + 1, i), ...at(j, i + 1), ...at(j, i + 1), ...at(j + 1, i), ...at(j + 1, i + 1)); A.forEach((P, n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); k.add(g, n ? DEEP : EDGE, L.soft, { e: .16, shade: .4 }); }); };
    // a flat shape with cut edges; m: -1 turns it over to the left
    const plate = (k, P, x, y, z, deep, col, e = .14, cut = .06, m = 1) => { const Q = P.map(([u, v]) => new THREE.Vector2(u * m, v)), g = new THREE.ExtrudeGeometry(new THREE.Shape(Q), { depth: deep, bevelEnabled: cut > 0, bevelSize: cut, bevelThickness: cut, bevelSegments: 1, steps: 1 }); g.translate(x, y, z); k.add(g, col, L.soft, { e, shade: .35 }); };
    const arch = (w, h, r = .72) => [[-w, 0], [w, 0], [w * .92, h * r], [0, h], [-w * .92, h * r]], six = (k, y, r0, r1, h, col, e = .13) => { const g = new THREE.CylinderGeometry(r1, r0, h, 6).toNonIndexed(); g.rotateY(Math.PI / 6); g.translate(0, y + h / 2, 0); g.computeVertexNormals(); k.add(g, col, L.soft, { e, shade: .4 }); };
    const slit = (k, x, y, z, w, h, e = 1.5) => { plate(k, arch(w + .09, h + .2), x, y - .08, z - .06, .06, EDGE, .16, 0); plate(k, arch(w, h), x, y, z + .02, .02, CYAN, e, 0); };
    const GX = -30.4, TW = [[-40.6, .86], [-35.7, 1], [-25.1, 1], [-20.2, .86]].map(([x, f]) => [x, edge(x) - .35, f]), gz = max(edge(GX - 1.8), edge(GX + 1.8), edge(GX));
    for (const [x, z, f] of TW) { const k = kit(z, x); k.at(x, G, z, 0); six(k, 0, 1.4 * f, 1.05 * f, .8 * f, DEEP); six(k, .8 * f, 1.02 * f, .8 * f, 2.5 * f, IRON); six(k, 3.2 * f, .8 * f, 1.2 * f, .5 * f, DEEP); six(k, 3.7 * f, 1.2 * f, 1.12 * f, .22 * f, EDGE, .1); six(k, 3.9 * f, .6 * f, .4 * f, .9 * f, IRON); horn(k, 0, 4.5 * f, 0, 2.3 * f, .4 * f);
      for (const v of [-1, 1]) { horn(k, v * .56 * f, .1, .86 * f, 3.7 * f, .2 * f, v * .1); horn(k, v * 1.02 * f, 3.6 * f, .3, 1.7 * f, .24 * f, v * .28 * f); horn(k, v * .55 * f, 3.7 * f, .85 * f, 1.15 * f, .2 * f, v * .12 * f); horn(k, v * 1.25 * f, 0, .5, 1.5 * f, .3 * f, v * .5 * f); }
      slit(k, 0, 1.0 * f, .93 * f, .17 * f, 1.8 * f); k.end(); lamps.push({ x, y: G + 2 * f, z: z + 1.7, size: 4.6, c: [.03, .19, .23] }); }
    const stops = [[TW[0][0], TW[0][1], TW[1][0], TW[1][1]], [TW[1][0], TW[1][1], GX - 2.2, gz - .5], [GX + 2.2, gz - .5, TW[2][0], TW[2][1]], [TW[2][0], TW[2][1], TW[3][0], TW[3][1]]];
    for (const [ax, az, bx, bz] of stops) { const mx = (ax + bx) / 2, mz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az), k = kit(mz, mx), n = Math.round(len / .72); k.at(mx, G, mz, Math.atan2(az - bz, bx - ax)).box(0, 0, -.1, len, 2.5, .7, DEEP, L.soft, { e: .12, shade: .4 }).box(0, 2.3, 0, len, .32, 1, IRON, L.soft, { e: .15, shade: .3 }).box(0, 0, .1, len, .45, .95, IRON, L.soft, { e: .12, shade: .4 });
      for (let j = 0; j <= n; j++) { const x = (j / n - .5) * len; horn(k, x, .1, .34, 2.75, .16); horn(k, x, 2.55, .2, j % 2 ? 1.25 : .75, .17, (x < 0 ? -1 : 1) * .12); if (j < n) slit(k, x + len / n / 2, .6, .27, .11, 1.25, 1.1); } k.end(); }
    // the gate
    { const k = kit(gz, GX), PY = [[-.15, 0], [1.35, 0], [1.05, .75], [1.62, 1.25], [1.0, 1.75], [1.5, 2.3], [.92, 2.75], [1.3, 3.4], [.62, 5.2], [.42, 4.0], [-.15, 3.3]]; k.at(GX, G, gz, 0); k.box(0, 0, -.6, 3.4, 3.6, .8, DEEP, L.soft, { e: .1 });
      for (const m of [-1, 1]) { plate(k, PY, m * 1.2, 0, -.5, .85, IRON, .15, .1, m); plate(k, [[0, .1], [.55, .1], [.5, 1.1], [.75, 1.5], [.42, 2.0], [.62, 2.6], [.28, 4.1], [0, 3.1]], m * 1.26, 0, .42, .2, EDGE, .1, .07, m); horn(k, m * 2.35, 0, .2, 2.1, .34, m * .5); horn(k, m * .95, 3.3, 0, 1.6, .2, m * .3); }
      plate(k, arch(1.12, 3.75), 0, 0, 0, .3, EDGE, .12); plate(k, arch(.95, 3.45), 0, .05, .34, .05, DEEP, .12, .03); for (const m of [-1, 1]) for (let j = 0; j < 4; j++) plate(k, [[.12, 0], [.2, -.22], [.82, .32], [.8, .62]], 0, .45 + j * .62, .42, .06, IRON, .2, .03, m);
      for (const m of [-1, 1]) for (let j = 0; j < 6; j++) k.box(m * (1.04 - j * .012), .2 + j * .46, .36, .1, .1, .08, '#a9c4d8', L.soft, { e: .2 }); plate(k, [[-.055, 0], [.055, 0], [.04, 2.7], [-.04, 2.7]], 0, .05, .5, .03, '#a8f7ff', 2.2, 0); plate(k, [[0, -.36], [.2, 0], [0, .42], [-.2, 0]], 0, 3.02, .48, .08, '#a8f7ff', 2, .02);
      horn(k, 0, 3.5, .1, 2.3, .3); for (const m of [-1, 1]) horn(k, m * .48, 3.3, .1, 1.5, .22, m * .16); k.end(); lamps.push({ x: GX, y: G + 1.4, z: gz + 1.5, size: 7, c: [.06, .30, .36] }); }
    // chains, from the towers beside the gate down to the floor
    for (const [m, [tx, tz]] of [[1, TW[1]], [-1, TW[2]]]) { const k = kit(tz, tx), A = [tx + m * .9, G + 3.7, tz + .9], B = [GX - m * 2.3, G + .15, gz + .75], n = 13; for (let j = 0; j <= n; j++) { const t = j / n, g = new THREE.TorusGeometry(.17, .055, 4, 6); g.scale(1.45, 1, 1); if (j % 2) g.rotateX(1.4); g.rotateZ(-m * (1.05 - t * .75)); g.translate(lerp(A[0], B[0], t), lerp(A[1], B[1], t) - sin(t * 3.1416) * .75, lerp(A[2], B[2], t)); k.add(g, j % 2 ? '#41566a' : '#6d8ba4', L.soft, { e: .16, shade: .3 }); } }
    // the light that has run out over the floor
    for (const C of [[[0, .5], [.25, 1.1], [-.15, 1.7], [.3, 2.4], [.05, 3.1]], [[-.15, 1.7], [-.8, 2.0], [-1.1, 2.6]], [[.3, 2.4], [1.0, 2.7], [1.7, 2.6]]]) for (let i = 1; i < C.length; i++) { const f = ([u, v]) => { const x = GX + u, z = gz + v; return [x, max(T.y(x, z), G + .2) + .07, z]; }; kit(gz, GX).rod(f(C[i - 1]), f(C[i]), .05, CYAN, L.soft, { e: 1.5, shade: 0 }); } }
  yield;
  for (let x = -43; x < -16; x += 1.5) { const X = x + (q() - .5) * .8, Z = 21.9 + (q() - .5) * 1.7 + sin(x * .5) * .3, w = .5 + q() * .5; if (S.d(X, Z) > -.1) continue; kit(Z, X).at(X, T.y(X, Z) - .14, Z, q() * 6).cyl(0, 0, 0, w, w * .9, .17, ['#3f6b88', '#4a7996', '#375f7c'][q() * 3 | 0], L.soft, 5 + (q() * 3 | 0), { e: .05 }).end(); }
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
