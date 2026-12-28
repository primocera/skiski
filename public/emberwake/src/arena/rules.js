// EVERY number of the arena that one would want to tune stands here. Seconds, metres, points of life, embers. Weapons, dodge and parry are the ones of the story game (src/data.js).
export const HZ = 30, DT = 1 / HZ, SNAP = 2; // steps a second; a picture of the match goes out every SNAP steps (15 a second)
export const HERO = {
  life: 240, lifeUp: 22, // at level 1, and what each level adds
  harmUp: .045, run: 5.1, r: .35, regen: .8, regenHome: 32, homeR: 10,
  back: [5, 1.6, 26], // seconds until one is back after falling: at level 1, more with each level, at most
  after: .22, flinch: .24, tough: 1.1, // no second blow for `after`, thrown out of the own move for `flinch`, and then not again for `tough`
  stagger: .85, riposte: 1.35, recall: 5, spawnShield: 2 };
export const LEVELS = [0, 90, 220, 390, 600, 850, 1140, 1470, 1840, 2250]; // experience needed for level 1, 2, 3 ...
export const HARM = { hero: .8, minion: 1.5, beast: 1.15, tower: 1, hearth: 1, bowTower: .55 }; // what a blow of a hero counts against each of them; bowTower: a further cut for arrows against stone
export const PAY = { every: 1.2, // embers a second for everybody
  minion: { embers: 18, xp: 22 }, thrower: { embers: 24, xp: 24 }, hero: { embers: 130, xp: 110, up: 12 }, help: .5, near: .35, // help: for each who struck the fallen one within 8 s; near: for allies close to a last blow
  tower: { embers: 90, xp: 90 }, reach: 15 }; // a fallen tower pays the whole team
export const WAVE = { first: 8, every: 26, close: 3, thrower: 1, cap: 6, // cap: alive on one lane of one side, so never more than 24 on the field
  grow: .17, growMax: 4, strong: 1.6 }; // each minute makes them this much stronger; `strong`: the wave after the foe of the lair fell
export const MINION = {
  imp: { life: 78, harm: 8, reach: 1.1, r: .4, run: 3.1, every: 1.15, wind: .32, see: 7.5, tower: 1.5 },
  archer: { life: 52, harm: 11, reach: 6, r: .4, run: 3.1, every: 1.6, wind: .45, see: 8.5, bolt: 11, tower: 1.3 } };
export const TOWER = { life: [330, 400, 460], reach: [8.6, 8.6, 12.2], every: 1.15, harm: 62, minion: 1.05, more: 1.22, moreMax: 2.4, warn: .9, bolt: 13, r: 1.25, angry: 2.5 }; // more: each strike in a row at the same hero is harder; angry: how long a blow against one of its players counts
export const WARD = { life: 440, r: 1.5, back: 120, strong: 1.45 }; // the inhibitor: back after so many seconds; while it is down the walkers against it on its lane are this much stronger
export const BUSH = { near: 2.6 }; // so close one sees who hides in the tall grass
export const HEARTH = { life: 1050, r: 2.3, regen: 6 };
export const GUARD = { r: 12.5, wait: .3, every: .25, harm: 62 }; // the tower behind the floor where one begins: its beam holds every foe who comes up there, nothing helps against it, and it cannot be hurt
export const BEAST = { // the wild ones. boon: what the one who fells them gets, for how long
  stone: { life: 260, harm: 20, r: .8, reach: 2.6, run: 2.4, tell: 1, rec: 1.4, range: 2, ahead: 1.5, embers: 26, xp: 34, boon: ['ward', 25] },
  stag: { life: 460, harm: 28, r: 1, reach: 3.2, run: 3.2, tell: 1.1, rec: 1.4, range: 3, ahead: 1.6, embers: 55, xp: 70, boon: ['swift', 25] },
  stonebig: { life: 640, harm: 30, r: 1.25, reach: 4, run: 1.9, tell: 1.3, rec: 1.7, range: 2.5, ahead: 2.7, embers: 80, xp: 90, boon: ['might', 30] },
  // Nythera, the Needle Queen of the story, with three plain moves: a claw before her, three webs that slow, and a leap onto a marked place
  nythera: { life: 2300, harm: 38, r: 1.6, reach: 4.6, run: 2.6, tell: 1.2, rec: 1.5, range: 3, ahead: 2.6, embers: 60, xp: 120, boon: ['might', 60], team: true, scale: .85, webs: { every: 3, harm: 14, slow: 1.8, speed: 8.5, spread: .42, life: 1.3 }, leap: { every: 5, far: 9, range: 2.7, air: .4 } } };
export const CAMP = { again: 80, lairFirst: 150, lairAgain: 180, leash: 13 };
export const BOON = { might: 1.18, ward: .8, swift: 1.14, rage: 1.2 };
export const ITEMS = [ // icon: a picture the game already has. The list is saved nowhere: only its place in it goes over the line, so new things go to the END
  { id: 'flask', icon: 'flask', name: 'Two flasks', text: 'Each heals 90 while you walk on', price: 60, many: 4 },
  { id: 'heart', icon: 'heart', name: 'Sturdy heart', text: '90 more life', price: 320, life: 90 },
  { id: 'blade', icon: 'w:swordV', name: 'Violet edge', text: 'Every blow is a sixth harder', price: 420, harm: .17 },
  { id: 'cloak', icon: 'w:cloak', name: 'Fog cloak', text: 'Blows hurt a seventh less', price: 380, ward: .14 },
  { id: 'crow', icon: 'w:crowcloak', name: 'Crow cloak', text: 'You run faster', price: 300, run: .1 },
  { id: 'witch', icon: 'w:witch', name: 'Witchfire', text: 'Every fourth hit burns on', price: 450, burn: 36 },
  { id: 'blood', icon: 'w:blood', name: 'Blood', text: 'Every fourth hit heals you', price: 450, drink: 22 },
  { id: 'rime', icon: 'w:rime', name: 'Rime', text: 'Every fourth hit slows', price: 350, slow: 1.6 }];
export const FLASK = { heal: 90, slow: .45, start: 2, max: 8 };
export const MATCH = { longest: 22 * 60, end: 12 }; // when nobody has won by then, the side with more towers, then more life in its fire, has; end: how long the room stays after the win
export const NAMES = { map: 'The Glowing Wood', hearth: 'Hearthfire', teams: ['Blue', 'Ember'], tower: 'Ember tower', shop: 'Tallow\'s magic' };
