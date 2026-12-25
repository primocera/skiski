// The Keeper of Hours: somebody very old under a bell. The bell is hood and cloak at once; two pale eyes look out from under its lip, two hammers hang beside it on chains.
import * as THREE from 'three';
import { Kit } from '../world/util.js';
import { carved, crescent } from '../regions/carve.js';
import { bellGeo } from '../regions/clock.js';
import { shell, damp, ease, clamp } from './books.js';

const S = Math.sin, C = Math.cos, T = Math.PI * 2, BR = '#7a6b50', EDGE = '#93825f', DARK = '#1a1c28', IRON = '#454654', CLOTH = '#3b3a4c';
let parts = null;
function bake() {
  const hood = new Kit(), robe = new Kit(), arm = new Kit(), R = 1.62;
  hood.add(bellGeo(R, 34), BR, { ring: 3, vary: 0, glow: .05 }); for (const [q, y, t] of [[.73, .42, .06], [.6, 1.0, .045]]) hood.add(new THREE.TorusGeometry(q * R, t, 5, 36), EDGE, { y: y * R, rx: 1.571, vary: 0, glow: .08 }); hood.add(new THREE.TorusGeometry(.34, .1, 6, 18), IRON, { y: 1.62 * R, vary: 0 }); hood.add(crescent(.42, .19, .09, 0, 1.9, 22, 6), '#a9c4ff', { y: .71 * R, z: .665 * R, rx: -.12, glow: .45, vary: 0 });
  // a crack from the lip up: it has been struck very often
  for (const [x, y, rz, l] of [[.62, .5, .3, .7], [.5, .98, -.25, .45], [.62, 1.28, .5, .35]]) hood.box(.045, l, .05, DARK, { x: x * 1.02, y, z: 1.13 - y * .13, rz, ry: .5, vary: 0 });
  robe.add(new THREE.CylinderGeometry(.92, 1.25, 1.5, 18, 3, true), CLOTH, { y: .8, ring: 3, vary: 0 }).cyl(.95, .95, .1, DARK, { y: 1.5, vary: 0 }, 18).ball(.86, DARK, { y: 1.62, sy: .8, vary: 0 }, 2); for (let i = 0; i < 9; i++) { const a = i / 9 * T; robe.add(new THREE.ConeGeometry(.42, .7, 5), CLOTH, { x: S(a) * 1.05, z: C(a) * 1.05, y: .12, rx: Math.PI, vary: .16 }); }
  for (const s of [-1, 1]) robe.ball(.125, '#dbe7ff', { x: s * .33, y: 1.42, z: .84, sy: .8, sz: .5, glow: 1.5, vary: 0 }, 2);
  for (let i = 0; i < 5; i++) arm.add(new THREE.TorusGeometry(.13, .04, 5, 9), IRON, { y: -.2 - i * .24, ry: i & 1 ? 1.571 : 0, sy: 1.3, vary: 0 }); arm.ball(.46, BR, { y: -1.7, sy: .92, ring: 3, vary: 0 }, 3).add(new THREE.TorusGeometry(.46, .06, 5, 24), EDGE, { y: -1.7, rx: 1.571, vary: 0 }).cyl(.12, .2, .3, IRON, { y: -1.28 }, 8);
  return { hood: hood.build(), robe: robe.build(), arm: arm.build() };
}
export function keeper() {
  parts ||= bake(); const g = new THREE.Group(), top = new THREE.Group(), mat = carved({ inside: true }), m = { hood: new THREE.Mesh(parts.hood, mat), robe: new THREE.Mesh(parts.robe, mat), a: new THREE.Mesh(parts.arm, mat), b: new THREE.Mesh(parts.arm, mat) }; for (const o of Object.values(m)) { o.castShadow = true; top.add(o); } g.add(top);
  const b = shell([mat], g, 1.3, 4.1, 1); let time = 0, tilt = 0, roll = 0, sink = 0, lift = 0, up = 0, spin = 0, wide = 0;
  b.update = (dt, { speed = 0 } = {}) => {
    b.tick(dt); if (b.frozen && b.act !== 'die') return; time += dt; b.phase = time; const a = b.act, k = clamp(b.t / b.d); let X = clamp(speed / 4) * .16 + S(time * 1.1) * .02, Z = S(time * 1.7) * .035, D = 0, L = 1.35 + S(time * 1.4) * .06, U = 0, W = .25, sp = 0; // hood tilt, roll, how deep the hood sits, hood height, hammer up, hammers out, spin
    if (a === 'spawn') { L = .1 + ease(k) * 1.25; D = 1 - ease(k); } else if (a === 'windup') { U = 1.9 * ease(clamp(k * 1.5)); X = -.2; L = 1.6; } else if (a === 'slam') { U = k < .55 ? 2.5 * ease(k / .55) : 2.5 * (1 - ease(clamp((k - .55) / .1))); X = k < .55 ? -.24 : .34; L = k < .55 ? 1.6 : 1.15; } else if (a === 'swing') { W = 1.5; U = .5; sp = 9; } else if (a === 'ring') { Z = S(b.t * 6.6) * .34; W = .7; L = 1.5; } else if (a === 'attack') { U = .9; W = .9; X = .16; } else if (a === 'roar') { L = 1.35 + S(k * Math.PI) * .8; W = 1.1; Z = S(b.t * 11) * .12; } else if (a === 'hit') X = -.12 * (1 - k);
    else if (a === 'open') { const q = k < .08 ? k / .08 : k > .9 ? (1 - k) * 10 : 1; X = .95 * q; L = 1.5 - q * .45; Z = S(time * 5) * .06; W = .1; } else if (a === 'die') { L = 1.35 * (1 - ease(clamp(k * 1.5))) - .02; Z = S(b.t * 7) * .22 * (1 - k); W = 0; }
    const q = a === 'slam' ? 22 : 9; tilt = damp(tilt, X, q, dt); roll = damp(roll, Z, 14, dt); lift = damp(lift, L, a === 'die' ? 20 : 9, dt); up = damp(up, U, q, dt); wide = damp(wide, W, 8, dt); sink = damp(sink, D, 20, dt); spin += dt * sp; if (!sp) spin *= Math.exp(-6 * dt);
    m.hood.position.set(0, lift, tilt * .35); m.hood.rotation.set(tilt, 0, roll); const low = a === 'die' ? 1 - ease(clamp(k * 1.6)) : 1 - sink * .8; m.robe.scale.set(1, Math.max(.02, low), 1); m.robe.visible = low > .05; m.robe.position.y = S(time * 1.4) * .04; m.robe.rotation.y = S(time * .7) * .1;
    for (const [o, s] of [[m.a, -1], [m.b, 1]]) { o.visible = low > .3; o.position.set(s * 1.5, lift + 1.05 + S(time * 1.4 + s) * .05, .1); o.rotation.set(-up * (a === 'slam' && s < 0 ? .25 : 1) - tilt * .5 + S(time * 1.6 + s) * .06, 0, s * wide); }
    top.rotation.y = spin % T; const f = a === 'die' ? clamp((k - .72) / .28) : 0; g.scale.setScalar(Math.max(.01, 1 - ease(f))); };
  b.update(.01); return b;
}
