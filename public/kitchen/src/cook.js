// The hands-on part: chop, stir, plate and pour, each a few seconds in close-up over the counter.
import * as THREE from 'three';
import { clamp, damp, lerp, U } from './shared.js';
import { kitMat } from './kit.js';
import { RECIPES, cutSlices, toolGeo, partGeo, dishGeo } from './food.js';
import { COUNTER_Y } from './items.js';
import { FY } from './layout.js';

export function createCook({ scene, fx, audio, ui, room, place }) {
  const root = new THREE.Group(); root.visible = false; scene.add(root); const mat = kitMat({ side: THREE.DoubleSide }), mesh = g => { const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
  const lineMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthTest: false }), w = new THREE.Vector3();
  const liquid = new THREE.ShaderMaterial({ uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uK: { value: 0 }, uSpin: { value: 0 }, uEve: U.uEve, uTime: U.uTime },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uA, uB; uniform float uK, uSpin, uEve, uTime; varying vec2 vU;
      void main(){ float r = length(vU), a = atan(vU.y, vU.x) + uSpin + r * 2.4; vec2 p = vec2(cos(a), sin(a)) * r; float s = sin(p.x * 9. + sin(p.y * 7.) * 1.4) * .5 + .5, s2 = sin(p.y * 17. + p.x * 5.) * .5 + .5; vec3 c = mix(uA, uB, clamp(uK * 1.25 + (s - .5) * .7 * (1. - uK * .75), 0., 1.));
        c *= .86 + .22 * s * (1. - uK * .5) + .06 * s2; c += .22 * smoothstep(.93, 1., s) * (1. - r); float b = smoothstep(.09, .0, abs(length(vU - vec2(.3 * sin(uTime * 1.3), .4 * cos(uTime * 1.7))) - .08)); c += b * .12; c *= mix(1., .62, uEve); c *= 1. - .35 * smoothstep(.8, 1., r);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const C = { active: null, root, mat }; let g = null;
  const clear = () => { while (root.children.length) root.remove(root.children[0]); };
  const at = (x, y, z) => w.set(x, y, z).applyMatrix4(root.matrixWorld);
  const label = s => s >= 0.86 ? 'Perfect!' : s >= 0.6 ? 'Great' : s >= 0.35 ? 'Good' : 'Okay';
  C.label = label;

  C.start = (kind, dish, st, dir, opt, done) => {
    clear(); root.visible = true; root.position.set(st.x, (st.base ?? FY) + COUNTER_Y, st.z); root.rotation.y = Math.atan2(dir.x, dir.z); root.updateMatrixWorld(true); (st.van ? place() : room).lampAt(st.x, (st.base ?? 0) + 1.4, st.z, mat.userData.u.uLampDyn.value); mat.userData.u.uLampDyn.value.multiplyScalar(st.van ? 0.45 : 1.1); const R = RECIPES[dish.r];
    g = C.active = { kind, dish, done, opt, t: 0, end: 0, score: 0, kick: 0 };
    if (kind === 'chop') {
      const cut = cutSlices(R.cut, 6); g.y = 0.045 + cut.r * 0.93; g.cut = cut; g.s = cut.slices.map(q => { const m = mesh(q.geo); m.position.set(q.x, g.y, 0); return { m, x: q.x, off: 0, tilt: 0, w: q.w }; }); g.lines = [];
      for (let i = 1; i < 6; i++) { const x = (cut.slices[i - 1].x + cut.slices[i].x) / 2, m = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.004, cut.r * 2.3), lineMat); m.position.set(x, g.y + cut.r + 0.006, 0); m.renderOrder = 6; root.add(m); g.lines.push({ x, m, cut: false }); }
      g.knife = mesh(toolGeo.knife()); g.gap = cut.slices[0].w; g.x = -cut.slices[0].w * 3.6; g.dir = 1; g.hit = 0; g.sc = [];
    } else if (kind === 'stir') {
      const m = g.liq = new THREE.Mesh(new THREE.CircleGeometry(0.272, 36).rotateX(-Math.PI / 2), liquid); m.position.y = 0.235; root.add(m); liquid.uniforms.uA.value.set(R.brew[0]); liquid.uniforms.uB.value.set(R.brew[1]); liquid.uniforms.uK.value = 0; g.spoon = mesh(toolGeo.spoon()); g.a = 0; g.fill = 0; g.v = 0; g.splash = 0; g.spin = 0;
      g.bits = Array.from({ length: 7 }, (_, i) => { const b = mesh(new THREE.SphereGeometry(0.02, 8, 6)); b.geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array(b.geometry.attributes.position.count).fill(new THREE.Color(R.hue).toArray()).flat(), 3)); b.geometry.setAttribute('aGlow', new THREE.Float32BufferAttribute(new Float32Array(b.geometry.attributes.position.count * 2).fill(0.6).map((v, k) => k % 2 ? 0.6 : 0), 2)); b.userData = { a: i * 0.9, r: 0.07 + (i % 4) * 0.045 }; return b; });
    } else if (kind === 'plate') { g.base = mesh(partGeo(dish.r, 0)); g.base.position.z = 0.06; g.n = 1; g.parts = []; g.sc = []; g.cur = mesh(partGeo(dish.r, 1)); g.ring = new THREE.Mesh(new THREE.RingGeometry(0.1, 0.108, 40).rotateX(-Math.PI / 2), lineMat); g.ring.position.set(0, 0.05, 0.06); g.ring.renderOrder = 6; root.add(g.ring); }
    else if (kind === 'pour') {
      g.honey = dish.r === 'pancakes'; g.level = 0; g.jug = mesh(toolGeo.jug()); g.tilt = 0; const col = R.drink; lineMat.opacity = 0.9;
      if (g.honey) { g.a = mesh(partGeo(dish.r, 0)); g.b = mesh(partGeo(dish.r, 1)); g.top = mesh(partGeo(dish.r, 2)); g.y0 = 0.14; g.top.position.y = 0; }
      else { mesh(partGeo('fizz', 0)); g.top = mesh(partGeo('fizz', 1)); g.wall = new THREE.Mesh(new THREE.CylinderGeometry(0.067, 0.054, 0.2, 26, 1, true), new THREE.MeshStandardMaterial({ color: '#dff4ff', transparent: true, opacity: 0.28, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false })); g.wall.position.y = 0.122; g.wall.renderOrder = 4; root.add(g.wall); g.y0 = 0.05;
        g.marks = [0.74, 0.92].map(v => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.0545 + 0.0135 * v, 0.0022, 6, 30).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe08a' })); m.position.y = 0.024 + 0.18 * v; root.add(m); return m; }); }
      g.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, 1, 8), new THREE.MeshStandardMaterial({ color: col, roughness: 0.15, emissive: col, emissiveIntensity: 0.25 })); g.stream.visible = false; root.add(g.stream);
    }
    ui.mini(kind, 0); audio.sfx('open', { vol: 0.5 });
  };
  const finish = s => { if (!g || g.end) return; g.score = clamp(s); g.end = 0.001; ui.mini(null); const l = label(g.score); ui.pop(l, g.score); audio.sfx(g.score >= 0.86 ? 'perfect' : 'good', { pitch: 0.9 + g.score * 0.2 }); at(0, 0.18, 0); fx.sparkle(w.x, w.y, w.z, g.score >= 0.86 ? 22 : 8); };

  C.tap = () => {
    if (!g || g.end || g.t < 0.25) return;
    if (g.kind === 'chop') {
      if (g.hit > 0.35) return; g.hit = 1; let best = null; for (const l of g.lines) if (!l.cut && (!best || Math.abs(l.x - g.x) < Math.abs(best.x - g.x))) best = l; const e = best ? Math.abs(best.x - g.x) / g.gap : 9, tol = 0.62 + g.opt.knife * 0.08;
      if (e > tol) { audio.sfx('thunk'); return; } best.cut = true; best.m.visible = false; g.x = lerp(g.x, best.x, 0.7); g.sc.push(clamp(1.12 - e * (1.7 - g.opt.knife * 0.25))); g.kick = 1; audio.sfx('chop', { pitch: 0.94 + g.sc.length * 0.04 }); at(best.x, 0.08, 0); fx.drops(w.x, w.y, w.z, g.cut.drop, 7, 0.8); navigator.vibrate?.(12);
      g.s.forEach(s => { const d = s.x - best.x; if (Math.abs(d) < s.w) { s.off += Math.sign(d) * 0.012; s.tilt += Math.sign(d) * -0.10; } else s.off += Math.sign(d) * 0.006; }); if (e < 0.16) { at(best.x, g.y + 0.1, 0); fx.sparkle(w.x, w.y, w.z, 5, '#ffffff', 0.1); }
      if (g.lines.every(l => l.cut)) finish(g.sc.reduce((a, b) => a + b, 0) / g.sc.length);
    } else if (g.kind === 'plate' && g.cur && !g.fall) { g.fall = 0.001; audio.sfx('grab', { vol: 0.5 }); }
  };
  C.hold = on => { if (g) g.held = on; if (!on) g && (g.last = null); };
  C.drag = (x, y) => { // stirring: angle around the middle of the screen
    if (!g || g.kind !== 'stir' || g.end || !g.held) return; const c = ui.center(), a = Math.atan2(y - c.y, x - c.x); if (g.last != null) { let d = a - g.last; if (d > Math.PI) d -= 6.28318; if (d < -Math.PI) d += 6.28318; d = clamp(d, -0.9, 0.9); g.turn = (g.turn || 0) + d; } g.last = a;
  };
  C.update = dt => {
    if (!g) return; g.t += dt; g.kick = damp(g.kick, 0, 9, dt);
    if (g.kind === 'chop') {
      const span = g.gap * 3.25, sp = g.gap / (0.40 + g.opt.knife * 0.03); if (!g.end && g.hit < 0.35) g.x += g.dir * sp * dt; if (g.x > span) g.dir = -1; if (g.x < -span) g.dir = 1; g.hit = Math.max(0, g.hit - dt * 6.5);
      const d = Math.sin(Math.min(1, g.hit) * Math.PI) * 1; g.knife.position.set(g.x, lerp(g.y + g.cut.r + 0.075, 0.048, clamp(d * 1.15)), 0.05); g.knife.rotation.x = lerp(-0.12, 0.05, d); if (g.end) g.knife.position.y += Math.min(0.5, g.end * 1.2);
      for (const s of g.s) { s.m.position.x = damp(s.m.position.x, s.x + s.off, 14, dt); s.m.rotation.z = damp(s.m.rotation.z, s.tilt, 12, dt); } for (const l of g.lines) l.m.scale.z = 1 + 0.1 * Math.sin(g.t * 7); lineMat.opacity = 0.75; bar('chop', g.sc.length / 5);
    } else if (g.kind === 'stir') {
      const d = g.turn || 0; g.turn = 0; const v = Math.abs(d) / Math.max(dt, 0.004); g.v = damp(g.v, v, 6, dt); g.a += d; g.spin += (g.v * 0.5 * Math.sign(d || 1) + 0.25) * dt; if (!g.end) g.fill += Math.min(Math.abs(d), 14 * dt) / (6.2832 * 4.2);
      if (g.v > 17 && Math.random() < dt * 7) { g.splash++; at(0.2 * Math.cos(g.a), 0.3, 0.2 * Math.sin(g.a)); fx.drops(w.x, w.y, w.z, RECIPES[g.dish.r].brew[1], 8, 1.1); audio.sfx('splash'); }
      liquid.uniforms.uSpin.value = -g.spin; liquid.uniforms.uK.value = clamp(g.fill); g.spoon.position.set(Math.cos(g.a) * 0.13, 0.2, Math.sin(g.a) * 0.13); g.spoon.rotation.set(Math.sin(g.a) * 0.32 + 0.25, 0, -Math.cos(g.a) * 0.32);
      for (const b of g.bits) { b.userData.a += dt * (0.3 + g.v * 0.32); b.position.set(Math.cos(b.userData.a) * b.userData.r, 0.236 + Math.sin(g.t * 3 + b.userData.a) * 0.003, Math.sin(b.userData.a) * b.userData.r); b.scale.setScalar(Math.max(0.001, 1 - g.fill * 0.75)); }
      if (Math.random() < dt * 9) { at((Math.random() - 0.5) * 0.3, 0.27, (Math.random() - 0.5) * 0.3); fx.steam(w.x, w.y, w.z, 0.7 + g.fill * 0.5, 0.13); } bar('stir', g.fill); if (g.fill >= 1) finish(1 - g.splash * 0.13);
    } else if (g.kind === 'plate') {
      const amp = 0.24, x = Math.sin(g.t * (2.7 - g.opt.shoes * 0) + 0.6) * amp;
      if (g.cur) { if (!g.fall) { g.fx = x; g.cur.position.set(x, 0.26 + Math.sin(g.t * 5) * 0.008, 0.06); g.cur.rotation.z = -Math.cos(g.t * 2.7 + 0.6) * 0.18; } else { g.fall += dt; const k = clamp(g.fall / 0.17); g.cur.position.y = 0.26 * (1 - k * k); g.cur.rotation.z *= 0.8; if (k >= 1) { const e = Math.abs(g.fx) / amp; g.sc.push(clamp(1.14 - e * 1.5)); g.cur.position.set(g.fx * 0.3, 0, 0.06); g.parts.push({ m: g.cur, q: 1 }); audio.sfx('plop', { pitch: 0.8 + g.n * 0.18 }); audio.sfx('plate', { vol: 0.5, pitch: 1 + g.n * 0.12 }); navigator.vibrate?.(10); at(g.fx * 0.3, 0.05, 0.06); if (e < 0.2) fx.sparkle(w.x, w.y + 0.05, w.z, 8); else fx.dust(w.x, w.y, w.z, 0); g.n++; g.fall = 0; if (g.n > 3) { g.cur = null; g.ring.visible = false; finish(g.sc.reduce((a, b) => a + b, 0) / 3); } else g.cur = mesh(partGeo(g.dish.r, g.n)); } } }
      for (const p of g.parts) { p.q = Math.max(0, p.q - dt * 3.2); const s = Math.sin(p.q * 9) * p.q * 0.22; p.m.scale.set(1 + s, 1 - s, 1 + s); p.m.position.x = damp(p.m.position.x, 0, g.end ? 7 : 0, dt); } g.ring.material.opacity = 0.5 + 0.3 * Math.sin(g.t * 6); bar('plate', (g.n - 1) / 3);
    } else if (g.kind === 'pour') {
      const on = g.held && !g.end && g.t > 0.3; g.tilt = damp(g.tilt, on ? 1 : 0, 9, dt); const flow = on && g.tilt > 0.6; if (flow) { g.level += dt * 0.42; audioFlow = 1; if (Math.random() < dt * 22) { at(0, g.honey ? 0.15 : 0.03 + g.level * 0.17, 0); fx.drops(w.x, w.y, w.z, RECIPES[g.dish.r].drink, 1, 0.35); } } else audioFlow = 0;
      g.jug.position.set(0.17 - g.tilt * 0.035, 0.24 + g.tilt * 0.06, 0); g.jug.rotation.z = g.tilt * 1.15; if (g.end) g.jug.position.x += g.end * 0.5;
      const L = clamp(g.level, 0.001, 1.04); if (g.honey) { g.top.scale.set(0.25 + L * 0.85, 1, 0.25 + L * 0.85); g.top.visible = g.level > 0.02; } else { g.top.scale.set(0.86 + 0.14 * L, L, 0.86 + 0.14 * L); g.top.position.y = 0.024 * (1 - L); g.top.visible = g.level > 0.01; for (const m of g.marks) m.material.color.set(g.level > 0.74 && g.level < 0.92 ? '#8dff9a' : '#ffe08a'); }
      const y1 = g.honey ? 0.15 : 0.03 + L * 0.175, y2 = g.jug.position.y + 0.12; g.stream.visible = flow; g.stream.position.set(0.012, (y1 + y2) / 2, 0); g.stream.scale.y = y2 - y1; bar('pour', g.level);
      if (!on && g.level > 0.3 && !g.end && g.tilt < 0.4) finish(g.level < 0.74 ? 1 - (0.74 - g.level) * 2.2 : g.level <= 0.92 ? 1 : 1 - (g.level - 0.92) * 5); if (g.level > 1.05) { at(0.05, 0.02, 0); fx.drops(w.x, w.y, w.z, RECIPES[g.dish.r].drink, 14, 0.8); finish(0.4); }
    }
    if (g.end) { g.end += dt; if (g.end > 0.62) { const d = g; g = C.active = null; root.visible = false; clear(); audioFlow = 0; d.done(d.score); } }
  };
  const bar = (k, p) => { if (g && !g.end) ui.mini(k, p); }; let audioFlow = 0; C.flow = () => audioFlow; C.kick = () => g ? g.kick : 0; C.stirring = () => g && g.kind === 'stir' ? clamp(0.3 + g.v * 0.05) : 0;
  C.auto = () => { // used by tests: what a careful player would do right now
    if (!g || g.end) return null; if (g.kind === 'chop') { const l = g.lines.filter(q => !q.cut).sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0]; return { kind: 'chop', go: l && Math.abs(l.x - g.x) < g.gap * 0.2 }; } if (g.kind === 'plate') return { kind: 'plate', go: !g.fall && Math.abs(g.fx) < 0.05 }; if (g.kind === 'pour') return { kind: 'pour', go: g.level < 0.8 }; return { kind: 'stir', go: true }; };
  return C;
}
