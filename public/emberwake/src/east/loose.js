// The oaks round Rootback's glade. They look like every other tree until he pulls one out and throws it, or until they open their eyes and walk.
import * as THREE from 'three';
import { GLADE } from './map.js';
import { lit } from './light.js';
const S = Math.sin, C = Math.cos, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, UP = new THREE.Vector3(0, 1, 0);
const RING = [[-9.9, -.6], [-8.8, -4.9], [-9.2, 3.8], [9.5, -1.2], [9.2, 3.5], [-5.8, -8], [5.6, -8.2]];
function merge(list) { const p = [], n = [], ix = []; for (const g of list) { const o = p.length / 3; p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (const i of g.index.array) ix.push(i + o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g; }
export function createLoose(scene, map, { geo, mat, depth }) {
  const N = RING.length, ball = new THREE.Sphere(new THREE.Vector3(GLADE.x, 3, GLADE.z), 20);
  const own = src => { const g = new THREE.BufferGeometry(); for (const a in src.attributes) g.setAttribute(a, src.attributes[a]); g.setIndex(src.index); g.boundingSphere = ball; return g; };
  const inst = (g, m, shadow) => { const q = new THREE.InstancedMesh(g, m, N); q.boundingSphere = ball; q.castShadow = shadow; q.receiveShadow = true; q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(q); return q; };
  const tg = own(geo.oak), tint = new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3); tg.setAttribute('iTint', tint); const wood = inst(tg, mat, true); wood.customDepthMaterial = depth;
  // eyes and a crooked mouth in the leaves, roots to walk on
  const box = (x, y, z, w, h, r) => new THREE.BoxGeometry(w, h, .12).rotateZ(r).translate(x, y, z);
  const face = inst(own(merge([box(-.52, 3.3, 2.5, .5, .2, -.42), box(.52, 3.3, 2.5, .5, .2, .42), box(-.5, 3.16, 2.52, .24, .2, 0), box(.5, 3.16, 2.52, .24, .2, 0), box(-.42, 2.62, 2.6, .34, .11, .5), box(-.14, 2.62, 2.6, .34, .11, -.5), box(.14, 2.62, 2.6, .34, .11, .5), box(.42, 2.62, 2.6, .34, .11, -.5)])), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 3.4, .55), fog: false }), false);
  const legs = inst(own(merge([0, 1, 2, 3, 4, 5].map(i => new THREE.ConeGeometry(.15, 1.15, 5).rotateX(2.05).translate(0, -.1, .55).rotateY(i * 1.047 + .3)))), lit('rootleg', { color: 'diffuseColor = vec4(.17, .075, .04, 1.);' }), true);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), P = new THREE.Vector3(), K = new THREE.Vector3(), ax = new THREE.Vector3(), pal = ['#6c7c24', '#787f26', '#60742b', '#84842a'].map(c => new THREE.Color(c).toArray());
  const list = RING.map(([x, z], i) => ({ i, hx: GLADE.x + x, hz: GLADE.z + z, p: new THREE.Vector3(), s: 1 + (i * 37 % 10) * .018, ry: i * 1.9, mode: 'stand', t: 0, grow: 1, tilt: 0, goal: 0, rate: 8, dx: 0, dz: 1, eye: 0, wake: 0, squash: 1, shake: 0, light: 0, spin: 0, a: null }));
  const home = t => { t.mode = 'stand'; t.t = 0; t.grow = 1; t.tilt = t.goal = t.eye = t.wake = t.shake = t.light = t.spin = 0; t.squash = 1; t.a = null; t.p.set(t.hx, map.heightAt(t.hx, t.hz), t.hz); }; list.forEach(home);
  // what the game needs from a figure, played by a tree
  function actor(t) {
    let an = 'idle', sp = 1; const a = { group: { position: t.p, visible: true }, alpha: 1, kind: 'treant', len: () => 1, has: () => true, tree: t,
      setAnim(n, o = {}) { an = n; sp = o.speed || 1; t.t = 0; return a; }, face(dx, dz) { const l = Math.hypot(dx, dz); if (l > 1e-3) { t.dx = dx / l; t.dz = dz / l; } }, flash() { t.light = 1; }, remove() { if (t.a === a) { t.a = null; t.mode = 'gone'; t.t = 0; t.grow = 0; } },
      step(dt) { t.wake = an === 'die' ? 0 : 1; t.y = 0; t.squash = 1;
        if (an === 'run') { const w = t.t * 7.5 * sp; t.y = Math.abs(S(w)) * .34; t.squash = 1 + S(w * 2) * .05; t.goal = .1 + S(w) * .1; t.rate = 14; } else if (an === 'tell') { t.goal = -.42 * clamp(t.t * sp * 1.4); t.squash = 1 - .1 * clamp(t.t * sp); t.rate = 9; } else if (an === 'atk') { t.goal = t.t < .3 ? 1.12 : .1; t.rate = t.t < .3 ? 22 : 6; }
        else if (an === 'stagger') { t.goal = S(t.t * 5) * .22; t.rate = 9; } else if (an === 'hurt') { t.goal = -.2; t.rate = 18; } else if (an === 'die') { t.goal = 1.5; t.rate = 6; t.grow = clamp(1 - (t.t - .55) * 2, .01); } else { t.goal = S(t.t * 2) * .04; t.rate = 6; } } };
    t.a = a; t.mode = 'walk'; return a;
  }
  const q = new THREE.Vector3();
  function update(dt, hero) {
    const near = Math.hypot(hero.x - GLADE.x, hero.z - GLADE.z) < 42; wood.visible = near; let eyes = 0; if (!near) { face.visible = legs.visible = false; return; }
    for (const t of list) {
      t.t += dt; let y = 0, mid = 0; if (t.a) { t.a.step(dt); y = t.y; }
      else if (t.mode === 'lie') { const floor = map.heightAt(t.p.x, t.p.z); if (t.p.y > floor + .02) { t.vy = (t.vy || 0) + 26 * dt; t.p.y = Math.max(floor, t.p.y - t.vy * dt); t.t = 0; } else t.vy = 0; t.goal = 1.5; t.rate = 7; if (t.t > 1.1) t.grow = Math.max(0, 1 - (t.t - 1.1) * 1.6); if (t.t > 2) { t.mode = 'gone'; t.t = 0; } }
      else if (t.mode === 'gone' && t.t > 5) { home(t); t.mode = 'grow'; t.grow = .01; } else if (t.mode === 'grow') { t.grow = Math.min(1, t.t / 1.6); if (t.grow >= 1) t.mode = 'stand'; }
      if (t.mode === 'fly') mid = 1.9 * t.s; else t.tilt += (t.goal - t.tilt) * Math.min(1, dt * t.rate); t.shake = Math.max(0, t.shake - dt); t.light = Math.max(0, t.light - dt * 7); t.eye += (t.wake - t.eye) * Math.min(1, dt * 5);
      const sh = t.shake > 0 ? S(t.t * 46) * .05 * Math.min(1, t.shake * 3) : 0, k = Math.max(.001, t.s * t.grow); Q.setFromAxisAngle(ax.set(t.dz, 0, -t.dx), t.mode === 'fly' ? t.spin : t.tilt + sh);
      P.copy(t.p); P.y += y - .05; if (mid) { q.set(0, mid, 0).applyQuaternion(Q); P.y += mid; P.sub(q); }
      Q2.setFromAxisAngle(UP, t.ry).premultiply(Q); K.set(k / Math.sqrt(t.squash), k * t.squash, k / Math.sqrt(t.squash)); wood.setMatrixAt(t.i, M.compose(P, Q2, K)); const c = pal[t.i % 4], b = 1 + t.light * 2.4 + t.eye * .12; tint.setXYZ(t.i, c[0] * b, c[1] * b, c[2] * b + (t.mode === 'fly' ? 2 : 0));
      if (t.eye > .02) { eyes++; const yaw = clamp(Math.atan2(t.dx, t.dz), -.75, .75); Q2.setFromAxisAngle(UP, yaw).premultiply(Q); K.setScalar(k); K.y *= Math.min(1, t.eye) * (S(t.t * 2.3 + t.i) > .97 ? .15 : 1) || .01; K.y = Math.max(.01, K.y); q.set(0, 3 * (k - K.y), 0).applyQuaternion(Q); face.setMatrixAt(t.i, M.compose(P.clone().add(q), Q2, K)); Q2.setFromAxisAngle(UP, t.ry).premultiply(Q); K.setScalar(k * Math.min(1, t.eye)); legs.setMatrixAt(t.i, M.compose(P, Q2, K)); }
      else { M.makeScale(0, 0, 0); face.setMatrixAt(t.i, M); legs.setMatrixAt(t.i, M); }
    }
    wood.instanceMatrix.needsUpdate = tint.needsUpdate = true; face.visible = legs.visible = eyes > 0; if (eyes) face.instanceMatrix.needsUpdate = legs.instanceMatrix.needsUpdate = true;
  }
  update(0, GLADE);
  return { list, actor, update, reset: () => list.forEach(home), standing: () => list.filter(t => t.mode === 'stand' && !t.wake) };
}
