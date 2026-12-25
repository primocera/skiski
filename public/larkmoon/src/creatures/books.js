// Creatures made of old books: loose ones that fly like moths, and the Warden who is a whole shelf of them. No rig: hinges and a cloud of instances.
import * as THREE from 'three';
import { Kit } from '../world/util.js';
import { carved } from '../regions/carve.js';

const S = Math.sin, C = Math.cos, T = Math.PI * 2; export const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = k => k * k * (3 - 2 * k), clamp = v => Math.min(1, Math.max(0, v));
const SKIN = ['#4a3a34', '#3e3e46', '#52463d', '#443a40', '#3c403f', '#5a5046', '#46343a', '#3a3c48'];
let half = null, block = null, core = null;
const halfBook = () => { const k = new Kit(); k.box(.66, .05, .92, '#4b3a38', { x: .34, y: -.05, ring: 3 }).box(.58, .1, .82, '#9a948a', { x: .32, y: .02, ring: 3, vary: .1 }).box(.4, .012, .5, '#a9c4ff', { x: .33, y: .076, glow: .35, vary: 0 }); return k.build(); };
const blockBook = () => { const k = new Kit(); k.box(.5, .66, .2, '#ffffff', { ring: 3, vary: 0, glow: .22 }).box(.46, .6, .12, '#b8b2a4', { y: .05, sx: 1.07, vary: 0, glow: .16 }).box(.34, .02, .02, '#c8b48a', { y: .16, z: .105, vary: 0, glow: .5 }).box(.34, .02, .02, '#c8b48a', { y: -.18, z: .105, vary: 0, glow: .5 }); return k.build(); };
const coreGeo = () => { const k = new Kit(); k.cyl(.42, 1, 2.9, '#12141d', { y: 1.5, vary: 0 }, 12).ball(.5, '#0e1018', { y: 3.45, sz: .9, vary: 0 }); for (const s of [-1, 1]) k.ball(.06, '#cfe0ff', { x: s * .19, y: 3.5, z: .46, sy: .6, glow: 1.1, vary: 0 }, 2); k.ball(.2, '#bcd2ff', { y: 2.1, z: .62, sz: .5, glow: 1.3, vary: 0 }, 2); return k.build(); };

export function shell(mats, group, radius, height, big) { // what every creature body can do
  let flash = 0, ice = false; const o = { group, radius, height, big, act: null, t: 0, d: 1, speed: 0, flash() { flash = 1; }, glow: { value: 1 }, fly: false, phase: 0, setFrozen(b) { ice = b; for (const m of mats) m.color.set(b ? '#8fd4ff' : '#ffffff'); }, get frozen() { return ice; }, play(n, d = 1) { if (o.act === 'die') return; if (n === 'hit' && o.act && o.act !== 'hit') return; o.act = n; o.t = 0; o.d = d; }, tick(dt) { flash = damp(flash, 0, 13, dt); for (const m of mats) m.emissive.setScalar(flash * .55); if (ice) return; o.t += dt; if (o.act && o.act !== 'die' && o.t > o.d) o.act = null; }, dispose() { group.removeFromParent(); for (const m of mats) m.dispose(); } }; return o;
}
export function looseBook() {
  half ||= halfBook(); const g = new THREE.Group(), top = new THREE.Group(), mat = carved({ inside: true }), w = [1, -1].map(s => { const m = new THREE.Mesh(half, mat); m.scale.x = s; m.castShadow = true; top.add(m); return m; }); g.add(top); const b = shell([mat], g, .55, 1.9, 0); let time = Math.random() * 9;
  b.update = dt => { b.tick(dt); if (b.frozen) return; time += dt; const k = clamp(b.t / b.d), a = b.act; let flap = .25 + S(time * 9) * .75, y = 1.25 + S(time * 2.1) * .14, tilt = -.25, roll = S(time * 1.3) * .12, s = 1;
    if (a === 'windup') { flap = 1.25; y += .35 * ease(k); tilt = -.8 * ease(k); } else if (a === 'charge') { flap = -.12; y = .95; tilt = .15; roll = b.t * 9; } else if (a === 'attack') flap = .2; else if (a === 'hit') { tilt = -1.1 * (1 - k); } else if (a === 'spawn') { s = ease(k); y = .3 + ease(k) * .95; roll = (1 - k) * 5; } else if (a === 'die') { y = Math.max(.08, 1.2 - k * k * 1.4); flap = -.05; roll = k * 2; tilt = k * .4; s = k < .75 ? 1 : 1 - (k - .75) * 4; }
    top.position.y = y; top.rotation.set(tilt, 0, roll); top.scale.setScalar(Math.max(.01, s) * 1.15); w[0].rotation.z = flap; w[1].rotation.z = -flap; };
  b.update(0.01); return b;
}
/** a tall cloak of books round a dark core with two pale points of light */
export function warden() {
  block ||= blockBook(); core ||= coreGeo(); const g = new THREE.Group(), mat = carved({ inside: true }), dark = carved({ inside: true }), list = []; let q = 7; const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const prof = y => y < 1.6 ? 1.45 - y * .42 : y < 2.7 ? .78 + (y - 1.6) * .34 : y < 3.05 ? 1.1 - (y - 2.7) * 1.3 : .62 - (y - 3.05) * .16;
  for (let j = 0; j < 10; j++) { const y = .3 + j * .4, r = prof(y), n = Math.max(6, Math.round(T * r / .5)); for (let i = 0; i < n; i++) { const a = (i + (j & 1) * .5) / n * T; if (y > 3 && Math.abs(Math.atan2(S(a), C(a))) < .62) continue; list.push({ y, r, a, j, s: .86 + rnd() * .3, l: rnd() * T, f: 2.5 + rnd() * 5, w: rnd() }); } }
  const body = list.length; for (const s of [-1, 1]) for (let i = 0; i < 6; i++) list.push({ arm: s, i, s: i === 5 ? 1.7 : .8 + i * .1, l: rnd() * T, f: 3 + rnd() * 4, w: rnd() });
  const m = new THREE.InstancedMesh(block, mat, list.length), c = new THREE.Color(); list.forEach((o, i) => m.setColorAt(i, c.set(SKIN[i * 5 % 8]).multiplyScalar(1.1))); m.castShadow = true; m.frustumCulled = false; const k0 = new THREE.Mesh(core, dark); k0.castShadow = true; g.add(m, k0);
  const b = shell([mat, dark], g, 1.35, 4, 1), M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(); let time = 0, lift = 0, out = 1, low = 0, lean = 0; b.dispose = (d => () => { d(); m.dispose(); })(b.dispose);
  b.update = (dt, { speed = 0 } = {}) => { b.tick(dt); if (b.frozen && b.act !== 'die') return; time += dt; b.phase = time; const a = b.act, k = clamp(b.t / b.d); let L = .12 + S(time * 1.2) * .05, O = 0, W = 0, N = clamp(speed / 4) * .16;
    if (a === 'spawn') O = 1 - ease(k); else if (a === 'windup') { L = 1 * ease(clamp(k * 1.6)); N = -.12; } else if (a === 'slam') { L = k < .55 ? ease(k / .55) : 1 - ease(clamp((k - .55) / .12)) * 1.15; N = k < .55 ? -.16 : .26; } else if (a === 'attack') { L = .75; N = .14; } else if (a === 'roar') { O = S(k * Math.PI) * .22; L = .8; } else if (a === 'open') { W = k < .1 ? k * 10 : k > .9 ? (1 - k) * 10 : 1; L = 0; } else if (a === 'die') { O = ease(k) * .8; W = ease(clamp(k * 1.5)); L = 0; } else if (a === 'hit') O = .05 * (1 - k);
    const z = a === 'die' || a === 'spawn' ? 30 : 9; lift = damp(lift, L, 10, dt); out = damp(out, O, z, dt); low = damp(low, W, 8, dt); lean = damp(lean, N, 7, dt); k0.scale.set(1 - low * .1, Math.max(.02, 1 - low * .55 - (a === 'die' ? k * .4 : 0)), 1 - low * .1); k0.visible = !(a === 'die' && k > .8) && out < .9; k0.rotation.x = lean;
    list.forEach((o, i) => { if (o.arm) { const u = (o.i + 1) / 6, r = 1 + u * 1.15, y = 2.75 - u * 1.5 * (1 - lift * 1.9) + S(time * 1.7 + o.i) * .05; P.set(o.arm * r, y * (1 - low * .6), .25 + u * (.55 + lift * .5)); E.set(-.4 - lift * .9, 0, o.arm * (.4 + lift * .5)); }
      else { const A = o.a + time * (o.j & 1 ? .16 : -.12), r = o.r * (1 + S(time * 1.6 + o.j * .7) * .025 + low * .35); P.set(S(A) * r, o.y * (1 - low * .62), C(A) * r); E.set(.16 + (o.y > 2.6 ? -.35 : 0) + S(time * 2 + o.l) * .05, A, S(o.l) * .09); P.z += o.y * lean; }
      if (out > .004) { const h = out * o.f; P.x += S(o.l) * h; P.z += C(o.l) * h; P.y = Math.max(.12, a === 'die' ? P.y * (1 - out * 1.2) : P.y + out * (o.w * 3 - .6)); E.x += out * 5 * o.w; E.y += out * 4; }
      Q.setFromEuler(E); const s = o.s * (a === 'die' && k > .8 ? Math.max(.01, 1 - (k - .8) * 5) : 1); M.compose(P, Q, V.set(s, s, s)); m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true; };
  b.update(.01); return b;
}
