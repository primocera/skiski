// Ground warnings. Amber can be parried, red must be left. The fill reaches the edge exactly when the blow lands.
import * as THREE from 'three';
const vs = `varying vec2 q; void main(){ q = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const fs = `varying vec2 q; uniform float uK, uR, uArc, uL, uW, uA, uIn; uniform int uT; uniform vec3 uC;
void main(){ float r = length(q), e, f, edge;
  if (uT == 0) { float a = abs(atan(q.x, q.y)); if (r > uR || r < uIn) discard; float side = (uArc - a) * r; if (side < 0.) discard; e = min(uR - r, uArc > 3.1 ? 9. : side); f = step(r, uR * uK); edge = abs(r - uR * uK); }
  else { if (abs(q.x) > uW || q.y < 0. || q.y > uL) discard; e = min(min(uW - abs(q.x), uL - q.y), q.y); f = step(q.y, uL * uK); edge = abs(q.y - uL * uK); }
  float px = floor((q.x + q.y) * 5.) , hatch = step(.5, fract(px * .5)) * .05;
  float a = .11 + f * .14 + hatch + smoothstep(.13, .07, e) * .75 + smoothstep(.12, .0, edge) * .35 * step(uK, .98);
  gl_FragColor = vec4(uC * (1.1 + f * .5), a * uA); }`;
export function createTells(scene, world) {
  const all = [], AMBER = new THREE.Color(1.5, .85, .2), RED = new THREE.Color(1.7, .2, .13), HERO = new THREE.Color(1.4, .8, .3);
  const grid = new THREE.PlaneGeometry(1, 1, 14, 14).rotateX(-Math.PI / 2);
  function add(type, o) {
    const R = type ? Math.max(o.len, o.width) : o.r, geo = grid.clone(), p = geo.attributes.position, m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: THREE.DoubleSide,
      uniforms: { uK: { value: 0 }, uR: { value: o.r || 0 }, uIn: { value: 0 }, uArc: { value: o.arc ? o.arc * Math.PI / 360 : 3.2 }, uL: { value: o.len || 0 }, uW: { value: (o.width || 0) / 2 }, uA: { value: 0 }, uT: { value: type }, uC: { value: o.red ? RED : o.mine ? HERO : AMBER } } }));
    m.renderOrder = 3; m.frustumCulled = false; scene.add(m);
    const t = { m, o, R, time: o.time, t: 0, off: 0, dead: false, place(x, z, dx = 0, dz = 1) {
      const a = Math.atan2(dx, dz), c = Math.cos(a), s = Math.sin(a), y0 = world.heightAt(x, z), up = Math.max(.6, type * R * .16); m.position.set(x, y0, z); m.rotation.y = a;
      const b = grid.attributes.position; for (let i = 0; i < p.count; i++) { const lx = b.getX(i) * 2.04 * R, lz = b.getZ(i) * 2.04 * R; p.setXYZ(i, lx, Math.max(-up, Math.min(up, world.heightAt(x + lx * c + lz * s, z - lx * s + lz * c) - y0)) + .07, lz); } p.needsUpdate = true; return t; },
      end() { t.dead = true; } };
    all.push(t); return t;
  }
  return { all, circle: (x, z, r, time, o = {}) => add(0, { r, time, ...o }).place(x, z), cone: (x, z, dx, dz, r, arc, time, o = {}) => add(0, { r, arc, time, ...o }).place(x, z, dx, dz), line: (x, z, dx, dz, len, width, time, o = {}) => add(1, { len, width, time, ...o }).place(x, z, dx, dz),
    update(dt) { for (let i = all.length; i--;) { const t = all[i], u = t.m.material.uniforms; t.t += dt; u.uK.value = Math.min(1, t.t / t.time); if (t.dead || t.t > t.time + .02) t.off += dt * 7; u.uA.value = Math.min(1, t.t * 9) * (1 - t.off); if (t.off >= 1) { scene.remove(t.m); t.m.geometry.dispose(); t.m.material.dispose(); all.splice(i, 1); } } },
    clear() { for (const t of all) t.dead = true; } };
}
