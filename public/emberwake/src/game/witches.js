// The three witches and the two ghosts of the Twisted Treeline: their numbers, where they stand, and what the blow of their own looks like. `move`/`spit` is that blow, always shown on the ground first. `own`: a caster's second blow that hits like that of any other
// The Bramble Witch sends a line of thorns along the ground. The Candle Witch lets fire break out where she stood and then on both sides of it. The Raven Witch goes up in birds and comes down where she stood. The Drowned Bride wails in a cone. The Gaoler swings his chain, and from further off throws the hook and flies after it
import * as THREE from 'three';
import { FOES2, makeIce } from './foes2.js';
const drop = ['root', 'herb', 'mushroom'], witch = { see: 12, reach: 8, r: .55, h: 3.2, act: .3, shot: true, magic: true, glow: 1, drop };
Object.assign(FOES2, {
  briar: { ...witch, name: 'Bramble Witch', hp: 210, speed: 2.7, dmg: 22, poise: 60, tell: .95, rec: 1.35, light: '#ff4450', ball: 'bramble', bolt: 11, hand: [1, -.5, 1.8], move: { own: 1, chance: .45, shape: 'ice', thorns: 1, range: 9.5, width: 2, dmg: 26, tell: 1.15, act: .4, rec: 1.6 }, embers: 24 },
  candlew: { ...witch, name: 'Candle Witch', hp: 240, speed: 2.2, dmg: 20, poise: 75, tell: 1.05, rec: 1.5, r: .75, light: '#ffb040', ball: 'boltE', bolt: 9, hand: [1, .5, 1.8], move: { own: 1, chance: .45, shape: 'storm', vents: 1, range: 1.9, dmg: 24, tell: 1.2, act: .4, rec: 1.8 }, embers: 26 },
  raven: { ...witch, name: 'Raven Witch', hp: 190, speed: 3.3, dmg: 19, poise: 50, tell: .85, rec: 1.2, light: '#b060ff', ball: 'boltB', bolt: 12, fan: 3, hand: [1, -.4, 1.8], move: { own: 1, chance: .4, shape: 'circle', burst: true, range: 2.5, dmg: 26, tell: 1.15, act: .35, rec: 1.7 }, embers: 24 },
  bride: { ...witch, name: 'Drowned Bride', hp: 180, speed: 2.6, dmg: 21, poise: 50, h: 3.6, tell: 1, rec: 1.4, light: '#40f4e0', ball: 'lantern', bolt: 10, hand: [1.2, 0, 1.8], move: { own: 1, chance: .5, shape: 'cone', wail: 1, range: 8.5, arc: 52, dmg: 25, tell: 1.25, act: .35, rec: 1.7 }, embers: 24 },
  gaoler: { name: 'Gaoler', hp: 380, speed: 2.4, dmg: 29, see: 12, reach: 3.2, r: .95, h: 4.2, poise: 115, tell: 1.15, act: .25, rec: 1.6, shape: 'cone', range: 3.9, arc: 150, heavy: true, turn: 2.8, glow: .9, light: '#64f03c', spit: { from: 4, to: 9, cool: 7, shape: 'dash', range: 8.5, width: 2.1, dmg: 31, tell: 1.15, act: .45, rec: 1.8 }, drop, embers: 30 } });
// open places away from the camps that were there. They come after the land is laid out, so nothing in it moves
export const COVEN = [[30, -12, 'briar'], [36, -61, 'candlew'], [-18, -96, 'raven'], [-36, -27, 'bride'], [24, -165, 'gaoler']].map(([x, z, k]) => ({ x, z, r: 3.4, kinds: [k], want: k }));
export function makeOwn(G) {
  let thorns = null, late = []; const make = () => { thorns = makeIce(G); const m = thorns.mesh, y = m.geometry.attributes.position, c = m.geometry.attributes.color; m.name = 'thorns'; for (let i = 0; i < y.count; i++) { const k = y.getY(i); c.setXYZ(i, .16 + k * .9, .05 + k * .08, .09 + k * .12); } m.material.emissive = new THREE.Color('#60101c'); return thorns; };
  return {
    ready() { thorns || make(); },
    run(o) { (thorns || make()).run(o); },
    // three fires: one where she stood, then one on each side of it, across the line between the two
    fire(f, m, ground) { const v = (x, z, t) => { if (Math.abs(G.world.heightAt(x, z) - f.p.y) < 1.8) ground.vent(x, z, m.range, t, m.dmg, f); }; v(m.x, m.z, .02); for (const s of [-1, 1]) v(m.x + f.dz * s * 3.5, m.z - f.dx * s * 3.5, .85); },
    wail(f, m) { for (let i = 0; i < 5; i++) late.push({ t: i * .05, x: f.p.x + f.dx * (1.4 + i * 1.6), z: f.p.z + f.dz * (1.4 + i * 1.6), r: .7 + i * .62 }); G.fx.pulse({ x: f.p.x, y: f.p.y + 1.6, z: f.p.z }, f.d.light, 3, 9); G.audio.sfx('wisp', { pitch: .45, vol: 1, pan: G.pan(f.p) }); G.shake(.3); },
    clear() { thorns?.clear(); late = []; },
    update(dt) { thorns?.update(dt); late = late.filter(q => { if ((q.t -= dt) > 0) return true; G.fx.flat({ x: q.x, y: G.world.heightAt(q.x, q.z) + .12, z: q.z }, q.r, 5, '#40f4e0', .6, 0, 1, .14); return false; }); } };
}
