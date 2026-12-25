// Going into the castle and out again. The great hall stands far to the side of the castle's land, so nothing of the outside is near it, but with a z that
// belongs to that land: the save, the land under the feet and the building of lands never notice. While the hero is inside, everything outside is switched off.
import * as THREE from 'three';
import { IN, CLIMB, U, W, clamp, dist2d, smooth } from './shared.js';
import { buildHall, HALL } from './regions/hall.js';

const breathe = () => new Promise(r => requestAnimationFrame(() => setTimeout(r, 0)));
export function createInside(G) {
  const { pos, H, scene, world, ui, audio, fx, cam } = G, X = IN.x, Z = IN.z, c = HALL.cradle, S = () => G.S; let root = null, hidden = null, old = null, busy = false;
  // what one cannot walk through: [x, z, radius] in the hall's own metres. The columns stand on wide roots.
  const solid = [[c.x, c.z, 4.6], [-5.7, -2, .7], [6.8, -5.5, .7], [5.6, 11.5, .9], [8.2, 8.4, .9], [6.5, 9.7, .6], [-8.8, -3.4, .7], [-4.9, c.z + 6.2, .6]]; for (const s of [-1, 1]) for (let i = 0; i < 8; i++) solid.push([s * 12, 24 - i * 10, 3.5]);
  IN.h = (x, z) => { const r = Math.hypot(x - X - c.x, z - Z - c.z); let y = 0; for (const R of [9.7, 8.4, 7.1]) y += .637 * (1 - smooth(R - .2, R + .2, r)); return y; };
  IN.confine = (x, z, out) => { for (let n = 0; n < 2; n++) { for (const [a, b, r] of solid) { const dx = x - X - a, dz = z - Z - b, d = Math.hypot(dx, dz) || 1e-3, m = r + .4; if (d < m) { x = X + a + dx / d * m; z = Z + b + dz / d * m; } } x = clamp(x, X - 11.3, X + 11.3); z = clamp(z, Z + HALL.z1 + 1.5, Z + HALL.z0 - 1.2); } out.x = x; out.z = z; return out; };
  /** true where the camera would stand in a wall, a column or the cradle's foot */
  IN.rock = (x, z) => { x -= X; z -= Z; if (Math.abs(x) > 11.6 || z > HALL.z0 - .7 || z < HALL.z1 + .8 || Math.hypot(x - c.x, z - c.z) < 3) return true; for (let i = 0; i < 8; i++) if (Math.hypot(Math.abs(x) - 12, z - 24 + i * 10) < 2.1) return true; return false; };
  /** the last word: the camera is pushed out of columns and walls at once, however fast one turns */
  IN.eye = v => { const push = (a, b, r) => { const dx = v.x - X - a, dz = v.z - Z - b, d = Math.hypot(dx, dz) || 1e-3; if (d < r) { v.x = X + a + dx / d * r; v.z = Z + b + dz / d * r; } }; push(c.x, c.z, 3.05); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) push(s * 12, 24 - i * 10, 2.15); v.x = clamp(v.x, X - 11.5, X + 11.5); v.z = clamp(v.z, Z + HALL.z1 + .9, Z + HALL.z0 - .8); };

  async function make() {
    const t = await new THREE.TextureLoader().loadAsync(new URL('../img/pano_night.jpg', import.meta.url).href).catch(() => new THREE.Texture()); t.colorSpace = THREE.SRGBColorSpace; t.center.set(.5, .5); t.rotation = Math.PI;
    root = new THREE.Group(); root.position.set(X, 0, Z); buildHall(root, t); root.visible = false; scene.add(root);
  }
  /** the outside goes dark; only the hero and his magic stay */
  function swap(on) {
    if (on) {
      const keep = new Set([root, G.hero.group, G.shell, fx.beacon.parent]); hidden = scene.children.filter(o => o.visible && !keep.has(o)); for (const o of hidden) o.visible = false;
      old = { bg: scene.background, near: scene.fog.near, far: scene.fog.far, exp: world.exposure() }; scene.background = new THREE.Color('#0a0e1a'); scene.fog.near = 1e5; scene.fog.far = 2e5; world.exposure(1.15);
    } else if (hidden) { for (const o of hidden) o.visible = true; hidden = null; scene.background = old.bg; scene.fog.near = old.near; scene.fog.far = old.far; world.exposure(old.exp); }
    root.visible = IN.on = on;
  }
  const stand = (x, y, z, yaw) => { pos.set(x, y, z); H.vel.set(0, 0, 0); H.lungeT = H.dashT = 0; H.yaw = yaw; G.hero.group.rotation.y = yaw; cam.yaw = 0; cam.k = 1; cam.look.set(x, y + 1.4, z); U.uPlayer.value.copy(pos); };
  async function enter() {
    if (busy || IN.on) return; busy = true;
    try { await ui.dark(true); if (!root) await make(); CLIMB.on = false; swap(true); stand(X, 0, Z + 17.5, Math.PI); cam.high = 0; cam.pitch = cam.base = .12; S().hall = S().door = 1; G.save(); G.refreshQuest(); G.nightIn(); await Promise.race([Promise.all([root, G.hero.group].map(o => world.compile(o))), new Promise(r => setTimeout(r, 4000))]); await breathe(); await breathe(); cam.show = 1; } finally { busy = false; ui.dark(false); }
    ui.banner('The Great Hall', 'Mind your head');
  }
  /** back to the outside, wherever the hero is put then */
  function out() { swap(false); S().hall = 0; }
  async function leave() {
    if (busy || !IN.on) return; busy = true;
    try { await ui.dark(true); out(); const d = W('hang').door; CLIMB.on = true; stand(d.x, 46, d.z + 3.2, 0); G.save(); G.refreshQuest(); for (let i = 0; i < 3; i++) await breathe(); } finally { busy = false; ui.dark(false); }
  }
  const look = () => ui.dialogue({ who: 'Moon Dragon', role: 'Far above', lines: ['The moon used to sleep in this cradle. When the castle turned over, it fell out and broke.', 'Three pieces are missing, one for each hollow in the step. They lie in the towers, and the towers are still closed.'] });
  const spots = [{ x: c.x, z: c.z + 10.4, r: 4.2, text: 'Look at the cradle', act: look }, { x: 0, z: HALL.z0, r: 6, text: 'Go outside', act: leave }];
  return {
    enter, leave, out, hot() { if (!busy) for (const s of spots) if (dist2d(pos.x, pos.z, X + s.x, Z + s.z) < s.r) return s; return null; },
    goal: () => ({ title: 'The Upside-down Castle', x: X + c.x, z: Z + c.z + 10.4, text: 'Three pieces of the moon are missing from the cradle. The towers are still closed', progress: [] }),
  };
}
