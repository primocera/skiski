// Chapter 2: the numbers of the northern foes, what arrows leave behind on anyone, and the ice that runs along the ground.
import * as THREE from 'three';
export const FOES2 = {
  // shape 'ice': both fists down, and spikes run away from them in a straight line. `near`: a swing for whoever stands under it
  rimehorn: { name: 'Rimehorn', hp: 290, speed: 2.3, dmg: 26, see: 10, reach: 6, r: .95, h: 3.7, poise: 95, tell: 1.15, act: .2, rec: 1.35, shape: 'ice', range: 8, width: 2.1, heavy: true, near: { dist: 2.7, chance: .5, shape: 'cone', range: 3.2, arc: 130, dmg: 20, tell: .8 }, drop: ['root', 'herb', 'mushroom'], embers: 22 },
  // shape 'dash': it goes along the shown line itself. `feat`: its one great move (feats.js), `cool` seconds apart
  griffin: { name: 'Griffin', hp: 260, speed: 3, dmg: 26, see: 11, reach: 6.4, r: .95, h: 3.2, poise: 115, tell: 1.05, act: .5, rec: 1.7, shape: 'dash', range: 8.5, width: 2.2, heavy: true, near: { dist: 3, chance: .5, shape: 'cone', range: 3.1, arc: 110, dmg: 20, tell: .75, act: .18, rec: 1.1 },
    feat: { kind: 'sky', cool: 13, aloft: 1.35, follow: 9.5, tell: 1, range: 2.7, dmg: 30, rest: 2 }, drop: ['root', 'herb', 'mushroom'], embers: 22 },
  // `shield`: from the front it stops blows while he only stands or walks. `turn`: how fast he can follow somebody round him, in radians a second
  orc: { name: 'Ice orc', hp: 200, speed: 3.8, dmg: 22, see: 10, reach: 2.5, r: .7, h: 3.3, poise: 70, tell: .8, act: .16, rec: 1.15, shape: 'cone', range: 3.1, arc: 110, shield: true, turn: 3.2, turns: true,
    feat: { kind: 'cry', cool: 15, near: 9, tell: 1, time: 6, speed: 1.3, dmg: 1.25, quick: .8 }, drop: ['root', 'herb', 'mushroom'], embers: 18 },
  // `ahead`: the circle lies where the club comes down, not round his feet
  ogre: { name: 'Frost ogre', hp: 520, speed: 1.9, dmg: 38, see: 11, reach: 4.4, r: 1.2, h: 4.9, poise: 150, tell: 1.5, act: .2, rec: 1.7, shape: 'circle', range: 2.7, ahead: 3.3, heavy: true, near: { dist: 3.4, chance: .55, shape: 'cone', range: 4, arc: 200, dmg: 30, tell: 1.05, act: .2, rec: 1.4 },
    feat: { kind: 'breath', cool: 14, tell: 1.6, range: 6.6, arc: 64, dmg: 18, blow: .7, hits: .45, chill: 2.5 }, drop: ['root', 'herb', 'mushroom'], embers: 34 },
};

// the casters: the ones of the winter are the same creatures ('orc*', 'ogre*' in a camp), who keep their distance and throw light at her
const cast = (d, o) => ({ ...d, shot: true, near: undefined, heavy: d.heavy, ...o });
FOES2['orc*'] = cast(FOES2.orc, { name: 'Ice orc caster', reach: 7.5, dmg: 20, tell: .95, rec: 1.5, bolt: 10 });
FOES2['ogre*'] = cast(FOES2.ogre, { name: 'Frost ogre caster', reach: 8, dmg: 26, tell: 1.25, rec: 1.7, bolt: 9, fan: 3 });
FOES2.mage = { name: 'Hooded mage', hp: 130, speed: 2.9, dmg: 22, see: 12, reach: 8, r: .5, h: 1.9, poise: 40, tell: .9, act: .3, rec: 1.3, shot: true, bolt: 10.5, drop: ['root', 'herb', 'mushroom'], embers: 18 };

// Wreckback on the Frozen Lake: a wreck in the ice until she is near (`wake`; `hides`: nobody can aim at it before; `cracks`: how wide the ice breaks). `crab`: it comes sideways. `ridge`: where the claw ends the ice goes on in a line
FOES2.wreck = { name: 'Wreckback', hp: 620, speed: 2.1, dmg: 32, see: 5, reach: 3.6, r: 1.3, h: 5, poise: 150, tell: 1.25, act: .24, rec: 1.7, shape: 'cone', range: 4, arc: 130, ridge: { len: 4, width: 1.8, dmg: 22 }, heavy: true, turn: 3, wake: 1.7, light: '#ffb84a', hides: true, cracks: 2.4, crab: true, skin: S => S.own?.harpoon ? 'wreckB' : 'wreck', drop: ['root', 'herb', 'mushroom'], embers: 40 };

// Knell, the ram of the Highlands. `ring`: the sound of its horns when it paws. `daze`: how long it stands stunned when a stone, a tree or a ledge stops its charge
FOES2.knell = { name: 'Knell', hp: 190, speed: 3.2, dmg: 24, see: 8, reach: 4.6, r: .7, h: 1.9, poise: 75, tell: 1.05, act: .62, rec: 1.4, shape: 'dash', range: 10, width: 1.8, ring: 'tell', daze: 2.4, drop: ['root', 'herb', 'mushroom'], embers: 18 };

// the storm plain. `move`: his second blow, now and then: a strike of lightning out of the staff on the place where she stood. `bolt`: how fast the ball flies, `ball`: how it looks, `hand`: ahead, aside, up
FOES2.shaman = { name: 'Horned shaman', hp: 190, speed: 2.7, dmg: 24, see: 12, reach: 8, r: .65, h: 3.9, poise: 60, tell: 1, act: .3, rec: 1.45, shot: true, magic: true, light: '#30e8a0', bolt: 10, ball: 'lantern', hand: [1.1, .7, 3], move: { chance: .4, shape: 'storm', range: 2.1, dmg: 26, tell: 1.25, act: .3, rec: 1.7 }, drop: ['root', 'herb', 'mushroom'], embers: 20 };
// the burning sands. Both fists come down ahead of it, and where the shown red places are the ground breaks open right after. `vents`: [ahead, aside], `late`: seconds after the fists
FOES2.firegolem = { name: 'Fire golem', hp: 330, speed: 1.7, dmg: 28, see: 11, reach: 4.2, r: 1.25, h: 4.9, poise: 120, tell: 1.4, act: .25, rec: 1.8, shape: 'circle', range: 2.4, ahead: 2.7, heavy: true, glow: .3, turn: 2.4, lava: { vents: [[5.6, 0], [5, -3], [5, 3]], range: 1.45, late: .8, dmg: 20 }, drop: ['root', 'herb', 'mushroom'], embers: 24 };

// the glowing wood: between the bone wood and the highlands. `glow`: how much light they give off themselves
{ const drop = ['root', 'herb', 'mushroom'], glow = .55;
  FOES2.stonebig = { name: 'Stone golem', hp: 270, speed: 1.8, dmg: 25, see: 10, reach: 4, r: 1.25, h: 5, poise: 110, tell: 1.3, act: .2, rec: 1.7, shape: 'circle', range: 2.5, ahead: 2.7, heavy: true, turn: 2.6, glow, drop, embers: 21 };
  FOES2.stone = { name: 'Small stone golem', hp: 130, speed: 2.4, dmg: 19, see: 9, reach: 2.6, r: .8, h: 3, poise: 65, tell: 1, act: .2, rec: 1.4, shape: 'circle', range: 2, ahead: 1.5, heavy: true, glow, drop, embers: 13 };
  FOES2.wolfbig = { name: 'Wolf leader', hp: 220, speed: 3.4, dmg: 23, see: 11, reach: 3.2, r: 1, h: 5, poise: 85, tell: .95, act: .2, rec: 1.4, shape: 'cone', range: 3.8, arc: 120, heavy: true, turn: 3.4, glow, drop, embers: 19 };
  FOES2.wolf = { name: 'Red wolf', hp: 85, speed: 4.2, dmg: 16, see: 10, reach: 4.6, r: .65, h: 2.6, poise: 30, tell: .8, act: .35, rec: 1.3, shape: 'dash', range: 6, width: 1.5, glow, drop, embers: 10 };
  FOES2.ghostbig = { name: 'Hooded ghost', hp: 180, speed: 2.5, dmg: 21, see: 12, reach: 7.5, r: .8, h: 5, poise: 60, tell: 1.1, act: .3, rec: 1.6, shot: true, magic: true, light: '#30e880', bolt: 9.5, ball: 'lantern', fan: 3, glow, drop, embers: 18 };
  FOES2.ghost = { name: 'Small ghost', hp: 80, speed: 3.2, dmg: 16, see: 10, reach: 2.4, r: .5, h: 3.4, poise: 30, tell: .85, act: .18, rec: 1.3, shape: 'cone', range: 2.9, arc: 100, glow, drop, embers: 10 }; }

// the two of the town in the Twisted Treeline. The brute: the fist comes down ahead of him, and from further off he spits (`spit`, its own blow, `cool` seconds apart) on the place where she stands; what lands there stays as a pool that burns. The masked one keeps his distance and throws vials (`vial`) out of his chest
{ const drop = ['root', 'herb', 'mushroom'];
  FOES2.vat = { name: 'Vat brute', hp: 360, speed: 1.9, dmg: 30, see: 11, reach: 4, r: 1.2, h: 4.8, poise: 120, tell: 1.35, act: .22, rec: 1.7, shape: 'circle', range: 2.4, ahead: 2.5, heavy: true, turn: 2.6, glow: .7,
    spit: { from: 3.6, to: 9, cool: 7, shape: 'storm', range: 1.7, dmg: 20, tell: 1.1, act: .35, rec: 1.3, fly: .5, hand: [1.6, 1.2, 2.4], pool: { time: 5, dmg: 9, every: .9 } }, drop, embers: 25 };
  FOES2.masked = { name: 'Masked one', hp: 130, speed: 2.8, dmg: 22, see: 12, reach: 8, r: .5, h: 2.2, poise: 40, tell: .95, act: .3, rec: 1.35, shot: true, magic: true, light: '#5cf04c', bolt: 10, ball: 'lantern', vial: true, hand: [.6, -.35, 1.6], glow: .7, drop, embers: 18 }; }

// the five that came last to the Glowing Wood. The stumps stand asleep like dead wood until she is near (`wake`) and bite. The stag charges along the shown line, near by its lanterns flare all round. The hand slams down ahead, and from further off it sinks and bursts out where she stood (`burst`). The two mages throw: the reader fast blue light, the gourd three slow pink fires
{ const drop = ['root', 'herb', 'mushroom'];
  FOES2.stump = { name: 'Biting stump', hp: 95, speed: 3.6, dmg: 17, see: 5.5, reach: 2.3, r: .6, h: 1.8, poise: 35, tell: .8, act: .3, rec: 1.25, shape: 'cone', range: 2.8, arc: 100, wake: .7, light: '#4ce0e8', glow: .5, drop, embers: 10 };
  FOES2.stag = { name: 'Lantern stag', hp: 300, speed: 3.2, dmg: 28, see: 12, reach: 6.6, r: 1, h: 4.6, poise: 105, tell: 1.1, act: .5, rec: 1.6, shape: 'dash', range: 8.5, width: 2.3, heavy: true, near: { dist: 3.2, chance: .65, shape: 'circle', range: 3.6, dmg: 22, tell: 1.1, act: .3, rec: 1.4 }, glow: .55, drop, embers: 24 };
  FOES2.hand = { name: 'Root hand', hp: 290, speed: 2.4, dmg: 29, see: 11, reach: 4, r: 1, h: 4.4, poise: 110, tell: 1.2, act: .3, rec: 1.7, shape: 'circle', range: 2.4, ahead: 2.6, heavy: true, turn: 2.8, glow: .6, spit: { from: 4.2, to: 10, cool: 8, shape: 'circle', burst: true, range: 2.3, dmg: 26, tell: 1.15, act: .35, rec: 1.6 }, drop, embers: 24 };
  const mage = { speed: 2.8, see: 12, reach: 8, r: .5, poise: 45, act: .3, shot: true, magic: true, ball: 'lantern', glow: .6, drop };
  FOES2.moon = { ...mage, name: 'Moon reader', hp: 150, dmg: 23, h: 3, tell: .9, rec: 1.3, light: '#58b8ff', bolt: 12, hand: [1, -.5, 1.8], embers: 20 };
  FOES2.rot = { ...mage, name: 'Burnt gourd', hp: 160, dmg: 20, h: 3, tell: 1.1, rec: 1.6, light: '#ff4c98', bolt: 8.5, fan: 3, hand: [1.1, .6, 1.8], embers: 20 }; }

// the five of the WANTED board (wanted.js), each a small boss: a first blow and a second one for when she stands further off
{ const drop = ['root', 'herb', 'mushroom'], rare = { heavy: true, glow: .45, drop, embers: 40 }, mage = { ...rare, shot: true, magic: true, ball: 'lantern', speed: 2.8, see: 15, reach: 8.5, r: .6, h: 3.4, act: .3 };
  FOES2.widow = { ...mage, name: 'The Lantern Widow', hp: 800, dmg: 24, poise: 130, tell: .95, rec: 1.2, light: '#40e8c8', bolt: 10, fan: 5, hand: [-1.2, .6, 2.4], spit: { from: 0, to: 12, cool: 6.5, shape: 'circle', burst: true, range: 2.9, dmg: 28, tell: 1.05, act: .35, rec: 1.3 } };
  FOES2.caller = { ...mage, name: 'The Storm Caller', hp: 900, dmg: 24, speed: 2.4, h: 3.6, poise: 140, tell: .85, rec: .95, light: '#58c8ff', bolt: 12, fan: 3, hand: [1.6, .8, 2.6], move: { chance: .6, shape: 'storm', range: 2.1, dmg: 26, tell: .85, act: .3, rec: .95 }, spit: { from: 0, to: 12, cool: 7, shape: 'storm', range: 3.4, dmg: 32, tell: 1.25, act: .35, rec: 1.4 } };
  FOES2.binder = { ...rare, name: 'The Sword Binder', hp: 1000, dmg: 30, speed: 3.4, see: 14, reach: 3.6, r: .7, h: 3.6, poise: 160, tell: .75, act: .25, rec: 1, shape: 'cone', range: 4.4, arc: 150, spit: { from: 4, to: 11, cool: 4.5, shape: 'dash', range: 9, width: 2.4, dmg: 32, tell: .95, act: .45, rec: 1.2 } };
  FOES2.dancer = { ...rare, name: 'The Ember Dancer', hp: 1050, dmg: 30, speed: 4.6, see: 14, reach: 6.4, r: .6, h: 3.4, poise: 120, tell: .7, act: .4, rec: .8, shape: 'dash', range: 8, width: 2, near: { dist: 2.8, chance: .7, shape: 'circle', range: 3.3, dmg: 28, tell: .7, act: .22, rec: .9 }, light: '#ff9824' };
  FOES2.astronomer = { ...mage, name: 'The Last Astronomer', hp: 1250, dmg: 28, poise: 170, tell: .85, rec: 1, light: '#78c8ff', bolt: 11.5, fan: 7, hand: [-1.1, .8, 2.4], spit: { from: 0, to: 13, cool: 5.5, shape: 'circle', burst: true, range: 3.5, dmg: 34, tell: 1, act: .35, rec: 1.1 } }; }
// the storm plain: the Rodbearer rams his mast down ahead of him, near by he sweeps with it. The Long One drops its mouth on her, and from further off spits lightning on the place where she stood
// the ash land: the rollers come along the shown line as burning wheels. The mantis cuts, and near by cuts again with the other arm. The worm breathes fire ahead and bites who stands close. Dragonkin: the Blind Burner strikes with a wing and breathes from further off; the Swordgrave leaps with its teeth and cuts with the sword arm
{ const drop = ['root', 'herb', 'mushroom'];
  FOES2.bearer = { name: 'Rodbearer', hp: 340, speed: 2.2, dmg: 30, see: 12, reach: 4, r: 1, h: 5, poise: 115, tell: 1.3, act: .25, rec: 1.7, shape: 'circle', range: 2.6, ahead: 2.4, heavy: true, turn: 2.6, light: '#58c8ff', near: { dist: 3.2, chance: .5, shape: 'cone', range: 4.2, arc: 160, dmg: 24, tell: 1, act: .25, rec: 1.4 }, glow: .3, drop, embers: 26 };
  FOES2.long = { name: 'The Long One', hp: 380, speed: 2, dmg: 32, see: 13, reach: 4.6, r: 1.2, h: 6, poise: 120, tell: 1.3, act: .3, rec: 1.8, shape: 'circle', range: 2.4, ahead: 3.2, heavy: true, turn: 2.4, light: '#58c8ff', spit: { from: 4.6, to: 10, cool: 6, shape: 'storm', range: 2.1, dmg: 26, tell: 1.25, act: .35, rec: 1.6 }, glow: .3, drop, embers: 30 };
  FOES2.roller = { name: 'Slag roller', hp: 100, speed: 3, dmg: 20, see: 11, reach: 6.6, r: .7, h: 2, poise: 40, tell: .95, act: .6, rec: 1.5, shape: 'dash', range: 9, width: 1.9, light: '#ff8a30', glow: .4, drop, embers: 12 };
  FOES2.mantis = { name: 'Glass mantis', hp: 260, speed: 3.6, dmg: 26, see: 11, reach: 3.2, r: .9, h: 4.4, poise: 80, tell: .95, act: .25, rec: 1.35, shape: 'cone', range: 4, arc: 120, heavy: true, turn: 3.4, near: { dist: 2.8, chance: .5, shape: 'cone', range: 3.6, arc: 150, dmg: 20, tell: .7, act: .2, rec: 1.2 }, glow: .35, drop, embers: 22 };
  FOES2.worm = { name: 'Basalt worm', hp: 330, speed: 1.6, dmg: 24, see: 12, reach: 5, r: 1.1, h: 4, poise: 120, tell: 1.25, act: .6, rec: 1.8, shape: 'cone', range: 6.2, arc: 55, heavy: true, turn: 2.2, near: { dist: 2.9, chance: .7, shape: 'cone', range: 3.4, arc: 130, dmg: 28, tell: .95, act: .25, rec: 1.4 }, glow: .4, drop, embers: 26 };
  FOES2.burner = { name: 'Blind Burner', hp: 620, speed: 2.4, dmg: 34, see: 13, reach: 3.8, r: 1.5, h: 5.6, poise: 170, tell: 1.25, act: .25, rec: 1.6, shape: 'cone', range: 5, arc: 140, heavy: true, turn: 2.4, spit: { from: 3.4, to: 8.5, cool: 7, shape: 'cone', range: 8.5, arc: 58, dmg: 32, tell: 1.4, act: .8, rec: 2 }, glow: .35, drop, embers: 48 };
  FOES2.grave = { name: 'Swordgrave', hp: 440, speed: 3.2, dmg: 32, see: 12, reach: 5.6, r: 1.2, h: 4.4, poise: 130, tell: 1.15, act: .4, rec: 1.7, shape: 'dash', range: 7.5, width: 2.6, heavy: true, near: { dist: 3.4, chance: .7, shape: 'cone', range: 4.4, arc: 160, dmg: 28, tell: 1, act: .25, rec: 1.4 }, glow: .3, drop, embers: 36 }; }

// the Sky Ruins. The robe spins and its sleeves cut a ring all round it. The gate stamps ahead, and for whoever stands under it lightning fills the space between its legs for a whole second. The gargoyle swings the piece of wall on its chain and from further off leaps along the shown line
{ const drop = ['root', 'herb', 'mushroom'];
  FOES2.robe = { name: 'Empty robe', hp: 190, speed: 3.1, dmg: 24, see: 11, reach: 3.2, r: .6, h: 3.4, poise: 55, tell: 1.05, act: .4, rec: 1.5, shape: 'circle', range: 3.6, glow: .35, drop, embers: 20 };
  FOES2.gate = { name: 'Walking gate', hp: 480, speed: 1.6, dmg: 36, see: 12, reach: 4.6, r: 1.3, h: 5.6, poise: 150, tell: 1.45, act: .25, rec: 1.8, shape: 'circle', range: 2.5, ahead: 2.8, heavy: true, turn: 2.2, glow: .25, near: { dist: 2.9, chance: .75, shape: 'circle', range: 2.3, dmg: 28, tell: 1.25, act: 1, rec: 1.6 }, drop, embers: 34 };
  FOES2.gargoyle = { name: 'Chained gargoyle', hp: 340, speed: 2.4, dmg: 30, see: 12, reach: 3.7, r: 1.1, h: 4.2, poise: 110, tell: 1.15, act: .3, rec: 1.6, shape: 'cone', range: 4.4, arc: 170, heavy: true, turn: 2.8, glow: .3, spit: { from: 4.6, to: 8.5, cool: 7, shape: 'dash', range: 8, width: 2.6, dmg: 32, tell: 1.1, act: .55, rec: 1.7 }, drop, embers: 28 }; }

// the thousand swords. `wake`: they kneel like dead armour until she walks past (`see`), then the fire comes, the sword is pulled out of the ground and the fight begins after that many seconds
FOES2.suit = { name: 'Fallen armour', hp: 280, speed: 2.6, dmg: 27, see: 6.5, reach: 4.2, r: .7, h: 3.9, poise: 110, tell: 1.15, act: .22, rec: 1.7, shape: 'circle', range: 2.2, ahead: 3, heavy: true, turn: 2.8, near: { dist: 3.4, chance: .55, shape: 'cone', range: 4, arc: 170, dmg: 22, tell: .95, act: .22, rec: 1.4 }, wake: 1.7, light: '#ff6020', drop: ['root', 'herb', 'mushroom'], embers: 22 };

// the ones who tear a sword of the giants out of the ground: they reach far and are slow
FOES2.suitbig = { ...FOES2.suit, name: 'Giant sword bearer', hp: 420, speed: 2.1, dmg: 36, see: 7.5, reach: 7, poise: 150, tell: 1.45, rec: 2.1, range: 3, ahead: 5.6, turn: 2.2, near: { dist: 5, chance: .5, shape: 'cone', range: 7, arc: 150, dmg: 30, tell: 1.25, act: .22, rec: 1.8 }, wake: 2.1, embers: 32 };

// ---- what arrows leave behind. t.status.add('burn' | 'slow' | 'frost' | 'thorn', { dmg, time }); arrows.js reads burn, slow, freeze and thorn (seconds left) and frost (hits so far, 0 to 2)
const STEP = { burn: .5, thorn: .6 };
export function makeStatus(G, t, boss = false) {
  const s = { burn: 0, slow: 0, freeze: 0, thorn: 0, frost: 0, gen: 0, hit: { burn: 0, thorn: 0 }, tick: { burn: 0, thorn: 0 }, jump: 0,
    get on() { return s.burn > 0 || s.slow > 0 || s.freeze > 0 || s.thorn > 0; },
    get k() { return s.freeze > 0 ? 0 : s.slow > 0 ? boss ? .72 : .55 : 1; }, // how fast it still walks and rests; blows it has announced keep their time
    add(kind, o = {}) {
      if (t.st === 'die' || t.inv) return false;
      if (kind === 'burn') { s.burn = o.time || 4; s.hit.burn = (o.dmg || 20) * STEP.burn / s.burn; s.tick.burn = STEP.burn; }
      else if (kind === 'slow') s.slow = Math.max(s.slow, o.time || 3);
      else if (kind === 'frost') { if (s.freeze > 0) return true; s.slow = Math.max(s.slow, o.time || 3.5); if (boss) return true; if (++s.frost >= 3) { s.frost = 0; s.freeze = o.freeze || 2.2; t.frozen?.(); } }
      else if (kind === 'thorn') { s.thorn = o.time || 3.6; s.hit.thorn = (o.dmg || 14) * STEP.thorn / s.thorn; s.tick.thorn = STEP.thorn; s.gen = o.gen || 0; s.jump = .45; s.o = o; }
      else return false; return true;
    },
    clear() { s.burn = s.slow = s.freeze = s.thorn = s.frost = 0; },
    update(dt) {
      if (t.st === 'die' || t.st === 'rest') return s.clear();
      for (const k of ['burn', 'thorn']) if (s[k] > 0) { s[k] = Math.max(0, s[k] - dt); if ((s.tick[k] -= dt) <= 1e-4) { s.tick[k] += STEP[k]; t.hurt(s.hit[k], 0, 0, { dot: k, poise: .001, knock: 0 }); if (t.st === 'die') return s.clear(); } }
      // thorns reach for whoever stands close, twice at most
      if (s.thorn > 0 && s.jump > 0 && (s.jump -= dt) <= 0 && s.gen < 2) for (const n of G.targets()) if (n !== t && n.status && !(n.status.thorn > 0) && Math.hypot(n.p.x - t.p.x, n.p.z - t.p.z) < 3.4 + n.r) n.status.add('thorn', { ...s.o, gen: s.gen + 1 });
      s.slow = Math.max(0, s.slow - dt); if (!s.slow) s.frost = 0; s.freeze = Math.max(0, s.freeze - dt);
    } };
  return s;
}

// ---- ice: every spike in one draw call. `run` sends a line of it over the ground, `burst` puts a ring of it up
const MAX = 96, Q = new THREE.Quaternion(), E = new THREE.Euler(), M = new THREE.Matrix4(), P = new THREE.Vector3(), Z = new THREE.Vector3(), rnd = (a, b) => a + Math.random() * (b - a);
export function makeIce(G) {
  const geo = new THREE.ConeGeometry(.3, 1, 5, 1).translate(0, .5, 0).toNonIndexed(); geo.computeVertexNormals(); const y = geo.attributes.position, c = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) { const k = y.getY(i); c.set([.26 + k * .5, .5 + k * .42, .86 + k * .14], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, emissive: '#6fb4e8', emissiveIntensity: .6 }), MAX); mesh.name = 'ice'; mesh.frustumCulled = false; mesh.count = 1; mesh.setMatrixAt(0, M.makeScale(0, 0, 0)); G.scene.add(mesh); let warm = 3;
  const list = [], runs = [];
  const spike = (x, z, h, life = .8, lean = .3, dx = 0, dz = 1) => { if (list.length >= MAX) list.shift(); list.push({ x, z, y: G.world.heightAt(x, z), h, w: h * rnd(.8, 1.15), t: 0, life, rx: dz * lean + rnd(-.18, .18), rz: -dx * lean + rnd(-.18, .18), ry: rnd(0, 6) }); };
  return { mesh, list, runs, spike,
    // o: x, z, dx, dz, len, width, speed, dmg, src, red
    run(o) { runs.push({ speed: 14, s: .5, last: 0, y: G.world.heightAt(o.x, o.z), hit: false, ...o }); },
    burst(x, z, r, n = 14) { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-.15, .15), q = r * rnd(.55, .95); spike(x + Math.sin(a) * q, z + Math.cos(a) * q, rnd(.7, 1.4), rnd(.6, .9), .45, Math.sin(a), Math.cos(a)); } },
    clear() { runs.length = 0; for (const s of list) s.t = Math.max(s.t, s.life - .2); },
    update(dt) {
      const h = G.H;
      for (let i = runs.length; i--;) { const r = runs[i], s0 = r.s; r.s = Math.min(r.len, r.s + r.speed * dt); let stop = r.s >= r.len;
        while (r.last < r.s) { r.last += .5; const x = r.x + r.dx * r.last, z = r.z + r.dz * r.last, g = G.world.heightAt(x, z); P.set(x, g, z); G.world.collide(P, .3); if (Math.abs(g - r.y) > 1.1 || Math.hypot(P.x - x, P.z - z) > .35) { stop = true; break; } r.y = g; // a wall or an edge ends it
          for (let k = 0; k < 2; k++) { const q = (k ? 1 : -1) * rnd(.1, .42) * r.width; spike(x - r.dz * q, z + r.dx * q, rnd(.7, 1.25) + r.last * .05, rnd(.6, .85), .35, r.dx, r.dz); } if (Math.random() < .4) G.fx.dust({ x, y: g, z }); }
        const ox = h.p.x - r.x, oz = h.p.z - r.z, a = ox * r.dx + oz * r.dz, b = Math.abs(ox * -r.dz + oz * r.dx); if (!r.hit && a > s0 - .9 && a < r.s + .3 && b < r.width / 2 + h.r * .5) { const v = G.strike(r.dmg, r.src, null, !!r.red); r.hit = true; if (v === 'perfect') stop = true; }
        if (stop) runs.splice(i, 1); }
      let n = 0; for (let i = list.length; i--;) { const s = list[i]; s.t += dt; if (s.t >= s.life) { list.splice(i, 1); continue; } const u = Math.min(1, s.t / .09), d = Math.min(1, (s.life - s.t) / .22), k = u * (1.15 - .15 * Math.min(1, s.t / .2)) * d; M.compose(P.set(s.x, s.y - .08, s.z), Q.setFromEuler(E.set(s.rx, s.ry, s.rz, 'ZXY')), Z.set(s.w * (.5 + .5 * d), s.h * k, s.w * (.5 + .5 * d))); mesh.setMatrixAt(n++, M); }
      if (warm > 0 && !n) { warm--; mesh.count = 1; mesh.visible = true; return; } mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true;
    } };
}

// ---- lava that breaks out of the ground, and lightning out of the sky: splinters of rock with a hot foot in one draw call, bolts in another. Both are made when the first one who needs them is there
export function makeQuake(G) {
  const N = 72, geo = new THREE.ConeGeometry(.34, 1, 4, 2).translate(0, .5, 0).toNonIndexed(); geo.computeVertexNormals(); const y = geo.attributes.position, c = new Float32Array(y.count * 3); for (let i = 0; i < y.count; i++) { const k = y.getY(i); c.set(k < .25 ? [2.4, .62, .07] : k < .75 ? [.95, .13, .02] : [.05, .035, .05], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  const rock = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }), N), sky = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 2.6, 1.9), transparent: true, opacity: .95, depthWrite: false }), 60);
  rock.name = 'lava'; sky.name = 'storm'; for (const m of [rock, sky]) { m.frustumCulled = false; m.count = 1; m.setMatrixAt(0, M.makeScale(0, 0, 0)); G.scene.add(m); } let warm = 3;
  const list = [], vents = [], bolts = [], A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const zig = (a, b, n, wild) => { const p = [a.clone()]; for (let i = 1; i < n; i++) p.push(new THREE.Vector3().lerpVectors(a, b, i / n).add(A.set(rnd(-wild, wild), 0, rnd(-wild, wild) * .5))); p.push(b.clone()); return p; };
  return { rock, sky, vents, list, bolts,
    vent(x, z, r, time, dmg, src) { vents.push({ x, z, r, dmg, src, left: time, tell: G.tells.circle(x, z, r, time, { red: true }) }); },
    bolt(x, y0, z, from) { const to = new THREE.Vector3(x, y0, z), top = new THREE.Vector3(x + rnd(-1.4, 1.4), y0 + 13, z - rnd(1, 3)); bolts.push({ t: 0, life: .3, w: .17, p: zig(top, to, 8, .75) }); for (let i = 0; i < 2; i++) { const p = bolts.at(-1 - i).p, a = p[3 + i]; bolts.push({ t: 0, life: .2, w: .08, p: zig(a, A.set(a.x + rnd(1, 2.4) * (i ? 1 : -1), a.y - rnd(2, 4), a.z).clone(), 4, .4) }); } if (from) bolts.push({ t: 0, life: .22, w: .09, p: zig(from, top, 7, .5) }); while (bolts.length > 6) bolts.shift(); },
    clear() { for (const v of vents) v.tell.end(); vents.length = bolts.length = 0; for (const s of list) s.t = Math.max(s.t, s.life - .2); },
    update(dt) {
      const h = G.lure || G.H; for (let i = vents.length; i--;) { const v = vents[i]; v.left -= dt; if (v.left > 0) { if (Math.random() < dt * 14) { const a = rnd(0, 6.28), q = rnd(0, v.r); G.fx.ember({ x: v.x + Math.sin(a) * q, y: G.world.heightAt(v.x, v.z), z: v.z + Math.cos(a) * q }); } continue; } vents.splice(i, 1);
        const g = G.world.heightAt(v.x, v.z), p = { x: v.x, y: g + .2, z: v.z }; for (let k = 0; k < 9; k++) { const a = k * 2.4, q = v.r * Math.sqrt(k / 9) * .85, x = v.x + Math.sin(a) * q, z = v.z + Math.cos(a) * q; if (list.length >= N) list.shift(); const ht = (1.9 - q * .75) * rnd(.8, 1.2); list.push({ x, z, y: G.world.heightAt(x, z), h: ht, w: rnd(.8, 1.25), t: -k * .012, life: rnd(.7, 1), rx: Math.cos(a) * .4 * q, rz: -Math.sin(a) * .4 * q, ry: rnd(0, 6) }); }
        for (let k = 0; k < 3; k++) G.fx.ember(p); G.fx.ring(p, v.r + .4, .35); G.fx.pulse(p, '#ff6a20', 2.2, 7); G.audio.sfx('cinder', { pitch: .7, vol: .8, pan: G.pan(v) }); G.shake(.2);
        if (Math.hypot(h.p.x - v.x, h.p.z - v.z) < v.r + (h.r || .3) * .6 && Math.abs(h.p.y - g) < 1.6) { if (G.lure) G.lure.hit(v.src); else G.strike(v.dmg, v.src, null, true); } }
      let n = 0; for (let i = list.length; i--;) { const s = list[i]; s.t += dt; if (s.t >= s.life) { list.splice(i, 1); continue; } const u = Math.max(0, Math.min(1, s.t / .1)), d = Math.min(1, (s.life - s.t) / .3); rock.setMatrixAt(n++, M.compose(P.set(s.x, s.y - .08, s.z), Q.setFromEuler(E.set(s.rx, s.ry, s.rz, 'ZXY')), Z.set(s.w * (.4 + .6 * d), s.h * u * d, s.w * (.4 + .6 * d)))); }
      let m = 0; for (let i = bolts.length; i--;) { const b = bolts[i]; b.t += dt; if (b.t >= b.life) { bolts.splice(i, 1); continue; } const w = b.w * (b.t > .08 && b.t < .13 ? .35 : 1 - b.t / b.life * .7); for (let k = 0; k < b.p.length - 1 && m < 60; k++) { B.subVectors(b.p[k + 1], b.p[k]); const l = B.length(); sky.setMatrixAt(m++, M.compose(P.addVectors(b.p[k], b.p[k + 1]).multiplyScalar(.5), Q.setFromUnitVectors(UP, B.normalize()), Z.set(w, l * 1.04, w))); } }
      if (warm > 0 && !n && !m) { warm--; rock.count = sky.count = 1; rock.visible = sky.visible = true; return; }
      for (const [o, k] of [[rock, n], [sky, m]]) { o.count = k; o.visible = k > 0; if (k) o.instanceMatrix.needsUpdate = true; }
    } };
}

// ---- the green stuff of the vats: gobs that fly in a bow, pools that stay on the ground and burn, and the vials of the masked ones (`shots`: the list of foes.js). Made when the first one who needs it is there
export function makeAcid(G, shots) {
  const T = { value: 0 }, plane = new THREE.PlaneGeometry(1, 1, 8, 8).rotateX(-Math.PI / 2), pools = [], gobs = [], P1 = new THREE.Vector3(), col = G.fx.c3('#2fb81e'), pale = G.fx.c3('#6cf43c');
  const free = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(plane.clone(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uT: T, uK: { value: 0 }, uA: { value: 0 }, uS: { value: 0 } },
    vertexShader: `varying vec2 q; void main(){ q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `varying vec2 q; uniform float uT, uK, uA, uS; void main(){ vec2 p = floor(q * 22.) / 22.; float a = atan(p.x, p.y + .0001), r = length(p), edge = uK * (.80 + .09 * sin(a * 3. + uS) + .06 * sin(a * 7. - uS * 2.) + .02 * sin(uT * 3. + a * 5.)); if (r > edge) discard;
      float w = sin(p.x * 9. + uT * 1.3 + uS) + sin(p.y * 11. - uT * 1.1) + sin((p.x + p.y) * 7. + uT * .8), d = edge - r; vec3 c = mix(vec3(.05, .30, .05), vec3(.16, .72, .10), step(.1, w)); c = mix(c, vec3(.55, 1.5, .28), step(1.5, w)); c = mix(c, vec3(.50, 1.35, .24), step(d, .07)); gl_FragColor = vec4(c, uA * .88); }` })); m.name = 'acid'; m.renderOrder = 2; m.frustumCulled = false; m.scale.setScalar(.001); G.scene.add(m); return m; });
  const parts = [[new THREE.CylinderGeometry(.10, .15, .24, 7), [.16, 1.1, .10]], [new THREE.CylinderGeometry(.05, .05, .12, 6).translate(0, .18, 0), [.42, .5, .44]], [new THREE.CylinderGeometry(.065, .065, .07, 6).translate(0, .26, 0), [.42, .24, .10]]], pos = [], cl = []; for (const [g, c] of parts) { const n = g.toNonIndexed().attributes.position; for (let i = 0; i < n.count; i++) { pos.push(n.getX(i), n.getY(i), n.getZ(i)); cl.push(...c.map(v => v * (n.getX(i) < -.03 ? 1.25 : .9))); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); const vials = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, depthTest: false }), 12); vials.name = 'vials'; vials.renderOrder = 200; vials.frustumCulled = false; vials.count = 1; vials.setMatrixAt(0, M.makeScale(0, 0, 0)); G.scene.add(vials); let warm = 3;
  const inside = (h, x, z, r) => Math.hypot(h.p.x - x, h.p.z - z) < r + h.r * .4 && Math.abs(h.p.y - G.world.heightAt(x, z)) < 1.2;
  function land(g) { const { x, z, m, src } = g, y = G.world.heightAt(x, z), p = { x, y: y + .2, z }; for (let i = 0; i < 14; i++) { const a = i * 2.4; G.fx.bit({ x, y: y + .2, z, vx: Math.sin(a) * rnd(1, 3.4), vy: rnd(2, 4.6), vz: Math.cos(a) * rnd(1, 3.4), grav: 11, life: rnd(.4, .7), size: rnd(.12, .26), c: i % 3 ? col : pale, cells: [9] }); } G.fx.pulse(p, '#6cf43c', 2, 6); G.audio.sfx('cinder', { pitch: .6, vol: .7, pan: G.pan(g) });
    const h = G.lure || G.H; if (inside(h, x, z, m.range)) { if (G.lure) G.lure.hit(src); else G.strike(m.dmg, src, null, true); }
    const o = free.shift() || pools.shift().o; pools.push({ x, z, r: m.range, m, src, o, t: 0, next: m.pool.every }); o.material.uniforms.uS.value = rnd(0, 6); o.position.set(x, y, z); o.scale.setScalar(1); o.visible = true; const q = o.geometry.attributes.position, b = plane.attributes.position, R = m.range * 2.3; for (let i = 0; i < q.count; i++) { const lx = b.getX(i) * R, lz = b.getZ(i) * R; q.setXYZ(i, lx, Math.max(-.6, Math.min(.6, G.world.heightAt(x + lx, z + lz) - y)) + .06, lz); } q.needsUpdate = true; }
  return { pools, gobs, vials,
    spit(f, m) { const [a, b, c] = m.hand; gobs.push({ x0: f.p.x + f.dx * a + f.dz * b, y0: f.p.y + c, z0: f.p.z + f.dz * a - f.dx * b, x: m.x, z: m.z, p: { x: 0, z: 0 }, t: 0, m, src: f }); G.audio.sfx('wisp', { pitch: .5, pan: G.pan(f.p) }); },
    clear() { gobs.length = 0; for (const p of pools.splice(0)) { p.o.visible = false; free.push(p.o); } },
    update(dt) {
      T.value += dt; for (let i = gobs.length; i--;) { const g = gobs[i]; g.t += dt / g.m.fly; if (g.t >= 1) { gobs.splice(i, 1); g.p.x = g.x; land(g); continue; } const u = g.t, y1 = G.world.heightAt(g.x, g.z), x = g.x0 + (g.x - g.x0) * u, y = g.y0 + (y1 - g.y0) * u + 4 * 1.5 * u * (1 - u), z = g.z0 + (g.z - g.z0) * u; for (let k = 0; k < 3; k++) G.fx.bit({ x: x + rnd(-.12, .12), y: y + rnd(-.12, .12), z: z + rnd(-.12, .12), vy: -.6, life: k ? .24 : .1, size: k ? rnd(.16, .34) : .5, c: k ? col : pale, cells: [12, 13] }); }
      const h = G.H; for (let i = pools.length; i--;) { const p = pools[i], T1 = p.m.pool.time, u = p.o.material.uniforms; p.t += dt; if (p.t >= T1) { p.o.visible = false; free.push(p.o); pools.splice(i, 1); continue; } u.uK.value = Math.min(1, .35 + p.t * 4) * (p.t > T1 - .8 ? .4 + .6 * (T1 - p.t) / .8 : 1); u.uA.value = Math.min(1, (T1 - p.t) / .5); if (Math.random() < dt * 5) { const a = rnd(0, 6.28), q = Math.sqrt(Math.random()) * p.r * .8, x = p.x + Math.sin(a) * q, z = p.z + Math.cos(a) * q; G.fx.bit({ x, y: G.world.heightAt(x, z) + .1, z, vy: rnd(.4, 1), life: rnd(.4, .8), size: rnd(.08, .16), c: pale, cells: [12] }); }
        if ((p.next -= dt) <= 0 && u.uK.value > .7 && h.st !== 'dead' && inside(h, p.x, p.z, p.r * .85)) { p.next = p.m.pool.every; G.strike(p.m.pool.dmg, p.src, null, true); } }
      let n = 0; for (const s of shots) if (s.src?.d?.vial && n < 12) { const v = s.pr.pos; vials.setMatrixAt(n++, M.compose(P1.set(v.x, v.y, v.z), Q.setFromEuler(E.set(s.t * 9, s.t * 3, 0, 'YXZ')), Z.setScalar(1.9))); }
      if (warm > 0) { warm--; for (const o of free) o.visible = warm > 0; if (!n) { vials.visible = true; return; } } vials.count = n; vials.visible = n > 0; if (n) vials.instanceMatrix.needsUpdate = true;
    } };
}
