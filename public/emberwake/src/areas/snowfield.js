// The snowfield before the frozen lake: the last straight stretch of the way (cliff.js) opens to both sides between the two walls. Three camps, frosted firs, and Ulf with his rabbits. Places in the coordinates of the Highlands; the shape in those of cliff.js.
import { noise, clamp, smooth } from './engine.js';
import { L } from '../world/tex.js';
const { abs, max, min, hypot } = Math, X = -2.8, Z = -78.9; // what cliff.js calls OFF
export const field = (x, z) => max(abs(x + 1) - 34 + (noise(z * .3, 24) - .5) * 5, z + 110.5 + (noise(x * .35, 27) - .5) * 2.4, -131 - z + (noise(x * .3, 43) - .5) * 4, min(9.5 - abs(x + 3), -123.6 - z)); // below 0: snow she walks on. The bank behind the old way stays
export const apart = z => 13 * smooth(-103, -112, z); // the walls step back here
const w = (x, z) => ({ x: x + X, z: z + Z }), K = w(8.6, -114.6), PEN = { ...w(12, -115.2), r: 1.3 }, MID = { ...w(13.8, -119.5), rx: 7.5, rz: 7 };
export const fieldCamps = [{ ...w(-17.5, -118), r: 2.6, kinds: ['knell', 'knell'] }, { ...w(-29, -123), r: 2.6, kinds: ['orc', 'orc*'] }, { ...w(30.5, -126), r: 2.6, kinds: ['knell', 'orc'] }];
export const ULF = { land: 'high', key: 'snowrabbits', who: 'ulf', actor: 'viking', name: 'Ulf', beast: 'snowrabbit', scale: .8, KEEPER: K, PEN, MEADOW: MID, HOMES: [[13, -121], [17.5, -117.5], [17.6, -123], [10.8, -125], [14.3, -126.2]].map(p => { const q = w(...p); return [q.x, q.z]; }), DAYS: ['Snow', 'Frost', 'Flake', 'Drift', 'Gary'], PAY: 140, food: null, back: 'Back to Ulf', all: 'All five. Back to Ulf', title: 'All five of them', paid: '140 embers',
  SAY: {
    ask: ['White rabbits. White snow. I did not think this through.', 'Ulf. I have five: Snow, Frost, Flake, Drift and Gary. They are out there. Probably.', 'I am loud in these boots. Take the net and walk softly.', 'Look for the ears.'],
    wait: n => [n ? `${n} in the basket. ${5 - n} still pretending to be weather.` : 'None yet. I once greeted a snowdrift for an hour.', 'When one sits up, stand still. It thinks you are a tree.'],
    done: ['Snow, Frost, Flake, Drift. And Gary. Gary is never sorry.', 'Here, 140 embers. The lake is that way. It is also white.'],
    after: ['I let them out again. They looked at me.', 'Do not tell me where they are. I like to guess.'] } };
export function dress({ kit, map, trees, r, lantern, basket }) { // r: a die of its own
  const y = map.ground; basket(kit(PEN.z - Z, PEN.x - X), PEN.x - X, y(PEN.x - X, PEN.z - Z), PEN.z - Z, PEN.r - .12); map.solids.push({ x: PEN.x - X, z: PEN.z - Z, r: 1.25 }, { x: K.x - X, z: K.z - Z, r: .45 });
  { const x = K.x - X - 1.5, z = K.z - Z - .9, g = y(x, z), k = kit(z, x); k.rod([x, g - .3, z], [x, g + 1.7, z], .07, '#3f2d24', L.bark); lantern(k, x, g + 1.72, z); map.solids.push({ x, z, r: .2 }); }
  const free = (x, z, d) => [...fieldCamps, MID].every(c => hypot(x + X - c.x, z + Z - c.z) > d) && abs(x + 3) > 10.5, fir = (x, z, s) => trees.push({ k: 'pine', x, z, s, sy: 1.1 + r() * .3, ry: r() * 6, tone: r(), lean: [.05, .02] });
  for (let i = 0, n = 0; i < 900 && n < 30; i++) { const x = -40 + r() * 79, z = -112 - r() * 23, d = field(x, z); if (d < .5 || d > 3.4 || abs(x + 3) < 7 || trees.some(t => t.k === 'pine' && hypot(t.x - x, t.z - z) < 2.1)) continue; fir(x, z, .85 + r() * .6); n++; } // on the bank all round
  for (let i = 0, n = 0; i < 400 && n < 9; i++) { const x = -32 + r() * 62, z = -115 - r() * 13, d = field(x, z); if (d > -1.2 || !free(x, z, 5.5) || trees.some(t => t.k === 'pine' && hypot(t.x - x, t.z - z) < 2.6)) continue; fir(x, z, .6 + r() * .35); map.solids.push({ x, z, r: .5 }); n++; }
  for (let i = 0; i < 26; i++) { const x = -33 + r() * 64, z = -112 - r() * 19, s = .2 + r() * r() * .7; if (field(x, z) > .6 || !free(x, z, 3.4)) continue; kit(z, x).rock(x, y(x, z) + s * .15, z, s, .85, i * 1.3, '#616876'); if (s > .34) map.solids.push({ x, z, r: s * .85 }); }
}
