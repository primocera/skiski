// Still water to fish in, for lands that have none of their own: a pond let into the ground, or a hole sawn into ice. The land gives the place, this gives shape, water and what stands round it.
import * as THREE from 'three';
import { noise, lerp, clamp, smooth, mulberry } from './engine.js';
import { L } from '../world/tex.js';
import { rodRest, REST } from '../world/rod.js';
const { sin, cos, hypot, min, max } = Math;
export { rodRest };
// a, b: half its width and depth. natural(x, z): the ground as it was; the water lies as low as the lowest place round it
export function makePond({ x, z, a, b }, natural) {
  const D = (X, Z) => { const u = (X - x) / a, v = (Z - z) / b, l = hypot(u, v) || 1e-6; return (l < .01 ? -min(a, b) : (l - 1) * hypot(X - x, Z - z) / l) + (noise(X * .55 + 7, Z * .55) - .5) * .9; }; // metres to the bank, below 0: water
  let rim = 1e9, sum = 0; for (let i = 0; i < 24; i++) { const t = i / 24 * 6.283, h = natural(x + sin(t) * (a + 1), z + cos(t) * (b + 1)); rim = min(rim, h); sum += h / 24; }
  const top = lerp(rim, sum, .35), level = top - .24;
  const near = (X, Z) => Math.abs(X - x) < a + 6 && Math.abs(Z - z) < b + 6;
  return { x, z, a, b, level, D, near, d: (X, Z) => near(X, Z) ? D(X, Z) : 9, ground: (X, Z, y) => { if (!near(X, Z)) return y; const d = D(X, Z); return d > 5 ? y : lerp(lerp(top, top - 1.5, smooth(.35, -1.5, d)), y, smooth(1.3, 5, d)); },
    fish: (o = 0) => { let Z = z + b + 2.5; while (D(x + o, Z) > .75) Z -= .05; return { x: x + o, z: Z, dx: 0, dz: -1, y: level + .2, reach: [2.3, 2 * b - .2] }; } };
}
// the water: one small sheet, its colour comes from how far the bank is (aD). glow: a little light of its own, so that it is found at night
export function pondWater(ctx, p, { shallow = [.035, .105, .110], deep = [.004, .022, .038], glow = [.012, .045, .050], order = 1, y = p.level, step = .3 } = {}) {
  const P = [], A = [], I = [], nx = Math.ceil((p.a + 1) * 2 / step), nz = Math.ceil((p.b + 1) * 2 / step), id = new Map(), at = (i, j) => { const k = j * (nx + 1) + i; if (!id.has(k)) { const x = p.x - p.a - 1 + i * step, z = p.z - p.b - 1 + j * step; id.set(k, P.length / 3); P.push(x, y, z); A.push(p.D(x, z)); } return id.get(k); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (p.D(p.x - p.a - 1 + (i + .5) * step, p.z - p.b - 1 + (j + .5) * step) < .7) { const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1); I.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('aD', new THREE.Float32BufferAttribute(A, 1)); g.setIndex(I); g.computeBoundingSphere();
  const v = a => `vec3(${a.map(n => n.toFixed(4)).join()})`, spot = `vec2(${(p.x + p.a * .22).toFixed(2)}, ${(p.z - p.b * .12).toFixed(2)})`;
  const m = new THREE.Mesh(g, ctx.lit('pond' + p.x + ',' + p.z, { transparent: true, depthWrite: false, wrap: .9, vhead: 'attribute float aD; varying float vD;', vert: 'vD = aD;', head: 'varying float vD;', color: /* glsl */`
    vec2 px = floor(vW.xz * 20.) / 20., fl = vec2(uTime * .012, uTime * .007); vec4 a = texture2D(uNoise, px * .09 + fl), b = texture2D(uNoise, px * .17 - fl * 1.4 + .3), n0 = texture2D(uNoise, px * .21);
    float d = vD + (n0.r - .5) * .35; if (d > .22) discard; float k = smoothstep(.1, -1.5, d); vec3 c = mix(${v(shallow)}, ${v(deep)}, floor(k * 5. + n0.b * .8) / 5.);
    vec3 vv = normalize(vW - cameraPosition), q = reflect(vv, normalize(vec3((a.r - .5) * .22, 1., (b.r - .5) * .22))); q.y = abs(q.y); float fr = .05 + .95 * pow(1. - max(-vv.y, 0.), 3.); vec3 em = c * .6 + skyAt(q) * fr * .9 + ${v(glow)} * (.5 + a.g * b.g * 2.4);
    float wl = smoothstep(.60, .66, sin((d + (a.r - .5) * .5) * 7. + uTime * .7) * .5 + .5 - k * .55) * smoothstep(-1.6, -.1, d); em += ${v(glow)} * 1.8 * wl + skyAt(vec3(0., 1., 0.)) * .22 * wl;
    float e = smoothstep(-.02, .10, d); em = mix(em, em * .35, e); // the wet edge
    { float t = fract(uTime * .17), r = length((px - ${spot}) * vec2(1., 1.25)); for (int i = 0; i < 2; i++) { float R = t * 1.9 - float(i) * .38; em += (skyAt(vec3(0., 1., 0.)) * .5 + ${v(glow)} * 4.) * step(abs(r - R), .045) * step(.05, R) * (1. - t); } } // now and then something comes up for a fly
    em += vec3(.45, .55, .62) * step(.80, a.b * .5 + b.b * .55) * (1. - e) * .35; diffuseColor = vec4(c, mix(.80, .97, k));`, extra: 'totalEmissiveRadiance += em;' }));
  m.receiveShadow = true; m.renderOrder = order; ctx.scene.add(m); return m;
}
// stones and reeds round it; the side where she stands stays open
export function pondBank(ctx, p, spot, { stone = ['#7d8288'], reed = [96, 128, 84], reeds = 90, seed = 5 } = {}) {
  const { kit, map, grass } = ctx, q = mulberry(seed), y = map.ground, open = (x, z) => z > p.z && Math.abs(x - spot.x) < 1.9;
  for (let i = 0; i < 15; i++) { const t = (i + q() * .5) / 15 * 6.283, dx = sin(t), dz = cos(t); let r = min(p.a, p.b) * .5; while (p.D(p.x + dx * r, p.z + dz * r) < .12 && r < 9) r += .08; const x = p.x + dx * r, z = p.z + dz * r, s = .22 + q() * q() * .55; if (open(x, z) || q() < .2) continue; kit(z, x).rock(x, y(x, z) + s * .12, z, s, .75, i * 3 + seed, stone[i % stone.length]); }
  for (let i = 0, n = 0; i < 1500 && n < reeds; i++) { const t = q() * 6.283, x = p.x + sin(t) * (p.a + .5) * (.75 + q() * .35), z = p.z + cos(t) * (p.b + .5) * (.75 + q() * .35), d = p.D(x, z); if (d < -.45 || d > .5 || open(x, z) || noise(x * .9 + seed, z * .9) < .46) continue; const v = .7 + q() * .6; grass.push({ x, y: y(x, z) - .05, z, w: q(), a: q() * 6.28, h: .85 + q() * .75, c: [reed[0] * v, reed[1] * v, reed[2] * v, 255] }); n++; }
}
// what every place has: the sign, and its basket as something solid
export function fishingPlace(ctx, spot) { const { kit, map } = ctx; rodRest(kit(spot.z, spot.x), L, spot.x, max(map.ground(spot.x + REST.x, spot.z), spot.floor ?? -99), spot.z); map.solids.push({ x: spot.x + REST.x, z: spot.z + REST.z, r: REST.r }); }

// a hole sawn into thick ice: round, dark water, a rim of blocks, the piece that was taken out beside it. y: the top of the ice
export function iceHole({ x, z, r = 1.15 }, y = 0) { const D = (X, Z) => hypot(X - x, Z - z) - r + (noise(X * 1.7 + 3, Z * 1.7) - .5) * .28; return { x, z, a: r, b: r, r, level: y + .02, D, fish: { x, z: z + r + .85, dx: 0, dz: -1, y: y + .22, floor: y, reach: [r + .75, r + 1.45] } }; }
export function buildHole(ctx, p, seed = 3) {
  const { kit, map } = ctx, k = kit(p.z, p.x), q = mulberry(seed), ICE = ['#a9c9de', '#c4ddec', '#8fb6d0'], y = p.level; map.solids.push({ x: p.x, z: p.z, r: p.r + .12 });
  for (let i = 0; i < 17; i++) { const t = (i + .5) / 17 * 6.283, s = sin(t), c = cos(t), front = c > .72, w = 2 * Math.PI * (p.r + .2) / 17; k.at(p.x + s * (p.r + .2), y - .12, p.z + c * (p.r + .2), t, 0, (q() - .5) * .14).box(0, 0, 0, w * (.8 + q() * .22), front ? .17 : .24 + q() * .20, .30 + q() * .1, ICE[i % 3], L.soft, { shade: .35, e: .04 }).end(); }
  k.at(p.x + p.r + 1.0, y - .02, p.z - .35, .5, .12, .05).cyl(0, 0, 0, .62, .66, .30, '#7fb0cc', L.soft, 9, { e: .06, shade: .4 }).cyl(0, .29, 0, .64, .60, .06, '#d2e6f2', L.soft, 9).end(); map.solids.push({ x: p.x + p.r + 1.0, z: p.z - .35, r: .62 }); // the lid
}
