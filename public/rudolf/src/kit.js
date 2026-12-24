// Geometry kit (many primitives -> one vertex-coloured mesh), baked lamp light, and the materials of the world.
import * as THREE from 'three';
import { mulberry, lerp, clamp, U, QUALITY } from './shared.js';

const perm = new Float32Array(65536); { const r = mulberry(77); for (let i = 0; i < 65536; i++) perm[i] = r(); }
const at = (x, y) => perm[((y & 255) << 8) | (x & 255)];
export function noise(x, y) { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); return lerp(lerp(at(ix, iy), at(ix + 1, iy), fx), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), fx), fy); }
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 9, y * 2.1 + 4) * 0.3 + noise(x * 4.3 + 2, y * 4.3 + 7) * 0.15;

let detail;
export function detailTexture() { // tiling value noise
  if (detail) return detail; const n = 256, d = new Uint8Array(n * n * 4);
  const tile = (x, y, p) => { const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const m = (a, b) => at(((a % p) + p) % p + p * 3, ((b % p) + p) % p); return lerp(lerp(m(ix, iy), m(ix + 1, iy), fx), lerp(m(ix, iy + 1), m(ix + 1, iy + 1), fx), fy); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, i = (y * n + x) * 4; d[i] = (tile(u * 8, v * 8, 8) * 0.45 + tile(u * 16, v * 16, 16) * 0.3 + tile(u * 32, v * 32, 32) * 0.25) * 255; d[i + 1] = (tile(u * 32, v * 32, 32) * 0.5 + tile(u * 64, v * 64, 64) * 0.5) * 255; d[i + 2] = tile(u * 64, v * 64, 64) * 255; d[i + 3] = 255; }
  detail = new THREE.DataTexture(d, n, n); detail.wrapS = detail.wrapT = THREE.RepeatWrapping; detail.magFilter = THREE.LinearFilter; detail.minFilter = THREE.LinearMipmapLinearFilter; detail.generateMipmaps = true; detail.anisotropy = 4; detail.needsUpdate = true; return detail;
}

const _v = new THREE.Vector3(), _c = new THREE.Color(), _nm = new THREE.Matrix3(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const mat4 = (x, y, z, rx, ry, rz, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz));
export class Kit {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.stack = [new THREE.Matrix4()]; }
  push(x = 0, y = 0, z = 0, ry = 0, s = 1, rx = 0, rz = 0) { this.stack.push(this.stack.at(-1).clone().multiply(mat4(x, y, z, rx, ry, rz, s, s, s))); return this; }
  pop() { this.stack.pop(); return this; }
  world(x, y, z) { return new THREE.Vector3(x, y, z).applyMatrix4(this.stack.at(-1)); }
  add(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, s = 1, glow = 0, tw = 0, vary = 0.08, top = null, shade = 0.16, wob = 0 } = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo, m = this.stack.at(-1).clone().multiply(mat4(x, y, z, rx, ry, rz, sx * s, sy * s, sz * s)); _nm.getNormalMatrix(m);
    const P = g.attributes.position, N = g.attributes.normal, a = new THREE.Color(color), b = top ? new THREE.Color(top) : null, k0 = 1 + (perm[(this.p.length * 7) & 65535] - 0.5) * vary * 2;
    geo.computeBoundingBox(); const bb = geo.boundingBox, hy = Math.max(1e-3, bb.max.y - bb.min.y);
    for (let i = 0; i < P.count; i++) {
      const h = (P.getY(i) - bb.min.y) / hy, k = glow ? 1 : k0 * (1 - shade + shade * 1.2 * h); _c.copy(a); if (b) _c.lerp(b, h);
      _v.fromBufferAttribute(P, i); if (wob) { const w = 1 + (perm[(Math.round(_v.x * 31) * 57 + Math.round(_v.y * 31) * 131 + Math.round(_v.z * 31) * 17) & 65535] - 0.5) * wob; _v.multiplyScalar(w); }
      _v.applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z); _v.fromBufferAttribute(N, i).applyMatrix3(_nm).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(_c.r * k, _c.g * k, _c.b * k); this.g.push(glow, tw);
    }
    return this;
  }
  box(w, h, d, color, o) { return this.add(new THREE.BoxGeometry(w, h, d), color, o); }
  cyl(rt, rb, h, color, o = {}, seg = 10) { return this.add(new THREE.CylinderGeometry(rt, rb, h, seg), color, o); }
  cone(r, h, color, o = {}, seg = 8) { return this.add(new THREE.ConeGeometry(r, h, seg), color, o); }
  ball(r, color, o, w = 10) { return this.add(new THREE.SphereGeometry(r, w, Math.max(5, w * 0.7 | 0)), color, o); }
  rock(r, color, o = {}, d = 1) { return this.add(new THREE.IcosahedronGeometry(r, d), color, { wob: 0.35, ...o }); }
  tor(r, t, color, o, a = 6, b = 18, arc = 6.2832) { return this.add(new THREE.TorusGeometry(r, t, a, b, arc), color, o); }
  tube(pts, r, color, o, n = 12, k = 6) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), n, r, k), color, o); }
  prism(w, h, d, color, o) { // triangular roof body, ridge along z
    const g = new THREE.BufferGeometry(), a = w / 2, e = d / 2, q = [[-a, 0, e, a, 0, e, 0, h, e], [a, 0, -e, -a, 0, -e, 0, h, -e], [a, 0, e, a, 0, -e, 0, h, -e], [a, 0, e, 0, h, -e, 0, h, e], [-a, 0, -e, -a, 0, e, 0, h, e], [-a, 0, -e, 0, h, e, 0, h, -e]];
    g.setAttribute('position', new THREE.Float32BufferAttribute(q.flat(), 3)); g.computeVertexNormals(); return this.add(g, color, o);
  }
  build(lamps) {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aGlow', f(this.g, 2));
    const w = new Float32Array(this.p.length); if (lamps) for (let i = 0; i < w.length; i += 3) lampAt(lamps, this.p[i], this.p[i + 1], this.p[i + 2], this.n[i], this.n[i + 1], this.n[i + 2], w, i);
    g.setAttribute('aWarm', new THREE.BufferAttribute(w, 3)); this.p = this.n = this.c = this.g = null; return g;
  }
}
/** Lamp light for one point, added into out[i..i+2]. lamps: {x,y,z,c:Color,i,r} */
export function lampAt(lamps, x, y, z, nx, ny, nz, out, i) {
  for (const l of lamps) {
    const dx = l.x - x, dy = l.y - y, dz = l.z - z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > l.r * l.r) continue;
    const d = Math.sqrt(d2) + 1e-3, k = l.i * (0.25 + 0.75 * Math.max(0, (dx * nx + dy * ny + dz * nz) / d)) * (1 - d / l.r) ** 2 / (1 + d2 * 0.05);
    out[i] += l.c.r * k; out[i + 1] += l.c.g * k; out[i + 2] += l.c.b * k;
  }
}

const HASH = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
export const GL = {
  HASH,
  // glittering ice crystals: tiny cells that light up only from some directions
  SPARK: `float glitter(vec3 w,vec3 v,float t){ vec2 g=w.xz*13.; vec2 id=floor(g); float r=h21(id); vec2 o=vec2(h21(id+3.1),h21(id+7.7))*.6+.2; float d=length(fract(g)-o);
    float a=r*6.283+dot(v,vec3(9.,4.,7.))*2.6+t*.25; return step(.80,r)*pow(max(0.,sin(a)),24.)*smoothstep(.24,.0,d); }`,
  SEE: `if(uSee.w>.5){ vec3 P=-vViewPosition,A=uSee.xyz; float t=dot(P,A)/dot(A,A); if(t>0.&&t<.93){ float d=length(P-A*t)/(.7+1.1*t); float k=smoothstep(.75,1.5,d); vec2 px=floor(mod(gl_FragCoord.xy,4.)); float b=fract((px.x+px.y*2.)*.4142+px.x*px.y*.271); if(k<b*.98+.01) discard; } }`,
};
/** Painted props: vertex colour, glow with twinkle, baked lamp light, rim, frost glitter. */
export function propMat(o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, opacity: o.opacity ?? 1 });
  const u = m.userData.u = { uTime: U.uTime, uDawn: U.uDawn, uSee: U.uSee, uGlowK: { value: 1 }, uSway: { value: o.sway || 0 }, uSun: { value: 0 } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec2 aGlow; attribute vec3 aWarm; varying vec2 vGl; varying vec3 vWarm; varying vec3 vW; uniform float uTime,uSway;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGl=aGlow; vWarm=aWarm; vec4 wp0=vec4(position,1.);
      #ifdef USE_INSTANCING
      wp0=instanceMatrix*wp0;
      #endif
      vW=(modelMatrix*wp0).xyz; transformed.x+=uSway*position.y*position.y*sin(uTime*1.3+vW.x*.3+vW.z*.2)*.006;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vGl; varying vec3 vWarm; varying vec3 vW; uniform float uTime,uGlowK,uDawn; uniform vec4 uSee; ${HASH}${GL.SPARK}`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${o.see === false ? '' : GL.SEE}`)
      .replace('#include <emissivemap_fragment>', `
      float tw=vGl.y>0.?.55+.75*pow(.5+.5*sin(uTime*2.2+vGl.y*40.),2.):1.;
      totalEmissiveRadiance+=diffuseColor.rgb*(vGl.x*tw*uGlowK*(1.-.45*uDawn)+vWarm*(1.-.75*uDawn));
      vec3 V=normalize(vViewPosition); float up=(vec4(normal,0.)*viewMatrix).y;
      totalEmissiveRadiance+=vec3(.16,.26,.52)*pow(1.-clamp(dot(normal,V),0.,1.),3.)*.55*(1.-.5*uDawn)*step(vGl.x,.01);
      float white=smoothstep(.55,.8,min(diffuseColor.r,diffuseColor.b))*smoothstep(.25,.7,up)*step(vGl.x,.01);
      ${QUALITY || o.glit ? 'totalEmissiveRadiance+=white*glitter(vW,normalize(cameraPosition-vW),uTime)*vec3(1.4,1.6,2.);' : ''}${o.fragment || ''}`);
  };
  m.customProgramCacheKey = () => 'prop' + (o.key || '') + (o.see === false ? 'n' : '') + QUALITY; return m;
}
export const smat = (o = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, ...o });
export { HASH, clamp };
