// The great ones of Larkmoon Fields that belong to no quest: the Old Cairn by the south road.
import * as THREE from 'three';
import { heightAt, dist2d, U } from './shared.js';
import { createEnemy } from './creatures.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), T = Math.PI * 2;
export function createWonders({ G, piece, spot, ticks, bin, give }) {
  const { pos, H, fx, ui, audio, after } = G, R = fx.R, S = () => G.S, won = k => (S().kills[k] || 0) > 0; let gone = 0; // seconds until the stones find each other again
  /** An ordinary pile of stones with a little tree, until somebody comes close. */
  function cairn(at) {
    const y = heightAt(at.x, at.z), yaw = -1.1, boss = at.boss = { x: at.x, z: at.z, r: 14, still: true, yaw }, wall = { x: at.x, z: at.z, r: 2 }, body = createEnemy('cairnboss'); let armed = true, near = false, tick = 0;
    body.group.position.set(at.x, y, at.z); body.group.rotation.y = yaw; G.scene.add(body.group); body.play('rest'); body.update(0.5); G.world.colliders.push(wall); bin.push({ dispose() { body.dispose(); } });
    piece(at.x, at.z, k => { // small piles left by travellers, and worn stones that lead here from the road
      for (const [a, d, n] of [[0.7, 5.6, 4], [2.2, 6.6, 3], [3.7, 5.9, 5], [5.1, 6.8, 3]]) { const x = Math.cos(a) * d, z = Math.sin(a) * d; let h = heightAt(at.x + x, at.z + z) - y; for (let i = 0; i < n; i++) { const r = 0.42 - i * 0.07; k.ball(r, i & 1 ? '#8d93ac' : '#b9b4c8', { x: x + Math.sin(i * 2 + a) * 0.05, z: z + Math.cos(i * 3) * 0.05, y: h + r * 0.5, sy: 0.55, vary: 0.1 }); h += r * 0.92; } }
      for (let i = 0; i < 6; i++) { const d = 4.2 + i * 1.5, a = 3.35 + Math.sin(i * 2) * 0.06, x = Math.cos(a) * d, z = Math.sin(a) * d; k.ball(0.55, '#9a97a8', { x, z, y: heightAt(at.x + x, at.z + z) - y + 0.02, sy: 0.16, vary: 0.15 }); }
    });
    // what is left after the fight: the little tree, planted in the grass
    const sapling = piece(at.x, at.z, k => { k.cyl(0.07, 0.13, 1.1, '#7a5638', { y: 0.55 }, 7); for (const s of [-1, 1]) { k.cyl(0.04, 0.06, 0.6, '#7a5638', { x: s * 0.2, y: 1.2, rz: -s * 0.8 }, 6); for (let i = 0; i < 4; i++) k.ball(0.34 - i * 0.05, i & 1 ? '#a8d64a' : '#86b83c', { x: s * (0.42 + i * 0.24), y: 1.4 + i * 0.12, z: (i % 2) * 0.1, sy: 0.7 }); } k.ball(0.5, '#9a97a8', { x: 0.5, y: 0.1, z: 0.3, sy: 0.45 }).ball(0.36, '#8d93ac', { x: -0.5, y: 0.08, z: 0.4, sy: 0.5 }); }, { s: 1.3 });
    const wake = () => { armed = false; G.startBoss('cairnboss', boss); };
    spot({ x: at.x, z: at.z, r: 5.4, text: 'Wake the Great Cairnling', when: () => !G.boss && won('cairnboss') && gone <= 0, act: wake });
    ticks.push(dt => {
      const d = dist2d(pos.x, pos.z, at.x, at.z), here = !(G.boss && G.boss.kind === 'cairnboss') && gone <= 0;
      if (gone > 0 && !G.boss && (gone -= dt) <= 0) { if (d < 60) audio.sfx('clack', { pitch: 0.6 }); fx.burst(V(at.x, y + 1, at.z), 30, '#cfc6b4', { speed: 5, up: 3, gain: 0.8, size: 0.6 }); body.play('spawn', 0.01); body.play('rest'); armed = d > 9; }
      sapling.visible = gone > 0 && !(G.boss && G.boss.kind === 'cairnboss'); wall.r = here ? 2 : -9; const show = here && d < 90; body.group.visible = show; if (!show) return;
      if ((tick -= dt) < 0) { tick = 0.2; body.update(0.2); body.glow.value = 0.12; }
      if (d > 17) armed = true; const n = d < 12; if (n !== near) { near = n; if (n && !won('cairnboss')) { audio.sfx('clack', { pitch: 0.5, vol: 0.5 }); fx.burst(V(at.x, y + 4, at.z), 8, '#ffb45a', { speed: 1.5, g: 0 }); } }
      if (d < 9 && Math.random() < dt * 5) fx.spark(at.x + R(1.6), y + R(1.5, 5), at.z + R(1.6), 0, R(0.3, 0.8), 0, '#ffb45a', 1.5, 1.2, 0.22);
      if (armed && d < 6 && !won('cairnboss') && !G.boss && !H.dead && !ui.dialogueOpen) wake();
    });
  }
  return {
    meadow(L) { gone = 0; cairn(L.cairn); },
    killed(e, first) { if (e.kind !== 'cairnboss') return; gone = 75; if (first) after(2.8, () => { give({ charm: 'stone', coins: 120, hp: 2 }); G.save(); }, true); },
  };
}
