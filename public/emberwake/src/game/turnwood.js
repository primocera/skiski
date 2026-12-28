// The wood that turns (areas/wood-ways.js). Whichever way she takes, she comes back into the same clearing; three times the one where the little lights go out before her, and she stands in its heart. South, the way she came, always leads out again.
import { TURN } from '../areas/wood-ways.js';
const { mid: M, heart: H, mouths, ways, reach } = TURN, clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, S_IN = [M.x, M.z + 6.6];
export function createTurnWood({ G, H: hero, post, mount, moveCamera, place, save, lights }) { // lights(): the lights of the land
  let t = -1, to = null, dim = false, right = 0, n = 0, from = 0, fresh = false; const draw = () => { const r = Math.floor(Math.random() * 3); right = r === right && n ? (r + 1 + (Math.random() < .5 ? 1 : 0)) % 3 : r; }, inMid = p => Math.abs(p.x - M.x) < 11 && Math.abs(p.z - M.z) < 11, inHeart = p => Math.abs(p.x - H.x) < 9 && Math.abs(p.z - H.z) < 11; draw();
  const self = { get right() { return right; }, get n() { return n; }, inside: p => inMid(p) || inHeart(p), seen: p => self.inside(p) ? { x: mouths[from].out[0], z: mouths[from].out[1] } : p,
    update(dt, land, busy) {
      if (land !== 'wood' || busy || hero.st === 'dead') { if (dim) post.dim(0); t = -1; dim = false; return; } const p = hero.p, L = lights(), mid = inMid(p); let k = -9, go = null;
      if (mid) { ways.forEach(([x, z], i) => { const d = (p.x - M.x) * x + (p.z - M.z) * z, side = Math.abs((p.x - M.x) * z) + Math.abs((p.z - M.z) * x), here = d > 1.6 && side < 2.6; L?.goal(i, i === right && here ? 0 : 1); if (here && d - 7.4 > k) { k = d - 7.4; go = () => { if (i === right) n++; else n = 0; draw(); return n >= 3 ? (n = 0, [H.x, H.z + 6.6, 0, -1]) : [...S_IN, 0, -1]; }; } });
        const d = p.z - M.z; if (d - 7.7 > k && Math.abs(p.x - M.x) < 2.6) { k = d - 7.7; go = () => { n = 0; return [...mouths[from].out, ...mouths[from].face]; }; } }
      else if (inHeart(p)) { k = p.z - H.z - 7.7; go = () => { from = 1 - from; return [...mouths[from].out, ...mouths[from].face]; }; } // out on the other side of the dark middle
      else mouths.forEach((m, i) => { const d = m.deep(p); if (Math.abs(p.z - m.out[1]) < 2.6 && d > -1.4 && d < 3) { k = d; go = () => { from = i; n = 0; draw(); return [...S_IN, 0, -1]; }; } });
      if (t < 0) { const v = clamp((k + 1.1) / 1.1); if (v > 0) { post.dim(v * .75); dim = true; } else if (dim) { post.dim(0); dim = false; } if (k < 0 || !go || G.fight) return; t = 0; to = go(); mount(false); }
      const was = t; t += dt; if (was < .16) { post.dim(Math.min(1, .75 + t * 1.8)); if (t < .16) return; const vx = Math.hypot(hero.vx, hero.vz); place(to[0], to[1]); hero.dx = to[2]; hero.dz = to[3]; hero.vx = to[2] * vx; hero.vz = to[3] * vx; moveCamera(1); ways.forEach((_, i) => L?.goal(i, 1, true)); save(); return; }
      post.dim(1 - clamp((t - .2) / .45)); dim = true; if (t > .7) t = -1;
    } }; return self; }
