// What nobody shows her at the Frozen Lake: a warm spring in the wood between the two waters, and a gap between the splinters of the grotto in the far east, with a hole in the rock behind it.
import { THREE, L } from './swords-kit.js';
import { hidden } from './hidden.js';
import { smooth, mulberry } from './engine.js';
import { ice } from './peaks-ice.js';
import { things } from './winter-kit.js';
import { fallen, mouth } from './fallen.js';
import { pondWater, makePond } from './pond.js';
const { sin, cos, max, min } = Math, SPRING = [43.6, -11.2, 4.5, .85];
export const MOUTH = { x: 129.8, z: -66.2, y: .4 };
const S = hidden([
  { ways: [[1, [[34.6, -12.6, .2], [37.2, -11.4, .4], [40.6, -11.8, .8]]]], glades: [SPRING], reach: 3, rise: () => null },
  { ways: [[.8, [[123.8, -56.2, .7], [126.75, -57.75, .75], [129.2, -60.4, .7], [129.9, -63.4, .5], [129.8, -66, .4]]]], reach: 5, rise: (x, z) => z < -58 ? 4.4 + 2.6 * smooth(-65, -68, z) : null },
]);
export const pool = makePond({ x: 43.5, z: -12.1, a: 2.15, b: 1.55 }, () => SPRING[3]), { before } = S, wet = (x, z) => pool.near(x, z) ? pool.D(x, z) : 9;
export const d = (x, z) => max(S.d(x, z), .12 - wet(x, z));
export const ground = (x, z, old, room) => { const y = S.ground(x, z, old, room), e = wet(x, z); return e > 1.3 ? y : min(y, SPRING[3] - .24 + .24 * smooth(-.1, .7, e) - 1.3 * smooth(.2, -1.4, e)); };
export const chests = [{ x: 46.4, z: -13.4, secret: 1 }];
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
const solid2 = (map, x, z, r) => map.solids.push({ x, z, r });
// a curtain of ice before the hole: it goes down with the wall in the north
export function curtain(k) { const g = mulberry(91); for (let i = 0; i < 8; i++) ice.spire(k, (i - 3.5) * .42, -.6, (i % 2) * .4 - .2, 3.1 + g() * 1.2, .42, i + 90, g); return k; }
// steam over the warm water: a few soft squares that rise and fade
export function steam(ctx) { const n = 9, q = new THREE.PlaneGeometry(1, 1), g = new THREE.InstancedBufferGeometry(), A = new Float32Array(n * 4), r = mulberry(17); g.index = q.index; g.attributes.position = q.attributes.position; g.attributes.uv = q.attributes.uv; for (let i = 0; i < n; i++) { const t = r() * 6.283, d = r(); A.set([pool.x + sin(t) * d * 1.7, .75, pool.z + cos(t) * d * 1.1, r()], i * 4); } g.setAttribute('iP', new THREE.InstancedBufferAttribute(A, 4)); g.instanceCount = n; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(pool.x, 2, pool.z), 4);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: ctx.U, vertexShader: 'attribute vec4 iP; uniform float uTime; varying vec2 vUv; varying float vK, vS; void main() { vUv = uv; float t = fract(uTime * .085 + iP.w); vK = smoothstep(0., .25, t) * smoothstep(1., .4, t); vS = iP.w; vec4 v = viewMatrix * vec4(iP.xyz + vec3(-t * .7 + sin(uTime * .5 + iP.w * 9.) * .15, t * 2.7, 0.), 1.); v.xy += position.xy * (1.2 + t * 1.7); gl_Position = projectionMatrix * v; }', fragmentShader: 'uniform sampler2D uNoise; uniform float uTime; varying vec2 vUv; varying float vK, vS; void main() { vec2 q = (floor(vUv * 26.) + .5) / 26.; float n = texture2D(uNoise, q * .16 + vec2(vS, vS * 3. - uTime * .02)).r, r = length(q - .5) * 2., a = smoothstep(1., .1, r + (n - .5) * 1.1) * vK; gl_FragColor = vec4(vec3(.62, .68, .74), a * .42); }' })); m.renderOrder = 6; ctx.scene.add(m); return m; }
export const water = ctx => pondWater(ctx, pool, { shallow: [.10, .22, .20], deep: [.02, .11, .12], glow: [.05, .10, .075], order: 2, step: .25 });
