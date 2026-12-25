// The silent wood of pale crystal round the castle. Two tree shapes, a plain one for the far ring and one shape of shards, all instanced.
import * as THREE from 'three';
import { U, mulberry, heightAt, lerp } from '../shared.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
/** a many-sided stick between two points, flat shaded; r1 = 0 ends in a point */
function stick(P, K, a, b, r0, r1, n, k0, k1, turn = 0) {
  const d = b.clone().sub(a).normalize(), u = V(0, 0, 0).crossVectors(d, Math.abs(d.y) > .95 ? V(1, 0, 0) : UP).normalize(), v = V(0, 0, 0).crossVectors(d, u), at = (o, r, i) => { const t = i / n * 6.283 + turn; return o.clone().addScaledVector(u, Math.cos(t) * r).addScaledVector(v, Math.sin(t) * r); };
  for (let i = 0; i < n; i++) { const A = at(a, r0, i), B = at(a, r0, i + 1), C = at(b, r1, i), D = at(b, r1, i + 1); P.push(A, r1 ? D : C, B); K.push(k0, k1, k0); if (r1) { P.push(A, C, D); K.push(k0, k1, k1); } }
}
const shard = (P, K, o, d, len, w, k, turn) => { const m = o.clone().addScaledVector(d, len * .34), e = o.clone().addScaledVector(d, len); stick(P, K, m, o, w, 0, 3, k * .8, k * .6, -turn); stick(P, K, m, e, w, 0, 3, k * .8, k, turn); };
function geo(P, K) { const g = new THREE.BufferGeometry().setFromPoints(P); g.setAttribute('aK', new THREE.Float32BufferAttribute(K, 1)); g.computeVertexNormals(); return g; }
function treeGeo(seed, far) {
  const r = mulberry(seed), P = [], K = [], pts = [V(0, -.6, 0), V(.25, 2.2, .1), V(-.15, 4.8, -.2), V(.3, 7.2, .1), V(.2, 9.6, 0)], w = [.72, .4, .32, .22, .1]; for (let i = 0; i < 4; i++) stick(P, K, pts[i], pts[i + 1], w[i], w[i + 1], 6, .12 + i * .1, .22 + i * .1);
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4; stick(P, K, V(Math.cos(a) * .3, .5, Math.sin(a) * .3), V(Math.cos(a) * 1.5, -.35, Math.sin(a) * 1.5), .26, .05, 4, .14, .08); }
  for (let i = 0; i < 9; i++) {
    const t = i / 9, y = 4 + t * 5, a = i * 2.4 + r() * .4, L = lerp(3.5, 1.7, t) * (.85 + r() * .3), o = V(.1, y, 0), e = V(Math.cos(a) * L, y + L * .55, Math.sin(a) * L); stick(P, K, o, e, .17, .05, 4, .35, .5);
    for (let j = 0; j < (far ? 2 : 6); j++) { const f = .45 + j * .11, b = a + (j & 1 ? 1 : -1) * (.5 + r() * .5), d = V(Math.cos(b), .35 + r() * .8 - (j % 3 === 2 ? .9 : 0), Math.sin(b)).normalize(); shard(P, K, o.clone().lerp(e, f), d, (1.1 + r() * 1.1) * (far ? 1.6 : 1), (.24 + r() * .18) * (far ? 2 : 1), .62 + t * .3 + r() * .08, r() * 6); } shard(P, K, e, V(Math.cos(a), .9, Math.sin(a)).normalize(), 1.7, .27, .95, 1);
  }
  shard(P, K, pts[4], V(.1, 1, 0).normalize(), 2.4, .3, 1, 0); return geo(P, K);
}
function clumpGeo() { const r = mulberry(5), P = [], K = []; for (let i = 0; i < 6; i++) { const a = i * 1.1, l = i ? .5 + r() * .8 : 1.7, c = Math.cos(a), s = Math.sin(a), m = V(c * .55, l * .7, s * .55), q = .13 + l * .05; stick(P, K, V(c * .3, -.2, s * .3), m, q * 1.1, q, 5, .2, .6); stick(P, K, m, V(c * .68, l, s * .68), q, 0, 5, .6, 1); } return geo(P, K); }
const mat = () => new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uNight: U.uNight, uDusk: U.uDusk, uTime: U.uTime },
  vertexShader: `attribute float aK, aT; varying float vK, vT, vH; varying vec3 vN, vW;
#include <fog_pars_vertex>
void main(){ vK = aK; vH = position.y; vT = aT; mat4 m = modelMatrix * instanceMatrix; vN = normalize(mat3(m) * normal); vec4 w = m * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
#include <fog_vertex>
}`,
  fragmentShader: `uniform float uNight, uDusk, uTime; varying float vK, vT, vH; varying vec3 vN, vW;
#include <fog_pars_fragment>
void main(){ vec3 v = normalize(cameraPosition - vW), n = normalize(vN); if (dot(n, v) < 0.) n = -n; float l = max(dot(n, normalize(vec3(.5, .75, .35))), 0.), f = pow(1. - abs(dot(n, v)), 2.);
    vec3 leaf = mix(vec3(.36, .42, .80), vec3(.55, .36, .78), vT), c0 = mix(vec3(.50, .49, .62), leaf, smoothstep(.45, .65, vK)), deep = mix(vec3(.17, .25, .74), vec3(.42, .19, .70), vT), d0 = mix(vec3(.33, .33, .52), deep, smoothstep(.45, .65, vK));
    float noon = 1. - uDusk; vec3 day = mix(c0, d0, noon) * (.42 + l * .85) + vec3(.62, .70, .95) * f * mix(.4, .26, noon); day = mix(day, day * vec3(1.15, .82, .86), uDusk);
    vec3 night = c0 * (.10 + l * .22) + mix(vec3(.16, .34, .95), vec3(.52, .24, .92), vT) * (smoothstep(.40, 1., vK) * 1.15 + f * .55 + smoothstep(7., 0., vH) * .10) * (.9 + .1 * sin(uTime * .5 + vW.x * .2));
    gl_FragColor = vec4(mix(day, night, uNight), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` });
/** Near trees stand in full, with a shadow; farther off the plain shape does, and what lies outside the view is left out. Returns what sorts them, called every frame. */
export function crystalWood(root, trees, clumps) {
  const m = mat(), q = new THREE.Quaternion(), set = (g, n, sh) => { const o = new THREE.InstancedMesh(g, m, n); g.setAttribute('aT', new THREE.InstancedBufferAttribute(new Float32Array(n), 1)); o.castShadow = sh; o.frustumCulled = false; o.count = 0; o.name = 'crystal'; root.add(o); return o; };
  const make = p => { q.setFromEuler(new THREE.Euler((p.tilt || 0) * .6, p.ry, p.tilt || 0)); return { x: p.x, z: p.z, far: p.far, t: p.t, m: new THREE.Matrix4().compose(V(p.x, heightAt(p.x, p.z), p.z), q, V(p.s, p.s * (p.tall || 1), p.s)) }; };
  const T1 = trees.map(make), T2 = clumps.map(make), full = [set(treeGeo(3), T1.length, true), set(treeGeo(8), T1.length, true)], plain = set(treeGeo(5, 1), T1.length, false), low = set(clumpGeo(), T2.length, false), all = [...full, plain, low], put = (o, p) => { o.setMatrixAt(o.count, p.m); o.geometry.attributes.aT.array[o.count++] = p.t; };
  const sort = camera => {
    camera.updateMatrixWorld(); const e = camera.matrixWorld.elements, cx = e[12] - root.position.x, cz = e[14] - root.position.z, l = Math.hypot(e[8], e[10]) || 1, fx = -e[8] / l, fz = -e[10] / l, wide = Math.min(1.4, Math.atan(Math.tan(camera.fov * Math.PI / 360) * camera.aspect) + .22), cs = Math.cos(wide), sn = Math.sin(wide), flat = l < .5; for (const o of all) o.count = 0;
    const seen = (p, r) => { const x = p.x - cx, z = p.z - cz; return flat || Math.abs(x * fz - z * fx) * cs - (x * fx + z * fz) * sn < r; };
    T1.forEach((p, i) => { const d = Math.hypot(p.x - cx, p.z - cz); if (!p.far && d < 42) { if (d < 26 || seen(p, 12)) put(full[i & 1], p); } else if (d < 200 && (d < 115 || i % 3 === 0) && seen(p, 9)) put(plain, p); }); // from the neighbouring land a third of them is enough
    for (const p of T2) if (Math.hypot(p.x - cx, p.z - cz) < 60 && seen(p, 3)) put(low, p);
    for (const o of all) { o.visible = o.count > 0; o.instanceMatrix.needsUpdate = o.geometry.attributes.aT.needsUpdate = true; }
  }; return sort;
}
/** still water: flat pools that hold the sky, with the light of the crystals standing in them as long soft streaks */
export const LEVEL = .25;
export function stillWater(root, pools) {
  const P = [], C = []; for (const [x, z, R] of pools) for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283, b = (i + 1) / 28 * 6.283, q = R + 1.5; P.push(x, LEVEL, z, x + Math.cos(b) * q, LEVEL, z + Math.sin(b) * q, x + Math.cos(a) * q, LEVEL, z + Math.sin(a) * q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uNight: U.uNight, uDusk: U.uDusk, uTime: U.uTime }, vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform float uNight, uDusk, uTime; varying vec3 vW; void main(){ vec3 v = normalize(cameraPosition - vW); float f = .25 + .75 * pow(1. - v.y, 2.5), a = atan(v.x, v.z), s = pow(.5 + .5 * sin(a * 34. + sin(vW.y + vW.x * .05) + sin(uTime * .3 + vW.z * 1.7) * .12), 5.), t = pow(.5 + .5 * sin(a * 19. + 2.), 3.);
      vec3 day = mix(vec3(.20, .28, .48), vec3(.66, .74, .95), f) + vec3(.16, .10, .20) * s; day = mix(day, day * vec3(1.2, .78, .85), uDusk); vec3 night = mix(vec3(.01, .02, .08), vec3(.07, .10, .34), f) + (vec3(.12, .30, .95) * s + vec3(.45, .18, .85) * t * .6) * f * .7; gl_FragColor = vec4(mix(day, night, uNight), 1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; root.add(o);
}
