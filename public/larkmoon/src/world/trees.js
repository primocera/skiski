import * as THREE from 'three';
import { heightAt, pathDist, LAYOUT, REGION, WORLD_R, QUALITY, U, mulberry, dist2d, lerp, LANDS, BORDER, PASS, landAt, nearLine } from '../shared.js';
import { canvas, lin, NIGHT_GLSL, baseUniforms } from './util.js';
import { shadeSpot } from './ground.js';

let leafTex = null;
function leafTexture() {
  if (leafTex) return leafTex; // left half: a brushy leaf cluster. right half: solid, for trunk and inner volume.
  const [c, g] = canvas(512, 256), r = mulberry(12);
  g.fillStyle = '#fff'; g.fillRect(256, 0, 256, 256);
  for (let i = 0; i < 95; i++) {
    const a = r() * 6.283, d = 96 * Math.sqrt(r()), x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = 200 + r() * 55 | 0;
    g.save(); g.translate(x, y); g.rotate(a * 0.5 + (r() - 0.5) * 1.6); g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath(); g.moveTo(-27, 0); g.quadraticCurveTo(0, -14, 27, 0); g.quadraticCurveTo(0, 14, -27, 0); g.fill(); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return leafTex = t;
}

const hashBark = p => Math.sin(p.y * 7.3 + Math.atan2(p.x, p.z) * 1.4) * Math.sin(p.y * 17.1 + 2) > 0.55; // dark birch bands
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function treeGeometry(seed, o) {
  const r = mulberry(seed), P = [], N = [], T = [], K = [], L = [];
  const vert = (p, n, u, v, c, leaf) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); T.push(u, v); K.push(c[0], c[1], c[2]); L.push(leaf); };
  const tube = (pts, r0, r1, seg, flare) => {
    const curve = new THREE.CatmullRomCurve3(pts), n = pts.length * 2, fr = curve.computeFrenetFrames(n), rings = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, c = curve.getPointAt(t), ring = [], R = lerp(r0, r1, t) + (flare ? r0 * 1.1 * Math.pow(1 - t, 7) : 0);
      for (let k = 0; k <= seg; k++) { const a = k / seg * 6.283 + t * 1.6, rr = R * (1 + (flare ? 0.2 * Math.sin(k * 3 + 1) * (1 - t * 0.6) : 0)), d = fr.normals[i].clone().multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a)); ring.push([c.clone().addScaledVector(d, rr), d, (k % 2 ? 0.8 : 1.12) * (0.75 + t * 0.4)]); }
      rings.push(ring);
    }
    const put = q => vert(q[0], q[1], 0.75, 0.5, o.bark ? (hashBark(q[0]) ? [0.05, 0.045, 0.06] : [0.62 * q[2], 0.60 * q[2], 0.56 * q[2]]) : [0.135 * q[2], 0.066 * q[2], 0.043 * q[2]], 0);
    for (let i = 0; i < n; i++) for (let k = 0; k < seg; k++) { const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k], d = rings[i + 1][k + 1]; [a, b, c, b, d, c].forEach(put); }
  };
  const blobs = [], H = o.h, bend = (r() - 0.5) * 1.3;
  if (!o.bush) {
    const top = V(bend, H * 0.62, (r() - 0.5) * 0.9);
    tube([V(0, -0.3, 0), V(-bend * 0.35, H * 0.2, 0.12), V(bend * 0.75, H * 0.42, -0.2), top], o.trunk, o.trunk * 0.55, QUALITY ? 7 : 6, true);
    const arms = o.arms;
    for (let i = 0; i < arms; i++) {
      const a = i / arms * 6.283 + r() * 0.7, d = o.w * (0.55 + r() * 0.35), end = V(top.x + Math.cos(a) * d, H * (0.74 + r() * 0.12), Math.sin(a) * d);
      tube([V(top.x * 0.8, H * 0.5, 0), V(top.x + Math.cos(a) * d * 0.45, H * 0.6, Math.sin(a) * d * 0.45), end], o.trunk * 0.42, 0.05, 5);
      const s = o.blob * (0.85 + r() * 0.35); blobs.push([end.x, end.y + 0.25, end.z, s, s * 0.56]);
      if (i % 2) blobs.push([end.x * 0.62, end.y + s * 0.62, end.z * 0.62, s * 0.92, s * 0.55]);
    }
    blobs.push([top.x, H * 0.98, 0, o.blob * 1.2, o.blob * 0.68], [top.x * 0.5, H * 0.84, 0, o.blob * 1.3, o.blob * 0.6]);
  } else for (let i = 0; i < 4; i++) blobs.push([(r() - 0.5) * 1.3, 0.35 + r() * 0.35, (r() - 0.5) * 1.3, o.blob * (0.7 + r() * 0.5), o.blob * 0.62]);
  const lo = Math.min(...blobs.map(b => b[1] - b[4])), hi = Math.max(...blobs.map(b => b[1] + b[4]));
  const shade = (y, by, ry) => { const s = 0.5 * (y - by) / ry + 0.5; const t = 0.22 + 0.55 * s + 0.3 * (y - lo) / (hi - lo); return [t, t, t]; };
  for (const [x, y, z, R, ry] of blobs) {
    const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position, n = V(0, 0, 0), q = V(0, 0, 0);
    for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); q.set(x + n.x * R * 0.82, y + n.y * ry * 0.82, z + n.z * R * 0.82); const s = shade(q.y, y, ry); vert(q, n, 0.75, 0.5, [s[0] * 0.72, s[1] * 0.72, s[2] * 0.72], 1); }
    const cards = o.cards; // cards sit on the shell, tilted outward, lit like a soft ball
    for (let i = 0; i < cards; i++) {
      const cy = 1 - 1.7 * (i + 0.5) / cards, a = i * 2.39996 + r() * 0.4, sr = Math.sqrt(Math.max(0, 1 - cy * cy)); n.set(Math.cos(a) * sr, cy, Math.sin(a) * sr);
      q.set(x + n.x * R * 0.86, y + n.y * ry * 0.9, z + n.z * R * 0.86); const sz = R * (0.36 + r() * 0.16) * o.leaf;
      const face = V(n.x + (r() - 0.5) * 1.1, n.y * 0.8 + 0.25 + (r() - 0.5) * 0.6, n.z + (r() - 0.5) * 1.1).normalize(), u = V(-face.z, 0, face.x).normalize(), v = V(0, 0, 0).crossVectors(face, u), ro = r() * 6.283;
      const uu = u.clone().multiplyScalar(Math.cos(ro)).addScaledVector(v, Math.sin(ro)), vv = V(0, 0, 0).crossVectors(face, uu), nn = n.clone(); nn.y += 0.35; nn.normalize();
      const corner = (sx, sy) => { const w = q.clone().addScaledVector(uu, sx * sz).addScaledVector(vv, sy * sz * 0.8); return [w, nn, (sx + 1) * 0.248 + 0.002, (sy + 1) * 0.5, shade(w.y, y, ry), 1]; };
      const A = corner(-1, -1), B = corner(1, -1), C = corner(1, 1), D = corner(-1, 1); for (const e of [A, B, C, A, C, D]) vert(...e);
    }
    if (o.fruit) for (let i = 0; i < 4; i++) { const a = r() * 6.283, f = new THREE.IcosahedronGeometry(0.17, QUALITY ? 1 : 0), fp = f.attributes.position, cx = x + Math.cos(a) * R * 0.95, cz = z + Math.sin(a) * R * 0.95, cy = y - ry * (0.1 + r() * 0.55), col = lin(o.fruit).toArray(); for (let k = 0; k < fp.count; k++) { n.fromBufferAttribute(fp, k); vert(V(cx + n.x, cy + n.y * 1.15, cz + n.z), n.clone().normalize(), 0.75, 0.5, col, 2); } }
  }
  if (o.hang) for (let i = 0; i < o.hang; i++) { // willow curtains: long strips of leaves falling from the rim of the crown
    const a = i * 2.39996, ring = 0.72 + (i % 4) * 0.12, R = (o.w + o.blob * 0.72) * ring, len = H * (0.34 + r() * 0.26), top = H * (0.80 + (1 - ring) * 0.35) + r() * 0.3, c = Math.cos(a), s = Math.sin(a), w = 0.5 + r() * 0.34, n = V(c, 0.45, s).normalize(), seg = 3;
    for (let k = 0; k < seg; k++) { const at = (t, side) => { const out = R + Math.sin(t * 2.2) * 0.34, y = top - len * t; return [V(c * out - s * w * side * (1 - t * 0.45), y, s * out + c * w * side * (1 - t * 0.45)), n, (side + 1) * 0.2 + 0.05, ((k + (t * seg - k)) * 0.72 + 0.14) % 1, (v => [v, v, v])(0.92 - t * 0.55 + r() * 0.08), 1]; }; const A = at(k / seg, -1), B = at(k / seg, 1), C = at((k + 1) / seg, 1), D = at((k + 1) / seg, -1); A[3] = B[3] = 0.12; C[3] = D[3] = 0.88; for (const e of [A, B, C, A, C, D]) vert(...e); }
  }
  return finish(P, N, T, K, L);
}
function finish(P, N, T, K, L) {
  const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
  g.setAttribute('position', f(P, 3)); g.setAttribute('normal', f(N, 3)); g.setAttribute('uv', f(T, 2)); g.setAttribute('aCol', f(K, 3)); g.setAttribute('aLeaf', f(L, 1));
  g.computeBoundingSphere(); g.computeBoundingBox(); return g;
}
// A painted fir: a dark solid core and skirts of drooping leaf cards, lightest at every tip.
function pineGeometry(tiers, cards) {
  const r = mulberry(61), P = [], N = [], T = [], K = [], L = [], H = 10; const vert = (x, y, z, n, u, v, c, leaf) => { P.push(x, y, z); N.push(n.x, n.y, n.z); T.push(u, v); K.push(c[0], c[1], c[2]); L.push(leaf); };
  for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283, b = (k + 1) / 7 * 6.283, q = (e, y, R) => vert(Math.cos(e) * R, y, Math.sin(e) * R, V(Math.cos(e), 0, Math.sin(e)), 0.75, 0.5, k % 2 ? [0.10, 0.052, 0.04] : [0.15, 0.08, 0.055], 0); q(a, -0.4, 0.46); q(a, 3, 0.26); q(b, -0.4, 0.46); q(b, -0.4, 0.46); q(a, 3, 0.26); q(b, 3, 0.26); }
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1), y0 = 1.5 + t * (H - 3.1), R = 2.75 * Math.pow(1 - t, 0.82) + 0.42, h = 2.5 - t * 0.7, lit = 0.36 + t * 0.34;
    for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283 + i, b = (k + 1) / 8 * 6.283 + i, n = V(Math.cos((a + b) / 2), 0.7, Math.sin((a + b) / 2)).normalize(), d = [lit * 0.42, lit * 0.42, lit * 0.42]; vert(Math.cos(a) * R * 0.74, y0 + 0.15, Math.sin(a) * R * 0.74, n, 0.75, 0.5, d, 1); vert(0, y0 + h, 0, n, 0.75, 0.5, d, 1); vert(Math.cos(b) * R * 0.74, y0 + 0.15, Math.sin(b) * R * 0.74, n, 0.75, 0.5, d, 1); }
    const m = Math.max(5, Math.round(cards * (1 - t * 0.45)));
    for (let k = 0; k < m; k++) {
      const a = k / m * 6.283 + i * 1.7 + r() * 0.3, c = Math.cos(a), s = Math.sin(a), w = R * (0.52 + r() * 0.12) * (8 / m) + 0.1, len = R * (0.86 + r() * 0.24), n = V(c * 0.8, 0.75, s * 0.8).normalize(), y = y0 + h * 0.46;
      const pt = (d, side, u, v, l) => [c * d - s * w * side, y - d * 0.52 - d * d * 0.05, s * d + c * w * side, n, u, v, [l, l, l], 1];
      const A = pt(0.1, -0.5, 0.05, 0.2, lit * 0.7), B = pt(0.1, 0.5, 0.45, 0.2, lit * 0.7), C = pt(len, 1, 0.47, 0.95, lit + 0.5), D = pt(len, -1, 0.03, 0.95, lit + 0.5); for (const e of [A, B, C, A, C, D]) vert(...e);
    }
  }
  return finish(P, N, T, K, L);
}

// The rings of trees round each land would stand in the neighbour's country and across the pass. Those go, and the pass gets trees of its own.
function trim(list) {
  const me = REGION, out = list.filter(t => { if (t.y !== undefined) return true; const x = t.x + me.ox, z = t.z + me.oz; if (landAt(z) !== me.i) return false; for (const d of LANDS) if (d !== me && Math.hypot(x - d.ox, z - d.oz) < d.R + 2) return false; return Math.hypot(t.x, t.z) < me.R - 4 || !PASS.some(p => nearLine(p, x, z).d < (t.kind === 'far' || t.kind === 'pinefar' ? 26 : 6)); });
  const r = mulberry(9), LOOK = [['#5a9440', '#2f86d8'], ['#4a9a6a', '#8a3ee0'], ['#4b8c86', '#6a4cf0']];
  PASS.forEach((p, b) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 9; i++) { // two loose rows along the road, thicker behind
    const z = BORDER[b] + 27 - i * 6.4 + (r() - .5) * 3, line = nearLine(p, 0, z), side = k ? 1 : -1, off = 8.5 + r() * 3 + (i % 3 === 1 ? 8 : 0), x = line.x + side * off, s = 0.95 + r() * 0.5, ry = r() * 6.283, far = off > 14, mix = r() < 0.5; if (landAt(z) !== me.i || nearLine(p, x, z).d < 7.5) continue;
    const X = x - me.ox, Z = z - me.oz; if (out.some(t => t.y === undefined && dist2d(t.x, t.z, X, Z) < 6)) continue; const c = LOOK[b + (mix ? 1 : 0)]; out.push({ x: X, z: Z, kind: far ? 'far' : b ? 'birch' : 'wide', s: far ? s * 1.1 : s, ry, day: me.id === 'hang' ? (mix ? '#8a80c0' : '#7486b8') : c[0], night: c[1] }); // toward the crystal wood the leaves lose their green
  } }); return out;
}
export function placeTrees(colliders) { return shadeTrees(trim(REGION.trees ? REGION.trees(colliders) : meadowTrees()), colliders); }
function meadowTrees() { // positions first: the ground, grass and minimap need them
  const r = mulberry(321), L = LAYOUT, list = [];
  const greens = ['#5a9440', '#79a63a', '#468a4c', '#92b03c', '#569450'], reds = ['#e2405c', '#d8365a', '#ee5a66'], blues = ['#2f86d8', '#2a9fd6', '#3a72d2', '#27b2d8'], violets = ['#a03ad8', '#8a3ee0', '#c044cc'];
  const pick = a => a[r() * a.length | 0];
  const put = (x, z, kind, s, o = {}) => { const red = o.red ?? r() < 0.17; list.push({ x, z, kind, s, ry: r() * 6.283, day: o.day || pick(red ? reds : greens), night: o.night || pick(red || r() < 0.24 ? violets : blues) }); };
  const clear = (x, z, m) => {
    if (pathDist(x, z) < m) return false;
    for (const t of list) if (dist2d(x, z, t.x, t.z) < (t.kind === 'bush' ? 3 : 8.5)) return false;
    for (const c of L.cottages) if (dist2d(x, z, c.x, c.z) < 8) return false;
    return dist2d(x, z, L.arena.x, L.arena.z) > 23 && dist2d(x, z, L.pond.x, L.pond.z) > 18 && dist2d(x, z, L.windmill.x, L.windmill.z) > 11 && dist2d(x, z, L.slimes.x, L.slimes.z) > 12 &&
      dist2d(x, z, L.boarfield.x, L.boarfield.z) > 17 && dist2d(x, z, L.hollow.x, L.hollow.z) > 16 && dist2d(x, z, L.spawn.x, L.spawn.z) > 9 && dist2d(x, z, L.tilda.x, L.tilda.z) > 7;
  };
  put(-10.5, 13.5 + 6, 'fruit', 0.95, { day: '#a5c93a', night: '#2a9fd6' }); put(10.5, 7, 'big', 1.05, { red: true }); put(11.5, 31, 'wide', 1.05, { red: false }); put(-15, 32, 'big', 1.1, { red: false }); put(-9, -4, 'wide', 0.95, { red: false }); put(12, -8, 'big', 1.05, { red: false }); put(-28, 32, 'wide', 1, { red: true }); put(15, 41, 'big', 1.1, { red: false });
  for (let i = 0; i < 11; i++) { const a = i * 2.4, d = 3 + 10.5 * Math.sqrt(i / 11), x = L.orchard.x + Math.cos(a) * d, z = L.orchard.z + Math.sin(a) * d; if (pathDist(x, z) > 3) put(x, z, i % 2 ? 'fruit' : 'apple', 0.85 + r() * 0.2, { day: i % 2 ? '#a5c93a' : '#74b03a', red: false }); }
  for (let i = 0, n = 0; i < 900 && n < 52; i++) { const a = r() * 6.283, d = 112 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z, 4.6)) { put(x, z, r() < 0.5 ? 'big' : 'wide', 0.8 + r() * 0.5); n++; } }
  for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283 + r() * 0.07, d = 124 + r() * 48; put(Math.cos(a) * d, Math.sin(a) * d, 'far', 1.05 + r() * 0.7); }
  for (let i = 0, n = 0; i < 300 && n < 34; i++) { const a = r() * 6.283, d = 112 * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (clear(x, z, 3.2)) { put(x, z, 'bush', 0.8 + r() * 0.7); n++; } }
  return list;
}
function shadeTrees(list, colliders) {
  for (const t of list) {
    if (t.kind === 'far' || t.far || t.y !== undefined) continue; const bush = t.kind === 'bush';
    colliders.push({ x: t.x, z: t.z, r: (bush ? 0.8 : t.kind === 'birch' ? 0.42 : 0.62) * t.s, soft: true }); shadeSpot(t.x, t.z, (bush ? 2 : t.kind === 'pine' ? 3.6 : 5) * t.s, 0.55);
  }
  return list;
}

let treeMat = null;
function treeMaterial() {
  if (treeMat) return treeMat;
  const mat = treeMat = new THREE.MeshLambertMaterial({ map: leafTexture(), alphaTest: 0.42, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uPlayer = U.uPlayer; s.uniforms.uWind = U.uWind;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec3 aCol, iDay, iNight; attribute float aLeaf; uniform float uTime, uWind, uNight; varying vec3 vCol; varying float vLeaf, vS;`)
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3]);
      vLeaf = aLeaf; vS = aCol.r; vCol = aCol;
      if (aLeaf > .5) {
        float w = sin(uTime * 1.4 + ip.x * .4 + position.y * .6) * .07 + sin(uTime * 3.1 + position.x * 2.3 + position.z * 1.9) * .035;
        transformed += vec3(w, w * .4, w * .7) * uWind;
      }
      if (aLeaf > .5 && aLeaf < 1.5) {
        vec3 dayC = iDay * mix(vec3(.30, .46, .56), vec3(1.45, 1.32, .9), aCol.r), ngtC = iNight * mix(vec3(.24, .22, .48), vec3(.95, 1.05, 1.1), aCol.r);
        vCol = mix(dayC, ngtC, uNight);
      }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec3 uPlayer; varying vec3 vCol; varying float vLeaf, vS;\n${NIGHT_GLSL}`)
      .replace('#include <color_fragment>', 'diffuseColor.rgb *= (vLeaf > .5 && vLeaf < 1.5) ? vCol : nightTone(vCol, vec3(.4, .36, .95), .4);')
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float hd = distance(cameraPosition, uPlayer + vec3(0., 1., 0.)), dn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float keep = max(smoothstep(2.2, 4.6, length(vViewPosition.xy)), smoothstep(hd - 2.2, hd - .6, vViewPosition.z)) * smoothstep(1.5, 4., vViewPosition.z); if (dn > keep) discard; } // never hide the hero`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);')
      .replace('#include <emissivemap_fragment>', 'if (vLeaf > .5) totalEmissiveRadiance += diffuseColor.rgb * mix(.10, .34 * vS, uNight);');
  };
  return mat;
}

const geos = {};
export function* createTrees(scene, list) {
  const q = QUALITY ? 1 : 0;
  const base = { h: 7.2, w: 3.1, trunk: 0.5, arms: q ? 6 : 4, blob: 1.9, cards: q ? 34 : 13, leaf: q ? 1 : 1.4 };
  const make = {
    big: () => treeGeometry(3, base), wide: () => treeGeometry(8, { ...base, h: 6.2, w: 3.9, blob: 2.05 }), bush: () => treeGeometry(4, { ...base, bush: true, blob: 0.85, cards: q ? 22 : 14 }),
    fruit: () => treeGeometry(21, { ...base, h: 5, w: 2.1, blob: 1.45, trunk: 0.4, fruit: '#ffc52e' }), apple: () => treeGeometry(23, { ...base, h: 4.8, w: 2.2, blob: 1.4, trunk: 0.4, fruit: '#ff3d2a' }),
    far: () => treeGeometry(5, { ...base, arms: 4, cards: q ? 12 : 8, leaf: 1.5, blob: 2.4 }),
    willow: () => treeGeometry(31, { ...base, h: 6.6, w: 2.9, blob: 1.75, trunk: 0.62, cards: q ? 24 : 9, hang: q ? 46 : 26 }), birch: () => treeGeometry(37, { ...base, h: 8, w: 1.7, blob: 1.25, trunk: 0.26, arms: q ? 5 : 4, cards: q ? 26 : 11, bark: true }),
    pine: () => pineGeometry(q ? 7 : 5, q ? 11 : 8), pinefar: () => pineGeometry(4, 6),
  };
  const mat = treeMaterial();
  const cells = new Map(), m4 = new THREE.Matrix4(), e = new THREE.Euler(), Q = new THREE.Quaternion();
  for (const t of list) { const c = t.kind === 'far' || t.kind === 'pinefar' ? 110 : QUALITY ? 62 : 46, k = t.isle ? 'isle' + t.kind + t.isle : t.kind + Math.floor((t.x + 31) / c) + ',' + Math.floor((t.z + 31) / c); (cells.get(k) || cells.set(k, []).get(k)).push(t); }
  for (const l of cells.values()) {
    const kind = l[0].kind, src = geos[kind] ||= make[kind](), g = new THREE.BufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]);
    g.boundingSphere = src.boundingSphere; g.boundingBox = src.boundingBox;
    const D = new Float32Array(l.length * 3), N = new Float32Array(l.length * 3), m = new THREE.InstancedMesh(g, mat, l.length);
    l.forEach((t, i) => { lin(t.day).toArray(D, i * 3); lin(t.night).toArray(N, i * 3); m.setMatrixAt(i, m4.compose(V(t.x, t.y ?? heightAt(t.x, t.z) - 0.1, t.z), Q.setFromEuler(e.set(t.flip || 0, t.ry, 0)), V(t.s, t.s, t.s))); });
    g.setAttribute('iDay', new THREE.InstancedBufferAttribute(D, 3)); g.setAttribute('iNight', new THREE.InstancedBufferAttribute(N, 3));
    m.computeBoundingSphere(); const far = kind === 'far' || kind === 'pinefar'; m.castShadow = !far; m.receiveShadow = !far; m.userData.lim = far ? 330 : QUALITY ? 260 : 150; m.userData.isle = l[0].isle; scene.add(m); yield;
  }
}
