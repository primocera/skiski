import * as THREE from 'three';
import { heightAt, pathDist, LAYOUT as L, QUALITY, U, mulberry, dist2d, POND_Y } from '../shared.js';
import { Kit, NIGHT_GLSL, baseUniforms, lin } from './util.js';
import { shadeSpot } from './ground.js';
import { Kit3 } from '../kit.js';
import { light, mesh } from '../places/set.js';
import { place, season, bakery, chalet, crooked } from '../places/houses.js';

const W = { wood: '#8a5230', dark: '#5a3422', plaster: '#f3e6cc', stone: '#a7a69a', red: '#c8553d', teal: '#3f8f93', straw: '#e9bd55', cream: '#fff1d6' };
const glows = []; // {x,z,r,color} light pools on the ground
const ground = (x, z) => heightAt(x, z);

function lantern(k, x, z, pole = true) {
  const y = ground(x, z); k.push(x, y, z, pathDist(x + 0.5, z) < pathDist(x - 0.5, z) ? 0 : Math.PI);
  if (pole) k.cyl(0.07, 0.1, 2.5, W.dark, { y: 1.2 }, 6).box(0.75, 0.08, 0.08, W.dark, { x: 0.3, y: 2.35 }).box(0.06, 0.5, 0.06, W.dark, { x: 0.22, y: 2.15, rz: 0.8 });
  k.box(0.26, 0.34, 0.26, '#ffd27a', { x: 0.6, y: 2.02, glow: 1, vary: 0 }).add(new THREE.ConeGeometry(0.26, 0.2, 4), W.dark, { x: 0.6, y: 2.28, ry: 0.785 }).box(0.32, 0.06, 0.32, W.dark, { x: 0.6, y: 1.84 });
  k.pop(); glows.push({ x, z, r: 4.2, c: '#ff9a3c' });
}
/** Three neighbours in the meadow, each its own house. One mesh each, so the ones out of sight cost nothing. */
function neighbours(scene) {
  L.cottages.forEach((c, i) => { season(false, ['#d9a54c', '#8fb552', '#8fb552'][i]); const kit = new Kit3(), lamps = []; place(kit, lamps, [bakery, chalet, crooked][i], 0, 0, 0, 0); const g = light(kit.build(), lamps); g.computeBoundingSphere();
    const m = mesh(scene, g); m.frustumCulled = true; m.position.set(c.x, ground(c.x, c.z) - 0.05, c.z); m.rotation.y = c.ry; shadeSpot(c.x, c.z, 5.5, 0.6); glows.push({ x: c.x + Math.sin(c.ry) * 3.4, z: c.z + Math.cos(c.ry) * 3.4, r: 3.6, c: '#ff9a3c' }); }); season(true);
}
function windmill(k) {
  const { x, z } = L.windmill, y = ground(x, z), ry = 0.95; k.push(x, y, z, ry);
  k.cyl(3.5, 3.9, 1.6, W.stone, { y: 0.6 }, 10).cyl(2.3, 3.3, 8, W.plaster, { y: 5.2 }, 10);
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.314; k.push(0, 0, 0, a); k.box(0.24, 8.1, 0.2, W.dark, { y: 5.2, z: 2.82, rx: -0.124 }); for (const [h, r, w] of [[2.2, 3.02, 1.95], [6.9, 2.45, 1.6], [9.1, 2.18, 1.42]]) k.box(w, 0.2, 0.2, W.dark, { y: h, z: r }); k.pop(); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; k.push(0, 4.6, 0, a); k.box(1.95, 0.16, 1.3, W.wood, { z: 3.2 }).box(0.1, 0.9, 0.1, W.dark, { z: 3.75, y: 0.5 }).box(2, 0.1, 0.1, W.dark, { z: 3.75, y: 0.95 }).box(0.12, 1.1, 0.12, W.dark, { z: 3.15, y: -0.5, rx: 0.8 }); k.pop(); }
  k.add(new THREE.ConeGeometry(3.05, 3, 10), W.red, { y: 10.7 }).add(new THREE.ConeGeometry(2.3, 2.4, 10), W.red, { y: 11.5 }).ball(0.22, W.straw, { y: 12.8 });
  k.box(1.4, 2.3, 0.3, W.wood, { y: 1.7, z: 3.45 }).cyl(0.7, 0.7, 0.28, W.wood, { y: 2.8, z: 3.42, rx: 1.571 }, 12);
  for (const [a, h, r] of [[0, 6, 2.78], [1.3, 3.7, 3.05], [-1.3, 3.7, 3.05], [2.4, 6.6, 2.7], [-2.4, 6.6, 2.7]]) { k.push(0, h, 0, a); k.box(0.95, 1.2, 0.2, W.dark, { z: r }).box(0.72, 0.95, 0.24, '#ffd98c', { z: r + 0.02, glow: 0.8, vary: 0 }).box(0.07, 1, 0.28, W.dark, { z: r + 0.02 }); k.pop(); }
  k.cyl(0.28, 0.28, 2, W.dark, { y: 9.4, z: 2.6, rx: 1.571 }).pop(); shadeSpot(x, z, 7, 0.6);
  const s = new Kit(); s.cyl(0.45, 0.45, 0.5, W.dark, { rx: 1.571 }, 10);
  for (let i = 0; i < 4; i++) { s.push(0, 0, 0, 0, 0, i * 1.5708); s.box(0.2, 6.6, 0.16, W.dark, { y: 3.4 }); s.box(1.35, 5, 0.05, W.cream, { x: 0.72, y: 4.1, ry: 0.16 }); for (let j = 0; j < 6; j++) s.box(1.5, 0.08, 0.1, W.wood, { x: 0.7, y: 1.6 + j, ry: 0.16 }); s.box(0.08, 5, 0.1, W.wood, { x: 1.4, y: 4.1, z: -0.1 }); s.pop(); }
  return { geo: s.build(), x: x + Math.sin(ry) * 3.75, y: y + 9.4, z: z + Math.cos(ry) * 3.75, ry };
}

export function createGarden(scene, colliders) {
  const k = new Kit(), r = mulberry(55); let y;
  neighbours(scene);
  for (const c of L.cottages) colliders.push({ x: c.x, z: c.z, r: 3.1 });
  const sail = windmill(k); colliders.push({ x: L.windmill.x, z: L.windmill.z, r: 4 });
  const hive = (x, z, s) => { k.push(x, ground(x, z), z, r() * 6, 0, 0, s); k.cyl(0.95, 1, 0.25, W.wood, { y: 0.15 }, 10); for (let i = 0; i < 7; i++) { const a = i / 7, q = 0.88 * Math.cos(a * a * 1.35); k.add(new THREE.TorusGeometry(q, 0.15, 5, 14), i & 1 ? '#d9a441' : W.straw, { y: 0.4 + i * 0.2, rx: 1.571 }); } k.ball(0.8, '#d9a441', { y: 0.75, sy: 1.1 }).ball(0.2, W.dark, { y: 0.62, z: 0.86, sz: 0.4 }).pop(); colliders.push({ x, z, r: s }); shadeSpot(x, z, 2, 0.5); };
  hive(12.6, -6.4, 0.8); hive(14.2, -5.4, 0.65);
  // vegetable beds beside the house: this is where the food comes from
  const bed = (x, z, ry, kind) => { k.push(x, ground(x, z), z, ry); for (const s of [-1, 1]) k.box(2.9, 0.3, 0.12, W.wood, { y: 0.12, z: s * 0.62 }).box(0.12, 0.3, 1.3, W.wood, { y: 0.12, x: s * 1.4 }); k.box(2.8, 0.2, 1.2, '#5b3a26', { y: 0.12 });
    for (let i = 0; i < 10; i++) { const X = -1.1 + (i % 5) * 0.55, Z = i < 5 ? -0.3 : 0.3; if (kind === 0) { for (let q = 0; q < 6; q++) k.ball(0.15, q & 1 ? '#7fbf3f' : '#a4d855', { x: X + Math.cos(q) * 0.1, z: Z + Math.sin(q) * 0.1, y: 0.3, sy: 0.7 }, 1); } else if (kind === 1) { k.ball(0.23, '#ef7d22', { x: X, z: Z, y: 0.36, sy: 0.75 }).cyl(0.03, 0.04, 0.12, '#4f7a2c', { x: X, z: Z, y: 0.56 }, 5).ball(0.12, '#5f9a3a', { x: X + 0.2, z: Z, y: 0.3, sy: 0.4 }, 0); } else { k.cyl(0.025, 0.03, 0.9, W.wood, { x: X, z: Z, y: 0.6 }, 4); for (let q = 0; q < 5; q++) k.ball(q & 1 ? 0.08 : 0.13, q & 1 ? '#e8402c' : '#5f9f3a', { x: X + Math.cos(q * 2.2) * 0.11, z: Z + Math.sin(q * 2.2) * 0.11, y: 0.34 + q * 0.14 }, 1); } } k.pop(); shadeSpot(x, z, 2.2, 0.4); };
  bed(-10.2, 11.2, 0.35, 0); bed(-12.6, 8, 0.5, 1);
  const fence = (x, z, ry, n) => { for (let i = 0; i < n; i++) { const X = x + Math.cos(ry) * i * 1.9, Z = z - Math.sin(ry) * i * 1.9; if (pathDist(X, Z) < 2.3) continue; k.push(X, ground(X, Z), Z, ry + (r() - 0.5) * 0.08); for (const a of [-0.9, -0.45, 0, 0.45]) k.box(0.16, 0.9 + r() * 0.16, 0.1, '#e9dcc4', { x: a, y: 0.4, rz: (r() - 0.5) * 0.1 }); for (const h of [0.32, 0.68]) k.box(1.95, 0.1, 0.07, '#d8c7a8', { y: h, z: 0.08, rz: (r() - 0.5) * 0.04 }); k.pop(); } };
  fence(-13, 14.5, 0.3, 5); fence(-14.8, -6, 1.2, 4); fence(-9, 27, 0.2, 4); fence(8, 30, -0.3, 4);
  for (const [x, z] of [[-3.4, 11.5], [-4.2, 18], [4.4, 25], [-7, 16.4], [-19, 0.5], [16.5, 18.6], [0.6, 36]]) { lantern(k, x, z); colliders.push({ x, z, r: 0.3 }); }
  for (let i = 0; i < 9; i++) { const z = 10.8 + i * 1.15, x = Math.sin(i * 1.9) * 0.5; k.add(new THREE.CylinderGeometry(0.42 + (i % 3) * 0.07, 0.48, 0.1, 9), '#c9c2b2', { x, z, y: ground(x, z) + 0.02, ry: i, sx: 1.25 }); }
  for (let i = 0, n = 0; i < 200 && n < 20; i++) { const a = r() * 6.283, d = 12 + 56 * r(), x = Math.cos(a) * d, z = Math.sin(a) * d; if (pathDist(x, z) < 3 || (x > 4 && x < 16 && z > -4 && z < 22) || dist2d(x, z, L.pond.x, L.pond.z) < 14 || colliders.some(c => dist2d(x, z, c.x, c.z) < c.r + 1.5)) continue; const s = 0.3 + r() * r() * 1.2; k.ball(s, '#9da09a', { x, y: ground(x, z) + s * 0.15, z, sy: 0.7, sx: 1.2, ry: a, vary: 0.15 }).ball(s * 0.55, '#8c9089', { x: x + s, y: ground(x + s, z) + 0.05, z: z + s * 0.4, sy: 0.7 }); n++; }
  const P = L.pond; colliders.push({ x: P.x, z: P.z, r: P.r - 1.2 });

  const ring = { value: 0 }, mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uPlayer = U.uPlayer; s.uniforms.uRing = ring;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aGlow; varying vec2 vGlow; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow; vWP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uPlayer; varying vec2 vGlow; varying vec3 vWP; uniform float uRing;\n${NIGHT_GLSL}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 raw = diffuseColor.rgb; diffuseColor.rgb = nightTone(raw, vec3(.52, .60, .98), .6);')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float hd = distance(cameraPosition, uPlayer + vec3(0., 1., 0.)), dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float keep = max(smoothstep(2.2, 4.6, length(vViewPosition.xy)), smoothstep(hd - 2.2, hd - .6, vViewPosition.z)) * smoothstep(1.5, 4., vViewPosition.z); if (dn > keep) discard; } // never hide the hero`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += raw * (vGlow.x * uNight * (1.9 + .25 * sin(uTime * 5. + vWP.x * 3. + vWP.z)) + vGlow.y * uRing * (2.6 + .8 * sin(uTime * 3. + vWP.x)));');
  };
  const m = new THREE.Mesh(k.build(), mat); m.castShadow = m.receiveShadow = true; scene.add(m);
  const s = new THREE.Mesh(sail.geo, mat); s.position.set(sail.x, sail.y, sail.z); s.rotation.y = sail.ry; s.castShadow = true; scene.add(s);

  // Light pools: one draped additive mesh, cheaper than real point lights
  const gp = [], gc = [], gu = [], n = 6;
  for (const g of glows) { const c = lin(g.c); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const [a, b] of [[0, 0], [0, 1], [1, 0], [1, 0], [0, 1], [1, 1]]) { const u = (i + a) / n * 2 - 1, v = (j + b) / n * 2 - 1, X = g.x + u * g.r, Z = g.z + v * g.r; gp.push(X, ground(X, Z) + 0.1, Z); gc.push(c.r, c.g, c.b); gu.push(u, v); } }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(gu, 2));
  const pools = new THREE.Mesh(gg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uNight: U.uNight }, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    vertexShader: 'varying vec3 vC; varying vec2 vU; void main(){ vC = color; vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform float uNight; varying vec3 vC; varying vec2 vU; void main(){ float d = max(0., 1. - length(vU)); gl_FragColor = vec4(vC * d * d * .5 * uNight, 1.);\n#include <colorspace_fragment>\n}' }));
  pools.renderOrder = 2; scene.add(pools);
  return { update(dt) { s.rotation.z += dt * 0.45 * U.uWind.value; pools.visible = U.uNight.value > 0.02; } };
}
