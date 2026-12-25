// The tower of water in the upside-down castle: a dark round room, a still pool that hangs overhead, one window, four old mirrors, two eyes in the wall.
import * as THREE from 'three';
import { mulberry, QUALITY, U } from '../shared.js';
import { Kit } from '../world/util.js';
import { carved, crescent, archShape, archFrame, motes, halo, T, S, C } from './carve.js';
import { moonShard } from './tower.js';

const ST = '#566a80', SD = '#3f5067', SL = '#768ca3', WOOD = '#3a3236', IRON = '#39404c', BR = '#7c7058';
const V = (...a) => new THREE.Vector3(...a);
/** mirrors stand on lines of 45 degrees, so eight positions of each are all there is */
export const WATER = { r: 12.5, pool: 9.6, y: 1.7, dish: { x: 0, z: 1 }, door: { x: -2.6, z: 10.4 }, mirrors: [[0, -5], [6, 1], [1, 6], [-5, 6]], eyes: [[10.13, -5], [-10.09, -5.09]], stones: [[0, -2], [3, 1], [-4.6, -5]], start: [6, 2, 5, 0] };
export function buildWater(root) {
  const { r: R, pool: Y, y: BY, dish } = WATER, r = mulberry(44), mat = carved({ inside: true }), k = new Kit(), seg = QUALITY ? 56 : 36, on = (a, y, d, f) => { k.push(S(a) * d, y, -C(a) * d, -a); f(); k.pop(); };
  k.add(new THREE.CylinderGeometry(R, R, 12, seg, 1, true), ST, { y: 6, ring: 1, vary: 0 }); k.cyl(R + .1, R + .1, .6, SD, { y: -.3, vary: 0, ring: 5 }, 56);
  for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * T; on(a, 0, R - .4, () => { k.box(.9, 12, 1, SD, { y: 6, ring: 3, vary: .04 }).box(1.4, 1, 1.4, SD, { y: .4, ring: 3 }).box(1.3, .4, 1.3, SL, { y: 8.6, ring: 3 }); }); }
  for (let i = 1; i < 12; i++) if (i !== 6) on(i / 12 * T, 0, R - .2, () => k.add(archFrame(0, .2, 7.4, 3.2, .28, .5), SL, { vary: 0, ring: 3 }).add(new THREE.ShapeGeometry(archShape(0, .2, 7.4, 3.2), 8), '#2c3a4e', { z: .02, vary: 0, ring: 1 }));
  k.add(new THREE.TorusGeometry(R - .5, .34, 7, seg).rotateX(Math.PI / 2), SL, { y: Y + .1, vary: 0, ring: 3 });
  on(-2.9, 0, R - .7, () => { k.add(archFrame(0, 0, 4.6, 2.5, .36, 1), SL, { vary: 0, ring: 3 }).add(new THREE.ShapeGeometry(archShape(0, 0, 4.6, 2.5), 8), WOOD, { z: .05, vary: 0, ring: 3 }); for (const y of [.9, 2.7]) k.box(2.3, .16, .12, IRON, { y, z: .1, vary: 0 }); });
  on(0, 0, R - .5, () => { k.add(new THREE.ShapeGeometry(archShape(0, 9.1, 3.2, 2.7), 10), '#a9c4f2', { z: .1, glow: .75, vary: 0 }).add(archFrame(0, 9.1, 3.2, 2.7, .4, 1), SL, { ring: 3, vary: 0, z: .2 }).box(.12, 6, .16, IRON, { y: 6.4, z: .3 }); for (const y of [5.4, 7]) k.box(2.6, .08, .1, IRON, { y, z: .3 }); });
  // the floor: worn slabs, a dark tide mark, the dish that the light must reach
  for (const s of [10.6, 3]) k.add(new THREE.TorusGeometry(s, .03, 4, 72), '#6d7f98', { y: .012, rx: 1.571, vary: 0 }); k.push(dish.x, 0, dish.z).cyl(1.25, 1.45, .14, SD, { y: .06, ring: 3, vary: 0 }, 30).add(new THREE.TorusGeometry(1.1, .08, 6, 34), BR, { y: .14, rx: 1.571, vary: 0 }).pop();
  for (const [x, z] of WATER.stones) { k.push(x, 0, z, r() * 6).cyl(.62, .8, .4, SD, { y: .2, ring: 3 }, 12).cyl(.52, .6, 1.4, ST, { y: 1, ring: 3, vary: .05 }, 12).add(new THREE.ConeGeometry(.55, .5, 7), ST, { x: .1, y: 1.9, rz: .3, vary: .05 }).pop(); }
  for (let i = 0; i < 14; i++) { const a = r() * T, d = 9.6 + r() * 1.4; if (Math.abs(S(a / 2 - 1.69)) < .2) continue; const s = .2 + r() * .45; k.box(s * 1.5, s, s, SD, { x: S(a) * d, y: s * .4, z: -C(a) * d, ry: r() * 6, rz: r() * .5, ring: 3, vary: .1 }); }
  const m = new THREE.Mesh(k.build(), mat); m.receiveShadow = true; m.castShadow = true; m.name = 'water tower'; root.add(m);
  // the pool overhead
  const eyes = { value: 0 }, step = { value: V(0, 0, 9) }, pool = new THREE.Mesh(new THREE.CircleGeometry(R - .3, 48).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uTime: U.uTime, uK: eyes, uP: step }, vertexShader: 'varying vec2 vP; varying vec3 vW; void main(){ vP = position.xz; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime, uK; uniform vec3 uP; varying vec2 vP; varying vec3 vW; void main(){ vec3 v = normalize(cameraPosition - vW); float e = pow(1. - abs(v.y), 2.); vec2 q = vP; q += vec2(sin(q.y * 1.1 + uTime * .5), cos(q.x * 1.3 + uTime * .4)) * .35;
      float w = sin(q.x * 1.7 + uTime * .35) + sin(q.y * 2.1 - uTime * .3) + sin((q.x + q.y) * 1.4 + uTime * .22), c = pow(1. - abs(w) / 3., 9.), d = length(vP - uP.xy), ring = pow(.5 + .5 * sin(d * 5. - uTime * 5.), 6.) * exp(-d * .9) * uP.z * .11, mid = length(vP - vec2(0., 1.));
      vec3 col = mix(vec3(.012, .03, .06), vec3(.05, .12, .22), e) + vec3(.18, .34, .55) * c * (.12 + .25 * uK) + vec3(.4, .6, .9) * ring + vec3(.30, .46, .85) * exp(-mid * .75) * (.16 + uK * .5); gl_FragColor = vec4(col, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); pool.position.y = Y; root.add(pool);
  const shard = new THREE.Mesh(moonShard(1.5), new THREE.MeshBasicMaterial({ vertexColors: true, color: '#cfd9ee' })); shard.rotation.set(2.6, .4, .3); root.add(shard); const glow = halo(0, 0, 0, 5, '#7fa8ff', .25); root.add(glow);
  // mirrors: an iron foot, and a frame that turns on it
  const foot = new Kit(), frame = new Kit(); foot.cyl(.5, .62, .16, IRON, { y: .08 }, 10).cyl(.07, .1, .8, IRON, { y: .5 }, 8); frame.add(new THREE.TorusGeometry(.72, .09, 7, 30), BR, { y: BY, sy: 1.32, ring: 3, vary: 0 }).ball(.13, BR, { y: BY + 1.08 }, 2).cyl(.06, .06, .3, BR, { y: .78 }, 7).add(crescent(.34, .12, .1, -Math.PI / 2, 1.9, 18, 6), BR, { y: BY + 1.3, vary: 0 }); for (const s of [-1, 1]) frame.ball(.09, BR, { x: s * .78, y: BY }, 1);
  const fg = foot.build(), rg = frame.build(), dg = new THREE.CircleGeometry(.7, 30); dg.scale(1, 1.32, 1);
  const mirrors = WATER.mirrors.map(([x, z]) => { const g = new THREE.Group(), t = new THREE.Group(), lit = { value: 0 }; g.position.set(x, 0, z); const a = new THREE.Mesh(fg, mat), b = new THREE.Mesh(rg, mat); a.castShadow = b.castShadow = true;
    const d = new THREE.Mesh(dg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uL: lit, uTime: U.uTime }, vertexShader: 'varying vec3 vP, vW; void main(){ vP = position; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', fragmentShader: `uniform float uL, uTime; varying vec3 vP, vW; void main(){ vec3 v = normalize(cameraPosition - vW); float s = smoothstep(.25, .0, abs(fract((vP.x + vP.y * .6 + v.x * 1.4 + v.z) * .55) - .5) - .06), e = smoothstep(.35, .95, length(vP.xy * vec2(1.4, 1.06))); vec3 c = mix(vec3(.07, .11, .18), vec3(.20, .30, .44), s * .6 + e * .25) + vec3(.65, .82, 1.15) * uL * (.55 + .5 * exp(-dot(vP.xy, vP.xy) * 5.)); gl_FragColor = vec4(c, 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); d.position.y = BY; t.add(b, d); g.add(a, t); root.add(g); return { x, z, g, t, lit, ang: 0, goal: 0, on: false }; });
  // two eyes of stone in the wall, shut until light falls on them
  const lids = WATER.eyes.map(([x, z]) => { const a = Math.atan2(x, -z), q = new Kit(), g = new THREE.Group(), ma = carved({ inside: true, lit: 0 }); g.position.set(S(a) * (R - 1.25), BY, -C(a) * (R - 1.25)); g.rotation.y = -a; q.add(new THREE.CylinderGeometry(1.15, 1.25, .5, 26).rotateX(Math.PI / 2), SD, { z: -.2, ring: 3, vary: 0 }).add(new THREE.TorusGeometry(.98, .11, 7, 34), BR, { z: .06, vary: 0 }).box(.7, 1.4, 1, SD, { y: -1.4, z: -.3, ring: 3 }); g.add(new THREE.Mesh(q.build(), mat)); const e = new Kit(); e.add(crescent(.72, .34, .16, 0, 2.2, 30, 8), '#c9dcff', { z: .12, glow: 1.3, vary: 0 }).ball(.2, '#dfe9ff', { z: .14, sz: .5, glow: 1.6, vary: 0 }, 2); g.add(new THREE.Mesh(e.build(), ma)); const h = halo(0, 0, .5, 2.6, '#8fb4ff', 0); g.add(h); root.add(g); return { x, z, lit: ma.userData.lit, k: h.material.uniforms.uK, v: 0 }; });
  // light: a bar of moonlight that bends at every mirror
  const bm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec3 vN, vV; varying float vL; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -m.xyz; vL = (modelMatrix * vec4(position, 1.)).x * 1.3 + (modelMatrix * vec4(position, 1.)).z; gl_Position = projectionMatrix * m; }', fragmentShader: 'uniform float uTime; varying vec3 vN, vV; varying float vL; void main(){ float f = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vec3(.50, .68, 1.) * (pow(f, 3.) * .34 + pow(f, 14.) * .9) * (.9 + .1 * sin(vL * 2. - uTime * 1.5)), 1.); }' });
  const bg = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), bars = Array.from({ length: 7 }, () => { const o = new THREE.Mesh(bg, bm); o.visible = false; o.renderOrder = 4; root.add(o); return o; });
  const bar = (i, a, b, w = .17) => { const o = bars[i]; o.visible = true; o.position.copy(a); o.scale.set(w, w, a.distanceTo(b)); o.lookAt(o.parent.localToWorld(b.clone())); };
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, Y, 26, 1, true), bm); column.position.set(dish.x, Y / 2, dish.z); column.renderOrder = 4; column.visible = false; root.add(column);
  root.add(new THREE.HemisphereLight('#6684b4', '#2f4058', .62)); const win = new THREE.SpotLight('#bcd2ff', 620, 50, .62, .8, 1.6); win.position.set(0, 8.6, -11); win.target.position.set(0, 0, 1); win.castShadow = true; win.shadow.mapSize.set(768, 768); win.shadow.bias = -.0008; win.shadow.normalBias = .05; win.shadow.camera.near = 2; const p = new THREE.PointLight('#9fc0ff', 46, 22, 1.6); p.position.set(0, 2.6, -4); const q = new THREE.PointLight('#8fb0f0', 30, 26, 1.6); q.position.set(0, Y - 1.4, 1); root.add(win, win.target, p, q);
  root.add(motes({ w: 5, bays: [0], half: 5, y0: 9, y1: 0, dir: V(1, -.1, 0), h: 9, n: 120, rand: mulberry(8) }));
  return { pool, eyes, step, shard, glow, mirrors, lids, bars, bar, column, lamp: p, up: q };
}
