// The arena of Rootback: when he wakes, roots break out of the ground round his glade and close it; they sink back when the fight is over.
import * as THREE from 'three';
import { lit } from '../east/light.js';
const TAU = Math.PI * 2, S = Math.sin, C = Math.cos, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, N = 104;
// one bent root that grows thinner to its tip; it leans towards +z
function root(seed, bend) {
  const pts = []; for (let i = 0; i <= 6; i++) { const k = i / 6; pts.push(new THREE.Vector3(S(k * 5 + seed) * .34 * k, k * 2.6 - .5, bend * k * k + S(k * 7 + seed * 2) * .07)); }
  const seg = 12, sides = 6, g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, 1, sides), p = g.attributes.position, c = new THREE.CatmullRomCurve3(pts), q = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) { const k = i / seg, r = .5 * (1 - k * .84) * (1 + .16 * S(i * 2.3 + seed)); c.getPointAt(k, q); for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; p.setXYZ(n, q.x + (p.getX(n) - q.x) * r, q.y + (p.getY(n) - q.y) * r, q.z + (p.getZ(n) - q.z) * r); } }
  const f = g.toNonIndexed(); f.computeVertexNormals(); f.deleteAttribute('uv'); return f; // flat sides, like cut wood
}
export function createRootRing(scene, world, x0, z0, R, free = []) {
  const mat = lit('rootwall', { color: 'float moss = smoothstep(.7, 2.3, vW.y); diffuseColor = vec4(mix(vec3(.30, .15, .08), vec3(.24, .36, .09), moss), 1.);', extra: 'totalEmissiveRadiance += vec3(.10, .26, .03) * smoothstep(.9, 2.4, vW.y) + vec3(.045, .02, .01);' });
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), K = new THREE.Vector3(), rnd = i => { const v = S(i * 91.7) * 43758.5; return v - Math.floor(v); };
  const list = Array.from({ length: N }, (_, i) => { const a = (i + rnd(i) * .5) / N * TAU, r = R + (rnd(i + 40) - .3) * .9, low = clamp((C(a) - .15) * 1.6); return { a, x: x0 + S(a) * r, z: z0 + C(a) * r, h: (.85 + rnd(i + 80) * .55) * (1 - low * .42), w: .8 + rnd(i + 9) * .55, tilt: (rnd(i + 20) - .5) * 1.9, late: rnd(i + 60) * .35 }; }).filter(o => free.every(b => Math.hypot(b.x - o.x, b.z - o.z) > 1.5) && world.heightAt(o.x, o.z) < world.heightAt(x0, z0) + .8); // not up on the rocks, they close the place themselves; low in the south, so that they never hide her
  const meshes = [0, 1, 2].map(v => { const l = list.filter((_, i) => i % 3 === v), m = new THREE.InstancedMesh(root(v * 1.7, .35 + v * .3), mat, l.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.visible = false; m.userData.l = l; scene.add(m); return m; });
  let k = 0, goal = 0, was = -1;
  return { R, get up() { return k; }, set(on) { goal = on ? 1 : 0; }, update(dt) {
    k = goal ? Math.min(1, k + dt / 1.1) : Math.max(0, k - dt / 1.4); if (k === was) return; was = k;
    for (const m of meshes) { m.visible = k > 0; if (!k) continue; m.userData.l.forEach((o, i) => { const t = clamp((k - o.late) / .65), e = t * t * (3 - 2 * t) * (1 + .18 * S(t * Math.PI)), y = world.heightAt(o.x, o.z); E.set(0, o.a + Math.PI, o.tilt * (1 - t * .45), 'YXZ'); K.set(o.w, o.h, o.w); m.setMatrixAt(i, M.compose(P.set(o.x, y - 3.2 * o.h * (1 - e), o.z), Q.setFromEuler(E), K)); }); m.instanceMatrix.needsUpdate = true; } } };
}
