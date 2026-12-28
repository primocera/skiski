// The Frozen Lake: clear ice to all sides, a drowned town under it, four islets with a bowl for a fire each, and the icy mountain with Skaldra on the far shore.
// createLake(group, opts) answers to the game like every other land. Nothing burns until she lights it; four fires open the wall of ice in the north.
import * as THREE from 'three';
import { landSteps } from './land.js';
import { finish } from './engine.js';
import { Kit, noise, fbm, lerp, clamp, smooth, mulberry } from './engine.js';
import { L } from '../world/tex.js';
import { MIST } from './peaks.js';
import { sky, ice } from './peaks-ice.js';
import { mountains, lair } from './peaks-mount.js';
import * as EAST from './lake-east.js'; // the second water behind the strait
import { EEL, shadow } from './lake-shadow.js'; // what swims under it
import * as SECRET from './lake-secret.js'; // the ways nobody shows her
import { iceHole, buildHole, pondWater, fishingPlace } from './pond.js';
const { sin, cos, abs, hypot, max, min } = Math, BOX = [-48, -104, 188, 136], BED = -11;
// the islets: x, z, how wide, how big the bowl. The bowl stands a little to the south, so that its fire is mirrored in the ice
const ISLE = [[-8.5, -16, 3.5, 1], [11.5, -30, 3.9, 1.12], [-15.5, -49, 4.5, 1.24], [14, -67, 5, 1.36]], FIRES = ISLE.map(([x, z, r, b]) => ({ x, z: z + r * .22, r, b }));
const HOLES = [{ x: 8.2, z: -9.5 }, { x: -16, z: -34 }].map(h => iceHole(h)); // sawn into the ice by somebody who was hungry too
const GATE = { x: 1.2, z: -83 }, NEXT = { x: 1.2, z: -89.6 };
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; };
// how far out on the ice a place is, below 0: on the shore
const shore0 = (x, z) => { const wob = (noise(x * .16 + 20, 3) - .5) * 5 + (noise(x * .5, 8) - .5) * 1.4, side = 34 + (noise(z * .11 + 4, x > 0 ? 7 : 40) - .5) * 9 + (noise(z * .45, x > 0 ? 17 : 50) - .5) * 1.8 - abs(x); return smin(smin(1.6 - z + wob - x * x * .006, side, 9), z + 79 + wob * .7 - x * x * .008, 9); };
const shore = (x, z) => { const a = shore0(x, z), b = EAST.reach(x, z), h = max(4 - abs(a - b), 0) / 4; return max(a, b) + h * h; };
const pass = (x, z) => hypot(x - GATE.x + (noise(z * .3, 5) - .5) * .8, z - clamp(z, -90, -76)); // the way out in the north
const isle = (x, z) => { let d = 99; for (const [a, b, r] of x > 40 ? EAST.ISLES : ISLE) d = min(d, hypot(x - a, z - b) + (noise(x * .7, z * .7) - .5) * 1.5 - r); return d; }; // below 0: on an islet
const room = (x, z, shore, more) => { const n = (noise(x * .6 + 4, z * .6) - .5) * .8, a = -shore(x, z) - 1.7, b = hypot(max(abs(x) - 6.5, 0), max(abs(z - 7.5) - 3, 0)) - 2, c = max(pass(x, z) - 2.6 - 1.1 * smooth(-85, -89, z), -92.2 - z), m = min(a, b, c, more); return m + n * smooth(-1.5, .2, m); };
const roomD1 = (x, z) => room(x, z, shore, EAST.land(x, z)[0]);
export const roomD = (x, z) => min(roomD1(x, z), SECRET.d(x, z));
const roomD0 = (x, z) => room(x, z, shore0, 99); // as it was before the east opened: the old banks keep their stones
const G0 = new Float32Array((BOX[2] * 4 + 1) * (BOX[3] * 4 + 1)); // the heights before the secret ways were laid over them
function at(x, z) { const o = at0(x, z), i = (x - BOX[0]) * 4, j = (z - BOX[1]) * 4, n = roomD1(x, z); if (i % 1 === 0 && j % 1 === 0) G0[j * (BOX[2] * 4 + 1) + i] = o.y; if (x > 30 || x < -10 && z > 13) { const y = SECRET.ground(x, z, o.y, n); if (y !== o.y) { o.y = y; if (n > .1) o.path = 0; } } return o; }
function at0(x, z) {
  const e = shore(x, z), i = isle(x, z), s = -e; let y = BED; const east = x > 6 ? EAST.land(x, z) : null, wood = east && x > 9 && s > 1 && (EAST.land(x, z - 4)[0] < .5 || shore(x, z - 5) > 0) ? .42 : 1; // no high bank between her and the camera
  if (e < 11) { const bump = (fbm(x * .2, z * .2) - .5) * .9, field = hypot(max(abs(x) - 7, 0), max(5 - z, 0)), up = smooth(1.6, 6.5, s) * smooth(0, 5, field); // the bank rises where she has to stay out
    y = s < 0 ? s * 1.6 : .1 + min(1.3, s * .17) + bump * smooth(0, 3, s) + up * (1.4 + 3 * noise(x * .2 + 8, z * .2)) * (z > 3 ? .55 : 1) * wood + (z < -80 ? up * 1.8 + max(0, -90 - z) * .35 : 0);
    if (s > 0 && z < 2) y = lerp(y, -2.5, smooth(41.5, 47.5, x < 0 ? -x : x - 92) * smooth(2, -5, z) * smooth(-97, -86, z)); // behind the bank there is ice again
    if (z < -74 && s > 0) { const d = hypot(x - GATE.x + (noise(z * .3, 5) - .5) * .8, 0) - max(0, -84 - z) * .35; y = lerp(y, min(.1 + s * .2, .1 + smooth(-79, -90, z) * 1.5 + max(0, -90 - z) * .3), smooth(5.4, 3.2, d)); }
    if (east && s > -.5) { if (z < -80 && x > 60) y += EAST.cliff(x, z); if (east[0] < 4) y = lerp(y, east[1] + bump * .3, smooth(3.6, .2, east[0]) * smooth(-.5, .8, s) * smooth(6.5, 12, x)); } }
  let w = e; if (i < 10) { y = max(y, i < 0 ? .75 * smooth(0, -1.6, i) + .02 : -i * 1.6); w = min(w, i); }
  return { y: max(y, BED), path: smooth(1.3, .4, abs(x + .4 - sin(z * .25) * .8) + (fbm(x * .7 + 30, z * .7) - .5)) * smooth(1, 3, z) + (east ? smooth(.2, -1.1, east[2] + (fbm(x * .7 + 30, z * .7) - .5) * 1.4) * smooth(7, 10, x) * smooth(0, 1.5, s) : 0), water: clamp(w, -2.9, 2.9) };
}
// ---- cracks for the ice, worked out once and kept in a texture (no hash in the shader, an iPhone cannot do it): how far the next crack is, in two sizes; bubbles
function* crackTexture() {
  const N = 512, D = new Uint8Array(N * N * 4), r = mulberry(77), net = function* (C, m, line) { const p = Array.from({ length: C * C }, () => [r(), r(), r()]), s = C / N; const B = 1 + line, G = (2 * B + 1) ** 2, PX = new Float64Array(G), PY = new Float64Array(G), row = Float64Array.from({ length: N }, (_, x) => x * s); for (let y = 0; y < N; y++) { const v = y * s, j = v | 0; let was = -1; for (let x = 0; x < N; x++) { if (x % 64 === 63) yield; const u = row[x], i = u | 0; if (i !== was) { was = i; for (let q = -B, n = 0; q <= B; q++) for (let w = -B; w <= B; w++, n++) { const o = p[((j + q + C) % C) * C + (i + w + C) % C]; PX[n] = i + w + o[0]; PY[n] = j + q + o[1] - v; } } let a = 9, ax = 0, ay = 0, e = 9; for (let n = 0; n < G; n++) { const X = PX[n] - u, Y = PY[n], d = X * X + Y * Y; if (d < a) { a = d; ax = X; ay = Y; } } if (line) for (let n = 0; n < G; n++) { const X = PX[n] - u, Y = PY[n], d = X * X + Y * Y; if (d > a + 1e-9) { const f = (d - a) / 2 / Math.sqrt((X - ax) * (X - ax) + (Y - ay) * (Y - ay)); if (f < e) e = f; } } m((y * N + x) * 4, Math.sqrt(a), e); } } };
  yield* net(7, (i, a, b) => { D[i] = min(255, b * 640); }, 1); yield* net(22, (i, a, b) => { D[i + 1] = min(255, b * 640); }, 1); yield* net(46, (i, a) => { D[i + 2] = 255 * smooth(.30, .12, a); }, 0);
  const t = new THREE.DataTexture(D, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}
// the pattern steps in small squares like everything else, but how sharp it is read comes from the smooth place (textureGrad), otherwise the edges of the squares show as dashes on an iPhone
const ICE = /* glsl */`
  vec3 v = vW - cameraPosition; float dist = length(v); v /= dist; float far = smoothstep(45., 130., dist); vec2 p = floor(vW.xz * 20.) / 20., gx = dFdx(vW.xz), gy = dFdy(vW.xz);
  float wd = texture2D(uMask, maskUv(vW.xz)).r * 6. - 3.;
  float big = NT(uNoise, p, .011, .0).r, mid = NT(uNoise, p, .045, .3).r, fine = NT(uNoise, p, .19, .0).b, mid2 = NT(uNoise, p, .051, .62).r;
  vec2 w = p + (vec2(mid, mid2) - .5) * 1.7, sh = v.xz / max(-v.y, .22) * .72;
  // clear ice: the deep under it, cracks that stand in it like panes of glass, bubbles at two depths
  float thick = smoothstep(.36, .66, big * .55 + mid * .45); vec3 deep = mix(vec3(.004, .030, .058), vec3(.018, .115, .160), thick);
  float some = smoothstep(.34, .56, mid2), k = 0., g = 1.; for (int i = 0; i < 4; i++) { float d = float(i) * .30; k += (1. - smoothstep(.0, i == 0 ? .070 : .13, NT(uIce, w + sh * d, .048, .0).r)) * g * (i == 0 ? 1. : .42); g *= .72; }
  float k2 = (1. - smoothstep(.0, .17, NT(uIce, w + 3.7, .050, .31).g)) * smoothstep(.50, .66, mid * .5 + big * .5) * .55, haze = smoothstep(.55, .0, NT(uIce, w + sh * .5, .048, .0).r) * some;
  float bub = NT(uIce, p + sh * .35, .11, .17).b * smoothstep(.60, .74, mid2) + NT(uIce, p + sh * 1.1, .13, .53).b * .5 * smoothstep(.60, .74, mid);
  k = clamp(k * (.25 + .85 * some) + k2, 0., 1.6) * (1. - far * .7);${EEL.color}
  deep = mix(deep, vec3(.0008, .0045, .0085), eel * .97) + vec3(.016, .066, .078) * fin + vec3(.010, .050, .060) * rim2; haze *= 1. - eel * .8;
  // blown snow: a thin skin with ragged edges, a little higher in the middle
  vec2 st = vec2(.016, .058); float str = textureGrad(uNoise, p * st + .12, gx * st, gy * st).r, sn = str * .52 + mid * .32 + fine * .07 + big * .12; float cov = smoothstep(.575, .635, sn), rim = 1. - smoothstep(.5, 1.7, wd + (mid - .5) * 3.4 + (fine - .5) * 1.4); cov = max(cov, rim);
  vec2 lo = p + vec2(.35, -.12); float sl = clamp((sn - (textureGrad(uNoise, lo * st + .12, gx * st, gy * st).r * .52 + NT(uNoise, lo, .045, .3).r * .32 + NT(uNoise, lo, .19, .0).b * .07 + big * .12)) * 5., -.3, .3);
  vec3 snow = mix(vec3(.40, .50, .66), vec3(.66, .75, .88), smoothstep(.25, .75, NT(uNoise, p, .21, .0).r * .6 + big * .4)) * mix(vec3(1.), textureGrad(uLay, vec3(p * .1875, 0.), gx * .1875, gy * .1875).rgb * 1.4, .4) * (1. + sl * (1. - rim));
  // what the ice mirrors: the sky, and every fire that burns
  vec3 q = reflect(v, normalize(vec3((mid - .5) * .10, 1., (fine - .5) * .06))); q.y = abs(q.y); float fr = .07 + .93 * pow(1. - max(-v.y, 0.), 3.6); vec3 s = skyAt(q) + vec3(.03, .16, .15) * smoothstep(.0, .3, q.y);
  em = deep + vec3(.050, .150, .185) * haze * .55 + vec3(.20, .36, .42) * k * .62 + vec3(.10, .20, .24) * bub * .4; em = mix(em, s * 1.2, clamp(fr, 0., .72) * (1. - eel * .6)); vec3 warm = vec3(0.);
  for (int i = 0; i < 4; i++) { vec4 f = uLit[i]; if (f.w < .01) continue; vec3 o = f.xyz - vW; float t = max(dot(o, q), 0.); vec3 e = o - q * t; float d2 = dot(e * vec3(1.25, .36, .8), e * vec3(1.25, .36, .8)), near2 = dot(o, o); warm += (vec3(1.5, .62, .18) * exp(-d2 * .42) * (1.1 + .5 * k) * exp(-near2 * .004) + vec3(.9, .36, .10) / (1. + near2 * .07) * (.16 + k * .6 + bub * .4)) * f.w; }
  em = (em + warm) * (1. - cov); float a = clamp(mix(.34 + thick * .16 + haze * .10, 1., smoothstep(.22, .62, fr)) + k * .5 + bub * .25 + dot(warm, vec3(.3)), 0., 1.); a = max(a, eel * .98);
  diffuseColor = vec4(mix(vec3(.030, .075, .100) + vec3(.36, .46, .50) * clamp(k * .8 + bub * .22, 0., 1.) - vec3(.026, .066, .088) * eel, snow, cov * .96), max(a, cov));`;
const ST = '#757c89', PALE = '#8a93a1', RK = '#667083', ground = (map, x, z) => max(0, map.ground(x, z));
function* build(ctx) {
  yield;
  const undo = SECRET.before(ctx, { G0, room: roomD1 }), { kit, map, trees, fires, U, rnd: r, scene } = ctx, y = (x, z) => ground(map, x, z), rock = (x, z, s, i, solid) => { kit(z, x).rock(x, y(x, z) + s * .2, z, s, .9, i, RK); if (solid) map.stamp(x, z, s * .85); };
  yield;
  U.uFade.value = 1; ctx.far = new THREE.Group(); scene.add(ctx.far); { const f = { ...ctx, scene: ctx.far }; sky(f, MIST); mountains(f, MIST); { const { position: p, aS } = ctx.far.children.at(-1).geometry.attributes; for (let i = 0; i < p.count; i++) if (aS.getZ(i) > .5 && p.getZ(i) > -118) p.setZ(i, -118); } /* its foot would stand before the hills of this shore */ ctx.lair = lair(f, MIST, 33); }
  // ---- the drowned town: roofs, streets and one tall bell tower standing on the bottom, a cold light still in the windows
  yield;
  { const q = mulberry(31), ks = ctx.town = Array.from({ length: 6 }, () => new Kit()), k = (z, x = 0) => ks[x > 41 ? 3 + clamp((x - 41) / 23 | 0, 0, 2) : clamp((-z - 6) / 24 | 0, 0, 2)], C = ['#6fb0bd', '#7cb8c0', '#62a2b4'], R = ['#5fa6c0', '#4f93b0', '#6db2c4'];
    const roof = (K, w, d, h, col, gable) => { if (!gable) { const g = new THREE.ConeGeometry(.7072, 1, 4); g.rotateY(Math.PI / 4); g.scale(w, h, d); g.translate(0, h / 2, 0); K.add(g, col, L.shingle, { e: .30 }); return; } const a = w / 2, b = d / 2, P = [[-a, 0, b], [a, 0, b], [0, h, b], [a, 0, -b], [-a, 0, -b], [0, h, -b]], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5, 1, 3, 5, 1, 5, 2, 4, 0, 2, 4, 2, 5].flatMap(i => P[i]), 3)); g.computeVertexNormals(); K.add(g, col, L.shingle, { e: .30 }); };
    const house = (x, z, w, d, h, a, tower, i = q() * 3 | 0) => { const K = k(z, x), rh = tower ? w * 1.25 : w * .72; h = min(h, -BED - 1.3 - rh); K.at(x, BED, z, a).box(0, 0, 0, w, h, d, C[i], L.brick, { e: .22 }).box(0, h, 0, w + .45, .25, d + .45, '#8fd0da', L.soft, { e: .28 }).at(0, h + .25, 0); roof(K, w + .5, d + .5, rh, R[i], !tower); K.end(); if (!tower && q() < .7) K.box(w * .27, h + .3, d * .2, .5, rh * .95, .5, C[i], L.brick, { e: .25 }); // a chimney
      for (let v = 1.3; v < h - .7; v += 1.9) for (const s of w > 2.9 ? [-.3, 0, .3] : [-.25, .25]) if (q() < .62) K.box(s * w, v, d / 2, .36, .72, .1, '#9ff3e6', L.soft, { e: 1.5, shade: 0 }); K.end(); };
    const way = z => sin(z * .09) * 4 + 1; // the main street winds from the shore to the far end
    for (let z = -8; z > -72; z -= 5.2) for (const s of [-1, 1]) for (const n of [0, 1, 2]) { if (abs(z + 38) < 5 && n === 0) continue; const w = 2.4 + q() * 1.1, d = 2.8 + q() * 1.6, x = way(z) + s * (3.6 + n * 5.4 + q() * 1.2), Z = z + (q() - .5) * 1.6; if (isle(x, Z) < 2.4 || shore(x, Z) < 9 || q() < .16 + n * .12) continue; house(x, Z, w, d, 3.6 + q() * 4.2, (q() < .5 ? 0 : Math.PI / 2) + (q() - .5) * .3, q() < .22); }
    const X = way(-38); house(X + 4.4, -40.5, 3.6, 7, 6.4, .06, false, 1); house(X + 4.4, -35.2, 2.6, 2.6, 9.9, .06, true, 0); // the church
    { const K = k(-36); K.cyl(X - 2.6, BED, -37.5, 1.1, 1.1, .8, '#7cb8c0', L.brick, 10, { e: .2 }).cyl(X - 2.6, BED + .8, -37.5, 1.3, 1.3, .15, '#8fd0da', L.soft, 10, { e: .25 }); }
    yield; EAST.town(house, (x, z) => isle(x, z) > 2.4 && shore(x, z) > 7, q); }
  // ---- the hills of the far shore, up to the first step of the mountain
  yield;
  { const NX = 184, NY = 34, P = [], I = []; for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) { const x = -110 + i / 130 * 220, t = j / NY, hill = Math.exp(-(((x + 6) / 26) ** 2)), top = 6 + 31 * hill + (noise(x * .07 + 9, 2) - .5) * 8, h = t * 5 + noise(x * .12 + 4, t * 3) * 2.6, f = h - Math.floor(h), Y = -1 + smooth(-.01, .05, t) * top * max(clamp((Math.floor(h) + smooth(.45, 1, f)) / 5.7), clamp(t * .8)), rr = 1 - abs(noise(x * .19 + 9, Y * .05 + 4) * 2 - 1); P.push(x, j ? Y : -1, -94 - t * 17 - (x < 0 ? -x : min(x, 60)) * .08 + rr * 6 * (1 - t * .6) * smooth(0, .12, t) + (noise(x * .8, Y * .3 + 30) - .5) * 1.6); } for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i; I.push(a, a + 1, a + NX + 1, a + 1, a + NX + 2, a + NX + 1); } const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); e.setIndex(I); e.computeVertexNormals(); ctx.hills = new Kit(); ctx.hills.add(e, '#b7cfe8', L.rock, { shade: 0 }); }
  // ---- the islets: snow, a few stones, one pine, and the bowl of stone with wood in it that nobody has lit yet
  yield;
  ctx.bowls = FIRES.map(({ x, z, r: R, b }, i) => { const g = y(x, z), k = kit(z, x), [cx, cz] = ISLE[i]; k.cyl(x, g - .5, z, 1.45 * b, 1.4 * b, .58, PALE, L.flag, 14); for (let h = 0; h < 2; h++) for (let n = 0; n < 10; n++) { const a = (n + h * .5) / 10 * 6.283, d = (.74 - h * .04) * b; k.at(x + sin(a) * d, g + .06 + h * .30 * b, z + cos(a) * d, a).box(0, 0, 0, .50 * b, .29 * b, .34 * b, (n * 7 + h * 3) % 5 < 2 ? PALE : ST, L.brick, { fix: 1, shade: h ? .05 : .25 }).end(); }
    const t = g + .06 + .6 * b; k.cyl(x, t, z, .82 * b, 1.22 * b, .34 * b, ST, L.brick, 12).cyl(x, t + .34 * b, z, 1.28 * b, 1.24 * b, .10, PALE, L.soft, 14).cyl(x, t + .34 * b + .09, z, 1.08 * b, 1.08 * b, .03, '#15171d', L.soft, 14, { e: .02, shade: 0 }); for (let n = 0; n < 6; n++) { const a = n * 2.4, d = (.25 + n * .09) * b; k.rod([x + sin(a) * d, t + .4 * b, z + cos(a) * d], [x - sin(a) * d * .7, t + .74 * b, z - cos(a) * d * .5], .085 * b, '#6d5240', L.bark, { e: .02 }); }
    map.stamp(x, z, 1.38 * b); const f = { x, y: t + .62 * b, z, size: 2.0 * b, r: 13 * b, k: 1.25, dyn: 1 }; fires.push(f);
    for (let j = 0; j < 6; j++) { const a = lerp(1.05, 5.23, j / 5) + (r() - .5) * .3, q = R * (.80 + r() * .16), s = .28 + r() * .5; rock(cx + sin(a) * q, cz + cos(a) * q, s, j + i * 9, 1); } const s = i % 2 ? 1 : -1, px = cx + s * R * .5, pz = cz - R * .62; trees.push({ k: 'pine', x: px, z: pz, y: y(px, pz) - .05, s: .62 * b, sy: .9, ry: cx, tone: r(), lean: [.05, 0] }); map.solids.push({ x: px, z: pz, r: .36 }); return f; });
  HOLES.forEach((h, i) => { buildHole(ctx, h, i + 3); fishingPlace(ctx, h.fish); });
  // ---- splinters of ice where the lake has pressed itself up
  yield;
  const spires = (x, z, h, w, n = 3) => { for (let i = 0; i < n; i++) { const X = x + (i - (n - 1) / 2) * w * 2, Z = z + (i % 2) * w; ice.spire(kit(Z, X), X, y(X, Z) - .2, Z, h * (1 - (i * 7 % 3) * .22), w, i + 3 + (abs(x) | 0), r); map.solids.push({ x: X, z: Z, r: w * 1.25 }); } };
  yield;
  for (const [x, z, h, w] of [[-19.5, -25, 1.9, .5], [21, -17, 1.7, .5], [24, -47, 2.6, .7], [-26, -64, 2.8, .75], [-23, -8.5, 1.5, .42], [-3.4, -57.5, 1.5, .42], [27, -34, 1.9, .5]]) spires(x, z, h, w);
  // ---- all round: stones, pines and ice along the bank, so that one sees where the way ends
  yield;
  const q = mulberry(12); for (let i = 0, n = 0; i < 4000 && n < 100; i++) { const x = -46 + q() * 92, z = 20 - q() * 112, d = roomD0(x, z), e = shore0(x, z); if (d < .35 || d > 2.4 || e > -.8 || e < -6 || z > 12 && abs(x) < 9 || pass(x, z) < 4) continue; n++; const s = .25 + q() * q() * .95, gone = x > 6 && (roomD1(x, z) < .35 || shore(x, z) > -.8); if (q() < .26 && z < 0) ice.spire(gone ? new Kit() : kit(z, x), x, y(x, z) - .4, z, 1.2 + q() * 2.4, .3 + q() * .3, i, q); else if (!gone) rock(x, z, s, i); }
  yield;
  for (let i = 0, n = 0; i < 6000 && n < 74; i++) { const x = -42 + q() * 84, z = 22 - q() * 116, d = roomD0(x, z), e = shore0(x, z); if (d < 1.1 || e > -2 || z < -78 && (q() < .6 || pass(x, z) < 5) || z > 11 && abs(x) < 7 || y(x, z) < .3 || trees.some(t => hypot(t.x - x, t.z - z) < 1.7 + q() * 1.4)) continue; n++; const gone = x > 6 && (roomD1(x, z) < 1 || shore(x, z) > -2 || roomD1(x, z - 2.4) < .2); (gone ? [] : trees).push({ k: 'pine', x, z, s: z > 0 ? .8 + q() * .45 : .75 + q() * .8, sy: 1.05, ry: q() * 6, tone: q(), lean: [.05, 0], far: abs(x) > 24 && z < -30 }); }
  yield;
  for (const [x, z] of [[-3.8, 6.4], [5.6, 4.6], [6.8, 9.4]]) rock(x, z, .34 + r() * .35, x * 3 | 0, 1);
  // ---- the way on: a wall of ice between two shoulders of rock, in three pieces that sink one after the other
  yield;
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = GATE.x + s * (3.9 + i * .75), z = GATE.z + (i % 2) * .9 - .4; kit(z, x).rock(x, y(x, z) + .4, z, 1.15 - i * .08, 1.35, i + s * 5 + 9, RK); }
  yield;
  ctx.wall = [-1, 1, 0].map((s, n) => { const k = new Kit(), g = mulberry(n + 40), x = GATE.x + s * 2.2; for (let i = 0; i < 5; i++) ice.spire(k, (i - 2) * .52, -.6, (i % 2) * .5 - .25 + (s ? 0 : .3), 3.4 + g() * 1.6 + (s ? 0 : .7), .50, i + n * 7 + 30, g); return { k, n, s, x, y: map.ground(x, GATE.z), z: GATE.z }; });
  yield* EAST.build(ctx, { roomD: roomD1, shore }); undo(); yield* SECRET.build(ctx); yield* SECRET.street(ctx);
  { const { x, z } = SECRET.MOUTH; ctx.wall.push({ k: SECRET.curtain(new Kit()), n: 1, s: 0, x, y: map.ground(x, z + 1.4), z: z + 1.4 }); }
}
export const spots = { arrive: { x: 0, z: 8 }, spawn: { x: 0, z: 8 }, trader: { x: 3, z: 2.5, who: 'rime' }, next: NEXT, chests: [...EAST.chests, ...SECRET.chests], fish: HOLES.map(h => h.fish), beacons: FIRES.map(({ x, z }) => ({ x, z })), climbs: [], bossGate: { x: 0, z: 9999 }, bossCentre: { x: 0, z: 9999 } };
export const camps = [[1.6, -23.5], [-3.5, -41], [6, -52.5], [-5, -69.5]].map(([x, z], i) => ({ x, z, r: 3.4, kinds: [i % 2 ? 'ogre*' : 'ogre'] })).concat(EAST.camps); for (const [x, z] of [[18.5, -41.5], [24, -17], [-24, -16], [-9, -28], [1.5, -33.5], [27.5, -30], [-24, -40], [27.5, -50.5], [-14, -60], [4, -62], [24.5, -62], [-23, -70], [8.5, -76.5]]) camps.push({ x, z, r: 0, kinds: ['wreck'] }); // out on the ice, never by a fire
export const lake = {
  id: 'lake', name: 'The Frozen Lake', box: BOX, spots, camps, roomD, mapD: roomD1, dry: 1, tall: 1, lean: 1, void: 999, seed: 21, night: 1, fire: 1.6, shadow: 23, east: 1, pitch: 46, grain: .85, mist: MIST, lantern: [6, '#ffa050', .5], at, build,
  areaAt: (x, z) => EAST.areaAt(x, z) || { id: 'lake', name: 'The Frozen Lake' },
  sun: ['#c6d8fa', 2.3, [-9, 10, 4]], sky: ['#6a8ec4', '#33425e', 1.5], fog: ['#1a2840', 900, 1200, '#1a2840'], cover: ['#c2d4ec', .74, 0], wind: [.3, .2, .3, 0], leaves: ['#4f7470', '#5b7f78', '#476a66'], flowers: [],
  treeTop: 'if (vK > .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.60, .71, .86), smoothstep(.45, .85, vS) * .75);',
  ground: `c = mix(vec3(.40, .50, .66), vec3(.66, .75, .88), smoothstep(.25, .75, nB.r * .6 + big * .4)) * mix(vec3(1.), lay(px, 0.), .4); float pt = smoothstep(.40, .66, m.g + rnd * .2); c = mix(c, mix(vec3(.17, .15, .15), vec3(.28, .26, .27), nB.r) * mix(vec3(1.), lay(px, 8.), .8), pt * smoothstep(.40, .56, nB.r) * .8);
    float cl = smoothstep(.80, .68, wn.y + (nB.b - .5) * .16) * step(0., vW.y); c = mix(c, mix(vec3(.16, .28, .42), vec3(.36, .54, .70), smoothstep(.3, .7, nB.r)), cl * .8); c = mix(c, vec3(.03, .10, .15), 1. - smoothstep(-1.2, -.05, vW.y));`,
  after(ctx) { const { map, scene, U } = ctx, mesh = (g, m, cast) => { const o = new THREE.Mesh(g, m); o.castShadow = !!cast; o.receiveShadow = true; scene.add(o); return o; };
    // the bottom of the lake
    { const g = new THREE.PlaneGeometry(520, 260); g.rotateX(-Math.PI / 2); g.translate(50, BED + .02, -80); const o = mesh(g, new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vW; void main() { vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D uNoise; varying vec3 vW; void main() { float n = texture2D(uNoise, vW.xz * .03).r * .6 + texture2D(uNoise, vW.xz * .11).r * .4, s = smoothstep(2.2, 1.2, abs(vW.x - 1. - sin(vW.z * .09) * 4.) + (n - .5) * 1.6); gl_FragColor = vec4(mix(mix(vec3(.004, .024, .042), vec3(.014, .066, .088), smoothstep(.3, .7, n)), vec3(.040, .125, .145), s * .7), 1.); }' })); o.receiveShadow = false; }
    { const m = ctx.stuff('town', 0, { nfrag: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012, .085, .120), 1. - exp(min(vW.y, 0.) * .15));' }); for (const k of ctx.town) if (k.p.length) mesh(k.geo(), m).receiveShadow = false; }
    { const g = new THREE.PlaneGeometry(800, 420); g.rotateX(-Math.PI / 2); g.translate(50, 0, -180); const o = ctx.sheet = mesh(g, ctx.lit('ice', { transparent: true, depthWrite: false, wrap: .9, head: 'uniform sampler2D uIce; uniform vec4 uLit[4]; ' + EEL.head + '\n#define NT(t, p, s, o) textureGrad(t, (p) * (s) + (o), gx * (s), gy * (s))\n', color: 'vec3 em; ' + ICE, extra: 'totalEmissiveRadiance += em;' })); o.renderOrder = 1; }
    for (const h of HOLES) pondWater(ctx, h, { shallow: [.002, .010, .018], deep: [.0005, .003, .008], glow: [.002, .009, .012], order: 2, step: .2 });
    ctx.hills = mesh(ctx.hills.geo(), ctx.stuffMat()); for (const o of ctx.wall) { o.m = mesh(o.k.geo(), ctx.stuffMat(), 1); o.m.position.set(o.x, o.y, o.z); delete o.k; } SECRET.water(ctx); SECRET.steam(ctx); ctx.roof = SECRET.roof(ctx, lake.uniforms.uIce); ctx.fallen.clearIce(); lake.ctx = ctx; },
  air: [{ n: 600, size: .05, solid: 1, vert: 'p += vec3(-t * (1.6 + s * 1.4), -t * (1.0 + s * .8), t * .4) + vec3(sin(t * 2. + s * 40.) * .4, 0., 0.); k = .7 + s * 1.1; c = vec4(vec3(.78, .87, 1.), .6);' }] };
export const createLake = (...a) => finish(steps(...a));
export function* steps(scene, opts) {
  lake.uniforms = { uFlash: { value: 0 }, uDeck: { value: -30 }, uIce: { value: yield* crackTexture() }, uLit: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)) }, uEelA: { value: new THREE.Vector4(0, 0, 0, 1) }, uEelB: { value: new THREE.Vector4(13, 0, 0, 0) } };
  const w = yield* landSteps(scene, lake, opts), { ctx } = lake, U = w.U, D = new THREE.Vector3(), FLAME = [1.5, .72, .27]; lake.ctx = null; let way = 0, goal = 0, warm = false; const swims = shadow(U, shore);
  { const c = w.minimap, g = c.getContext('2d'), m = g.createImageData(c.width, c.height), old = g.getImageData(0, 0, c.width, c.height).data; for (let j = 0, i = 0; j < c.height; j++) for (let k = 0; k < c.width; k++, i += 4) { const x = BOX[0] + k / 2, z = BOX[1] + j / 2, was = old[i], q = ((k + j) & 1) * 4, o = was < 30 ? [16, 18, 24] : was > 77 && was < 83 ? [66, 74, 92] : isle(x, z) < 0 || shore(x, z) < 0 ? [146, 160, 186] : [44, 88, 112]; m.data.set([o[0] + q, o[1] + q, o[2] + q, 255], i); } g.putImageData(m, 0, 0); } // the small map in the colours of ice and snow
  const sink = () => { for (const o of ctx.wall) { const t = clamp(way * 1.7 - o.n * .35), e = t * t * (3 - 2 * t); o.m.position.set(o.x + (t > 0 && t < 1 ? sin(way * 160 + o.n) * .03 : 0), o.y - 6.6 * e, o.z); o.m.rotation.z = -o.s * .10 * e; o.m.visible = t < 1; } };
  const api = { bare: SECRET.below, get overhead() { return ctx.roof.swims; },
    heightAt: (x, z) => SECRET.below(x, z) ? w.heightAt(x, z) : max(0, w.heightAt(x, z)), safe: () => null, get opened() { return 0; }, get wayOpen() { return goal > 0; }, openWay(instant) { goal = 1; if (instant) way = 1; sink(); },
    collide(p, r) { w.collide(p, r); if (!goal && p.z < GATE.z + 1.5 && p.z > GATE.z - 3) p.z = GATE.z + 1.5; const M = SECRET.MOUTH; if (!goal && abs(p.x - M.x) < 3 && p.z < M.z + 2.2 && p.z > M.z - 2) p.z = M.z + 2.2; return p; },
    // 0..1: how far the camera of the game should come down, so that she sees the lake and the mountain when she arrives on the shore; the same as in peaks.js
    vista: p => SECRET.below(p.x, p.z) ? 0 : smooth(-3, 4, p.z) * smooth(19, 10, p.x), view: { pitch: 40, fov: 24, up: 6.4, back: -5, far: 330 }, far: 330, warm() { warm = true; },
    lair(on, instant) { ctx.lair.set(!!on, instant); }, get lairOn() { return ctx.lair.on; }, // Skaldra on her crag, as in peaks.js
    swims, update(dt, p, cam, h) { w.update(dt, p, cam, h); dt = min(dt, .1); swims.update(dt, p); const down = SECRET.below(p.x, p.z); ctx.sheet.visible = !down || warm; ctx.roof.update(dt, p); if (warm) ctx.roof.show(); if (way < goal) { way = min(1, way + dt / 3.2); sink(); }
      let seen = warm; if (cam && !seen) { cam.getWorldDirection(D); seen = Math.asin(clamp(D.y, -1, 1)) + cam.fov * Math.PI / 360 > -.35; } warm = false; // from the play camera nothing above the far shore can be seen
      ctx.far.visible = seen; ctx.hills.visible = seen || p.z < -56; if (seen) { ctx.lair.m.visible = true; ctx.lair.update(dt); }
      const fl = .95 + .05 * sin(U.uTime.value * 11); ctx.bowls.forEach((f, i) => { const v = f.on ? f.v : 0, s = [0, 1, 2, 5][i]; U.uLit.value[i].set(f.x, f.y + 1, f.z, v * fl); U.uDyn.value[s].set(f.x, f.y, f.z, f.r); U.uDynC.value[s].setRGB(...FLAME).multiplyScalar(f.k * v * fl); }); // 3 is her lantern, 4 a flash
      const [r, hex, k] = lake.lantern; U.uDyn.value[3].set(p.x + .3, p.y + 1.1, p.z + .5, r); U.uDynC.value[3].set(hex).multiplyScalar(k * fl); } };
  sink(); const own = Object.getOwnPropertyDescriptors(api); return new Proxy(api, { get: (o, k) => k in own ? o[k] : w[k], has: (o, k) => k in own || k in w, set: (o, k, v) => { w[k] = v; return true; } });
}
