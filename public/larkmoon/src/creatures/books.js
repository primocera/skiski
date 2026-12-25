// Creatures made of old books: loose ones that fly like moths. No rig, only hinges.
import * as THREE from 'three';
import { Kit } from '../world/util.js';
import { carved } from '../regions/carve.js';

const S = Math.sin, C = Math.cos, T = Math.PI * 2; const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), ease = k => k * k * (3 - 2 * k), clamp = v => Math.min(1, Math.max(0, v));
let half = null;
const halfBook = () => { const k = new Kit(); k.box(.66, .05, .92, '#4b3a38', { x: .34, y: -.05, ring: 3 }).box(.58, .1, .82, '#9a948a', { x: .32, y: .02, ring: 3, vary: .1 }).box(.4, .012, .5, '#a9c4ff', { x: .33, y: .076, glow: .35, vary: 0 }); return k.build(); };

function shell(mats, group, radius, height, big) { // what every creature body can do
  let flash = 0, ice = false; const o = { group, radius, height, big, act: null, t: 0, d: 1, speed: 0, flash() { flash = 1; }, glow: { value: 1 }, fly: false, phase: 0, setFrozen(b) { ice = b; for (const m of mats) m.color.set(b ? '#8fd4ff' : '#ffffff'); }, get frozen() { return ice; }, play(n, d = 1) { if (o.act === 'die') return; if (n === 'hit' && o.act && o.act !== 'hit') return; o.act = n; o.t = 0; o.d = d; }, tick(dt) { flash = damp(flash, 0, 13, dt); for (const m of mats) m.emissive.setScalar(flash * .55); if (ice) return; o.t += dt; if (o.act && o.act !== 'die' && o.t > o.d) o.act = null; }, dispose() { group.removeFromParent(); for (const m of mats) m.dispose(); } }; return o;
}
export function looseBook() {
  half ||= halfBook(); const g = new THREE.Group(), top = new THREE.Group(), mat = carved({ inside: true }), w = [1, -1].map(s => { const m = new THREE.Mesh(half, mat); m.scale.x = s; m.castShadow = true; top.add(m); return m; }); g.add(top); const b = shell([mat], g, .55, 1.9, 0); let time = Math.random() * 9;
  b.update = dt => { b.tick(dt); if (b.frozen) return; time += dt; const k = clamp(b.t / b.d), a = b.act; let flap = .25 + S(time * 9) * .75, y = 1.25 + S(time * 2.1) * .14, tilt = -.25, roll = S(time * 1.3) * .12, s = 1;
    if (a === 'windup') { flap = 1.25; y += .35 * ease(k); tilt = -.8 * ease(k); } else if (a === 'charge') { flap = -.12; y = .95; tilt = .15; roll = b.t * 9; } else if (a === 'attack') flap = .2; else if (a === 'hit') { tilt = -1.1 * (1 - k); } else if (a === 'spawn') { s = ease(k); y = .3 + ease(k) * .95; roll = (1 - k) * 5; } else if (a === 'die') { y = Math.max(.08, 1.2 - k * k * 1.4); flap = -.05; roll = k * 2; tilt = k * .4; s = k < .75 ? 1 : 1 - (k - .75) * 4; }
    top.position.y = y; top.rotation.set(tilt, 0, roll); top.scale.setScalar(Math.max(.01, s) * 1.15); w[0].rotation.z = flap; w[1].rotation.z = -flap; };
  b.update(0.01); return b;
}
