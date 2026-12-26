// The WANTED board of Locke Town: five rare people, one in each land of chapter 3 and after. She takes one poster at a time, looks for them, and is paid at the board.
// createWanted({ S, G, H, ui, sprites, audio, save, pre }): spots(add), quest() for the line at the top, target() for the arrow, update(dt) once a frame, enter(id)
import { still } from '../sprites/raster.js';
export const WANTED = [
  { id: 'widow', name: 'The Lantern Widow', land: 'grove', where: 'Twisted Treeline', x: 40, z: -58, pay: 400, say: 'She leads travellers off the path with her light' },
  { id: 'caller', name: 'The Storm Caller', land: 'waste', where: 'Storm Plain', x: 8, z: -98, pay: 500, say: 'He asked the sky for rain. It answered too well' },
  { id: 'binder', name: 'The Sword Binder', land: 'swords', where: 'Graveyard of Swords', x: -13, z: -83, pay: 600, say: 'He robs the fallen. The blades follow him' },
  { id: 'dancer', name: 'The Ember Dancer', land: 'ash', where: 'Burning Sands', x: -19, z: -47, pay: 700, say: 'Three villages burned while she danced' },
  { id: 'astronomer', name: 'The Last Astronomer', land: 'skyland', where: 'Sky Ruins', x: 20, z: -56, pay: 900, say: 'He counts the stars and puts them out' }];
export function createWanted({ S, G, H, ui, sprites, audio, save }) {
  const W = S.want ||= { on: '', won: {}, paid: {} }, now = () => WANTED.find(w => w.id === W.on), faces = {}; let land = '', kills = 0, me = null, drawn = null;
  const face = async w => { if (faces[w.id]) return faces[w.id]; drawn ||= import('../sprites/wanted.js'); const d = (await drawn)[w.id], n = 132, a = still(d, { w: n, h: n, cx: n / 2, cy: 168, scale: .92, view: .2, yaw: .28 }), c = document.createElement('canvas'); c.width = c.height = n; c.getContext('2d').putImageData(new ImageData(a, n, n), 0, 0); return faces[w.id] = c; };
  function board() { if (G.fight) return; for (const w of WANTED) if (W.won[w.id] && !W.paid[w.id]) { W.paid[w.id] = 1; S.embers += w.pay; audio.sfx('treasure'); ui.toast(`${w.name}: ${w.pay} embers`, 'ember'); save(); }
    ui.posters(() => WANTED.map(w => ({ ...w, face: () => face(w), state: W.paid[w.id] ? 'done' : W.on === w.id ? 'on' : '', take() { W.on = W.on === w.id ? '' : w.id; audio.sfx('ui'); save(); } }))); }
  return { WANTED, W, board, now,
    enter(id) { land = id; me = null; const w = now(); if (w && w.land === id) sprites.pre(w.id); },
    spots(add) { if (land === 'locke') add(G.world.spots.board, 3.4, 'Read the board', board, .6); },
    quest() { const w = now(); if (w) return w.land === land ? { id: 'want', text: 'Find ' + w.name.replace('The', 'the'), at: 'want' } : land === 'locke' ? { id: 'want', text: `${w.name}: ${w.where}`, at: 'want' } : null; return land === 'locke' && WANTED.some(w => !W.paid[w.id]) ? { id: 'want', text: WANTED.some(w => W.won[w.id] && !W.paid[w.id]) ? 'Your reward waits at the board' : 'Read the WANTED board', at: 'want' } : null; },
    target() { const w = now(); return w && w.land === land ? me && me.st !== 'die' ? me.p : w : land === 'locke' && !w ? G.world.spots.board : null; },
    update() { const w = now(); if (!w || w.land !== land) return; if (me && me.st === 'die') { me = null; W.won[w.id] = 1; W.on = ''; audio.sfx('treasure'); ui.banner(w.name, 'The board in Locke Town pays'); save(true); return; }
      if (me && !G.foes.list.includes(me)) me = null; if (!me) me = G.foes.list.find(f => f.kind === w.id && f.st !== 'die') || null; if (!me && G.started && !G.calm && H.st !== 'dead' && Math.hypot(H.p.x - w.x, H.p.z - w.z) < 30) { me = G.foes.spawn(w.id, w.x, w.z, null); me.dz = 1; } } };
}
