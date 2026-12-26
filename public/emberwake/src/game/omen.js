// Long before the summit: now and then the shadow of something huge with wings goes over the ground and over her. Only a shadow and the sound of wings; who it was she learns on the peaks.
import * as THREE from 'three';
const N = 14, W = 21, L = 17, FAR = 30, SPEED = 10.5;
function shape() { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.filter = 'blur(3px)'; g.fillStyle = '#fff'; g.translate(128, 128); g.beginPath(); g.moveTo(0, -118); g.quadraticCurveTo(9, -108, 7, -84); g.quadraticCurveTo(9, -58, 14, -44); // the head is at the top
  const w = [[52, -66], [84, -58], [122, -18], [104, -6], [96, 26], [76, 6], [62, 40], [44, 12], [26, 36], [13, 22]]; for (const [x, y] of w) g.lineTo(x, y); g.quadraticCurveTo(9, 60, 5, 86); g.lineTo(12, 104); g.lineTo(0, 120); g.lineTo(-12, 104); g.lineTo(-5, 86); g.quadraticCurveTo(-9, 60, -13, 22); for (const [x, y] of w.reverse()) g.lineTo(-x, y); g.lineTo(-14, -44); g.quadraticCurveTo(-9, -58, -7, -84); g.quadraticCurveTo(-9, -108, 0, -118); g.fill(); const t = new THREE.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t; }
export function createOmen(G, may) {
  let m = null, t = -1, wait = 14, beat = 0, x0 = 0, z0 = 0, dx = 0, dz = 1, where = '', lift = 0;
  const make = () => { const g = new THREE.PlaneGeometry(1, 1, N, N); m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, uniforms: { map: { value: shape() }, k: { value: 0 } }, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 vU; void main() { float a = texture2D(map, vU).a * k; if (a < .01) discard; gl_FragColor = vec4(.004, .008, .022, a); }' })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; G.scene.add(m); };
  const api = { get on() { return t >= 0; }, get mesh() { return m; },
    pass() { if (!m) make(); const a = (Math.random() - .5) * 1.1 + (Math.random() < .5 ? .75 : -.75); dx = Math.sin(a); dz = -Math.cos(a); /* always on towards the north, where she lives */ const h = G.H.p, o = (Math.random() - .5) * 3; x0 = h.x - dx * FAR + dz * o; z0 = h.z - dz * FAR - dx * o; t = 0; beat = 0; lift = h.y; },
    update(dt) {
      if (api.stay) return; // the tests take a picture
      if (G.region !== where) { where = G.region; wait = 12 + Math.random() * 6; if (m) m.visible = false; t = -1; } if (t < 0) { if (!may()) return; if ((wait -= dt) < 0) { wait = 55 + Math.random() * 40; api.pass(); } return; }
      t += dt; const s = t * SPEED, end = FAR * 2; if (s > end || !G.region) { t = -1; m.visible = false; return; } if ((beat -= dt) < 0) { beat = 1.15; const d = Math.abs(s - FAR) / FAR; G.audio.sfx('charge', { pitch: .42, vol: .5 * (1 - d) + .08 }); if (d < .12) G.shake(.12); }
      const cx = x0 + dx * s, cz = z0 + dz * s, f = .86 + .16 * Math.sin(t * 5.46), P = m.geometry.attributes.position, w = G.world; let i = 0;
      for (let j = 0; j <= N; j++) for (let q = 0; q <= N; q++, i++) { const u = (q / N - .5) * W * f, v = (.5 - j / N) * L, x = cx - dz * u + dx * v, z = cz + dx * u + dz * v, y = w.heightAt(x, z); P.setXYZ(i, x, (y > lift - 6 ? y : lift - 6) + .16, z); }
      P.needsUpdate = true; m.material.uniforms.k.value = .82 * Math.min(1, s / 7, (end - s) / 7); m.visible = true; } };
  return api;
}
