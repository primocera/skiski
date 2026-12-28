// Through the water of the second falls and out again (east/cave.js). A short dark moment while the water runs over her, as between two lands, but it is the same land.
import { GATE, ROOM, IN } from '../east/cave-at.js';
const DEEP = -134.25, OUT = -193.75, IN_AT = [ROOM.x + .1, -194.6], OUT_AT = [GATE.x, -132.95], clamp = v => v < 0 ? 0 : v > 1 ? 1 : v;
export function createFallCave({ G, H, audio, fx, post, mount, moveCamera, place, save, near: soon, deep }) {
  let t = -1, to = null, dimmed = false, wet = false, asked = false; const within = () => H.p.z < IN;
  return {
    within, seen: p => p.z < IN ? { x: GATE.x, z: GATE.z } : p, // on the map she stands at the falls
    update(dt, land, busy) {
      if (land !== 'east' || busy) { t = -1; dimmed = false; return; } const p = H.p, inside = within();
      if (t < 0) {
        const near = !inside && p.z < -132.9 && Math.abs(p.x - GATE.x) < 1.6, k = inside ? clamp((p.z + 194.5) / .75) : near ? clamp((-133.4 - p.z) / .85) : 0;
        if (inside) { if (!asked) { asked = true; soon(); } const b = clamp((-203.7 - p.z) / .9); if (b > 0) { post.dim(b * .7); dimmed = true; if (b === 1 && H.st !== 'dead') { asked = false; deep(.7); } return; } } else asked = false; // the gap in the back leads on into the Green Deep
        if (near !== wet) { wet = near; if (near) { audio.sfx('splash', { vol: .35, pitch: .8 }); fx.splash({ x: p.x, y: p.y + .9, z: p.z + .2 }); } }
        if (k > 0) { post.dim(k * .7); dimmed = true; } else if (dimmed) { post.dim(0); dimmed = false; }
        if (H.st === 'dead' || G.fight || !(inside ? p.z > OUT : near && p.z < DEEP)) return; t = 0; to = inside ? OUT_AT : IN_AT; mount(false);
      }
      const was = t; t += dt; if (was < .2) { post.dim(Math.min(1, .7 + t * 1.5)); if (t < .2) return; const vx = H.vx, vz = H.vz; place(...to); H.vx = vx; H.vz = vz; H.dz = to === IN_AT ? -1 : 1; H.dx = 0; moveCamera(1); fx.splash({ x: H.p.x, y: H.p.y + .8, z: H.p.z + (to === IN_AT ? .4 : -.3) }); audio.sfx('splash', { vol: .3, pitch: .7 }); wet = true; save(); return; }
      post.dim(1 - clamp((t - .25) / .5)); dimmed = true; if (t > .8) t = -1;
    } };
}
