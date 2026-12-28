// Three riddles nobody explains: torches in the right order (Beacon Hills), a stone figure who does not look where she should (Highlands), a door that opens at night (Millrace). No text, no marker, no line at the top. Stones and places: riddle-places.js.
// createRiddles({ S, G, H, audio, fx, save, give, rest, later }): spots(add) for the use button, update(dt) once a frame. S.riddles[land]: 1 the barrow is open, 2 the chest is empty
import { PLACES, postTop } from './riddle-places.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export function createRiddles({ S, G, H, audio, fx, save, give, rest, later }) {
  const R = S.riddles ||= {}; let w = null, id = '', P = null, lit = [], fire = [], wrong = 0, door = 0, lid = 0, at = 0, slept = false, grind = 0;
  const near = (p, r) => Math.hypot(H.p.x - p[0], H.p.z - p[1]) < r, pt = (p, y = 0) => ({ x: p[0], y: w.y(p[0], p[1]) + y, z: p[1], clone() { return pt(p, y); } });
  function solve() { R[id] = 1; audio.sfx('gate'); G.shake(.35); later(() => { audio.sfx('slam', { pitch: .8, vol: .5 }); }, 1.5); save(); }
  function enter(o, land) { w = o; id = land; P = PLACES[id]; const n = R[id] || 0; lit = n ? [1, 2, 3, 4] : []; fire = (P.posts || []).map(() => n ? 1 : 0); wrong = 0; door = n ? 1 : 0; lid = n > 1 ? 1 : 0; at = P.from ? n ? P.to[0] : P.from[0] : 0; slept = false; if (P.fire) G.world.pin = null; w.door(door); w.lid(lid); w.move?.(at, !!n);
    // the figure is the only thing here that can stand somewhere else
    if (P.from && !w.solid) { w.solid = 1; const W = G.world, own = W.collide; W.collide = (p, r = .35) => { own(p, r); const x = p.x - at, z = p.z - P.from[1], d = Math.hypot(x, z), m = .62 + r; if (d < m) { p.x = at + (d ? x / d : -1) * m; p.z = P.from[1] + (d ? z / d : 0) * m; } return p; }; } }
  function light(i) { const n = P.posts[i][2]; audio.sfx('beacon', { vol: .5, pitch: 1 + lit.length * .12 }); fx.ember(pt(P.posts[i], postTop(n))); lit.push(n); if (lit.some((v, k) => v !== k + 1)) { wrong = .7; return; } if (lit.length === 4) later(() => { if (id === 'hills') solve(); }, .9); }
  function open() { R[id] = 2; const c = P.gift; audio.sfx('chest'); fx.ember(pt([P.door[0], P.door[1] - .4], .5)); S.embers += c.embers; for (const k in c.items) give(k, c.items[k]); later(() => audio.sfx('treasure'), .3); save(); }
  const away = () => G.world.wide || G.world.chase || G.world.awake; // the hills are up and walking
  return { get at() { return at; }, get lit() { return lit; }, get door() { return door; },
    spots(add) { if (!w || away() || G.fight) return; const q = p => ({ x: p[0], z: p[1] });
      if (door > .9 && R[id] !== 2) add(q([P.door[0], P.door[1] + .3]), 1.7, 'Open', open, 1);
      if (P.posts && !R[id] && wrong <= 0 && lit.length < 4) P.posts.forEach((p, i) => lit.includes(p[2]) || add(q(p), 1.35, 'Light', () => light(i)));
      if (P.fire) add(q(P.fire), 1.9, 'Rest', () => { rest(); slept = !slept; G.world.pin = slept ? 1 : null; }); },
    update(dt) {
      const o = G.world.riddle; if (!o) { w = null; return; } if (o !== w) enter(o, G.region); w.group.visible = !away() && near(P.door, 40); if (!w.group.visible && !slept) return;
      if (P.posts) { if (wrong > 0 && (wrong -= dt) <= 0) { P.posts.forEach((p, i) => { if (lit.includes(p[2])) fx.dust(pt(p, postTop(p[2]))); }); lit = []; audio.sfx('deny', { pitch: .6 }); } if (!R[id] && lit.length && !near(P.stone, 30)) lit = []; let sum = 0; P.posts.forEach((p, i) => { fire[i] += clamp((lit.includes(p[2]) ? 1 : 0) - fire[i], -dt * 5, dt * 3); w.torch(i, fire[i]); sum += fire[i]; });
        const U = w.U; U.uDyn.value[2].set(P.stone[0], w.y(...P.stone) + 1.6, P.stone[1], 8.5); U.uDynC.value[2].setRGB(1.5, .72, .27).multiplyScalar(sum * .3 * (.95 + .05 * Math.sin(G.T * 11))); }
      // she leans against the figure and it moves along the groove, both ways, as long as it has not found its place
      if (P.from && !R[id]) { const x = at - H.p.x, z = H.p.z - P.from[1], go = Math.abs(z) < .5 && Math.abs(x) < 1.1 && Math.abs(x) > .3 && Math.abs(H.vx) > 1 && Math.abs(H.vx) > Math.abs(H.vz) * 1.3 && Math.sign(H.vx) === Math.sign(x) && !H.mount && H.st === 'free' ? Math.sign(x) : 0, was = at; if (go) at = clamp(at + go * dt * .85, P.from[0], P.to[0]); if (at !== was) { w.move(at, false); if ((grind -= dt) <= 0) { grind = .5; audio.sfx('slam', { pitch: .55, vol: .22 }); fx.dust({ x: at - go * .5, y: H.p.y, z: P.from[1] }); } }
        if (at >= P.to[0] - .01) { at = P.to[0]; w.move(at, true); G.world.pulse?.(at + .9, H.p.y + 1.4, P.from[1], '#bfe8ff', 2.4, 7); audio.sfx('slam', { pitch: .8, vol: .6 }); solve(); } }
      // the door in the Millrace knows the hour. There the hour hangs on the place; whoever rests at the small fire waits for the evening, and once more for the morning
      if (P.fire) { if (slept && !near(P.fire, 40)) { slept = false; G.world.pin = null; } if (!R[id] && G.world.night > .92 && near(P.door, 16)) solve(); }
      const d = R[id] ? 1 : 0, was = door; door += clamp(d - door, -dt, dt / 1.7); if (door !== was) { w.door(door); if (was === 0) fx.dust(pt(P.door)); } const l = R[id] === 2 ? 1 : 0; if (lid !== l) { lid = clamp(lid + dt * 2.2, 0, l); w.lid(lid * lid * (3 - 2 * lid)); }
    } };
}
