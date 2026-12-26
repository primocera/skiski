// The people of Locke Town. They stand where the land says (spots.people), look a little towards her when she comes near, and talk. No goods and no quests yet.
// createTown({ sprites, ui, H, G, TALK, mount }): enter(id, world) on every change of land, spots(add) for the use button, update() once a frame
import { createTock } from './tock.js';
export const FOLK = { vane: ['Doctor Vane', .66], harl: ['Harl One-Arm', .70], pim: ['Pim Cages', .68], wick: ['Old Wick', .68], tock: ['Tock', .58], nemo: ['The Masked One', 1, 'maskman'] }; // name, size, drawing
export function createTown({ sprites, ui, H, G, TALK, mount }) {
  let here = [], who = null; const tock = createTock({ sprites, H, G, talk: (a, done) => talk({ s: { who: 'tock' }, a }, done) });
  function enter(id, world) { for (const p of here) p.a.remove(); here = []; who = null; tock.leave(); if (id !== 'locke') return; const l = world.spots.people; tock.enter(world);
    for (const s of l) { const a = sprites.make(FOLK[s.who][2] || 'lockefolk'); a.scale = FOLK[s.who][1]; a.glow = .3; a.group.position.set(s.x, world.heightAt(s.x, s.z), s.z); a.setAnim(s.who, { loop: true, speed: .9 + here.length * .05 }); a.face(s.face.x, s.face.z); here.push({ s, a }); } }
  const talk = (p, then) => { mount(false); G.paused = true; who = p; p.a.setAnim(p.s.who + 'T', { loop: true }); ui.talk(p.s.who, FOLK[p.s.who][0], TALK[p.s.who], () => { G.paused = false; if (who === p) who = null; p.a.setAnim(p.s.who, { loop: true }); then?.(); }); };
  return { enter, tock, get people() { return here; },
    spots(add) { for (const p of here) if (!p.a.waiting) add(p.s, 2.4, 'Talk', () => talk(p), .5); tock.spots(add); },
    update() { for (const { s, a } of here) { const x = H.p.x - s.x, z = H.p.z - s.z, l = Math.hypot(x, z) || 1, k = l < 9 ? .8 : 0; a.face(s.face.x + x / l * k, s.face.z + z / l * k); } tock.update(); } };
}
