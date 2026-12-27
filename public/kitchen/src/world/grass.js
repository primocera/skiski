import * as THREE from 'three';
import { heightAt, normalAt, LAYOUT, WORLD_R, QUALITY, U, mulberry, clamp, smooth, dist2d } from '../shared.js';
import { fbm, noise, NIGHT_GLSL, CLOUD_GLSL, baseUniforms } from './util.js';
import { goldAt, sample } from './ground.js';

const REACH = QUALITY ? 74 : 50, NEAR = QUALITY ? 12 : 7, FAR = QUALITY ? 0.75 : 0.5, KEEP = QUALITY ? 0.26 : 0.13, WIDE = QUALITY ? 0.9 : 1.7;
const houseAt = (x, z) => Math.abs(x) < 4 && z > -5 && z < 3; // always under the house; the rest hides through uRect
const CELL = 20;

function tuftGeometry() {
  const r = mulberry(5), p = [], idx = [], blades = QUALITY ? 7 : 5;
  for (let b = 0; b < blades; b++) {
    const a = b / blades * 6.283 + r(), d = 0.06 + r() * 0.2, ox = Math.cos(a) * d, oz = Math.sin(a) * d, w = 0.034 + r() * 0.03, h = 0.6 + r() * 0.4, lean = 0.18 + r() * 0.35;
    const fx = Math.cos(a + 1.57 + r() - 0.5), fz = Math.sin(a + 1.57), lx = Math.cos(a) * lean, lz = Math.sin(a) * lean, i = p.length / 3;
    p.push(ox - fx * w, 0, oz - fz * w, ox + fx * w, 0, oz + fz * w);
    p.push(ox - fx * w * 0.8 + lx * 0.3, h * 0.55, oz - fz * w * 0.8 + lz * 0.3, ox + fx * w * 0.8 + lx * 0.3, h * 0.55, oz + fz * w * 0.8 + lz * 0.3);
    p.push(ox + lx, h, oz + lz);
    idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2, i + 2, i + 3, i + 4);
  }
  return { position: new THREE.Float32BufferAttribute(p, 3), index: idx };
}
// Flowers: each is a small bouquet so patches look thick for few instances.
function flowerGeometry(kind) {
  const r = mulberry(kind.length * 31 + 7), p = [], c = [], idx = [];
  const tri = (a, b, d, col) => { const i = p.length / 3; for (const v of [a, b, d]) { p.push(...v); const k = new THREE.Color(col); c.push(k.r, k.g, k.b); } idx.push(i, i + 1, i + 2); };
  const stem = (x, z, h) => tri([x - 0.014, 0, z], [x + 0.014, 0, z], [x, h, z], '#4f8f3a');
  const N = { lavender: 5, daisy: 5, poppy: 4, pink: 6 }[kind];
  for (let f = 0; f < N; f++) {
    const a = f * 2.4 + r(), d = 0.08 + r() * 0.36, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (kind === 'lavender') {
      const h = 0.62 + r() * 0.35; stem(x, z, h);
      for (let k = 0; k < 5; k++) { const y = h * (0.42 + k * 0.125), w = 0.085 * (1 - k * 0.15), t = k * 1.1, col = ['#7a4fd0', '#8b62e2', '#9d78ee', '#b08ff5', '#c3a8fa'][k];
        for (let q = 0; q < 2; q++) { const cx = Math.cos(t + q * 1.57) * w, cz = Math.sin(t + q * 1.57) * w; tri([x - cx, y, z - cz], [x + cx, y, z + cz], [x, y + 0.15, z], col); } }
    } else {
      const big = kind === 'poppy' ? 0.12 : kind === 'pink' ? 0.075 : 0.1, h = (kind === 'pink' ? 0.26 : 0.36) + r() * 0.26, n = kind === 'daisy' ? 8 : 5; stem(x, z, h);
      const tx = (r() - 0.5) * 0.5, tz = 0.25 + r() * 0.3, up = kind === 'poppy' ? 0.06 : 0.015;
      const P = (ang, rad, y) => [x + Math.cos(ang) * rad, h + y + (Math.cos(ang) * tx + Math.sin(ang) * tz) * rad, z + Math.sin(ang) * rad];
      const col = { daisy: ['#e4dfcf', '#d2ccb8'], poppy: ['#f0381f', '#d8261c'], pink: ['#ff86bd', '#f35fa6'] }[kind];
      for (let k = 0; k < n; k++) { const t = k / n * 6.283; tri([x, h, z], P(t - (kind === 'daisy' ? 0.27 : 0.42), big, up), P(t + (kind === 'daisy' ? 0.27 : 0.42), big, up), col[k & 1]); }
      if (kind !== 'pink') for (let k = 0; k < 3; k++) { const t = k * 2.094; tri(P(t, big * 0.33, 0.025), P(t + 2.094, big * 0.33, 0.025), [x, h + 0.045, z], kind === 'daisy' ? '#ffc02e' : '#3a1420'); }
    }
  }
  return { position: new THREE.Float32BufferAttribute(p, 3), aCol: new THREE.Float32BufferAttribute(c, 3), index: idx };
}

function bladeMaterial(flower) {
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.customProgramCacheKey = () => 'blade' + flower;
  mat.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uPlayer = U.uPlayer; s.uniforms.uWind = U.uWind; s.uniforms.uRect = U.uRect; s.uniforms.uPlot = U.uPlot;
    s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
      attribute vec4 iPos, iRot, iCol; ${flower ? 'attribute vec3 aCol;' : ''}
      uniform float uTime, uWind, uNight; uniform vec3 uPlayer; uniform vec4 uRect, uPlot; varying vec3 vCol; varying float vTip; ${CLOUD_GLSL}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(iCol.a * 2. - 1., 1.6, iRot.w));')
      .replace('#include <begin_vertex>', /* glsl */`
      float dc = distance(iPos.xz, cameraPosition.xz);
      float thr = ${flower ? '1.' : `mix(1., ${KEEP}, smoothstep(${NEAR}., ${(REACH * FAR).toFixed(1)}, dc))`} * (1. - smoothstep(${(REACH * 0.8).toFixed(1)}, ${REACH}., dc)) * 1.09;
      float s = smoothstep(0., .09, thr - iPos.w) * smoothstep(1.6, 3.6, distance(iPos.xyz, cameraPosition));
      s *= step(.5, step(uRect.x, iPos.x) * step(uRect.y, iPos.z) * step(iPos.x, uRect.z) * step(iPos.z, uRect.w)) > .5 ? 0. : 1.; s *= 1. - step(uPlot.x, iPos.x) * step(uPlot.y, iPos.z) * step(iPos.x, uPlot.z) * step(iPos.z, uPlot.w);
      vec3 q = position; q.xz *= ${flower ? '1.' : `1. + ${WIDE} * smoothstep(${NEAR}., ${(REACH * 0.68).toFixed(1)}, dc)`};
      vec3 transformed = vec3(q.x * iRot.x - q.z * iRot.y, q.y, q.x * iRot.y + q.z * iRot.x) * iRot.z * s;
      float hh = position.y * position.y;
      float gust = sin(dot(iPos.xz, vec2(.17, .11)) - uTime * 1.5 + sin(iPos.z * .09 + uTime * .3) * 2.);
      float flut = sin(uTime * 3.4 + iPos.x * 1.7 + iPos.z * 2.3);
      transformed.xz += vec2(.8, .55) * hh * iRot.z * uWind * (.10 + .17 * gust + .05 * flut);
      vec2 away = iPos.xz - uPlayer.xz; float pl = length(away);
      float push = (1. - smoothstep(.25, 1.25, pl)) * position.y * iRot.z;
      transformed.xz += away / max(pl, .05) * push * .75; transformed.y *= 1. - push * .55;
      transformed += iPos.xyz;
      vTip = position.y;
      vec3 base = pow(iCol.rgb, vec3(2.2));
      ${flower ? 'vCol = aCol * (.8 + .35 * fract(iPos.w * 17.));' : 'vCol = base * mix(vec3(.42, .56, .52), vec3(1.42, 1.36, 1.02), position.y) * (.84 + .3 * fract(iPos.w * 37.)) * (1. + .16 * max(gust, 0.) * position.y);'}
      vCol *= mix(cloudShade(iPos.xz, uTime), 1., uNight * .6);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCol; varying float vTip;\n${NIGHT_GLSL}`)
      .replace('#include <color_fragment>', flower ? 'diffuseColor.rgb = nightTone(vCol, vec3(.4, .5, 1.1), .75);' : 'diffuseColor.rgb = nightTone(vCol, mix(vec3(.08, .22, .44), vec3(.17, .46, .74), vTip), .26);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', flower ? 'totalEmissiveRadiance += vCol * vec3(.5, .45, .95) * uNight * .22;' : '');
  };
  return mat;
}

function field(scene, geo, mat, items, always) {
  const cells = new Map(), chunks = [];
  for (const it of items) { const k = Math.floor(it.x / CELL) + ',' + Math.floor(it.z / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(it); }
  const nv = new THREE.Vector3();
  for (const list of cells.values()) {
    list.sort((a, b) => a.w - b.w);
    const n = list.length, P = new Float32Array(n * 4), R = new Float32Array(n * 4), K = new Uint8Array(n * 4); let y0 = 1e9, y1 = -1e9;
    list.forEach((t, i) => {
      const y = heightAt(t.x, t.z), a = t.a; y0 = Math.min(y0, y); y1 = Math.max(y1, y); normalAt(t.x, t.z, nv);
      P.set([t.x, y - 0.03, t.z, t.w], i * 4); R.set([Math.cos(a), Math.sin(a), t.h, nv.z * 1.6], i * 4);
      K.set([t.c[0], t.c[1], t.c[2], clamp(nv.x * 0.8 + 0.5) * 255], i * 4);
    });
    const g = new THREE.InstancedBufferGeometry(); g.setIndex(geo.index); g.setAttribute('position', geo.position); g.setAttribute('normal', geo.position); if (geo.aCol) g.setAttribute('aCol', geo.aCol);
    g.setAttribute('iPos', new THREE.InstancedBufferAttribute(P, 4)); g.setAttribute('iRot', new THREE.InstancedBufferAttribute(R, 4)); g.setAttribute('iCol', new THREE.InstancedBufferAttribute(K, 4, true));
    const cx = (Math.floor(list[0].x / CELL) + 0.5) * CELL, cz = (Math.floor(list[0].z / CELL) + 0.5) * CELL;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, (y0 + y1) / 2 + 0.5, cz), CELL * 0.72 + (y1 - y0) / 2 + 0.8);
    g.instanceCount = n; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); chunks.push({ m, g, n, cx, cz });
  }
  return cam => {
    for (const c of chunks) {
      const dx = Math.max(0, Math.abs(cam.x - c.cx) - CELL / 2), dz = Math.max(0, Math.abs(cam.z - c.cz) - CELL / 2), d = Math.hypot(dx, dz);
      c.m.visible = d < REACH; if (!c.m.visible) continue; if (always) { if (!QUALITY) c.g.instanceCount = Math.ceil(c.n * (1 - 0.6 * smooth(16, 40, d))); continue; }
      const thr = (1 - (1 - KEEP) * smooth(NEAR, REACH * FAR, d)) * (1 - smooth(REACH * 0.8, REACH, d)) * 1.09;
      c.g.instanceCount = Math.min(c.n, Math.ceil(c.n * thr) + 1);
    }
  };
}

export function createGrass(scene, colliders) {
  const r = mulberry(99), s = [0, 0, 0, 0], items = [], step = QUALITY ? 0.37 : 0.64, L = LAYOUT;
  const solid = colliders.filter(c => c.r > 1.2 && c !== colliders.pond);
  const blocked = (x, z) => { if (houseAt(x, z)) return true; for (const c of solid) if (dist2d(x, z, c.x, c.z) < c.r - 0.2) return true; return dist2d(x, z, L.pond.x, L.pond.z) < L.pond.r - 0.4; };
  for (let z = -WORLD_R - 8; z < WORLD_R + 8; z += step) for (let x = -WORLD_R - 8; x < WORLD_R + 8; x += step) {
    const X = x + (r() - 0.5) * step * 1.5, Z = z + (r() - 0.5) * step * 1.5, w = r(), a = r() * 6.283, k = r();
    if (X * X + Z * Z > (WORLD_R + 7) ** 2) continue;
    sample(X, Z, s); if (s[3] > 0.35 + k * 0.3) continue;
   
    const clump = noise(X * 0.55, Z * 0.55); if (clump < 0.24 && k > 0.35) continue;
    if (blocked(X, Z)) continue;
    const gold = goldAt(X, Z), tall = 1 - smooth(10, 21, dist2d(X, Z, L.boarfield.x, L.boarfield.z));
    let h = (0.26 + clump * 0.50) * (0.8 + k * 0.4) * (1 - s[3] * 0.7) + gold * 0.22 + tall * 0.42;
    const c = [s[0], s[1], s[2]];
    if (gold > 0.25 && k < gold * 0.85) { const o = noise(X * 0.2, Z * 0.2); c[0] = 214; c[1] = 138 + o * 56; c[2] = 78; }
    else { const v = noise(X * 0.9 + 7, Z * 0.9), t = r(); if (t < 0.05) { c[0] = 206; c[1] = 178; c[2] = 96; } else if (v > 0.62) { c[0] *= 1.16; c[1] *= 1.08; } else if (v < 0.36) { c[0] *= 0.78; c[1] *= 0.92; c[2] *= 1.12; } }
    items.push({ x: X, z: Z, w, a, h, c });
  }
  const t = tuftGeometry(), updates = [field(scene, t, bladeMaterial(false), items)];

  const fm = bladeMaterial(true), F = { lavender: [], daisy: [], poppy: [], pink: [] }, dens = QUALITY ? 1 : 0.48;
  const put = (kind, x, z, h) => { if (x * x + z * z > (WORLD_R + 4) ** 2) return; sample(x, z, s); if (s[3] > 0.25 || blocked(x, z)) return; F[kind].push({ x, z, w: r() * 0.98, a: r() * 6.283, h, c: [255, 255, 255] }); };
  const patch = (kind, cx, cz, R, n) => { for (let i = 0; i < n * dens; i++) { const a = r() * 6.283, d = R * Math.sqrt(r()) * (0.7 + 0.5 * noise(a * 2, cx)); put(kind, cx + Math.cos(a) * d * 1.35, cz + Math.sin(a) * d * 0.8, 0.8 + r() * 0.5); } };
  // the same fields that tint the ground far away
  for (let i = 0; i < (QUALITY ? 11000 : 3600); i++) { const a = r() * 6.283, d = 72 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (fbm(x * 0.07 + 90, z * 0.12 + 33) > 0.59) put('lavender', x, z, 0.65 + r() * 0.45); else if (fbm(x * 0.08 + 17, z * 0.13 + 71) > 0.6) put('daisy', x, z, 0.7 + r() * 0.45); else if (goldAt(x, z) > 0.5 && r() < 0.4) put('poppy', x, z, 0.75 + r() * 0.4); }
  const kinds = ['lavender', 'daisy', 'poppy', 'pink', 'daisy', 'lavender'];
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 68 * Math.sqrt(r()), k = kinds[i % 6]; patch(k, Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 3.5, k === 'daisy' ? 55 : k === 'lavender' ? 48 : 38); }
  // Dressed by hand around the first view.
patch('lavender', -8.6, 1, 1.9, 70); patch('lavender', 8.7, -1.5, 1.9, 70); patch('daisy', -8, 9, 2.2, 60); patch('poppy', 8.6, 5.4, 1.9, 54); patch('pink', -5, 13, 1.7, 50); patch('daisy', 5.6, 13.5, 2, 56); patch('lavender', -4.6, 18, 2.2, 60); patch('poppy', -9.6, 14, 2.2, 50); patch('pink', 8, 17, 2, 46); patch('lavender', 6.4, 21, 2.4, 60); patch('daisy', -2, -9, 2.6, 60); patch('lavender', 5, -9.5, 2.4, 60); patch('poppy', -7.5, -11, 2, 40); patch('daisy', 11.5, 0, 2, 40); patch('pink', -11.5, -3.5, 2, 44); patch('poppy', 3, 28, 2.6, 50);
  for (let i = 0; i < 700 * dens; i++) { const a = r() * 6.283, d = 72 * Math.sqrt(r()); put(kinds[i % 6], Math.cos(a) * d, Math.sin(a) * d, 0.6 + r() * 0.45); }
  for (const k in F) updates.push(field(scene, flowerGeometry(k), fm, F[k], true));
  return cam => { for (const u of updates) u(cam); };
}
