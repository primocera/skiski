// The great ones of Larkmoon Fields that belong to no quest: the Old Cairn by the south road, and the Moon Dragon in the courtyard of the upside-down castle.
import * as THREE from 'three';
import { heightAt, dist2d, smooth, CLIMB, TURN, U } from './shared.js';
import { createEnemy } from './creatures.js';
import { halo } from './regions/carve.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T = Math.PI * 2;
export function createWonders({ G, piece, spot, tick, bin, give }) {
  const { pos, H, fx, ui, audio, after } = G, R = fx.R, S = () => G.S, won = k => (S().kills[k] || 0) > 0; let gone = 0; // seconds until the stones find each other again
  /** An ordinary pile of stones with a little tree, until somebody comes close. */
  function* cairn(at) {
    const y = heightAt(at.x, at.z), yaw = -1.1, boss = at.boss = { x: at.x, z: at.z, r: 14, still: true, yaw }, wall = { x: at.x, z: at.z, r: 2 }, body = createEnemy('cairnboss'); let armed = true, near = false, beat = 0;
    body.group.position.set(at.x, y, at.z); body.group.rotation.y = yaw; G.scene.add(body.group); body.play('rest'); body.update(0.5); G.world.solid('meadow', wall); bin({ dispose() { body.group.removeFromParent(); body.dispose(); } });
    yield; piece(at.x, at.z, k => { // small piles left by travellers, and worn stones that lead here from the road
      for (const [a, d, n] of [[0.7, 5.6, 4], [2.2, 6.6, 3], [3.7, 5.9, 5], [5.1, 6.8, 3]]) { const x = Math.cos(a) * d, z = Math.sin(a) * d; let h = heightAt(at.x + x, at.z + z) - y; for (let i = 0; i < n; i++) { const r = 0.42 - i * 0.07; k.ball(r, i & 1 ? '#8d93ac' : '#b9b4c8', { x: x + Math.sin(i * 2 + a) * 0.05, z: z + Math.cos(i * 3) * 0.05, y: h + r * 0.5, sy: 0.55, vary: 0.1 }); h += r * 0.92; } }
      for (let i = 0; i < 6; i++) { const d = 4.2 + i * 1.5, a = 3.35 + Math.sin(i * 2) * 0.06, x = Math.cos(a) * d, z = Math.sin(a) * d; k.ball(0.55, '#9a97a8', { x, z, y: heightAt(at.x + x, at.z + z) - y + 0.02, sy: 0.16, vary: 0.15 }); }
    });
    // what is left after the fight: the little tree, planted in the grass
    const sapling = piece(at.x, at.z, k => { k.cyl(0.07, 0.13, 1.1, '#7a5638', { y: 0.55 }, 7); for (const s of [-1, 1]) { k.cyl(0.04, 0.06, 0.6, '#7a5638', { x: s * 0.2, y: 1.2, rz: -s * 0.8 }, 6); for (let i = 0; i < 4; i++) k.ball(0.34 - i * 0.05, i & 1 ? '#a8d64a' : '#86b83c', { x: s * (0.42 + i * 0.24), y: 1.4 + i * 0.12, z: (i % 2) * 0.1, sy: 0.7 }); } k.ball(0.5, '#9a97a8', { x: 0.5, y: 0.1, z: 0.3, sy: 0.45 }).ball(0.36, '#8d93ac', { x: -0.5, y: 0.08, z: 0.4, sy: 0.5 }); }, { s: 1.3 });
    const wake = () => { armed = false; G.startBoss('cairnboss', boss); };
    spot({ x: at.x, z: at.z, r: 5.4, text: 'Wake the Great Cairnling', when: () => !G.boss && won('cairnboss') && gone <= 0, act: wake });
    tick(dt => {
      const d = dist2d(pos.x, pos.z, at.x, at.z), here = !(G.boss && G.boss.kind === 'cairnboss') && gone <= 0;
      if (gone > 0 && !G.boss && (gone -= dt) <= 0) { if (d < 60) audio.sfx('clack', { pitch: 0.6 }); fx.burst(V(at.x, y + 1, at.z), 30, '#cfc6b4', { speed: 5, up: 3, gain: 0.8, size: 0.6 }); body.play('spawn', 0.01); body.play('rest'); armed = d > 9; }
      sapling.visible = gone > 0 && !(G.boss && G.boss.kind === 'cairnboss'); wall.r = here ? 2 : -9; const show = here && d < 90; body.group.visible = show; if (!show) return;
      if ((beat -= dt) < 0) { beat = 0.2; body.update(0.2); body.glow.value = 0.12; }
      if (d > 17) armed = true; const n = d < 12; if (n !== near) { near = n; if (n && !won('cairnboss')) { audio.sfx('clack', { pitch: 0.5, vol: 0.5 }); fx.burst(V(at.x, y + 4, at.z), 8, '#ffb45a', { speed: 1.5, g: 0 }); } }
      if (d < 9 && Math.random() < dt * 5) fx.spark(at.x + R(1.6), y + R(1.5, 5), at.z + R(1.6), 0, R(0.3, 0.8), 0, '#ffb45a', 1.5, 1.2, 0.22);
      if (armed && d < 6 && !won('cairnboss') && !G.boss && !H.dead && !ui.dialogueOpen) wake();
    });
  }
  /** A stone with a sleeping moon in it. Asked nicely, it calls the Moon Dragon down; nothing comes by itself. */
  function moonstone(at) {
    const x = at.x + at.sx, z = at.z + at.sz, y = heightAt(x, z), ry = Math.atan2(at.px - at.sx, at.pz - at.sz), lift = (px, pz) => heightAt(x + px * Math.cos(ry) + pz * Math.sin(ry), z - px * Math.sin(ry) + pz * Math.cos(ry)) - y; G.world.solid('hang', { x, z, r: 0.95 }); let calling = 0;
    piece(x, z, k => {
      k.ball(1.25, '#6f7696', { y: 0.15, sy: 0.42, vary: 0.12 }).ball(0.95, '#8d93ac', { x: 0.25, y: 0.42, sy: 0.4, vary: 0.12 }); k.ball(0.8, '#7d84a4', { y: 1.35, sy: 1.5, sz: 0.62, vary: 0.08 }).ball(0.66, '#9aa1bd', { x: 0.08, y: 2.15, sy: 0.85, sz: 0.6, vary: 0.08 });
      for (let i = 0; i < 7; i++) { const a = i / 7 * T + 0.4, d = 2.1 + (i % 2) * 0.3, px = Math.cos(a) * d, pz = Math.sin(a) * d; k.ball(0.26 + (i % 3) * 0.06, i & 1 ? '#8d93ac' : '#b9c0dc', { x: px, z: pz, y: lift(px, pz) + 0.08, sy: 0.6, vary: 0.12 }); }
      for (const [px, pz, s] of [[-0.9, 0.55, 1], [1.05, 0.35, 0.8], [0.75, -0.75, 1.1]]) for (let i = 0; i < 4; i++) k.cyl(0.005, 0.09 * s, 0.75 * s, '#7fa04a', { x: px + Math.cos(i * 1.7) * 0.12, z: pz + Math.sin(i * 1.7) * 0.12, y: 0.5 * s, rz: Math.cos(i * 1.7) * 0.35, rx: Math.sin(i * 1.7) * 0.35 }, 5);
    }, { ry });
    const face = piece(x, z, k => { k.ball(0.5, '#ffe2a0', { y: 1.72, z: 0.32, sz: 0.5, glow: 0.75, vary: 0 }, 3); k.ball(0.11, '#f0b978', { x: -0.16, y: 1.86, z: 0.545, sz: 0.3, glow: 0.4, vary: 0 }).ball(0.08, '#f0b978', { x: 0.17, y: 1.62, z: 0.55, sz: 0.3, glow: 0.4, vary: 0 }).ball(0.06, '#f0b978', { x: -0.05, y: 1.5, z: 0.545, sz: 0.3, glow: 0.4, vary: 0 }); for (let i = 0; i < 9; i++) { const a = i / 9 * T; k.ball(0.055, '#cfe0ff', { x: Math.cos(a) * 0.66, y: 1.72 + Math.sin(a) * 0.72, z: 0.4, glow: 0.6, vary: 0 }); } }, { ry, lit: 0.4 }); face.castShadow = false;
    async function call() {
      const c = await ui.dialogue({ who: 'Moonstone', role: 'Level 10', lines: [won('moondragon') ? 'The stone is warm. High up, something turns its head and listens.' : 'The stone hums. If you call the moon, the Moon Dragon comes down with it. It is the strongest creature in these lands.'], choices: [{ label: 'Call the moon', id: 'go' }, { label: 'Not yet', id: 'no' }] });
      if (c !== 'go' || G.boss || H.dead || calling > 0) return; calling = 4; G.skipTo(0.97); audio.sfx('chime', { pitch: 0.6 }); fx.beam(V(x, y, z), 1.1, 22, '#bfd8ff', 3); ui.toast('The moon listens', 'quest');
      after(2.6, () => { if (!H.dead && !G.boss && !CLIMB.on && dist2d(pos.x, pos.z, at.x, at.z) < 34) G.startBoss('moondragon', { x: at.x, z: at.z, r: 16, still: true, yaw: Math.atan2(pos.x - at.x, pos.z - at.z) }); });
    }
    spot({ x, z, r: 3.6, text: 'Call the moon', when: () => !G.boss && calling <= 0, blip: () => !won('moondragon') && !G.boss, act: call });
    tick(dt => { calling -= dt; const d = dist2d(pos.x, pos.z, x, z); if (d > 60) return; const up = G.boss && G.boss.kind === 'moondragon'; face.lit.value += ((up ? 0.05 : calling > 0 ? 2.2 : 0.45 + U.uNight.value * 0.75 + Math.sin(G.time * 1.6) * 0.12) - face.lit.value) * Math.min(1, dt * 3); if (!up && d < 26 && Math.random() < dt * (calling > 0 ? 40 : 4)) { const a = R(0, T); fx.spark(x + Math.cos(a) * 1.1, y + R(0.4, 2.4), z + Math.sin(a) * 1.1, 0, R(0.4, 1), 0, Math.random() < 0.5 ? '#ffe9b0' : '#a9ccff', 1.5, 1.4, 0.22); } });
    return () => calling;
  }
  /** The castle door, high up. The Moon Dragon opens it for whoever has beaten him, today or long ago. */
  function door(at) {
    const y = 46, z = at.z - 1.15, open = () => won('moondragon'), leaves = [-1, 1].map(s => { const m = piece(at.x + s * 2, z, k => { k.box(1.98, 4.6, .16, '#3a2a2a', { x: -s * .99, y: 2.32 }); for (let i = 0; i < 6; i++) k.box(.3, 4.5, .22, ['#5d4136', '#543a32', '#624539'][(i * 5 + (s > 0 ? 1 : 0)) % 3], { x: -s * (.18 + i * .328), y: 2.31, vary: .06 }); // old planks, iron over them, a crescent to pull at
      for (const h of [.55, 2.05, 3.95]) { k.box(1.86, .17, .3, '#4a4a5c', { x: -s * .95, y: h }); for (let i = 0; i < 5; i++) for (const z of [-.16, .16]) k.ball(.05, '#6d6d82', { x: -s * (.2 + i * .37), y: h, z }); }
      k.box(.12, 4.6, .3, '#4a4a5c', { x: -s * 1.92, y: 2.32 }); for (const z of [-.2, .2]) { k.ball(.075, '#8b8468', { x: -s * 1.55, y: 2.72, z }); k.add(new THREE.TorusGeometry(.2, .035, 6, 18, 4.4), '#8b8468', { x: -s * 1.55, y: 2.5, z, rz: 1.571 + .63 }); } }, { y }); m.s = s; G.scene.add(m); bin({ dispose() { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }); return m; });
    const light = piece(at.x, z - .06, k => k.box(.03, 4.5, .02, '#cfdcff', { y: 2.3, z: .2, glow: 1, vary: 0 }).box(3.8, .05, .02, '#cfdcff', { y: .05, z: .2, glow: 1, vary: 0 }), { y, lit: 0 }); // the light inside shows round the edges once the Dragon has unlocked it
    // the doorway: while she goes through, the great hall is drawn in it (inside.js, post.js)
    const view = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 4.6), G.post.through.pane), spill = halo(at.x, y + 2.1, z + .5, 5.2, '#b9ccf6', 0), pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v = uv; vec3 p = position; p.x *= mix(3.6, 7.5, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'uniform float uK; varying vec2 v; void main(){ float e = smoothstep(0., .3, v.x) * smoothstep(1., .7, v.x); gl_FragColor = vec4(vec3(.42, .52, .8) * e * v.y * v.y * uK, 1.); }' }));
    view.position.set(at.x, y + 2.32, z + .02); pool.rotation.x = -Math.PI / 2; pool.scale.y = 5; pool.position.set(at.x, y + .06, z + 2.6); pool.renderOrder = 3; view.visible = spill.visible = pool.visible = false; G.scene.add(view, spill, pool); let k = 0;
    const gate = G.gate = { x: at.x, y, z: z + .02, leaves, extra: [view, spill, pool], /** a: how far the leaves are swung in, g: how much light falls out */ set(a, g = 0, on = false) { k = a; for (const m of leaves) m.rotation.y = -m.s * a; view.visible = on; spill.visible = pool.visible = g > .01; spill.material.uniforms.uK.value = g * .1; pool.material.uniforms.uK.value = g; } };
    bin({ dispose() { if (G.gate === gate) G.gate = null; for (const m of [view, spill, pool]) { m.removeFromParent(); m.geometry.dispose(); } spill.material.dispose(); pool.material.dispose(); } });
    tick(() => { if (dist2d(pos.x, pos.z, at.x, at.z) > 70) return; const there = TURN.k === 0 || TURN.k === 1; for (const m of leaves) m.visible = there; light.visible = there && open() && k < .02; light.lit.value = 1 + Math.sin(G.time * 1.3) * .15; });
    spot({ x: at.x, z: at.z, r: 3.4, text: () => open() ? 'Open the doors' : 'Try the door', when: () => CLIMB.on && !G.gate?.busy, act: () => open() ? G.goInside() : ui.dialogue({ who: 'The castle door', role: 'Shut', lines: ['The great door does not move. Only the Moon Dragon can open it.'] }) });
  }
  /** Until it is called, the Moon Dragon sleeps on the air between the courtyard and the castle, where everybody on the road can see it. */
  function dragon(at, calling) {
    const body = createEnemy('moondragon'), g = body.group, home = V(at.x, heightAt(at.x, at.z) + 11, at.z - 30); let away = 0, k = 1; G.scene.add(g); g.position.copy(home); body.update(0.5); bin({ dispose() { g.removeFromParent(); body.dispose(); } });
    tick(dt => {
      const up = G.boss && G.boss.kind === 'moondragon', d = dist2d(pos.x, pos.z, home.x, home.z); if (up) { away = 9; k = 0; } else if (away > 0) away -= dt; // it needs a while to get back up
      g.visible = !up && away <= 0 && d < 190; if (!g.visible) return; if (calling() <= 0) k = Math.min(1, k + dt / 5);
      const t = G.time, c = calling() > 0 ? smooth(4, 1.4, calling()) : 0, rise = (1 - smooth(0, 1, k)) * 34; g.scale.setScalar(1.25 - 0.25 * c);
      g.position.set(home.x + Math.sin(t * 0.21) * 3 * (1 - c), home.y + Math.sin(t * 0.55) * 0.9 + rise + (heightAt(at.x, at.z) - home.y) * c, home.z + (at.z - home.z) * c); g.rotation.y = Math.sin(t * 0.17) * 0.35 * (1 - c) + Math.atan2(pos.x - g.position.x, pos.z - g.position.z) * c; body.update(dt, { speed: 0 });
    });
  }
  return {
    * meadow(L) { gone = 0; yield* cairn(L.cairn); },
    * castle(L) { const calling = moonstone(L.moonstone); yield; dragon(L.moonstone, calling); yield; door(L.door); },
    killed(e, first) { if (e.kind === 'moondragon') { if (first) after(4.2, () => { give({ charm: 'scale', coins: 200, hp: 2, mp: 2 }); G.save(); }, true); return; } if (e.kind !== 'cairnboss') return; gone = 75; if (first) after(2.8, () => { give({ charm: 'stone', coins: 120, hp: 2 }); G.save(); }, true); },
  };
}
