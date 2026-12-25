import * as THREE from 'three';
import { heightAt, normalAt, landAt, LAYOUT, REGION, WORLD_R, QUALITY, U, mulberry, clamp, smooth, dist2d } from '../shared.js';
import { fbm, noise, NIGHT_GLSL, CLOUD_GLSL, baseUniforms } from './util.js';
import { goldAt, sample } from './ground.js';

const REACH = QUALITY ? 74 : 42;
const THIN = QUALITY ? [12, 0.75, 0.26] : [6, 0.46, 0.14]; // from here to there (of REACH) the grass thins out, to this share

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
// Plants of the later regions, in the same few-triangles language.
const around = (r, n, f) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), d = 0.06 + r() * 0.34; f(Math.cos(a) * d, Math.sin(a) * d, a, i); } };
const WILD = {
  reed(r, tri) { // cattails: tall blades, some with a brown velvet head
    around(r, 6, (x, z, a, i) => { const h = 0.72 + r() * 0.4, l = 0.1 + r() * 0.16, lx = Math.cos(a) * l, lz = Math.sin(a) * l, w = 0.024, g = i & 1 ? '#8aa63a' : '#c9a63f', cx = Math.cos(a + 1.57) * w, cz = Math.sin(a + 1.57) * w;
      tri([x - cx, 0, z - cz], [x + cx, 0, z + cz], [x + lx * 0.4, h * 0.6, z + lz * 0.4], '#5c8a3c'); tri([x + lx * 0.12 - cx, h * 0.25, z + lz * 0.12 - cz], [x + lx * 0.12 + cx, h * 0.25, z + lz * 0.12 + cz], [x + lx, h, z + lz], g);
      if (i < 3) for (const k of [0, 1.05, 2.1]) { const qx = Math.cos(k) * 0.032, qz = Math.sin(k) * 0.032, y = h * 0.92; tri([x - qx, y - 0.13, z - qz], [x + qx, y - 0.13, z + qz], [x + qx, y + 0.07, z + qz], '#7a4322'); tri([x - qx, y - 0.13, z - qz], [x + qx, y + 0.07, z + qz], [x - qx, y + 0.07, z - qz], '#96572c'); } });
  },
  iris(r, tri, stem) { // blue-violet marsh iris with a gold throat
    around(r, 5, (x, z) => { const h = 0.44 + r() * 0.36; stem(x, z, h); for (let k = 0; k < 3; k++) { const t = k * 2.094 + r() * 0.4, c = Math.cos(t), s = Math.sin(t), q = 0.115; tri([x, h, z], [x + c * q - s * 0.06, h - 0.06, z + s * q + c * 0.06], [x + c * q + s * 0.06, h - 0.06, z + s * q - c * 0.06], k & 1 ? '#5a6cf0' : '#4a56e0'); tri([x - s * 0.04, h, z + c * 0.04], [x + s * 0.04, h, z - c * 0.04], [x + c * 0.05, h + 0.14, z + s * 0.05], '#8a86ff'); } tri([x - 0.025, h + 0.02, z], [x + 0.025, h + 0.02, z], [x, h + 0.09, z], '#ffd24a'); });
  },
  heather(r, tri) { // low mounds of pink and purple bells
    around(r, 9, (x, z, a, i) => { const h = 0.24 + r() * 0.3, l = 0.1, lx = Math.cos(a) * l, lz = Math.sin(a) * l; tri([x - 0.02, 0, z], [x + 0.02, 0, z], [x + lx, h, z + lz], '#4c6b3a'); for (let k = 0; k < 3; k++) { const y = h * (0.45 + k * 0.24), e = k * 1.2 + a, w = 0.055 * (1.2 - k * 0.22), px = x + lx * (0.45 + k * 0.24), pz = z + lz * (0.45 + k * 0.24); tri([px - Math.cos(e) * w, y, pz - Math.sin(e) * w], [px + Math.cos(e) * w, y, pz + Math.sin(e) * w], [px, y + 0.13, pz], ['#b0409a', '#d05cb4', '#f08ad0'][k]); } if (i % 3 === 0) tri([x - 0.05, h * 0.3, z], [x + 0.05, h * 0.3, z], [x, h * 0.75, z + 0.03], '#8e3a92'); });
  },
  fern(r, tri) { for (let f = 0; f < 6; f++) { const a = f * 1.047 + r() * 0.5, c = Math.cos(a), s = Math.sin(a), L = 0.55 + r() * 0.25; for (let k = 0; k < 4; k++) { const t = 0.12 + k * 0.22, y = 0.5 * Math.sin(t * 2.5) * L * 1.3, d = t * L, w = 0.13 * (1.15 - t), n = t + 0.25, y2 = 0.5 * Math.sin(n * 2.5) * L * 1.3, d2 = n * L; tri([c * d - s * w, y, s * d + c * w], [c * d + s * w, y, s * d - c * w], [c * d2, y2, s * d2], k & 1 ? '#3f8a4a' : '#5aa850'); } } },
  bell(r, tri, stem) { // white mountain bells, three to a stalk
    around(r, 4, (x, z, a) => { const h = 0.4 + r() * 0.3; stem(x, z, h); for (let k = 0; k < 3; k++) { const y = h - k * 0.1, e = a + k * 2.2, px = x + Math.cos(e) * 0.06, pz = z + Math.sin(e) * 0.06; for (let q = 0; q < 3; q++) { const t = q * 2.094; tri([px, y, pz], [px + Math.cos(t) * 0.052, y - 0.1, pz + Math.sin(t) * 0.052], [px + Math.cos(t + 1.6) * 0.052, y - 0.1, pz + Math.sin(t + 1.6) * 0.052], q ? '#e6ecff' : '#c3d2ff'); } } });
  },
  goldrod(r, tri) { around(r, 5, (x, z, a) => { const h = 0.5 + r() * 0.35; tri([x - 0.014, 0, z], [x + 0.014, 0, z], [x, h, z], '#6c8f3a'); for (let k = 0; k < 4; k++) { const y = h * (0.55 + k * 0.14), e = k * 1.4 + a, w = 0.1 * (1.1 - k * 0.2); tri([x - Math.cos(e) * w, y + 0.02, z - Math.sin(e) * w], [x + Math.cos(e) * w, y + 0.02, z + Math.sin(e) * w], [x, y + 0.13, z], ['#e09a1e', '#f0b428', '#ffcb3c', '#ffe06a'][k]); } }); },
};
// Flowers: each is a small bouquet so patches look thick for few instances.
function flowerGeometry(kind) {
  const r = mulberry(kind.length * 31 + 7), p = [], c = [], idx = [];
  const tri = (a, b, d, col) => { const i = p.length / 3; for (const v of [a, b, d]) { p.push(...v); const k = new THREE.Color(col); c.push(k.r, k.g, k.b); } idx.push(i, i + 1, i + 2); };
  const stem = (x, z, h) => tri([x - 0.014, 0, z], [x + 0.014, 0, z], [x, h, z], '#4f8f3a');
  if (WILD[kind]) { WILD[kind](r, tri, stem); return { position: new THREE.Float32BufferAttribute(p, 3), aCol: new THREE.Float32BufferAttribute(c, 3), index: idx }; }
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

const blades = {};
function bladeMaterial(flower) {
  if (blades[flower]) return blades[flower];
  const mat = blades[flower] = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  mat.customProgramCacheKey = () => 'blade' + flower;
  mat.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uPlayer = U.uPlayer; s.uniforms.uWind = U.uWind;
    s.vertexShader = s.vertexShader.replace('#include <common>', /* glsl */`#include <common>
      attribute vec4 iPos, iRot, iCol; ${flower ? 'attribute vec3 aCol;' : ''}
      uniform float uTime, uWind, uNight; uniform vec3 uPlayer; varying vec3 vCol; varying float vTip; ${CLOUD_GLSL}`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(iCol.a * 2. - 1., 1.6, iRot.w));')
      .replace('#include <begin_vertex>', /* glsl */`
      vec3 wo = vec3(modelMatrix[3].x, 0., modelMatrix[3].z), ip = iPos.xyz + wo; float dc = distance(ip.xz, cameraPosition.xz);
      float thr = ${flower ? (QUALITY ? '1.' : 'mix(1., .45, smoothstep(16., 34., dc))') : `mix(1., ${THIN[2]}, smoothstep(${THIN[0]}., ${(REACH * THIN[1]).toFixed(1)}, dc))`} * (1. - smoothstep(${(REACH * 0.8).toFixed(1)}, ${REACH}., dc)) * 1.09;
      float s = smoothstep(0., .09, thr - iPos.w) * smoothstep(1.6, 3.6, distance(ip, cameraPosition));
      vec3 q = position; q.xz *= ${flower ? '1.' : `1. + ${QUALITY ? '.9' : '1.3'} * smoothstep(${THIN[0]}., ${QUALITY ? '50.' : '34.'}, dc)`};
      vec3 transformed = vec3(q.x * iRot.x - q.z * iRot.y, q.y, q.x * iRot.y + q.z * iRot.x) * iRot.z * s;
      float hh = position.y * position.y;
      float gust = sin(dot(ip.xz, vec2(.17, .11)) - uTime * 1.5 + sin(ip.z * .09 + uTime * .3) * 2.);
      float flut = sin(uTime * 3.4 + iPos.x * 1.7 + iPos.z * 2.3);
      transformed.xz += vec2(.8, .55) * hh * iRot.z * uWind * (.10 + .17 * gust + .05 * flut);
      vec2 away = ip.xz - uPlayer.xz; float pl = length(away);
      float push = (1. - smoothstep(.25, 1.25, pl)) * position.y * iRot.z;
      transformed.xz += away / max(pl, .05) * push * .75; transformed.y *= 1. - push * .55;
      transformed += iPos.xyz;
      vTip = position.y;
      vec3 base = pow(iCol.rgb, vec3(2.2));
      ${flower ? 'vCol = aCol * (.8 + .35 * fract(iPos.w * 17.));' : 'vCol = base * mix(vec3(.42, .56, .52), vec3(1.42, 1.36, 1.02), position.y) * (.84 + .3 * fract(iPos.w * 37.)) * (1. + .16 * max(gust, 0.) * position.y);'}
      vCol *= mix(cloudShade(ip.xz, uTime), 1., uNight * .6);`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vCol; varying float vTip;\n${NIGHT_GLSL}`)
      .replace('#include <color_fragment>', flower ? 'diffuseColor.rgb = nightTone(vCol, vec3(.4, .5, 1.1), .75);' : 'diffuseColor.rgb = nightTone(vCol, mix(vec3(.08, .22, .44), vec3(.17, .46, .74), vTip), .26);')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', flower ? 'totalEmissiveRadiance += vCol * vec3(.5, .45, .95) * uNight * .22;' : '');
  };
  return mat;
}

function* field(scene, geo, mat, items, always) {
  const CELL = QUALITY || always ? 20 : 14; // small squares fit the picture better, big ones need fewer draws
  const cells = new Map(), chunks = [];
  let some = 0; for (const it of items) { if (++some % 2500 === 0) yield; const k = Math.floor(it.x / CELL) * 1000 + Math.floor(it.z / CELL); (cells.get(k) || cells.set(k, []).get(k)).push(it); }
  const nv = new THREE.Vector3(), ox = REGION.ox, oz = REGION.oz; let left = 700; yield;
  for (const list of cells.values()) {
    if ((left -= list.length) < 0) { left = 700; yield; }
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
    g.instanceCount = n; const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.userData.grass = true; scene.add(m); chunks.push({ m, g, n, cx, cz });
  }
  return cam => {
    const X = cam.x - ox, Z = cam.z - oz; for (const c of chunks) {
      const dx = Math.max(0, Math.abs(X - c.cx) - CELL / 2), dz = Math.max(0, Math.abs(Z - c.cz) - CELL / 2), d = Math.hypot(dx, dz);
      c.m.visible = d < REACH; if (!c.m.visible || (always && QUALITY)) continue;
      const thr = (always ? 1 - 0.55 * smooth(16, 34, d) : 1 - (1 - THIN[2]) * smooth(THIN[0], REACH * THIN[1], d)) * (1 - smooth(REACH * 0.8, REACH, d)) * 1.09;
      const n = Math.min(c.n, Math.ceil(c.n * thr)); c.g.instanceCount = n; c.m.visible = n > 2;
      if (!QUALITY && !always) c.g.setDrawRange(0, d > 15 ? 27 : d > 8 ? 36 : 45); // phones: fewer blades per tuft further out
    }
  };
}

const mine = z => landAt(z + REGION.oz) === REGION.i;
export function* createGrass(scene, colliders) {
  if (REGION.flora) return yield* createFlora(scene, colliders);
  const r = mulberry(99), s = [0, 0, 0, 0], items = [], step = QUALITY ? 0.37 : 0.53, L = LAYOUT;
  const solid = colliders.filter(c => c.r > 1.2 && c !== colliders.pond);
  const blocked = (x, z) => { for (const c of solid) if (dist2d(x, z, c.x, c.z) < c.r - 0.2) return true; return dist2d(x, z, L.pond.x, L.pond.z) < L.pond.r - 0.4; };
  let row = 0; for (let z = -WORLD_R - 8; z < WORLD_R + 8; z += step) { if (++row % 6 === 0) yield; for (let x = -WORLD_R - 8; x < WORLD_R + 8; x += step) {
    const X = x + (r() - 0.5) * step * 1.5, Z = z + (r() - 0.5) * step * 1.5, w = r(), a = r() * 6.283, k = r();
    if (X * X + Z * Z > (WORLD_R + 7) ** 2 || !mine(Z)) continue;
    sample(X, Z, s); if (s[3] > 0.35 + k * 0.3) continue;
    const ad = dist2d(X, Z, L.arena.x, L.arena.z); if (ad < 15 && k > 0.12) continue;
    const clump = noise(X * 0.55, Z * 0.55); if (clump < 0.24 && k > 0.35) continue;
    if (blocked(X, Z)) continue;
    const gold = goldAt(X, Z), tall = 1 - smooth(10, 21, dist2d(X, Z, L.boarfield.x, L.boarfield.z));
    let h = (0.26 + clump * 0.50) * (0.8 + k * 0.4) * (1 - s[3] * 0.7) + gold * 0.22 + tall * 0.42; if (ad < 17) h *= 0.55;
    const c = [s[0], s[1], s[2]];
    if (gold > 0.25 && k < gold * 0.85) { const o = noise(X * 0.2, Z * 0.2); c[0] = 214; c[1] = 138 + o * 56; c[2] = 78; }
    else { const v = noise(X * 0.9 + 7, Z * 0.9), t = r(); if (t < 0.05) { c[0] = 206; c[1] = 178; c[2] = 96; } else if (v > 0.62) { c[0] *= 1.16; c[1] *= 1.08; } else if (v < 0.36) { c[0] *= 0.78; c[1] *= 0.92; c[2] *= 1.12; } }
    items.push({ x: X, z: Z, w, a, h, c });
  } }
  const t = tuftGeometry(), updates = [yield* field(scene, t, bladeMaterial(false), items)];

  const fm = bladeMaterial(true), F = { lavender: [], daisy: [], poppy: [], pink: [] }, dens = QUALITY ? 1 : 0.6;
  const put = (kind, x, z, h) => { if (x * x + z * z > (WORLD_R + 4) ** 2 || !mine(z)) return; sample(x, z, s); if (s[3] > 0.25 || blocked(x, z) || dist2d(x, z, L.arena.x, L.arena.z) < 16) return; F[kind].push({ x, z, w: r() * 0.98, a: r() * 6.283, h, c: [255, 255, 255] }); };
  const patch = (kind, cx, cz, R, n) => { for (let i = 0; i < n * dens; i++) { const a = r() * 6.283, d = R * Math.sqrt(r()) * (0.7 + 0.5 * noise(a * 2, cx)); put(kind, cx + Math.cos(a) * d * 1.35, cz + Math.sin(a) * d * 0.8, 0.8 + r() * 0.5); } };
  // the same fields that tint the ground far away
  for (let i = 0; i < (QUALITY ? 26000 : 9000); i++) { const a = r() * 6.283, d = 116 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (fbm(x * 0.07 + 90, z * 0.12 + 33) > 0.59) put('lavender', x, z, 0.65 + r() * 0.45); else if (fbm(x * 0.08 + 17, z * 0.13 + 71) > 0.6) put('daisy', x, z, 0.7 + r() * 0.45); else if (goldAt(x, z) > 0.5 && r() < 0.4) put('poppy', x, z, 0.75 + r() * 0.4); if (i % 900 === 899) yield; }
  const kinds = ['lavender', 'daisy', 'poppy', 'pink', 'daisy', 'lavender'];
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 110 * Math.sqrt(r()), k = kinds[i % 6]; patch(k, Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 3.5, k === 'daisy' ? 55 : k === 'lavender' ? 48 : 38); }
  // Dressed by hand around the first view.
  patch('lavender', 8, 24, 3, 60); patch('lavender', -9, 17, 3, 45); patch('daisy', 5.5, 29, 2.6, 50); patch('poppy', -7, 21, 2.6, 45); patch('daisy', -5, 33, 2.5, 40); patch('pink', 4.5, 21, 2, 36); patch('lavender', 14, 14, 4, 60); patch('poppy', 10, 32, 3, 40);
  for (let i = 0; i < 1500 * dens; i++) { const a = r() * 6.283, d = 116 * Math.sqrt(r()); put(kinds[i % 6], Math.cos(a) * d, Math.sin(a) * d, 0.6 + r() * 0.45); }
  for (const k in F) updates.push(yield* field(scene, flowerGeometry(k), fm, F[k], true));
  return cam => { for (const u of updates) u(cam); };
}

// Later regions describe their plants: flora.grass(x, z, k, s, out) sets out.h and out.c (false = bare), flora.flowers(tools) places the rest.
function* createFlora(scene, colliders) {
  const r = mulberry(99), s = [0, 0, 0, 0], items = [], step = QUALITY ? 0.38 : 0.56, F = {}, dens = QUALITY ? 1 : 0.6, spec = REGION.flora, out = { h: 0, c: [0, 0, 0] };
  const solid = colliders.filter(c => c.r > 1.2 && !c.soft), blocked = (x, z) => { for (const c of solid) if (dist2d(x, z, c.x, c.z) < c.r - 0.2) return true; return false; };
  let row = 0; for (let z = -WORLD_R - 10; z < WORLD_R + 10; z += step) { if (!mine(z)) continue; if (++row % 6 === 0) yield; for (let x = -WORLD_R - 10; x < WORLD_R + 10; x += step) {
    const X = x + (r() - 0.5) * step * 1.5, Z = z + (r() - 0.5) * step * 1.5, w = r(), a = r() * 6.283, k = r(); if (X * X + Z * Z > (WORLD_R + 9) ** 2) continue;
    sample(X, Z, s); if (s[3] > 0.35 + k * 0.3) continue; out.c[0] = s[0]; out.c[1] = s[1]; out.c[2] = s[2];
    if (!spec.grass(X, Z, k, s, out) || blocked(X, Z)) continue; items.push({ x: X, z: Z, w, a, h: out.h, c: [out.c[0], out.c[1], out.c[2]] });
  } }
  const updates = [yield* field(scene, tuftGeometry(), bladeMaterial(false), items)], fm = bladeMaterial(true);
  const put = (kind, x, z, h, over) => { if (x * x + z * z > (WORLD_R + 6) ** 2 || !mine(z)) return; sample(x, z, s); if (!over && (s[3] > 0.25 || blocked(x, z))) return; (F[kind] ||= []).push({ x, z, w: r() * 0.98, a: r() * 6.283, h, c: [255, 255, 255] }); };
  const patch = (kind, cx, cz, R, n, over) => { for (let i = 0; i < n * dens; i++) { const a = r() * 6.283, d = R * Math.sqrt(r()) * (0.7 + 0.5 * noise(a * 2, cx)); put(kind, cx + Math.cos(a) * d * 1.3, cz + Math.sin(a) * d * 0.85, 0.8 + r() * 0.5, over); } };
  yield; { const f = spec.flowers({ put, patch, r, dens }); if (f) yield* f; } yield; for (const k in F) updates.push(yield* field(scene, flowerGeometry(k), fm, F[k], true));
  return cam => { for (const u of updates) u(cam); };
}
