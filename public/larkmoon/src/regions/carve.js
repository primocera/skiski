// What the inside of the castle and the sky city are carved from: one stone material with painted grain and courses, crescents, arches.
import * as THREE from 'three';
import { U } from '../shared.js';
import { NIGHT_GLSL, baseUniforms, detailTexture } from '../world/util.js';

export const T = Math.PI * 2, S = Math.sin, C = Math.cos;
/** Kit's `ring` number picks the surface here: 0 plain, 1 stone courses, 2 the same round a tower, 3 plaster with grain, 4 roof tiles. `inside`: no night colours, lights always burn. */
export function carved({ inside = false, lit = 1, haze = 1, map = null, age = 1 } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map }); m.customProgramCacheKey = () => 'carved' + inside + age + !!map; const uLit = m.userData.lit = { value: lit };
  m.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uDetail = { value: detailTexture() }; s.uniforms.uLit = uLit; s.uniforms.uFar = { value: haze };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aGlow; varying vec2 vG; varying vec3 vP, vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = aGlow; vP = (modelMatrix * vec4(position, 1.)).xyz; vN = mat3(modelMatrix) * normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vG; varying vec3 vP, vN; uniform sampler2D uDetail; uniform float uLit, uFar; float cH = 0.;\n${NIGHT_GLSL}
      float ch(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }`)
      .replace('#include <fog_fragment>', '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, min(uFar, smoothstep(fogNear, fogFar, vFogDepth)));\n#endif')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 n = abs(normalize(vN)); bool flat_ = n.y > .75; float along = vG.y > 1.5 && vG.y < 2.5 ? atan(vP.x, vP.z) * length(vP.xz) : n.x > n.z ? vP.z : vP.x; vec2 q = flat_ ? vP.xz : vec2(along, vP.y);
        vec3 g = texture2D(uDetail, q * .085).rgb; float s1 = texture2D(uDetail, q * .011 + .3).r, s2 = texture2D(uDetail, q.yx * .029 + .1).r; diffuseColor.rgb *= .84 + .32 * mix(g.r, g.b, .25); cH += g.r * .05 + g.b * .02;
        if (vG.y > .5) { float st = smoothstep(.35, .75, s1 * .55 + s2 * .45); diffuseColor.rgb *= mix(1., mix(.62, 1.14, st), ${age.toFixed(2)}); // stains, then a few long cracks
          float cr = abs(texture2D(uDetail, q * .021 + g.r * .012).r - .5), cw = fwidth(cr), ck = (1. - smoothstep(.002, .006 + cw, cr)) * smoothstep(.52, .62, s2) * ${age.toFixed(2)} / (1. + cw * 60.); diffuseColor.rgb *= 1. - .6 * ck; cH -= ck * .09; }
        if (vG.y > .5 && vG.y < 2.5) { vec2 sz = flat_ ? vec2(1.9, 1.9) : vec2(1.7, .82); vec2 b = q / sz; float r = floor(b.y); b.x += mod(r, 2.) * .5; vec2 id = vec2(floor(b.x), r), f = abs(fract(b) - .5) * sz; float w = fwidth(q.x) + fwidth(q.y), e = min(sz.x * .5 - f.x, sz.y * .5 - f.y);
          float k = 1. - smoothstep(.012, .05 + w, e), fade = 1. / (1. + w * 9.); diffuseColor.rgb *= 1. + (ch(id) - .5) * .17 * fade; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.62, .6, .74), k * .75 * fade); cH += (ch(id + 7.) * .05 - k * .07) * fade; }
        else if (vG.y > 4.5) { // big uneven flagstones, joints hardly to be seen
          vec2 b = q / 4.6 + (texture2D(uDetail, q * .013).rb - .5) * .5, ib = floor(b), fb = fract(b); float d1 = 9., d2 = 9.; vec2 idc = ib; for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) { vec2 o = vec2(float(i), float(j)), e = o + vec2(ch(ib + o), ch(ib + o + 31.)) * .8 + .1 - fb; float d = length(e); if (d < d1) { d2 = d1; d1 = d; idc = ib + o; } else if (d < d2) d2 = d; }
          float w = fwidth(b.x) + fwidth(b.y), k = (1. - smoothstep(.0, .022 + w, d2 - d1)) / (1. + w * 14.); diffuseColor.rgb *= 1. + (ch(idc + 5.) - .5) * .09; diffuseColor.rgb *= 1. - .3 * k; cH += ch(idc + 9.) * .03 - k * .025; }
        else if (vG.y > 3.5) { float up = vP.y / .42, r = floor(up), w = fwidth(up); vec2 b = vec2(along / .5 + mod(r, 2.) * .5, up); float f = fract(up), fade = clamp(1.2 - w * 1.6, 0., 1.); diffuseColor.rgb *= 1. + (ch(vec2(floor(b.x), r)) - .5) * .26 * fade; diffuseColor.rgb *= mix(1., .72 + .4 * smoothstep(0., .3, f), fade); } }
      vec3 raw = diffuseColor.rgb; ${inside ? '' : 'diffuseColor.rgb = nightTone(raw, vec3(.52, .60, .98), .66);'}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, normal), R2 = cross(normal, sx); float dt = dot(sx, R1); vec3 gr = sign(dt) * (dFdx(cH) * R1 + dFdy(cH) * R2); normal = normalize(max(abs(dt), 1e-6) * normal - gr * .6 * smoothstep(60., 14., vViewPosition.z) * smoothstep(.12, .4, abs(dot(normal, normalize(vViewPosition))))); }`)
      .replace('#include <emissivemap_fragment>', inside ? 'totalEmissiveRadiance += raw * vG.x * 1.9 * uLit;' : 'totalEmissiveRadiance += raw * vG.x * uLit * mix(.12, 1.9, uNight);');
  }; return m;
}
/** A solid crescent: round outer edge of radius R, W thick in the middle, D deep. a: where its middle points, open: half of its length in radians. */
export function crescent(R, W, D, a = -Math.PI / 2, open = 2.15, seg = 56, rad = 12) {
  const p = [], ix = []; for (let i = 0; i <= seg; i++) { const t = i / seg * 2 - 1, k = Math.pow(Math.max(0, 1 - t * t), .8), w = W * k / 2 + .015, d = D * Math.pow(k, .6) / 2 + .015, b = a + t * open, r = R - w; for (let j = 0; j <= rad; j++) { const q = j / rad * T, c = Math.sign(C(q)) * Math.pow(Math.abs(C(q)), .75) * w, z = Math.sign(S(q)) * Math.pow(Math.abs(S(q)), .75) * d; p.push(C(b) * (r + c), S(b) * (r + c), z); if (i < seg && j < rad) { const n = i * (rad + 1) + j; ix.push(n, n + rad + 1, n + 1, n + 1, n + rad + 1, n + rad + 2); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
/** the thin gold line that runs along a crescent's outer or inner edge */
export function crescentLine(R, W, a, open, r, z, inner, seg = 56) {
  const l = []; for (let i = 0; i <= seg; i++) { const t = (i / seg * 2 - 1) * .97, k = Math.pow(1 - t * t, .8), b = a + t * open, q = inner ? R - W * k * .94 : R - W * k * .06; l.push(new THREE.Vector3(C(b) * q, S(b) * q, z * Math.pow(k, .6))); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l), seg, r, 5);
}
/** outline of a pointed arch from y0 (flat end) to y1 (point); works both ways up */
export function arch(P, x, y0, y1, w) { const h = w / 2, d = Math.sign(y1 - y0), ys = y1 - d * w * .95; P.moveTo(x - h, y0); P.lineTo(x + h, y0); P.lineTo(x + h, ys); P.quadraticCurveTo(x + h * .92, y1 - d * w * .3, x, y1); P.quadraticCurveTo(x - h * .92, y1 - d * w * .3, x - h, ys); P.lineTo(x - h, y0); return P; }
export const archShape = (...a) => arch(new THREE.Shape(), ...a);
export const archHole = (...a) => arch(new THREE.Path(), ...a);
/** a frame round an arch */
export function archFrame(x, y0, y1, w, t, depth) { const s = arch(new THREE.Shape(), x, y0 - Math.sign(y1 - y0) * t, y1 + Math.sign(y1 - y0) * t * 1.5, w + t * 2); s.holes.push(archHole(x, y0, y1, w)); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 7 }).translate(0, 0, -depth / 2); }
/** light that falls through an opening: the outline pulled along a direction, fading out */
export function shaft(points, dir, len, col, k) {
  const p = [], a = [], ix = [], n = points.length; points.forEach(q => { p.push(q.x, q.y, q.z, q.x + dir.x * len, q.y + dir.y * len, q.z + dir.z * len); a.push(1, 0); }); for (let i = 0; i < n; i++) { const c = i * 2, d = (i + 1) % n * 2; ix.push(c, d, c + 1, d, d + 1, c + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aA', new THREE.Float32BufferAttribute(a, 1)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(col) }, uK: { value: k } }, vertexShader: 'attribute float aA; varying float vA; void main(){ vA = aA; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uC; uniform float uK; varying float vA; void main(){ gl_FragColor = vec4(uC * uK * vA * vA, 1.); }' })); m.renderOrder = 6; return m;
}
/** soft round light, always facing the eye */
export function halo(x, y, z, r, col, k = 1) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(col) }, uK: { value: k }, uR: { value: r } }, vertexShader: 'uniform float uR; varying vec2 v; void main(){ v = position.xy; vec4 c = modelViewMatrix * vec4(0., 0., 0., 1.); c.xy += position.xy * uR; gl_Position = projectionMatrix * c; }', fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec2 v; void main(){ float d = max(0., 1. - length(v)); gl_FragColor = vec4(uC * d * d * uK, 1.); }' })); m.position.set(x, y, z); m.renderOrder = 7; return m; }

/** moonlight in dusty air: see-through cards across the room, each lit where a line back along the light meets a window. bays: middles of the windows along z */
export function moonShafts({ w, bays, half, y0, y1, dir, z0, z1, n = 0, h, col = '#a9c4f2', k = .05 }) {
  const p = [], ix = [], quad = (...c) => { const b = p.length / 3; for (const v of c) p.push(...v); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  if (n) for (let i = 0; i < n; i++) { const z = z1 + (z0 - z1) * (i + .5) / n; quad([-w, 0, z], [w, 0, z], [w, h, z], [-w, h, z]); } // the dear way: slices of the whole room
  else for (const b of [...bays].sort((a, b) => a - b)) for (const o of [-.5, .5]) { const e = (y, t) => [-w + dir.x * t, y + dir.y * t, b + o * half + dir.z * t], end = Math.min(w * 2 / dir.x, 60); quad(e(y1, 0), e(y1, end), e(y0, end), e(y0, 0)); } // two cards for each window, no bigger than its beam
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uDetail: { value: detailTexture() }, uC: { value: new THREE.Color(col) }, uK: { value: n ? k * 40 / n : k * 1.7 }, uD: { value: dir } },
    vertexShader: 'varying vec3 vP; varying float vD; void main(){ vP = position; vec4 v = modelViewMatrix * vec4(position, 1.); vD = length(v.xyz); gl_Position = projectionMatrix * v; }',
    fragmentShader: `uniform sampler2D uDetail; uniform float uTime, uK; uniform vec3 uC, uD; varying vec3 vP; varying float vD; void main(){ float t = (vP.x + ${w.toFixed(2)}) / uD.x, y = vP.y - uD.y * t, z = vP.z - uD.z * t, m = 0., soft = .25 + t * .035;
      float wd = ${half.toFixed(2)} * smoothstep(${y1.toFixed(2)} - .4, ${(y1 + half * 2.2).toFixed(2)}, y); ${bays.map(b => `m = max(m, 1. - smoothstep(wd - soft, wd + soft * .3, abs(z - ${b.toFixed(2)})));`).join(' ')}
      m *= smoothstep(${y1.toFixed(2)}, ${y1.toFixed(2)} + 1., y) * smoothstep(${y0.toFixed(2)} + .4, ${y0.toFixed(2)} - 1.2, y); if (m < .003) discard;
      float a = texture2D(uDetail, vec2(y * .055, z * .05)).r, b = texture2D(uDetail, vP.xy * .035 + vec2(uTime * .003, vP.z * .13)).r; gl_FragColor = vec4(uC * m * uK * exp(-t * .045) * (.35 + a * .9) * (.35 + b * 1.1) * smoothstep(3., 12., vD) * smoothstep(-.1, .3, vP.y), 1.); }` })); m.renderOrder = 6; m.name = 'shafts'; return m;
}
/** motes of dust that hang where the light falls */
export function motes({ w, bays, half, y0, y1, dir, h, n = 420, rand }) {
  const p = [], s = []; for (let i = 0; i < n; i++) { const b = bays[rand() * bays.length | 0], t = rand() * Math.min((w * 2) / dir.x, 40), y = y1 + 1 + rand() * (y0 - y1 - 2) + dir.y * t, z = b + (rand() - .5) * half * 1.6 + dir.z * t; if (y < .2) continue; p.push(-w + dir.x * t, y, z); s.push(rand(), .5 + rand() * rand() * 1.6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(s, 2));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uPx: { value: 1000 } }, vertexShader: 'attribute vec2 aS; uniform float uTime, uPx; varying float vA; void main(){ vec3 p = position + vec3(sin(uTime * .2 + aS.x * 40.), sin(uTime * .13 + aS.x * 70.), cos(uTime * .17 + aS.x * 50.)) * .4; vec4 v = modelViewMatrix * vec4(p, 1.); vA = .25 + .75 * aS.x; gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * .035 * aS.y / -v.z, 1.5, 9.); }', fragmentShader: 'varying float vA; void main(){ float d = max(0., 1. - length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vec3(.62, .74, .95) * d * d * vA * .8, 1.); }' })); m.renderOrder = 7; m.name = 'motes'; return m;
}

/** colours of old moon stone for a list of points: pale silver, grey craters with a light rim. spots: [x, y, z, radius] */
export function moonSkin(geo, spots, { deep = 0, scale = 1 } = {}) {
  const p = geo.attributes.position, col = [], c = new THREE.Color(), q = new THREE.Color(), v = new THREE.Vector3(), w = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = S(v.x * 1.7 * scale + S(v.y * 2.3 * scale)) * S(v.y * 1.3 * scale + S(v.z * 1.9 * scale + v.x * scale)); c.set('#c3cde0').lerp(q.set('#8894ae'), .25 + .35 * n * n + .15 * n); for (const [x, y, z, r] of spots) { const d = v.distanceTo(w.set(x, y, z)); if (d < r * 1.35) { const f = d / r, sh = v.y - y; if (f < 1) c.lerp(q.set('#66728f'), .5 * (1 - f ** 4) + .22 * Math.max(0, sh / r)); else c.lerp(q.set('#eef3ff'), .4 * (1.35 - f) / .35); } } col.push(c.r, c.g, c.b); }
  if (deep) for (const [x, y, z, r] of spots) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const d = v.distanceTo(w.set(x, y, z)); if (d < r) { const l = v.length(); v.multiplyScalar(1 - deep * r * (1 - (d / r) ** 3) / l); p.setXYZ(i, v.x, v.y, v.z); } }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return geo;
}
