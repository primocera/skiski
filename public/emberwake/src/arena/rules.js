// EVERY number of the arena that one would want to tune stands here. Seconds, metres, points of life, embers. Weapons, dodge and parry are the ones of the story game (src/data.js).
export const HZ = 30, DT = 1 / HZ, SNAP = 2; // steps a second; a picture of the match goes out every SNAP steps (15 a second)
export const HERO = {
  life: 240, lifeUp: 22, // at level 1, and what each level adds
  harmUp: .045, run: 5.1, r: .35, regen: .8, regenHome: 32, homeR: 10,
  back: [5, 1.6, 26], // seconds until one is back after falling: at level 1, more with each level, at most
  after: .22, flinch: .24, tough: 1.1, // no second blow for `after`, thrown out of the own move for `flinch`, and then not again for `tough`
  stagger: .85, riposte: 1.35, recall: 5, spawnShield: 2 };
export const LEVELS = [0, 90, 220, 390, 600, 850, 1140, 1470, 1840, 2250]; // experience needed for level 1, 2, 3 ...
export const RANK = { max: 3, great: [6, 8, 10], harm: [.85, 1.1, 1.35], greatHarm: [1, 1.25, 1.5], cool: .1 }; // each level gives a point for a spell. The great one can be learnt at these levels; the others not above half the own level. harm: how hard it is at rank 1, 2, 3; cool: so much shorter to wait with each rank
export const RESIST = { arm: 2.4, mr: 1.6, hard: 45 }; // armour and magic resist each level adds; hard: while the War Cry lasts
export const HARM = { hero: .8, minion: 1.5, spellMinion: 1.25, beast: 1.15, tower: 1, hearth: 1, bowTower: .55 }; // what a blow of a hero counts against each of them; bowTower: a further cut for arrows against stone
export const PAY = { start: 250, /* enough for the first boots */ every: 1.2, // embers a second for everybody
  minion: { embers: 18, xp: 22 }, thrower: { embers: 24, xp: 24 }, hero: { embers: 130, xp: 110, up: 12 }, help: .5, near: .35, // help: for each who struck the fallen one within 8 s; near: for allies close to a last blow
  tower: { embers: 90, xp: 90 }, reach: 15 }; // a fallen tower pays the whole team
export const WAVE = { first: 60, every: 26, close: 3, thrower: 1, cap: 6, // cap: alive on one lane of one side, so never more than 24 on the field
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
export const CAMP = { first: 90, again: 75, lairFirst: 150, lairAgain: 180, leash: 13 };
export const BOON = { might: 1.18, ward: .8, swift: 1.14, rage: 1.2 };
export const ITEMS = [ // icon: a picture the game already has. The list is saved nowhere: only its place in it goes over the line, so new things go to the END
  { id: 'flask', icon: 'flask', name: 'Two flasks', text: 'Each heals 90 while you walk on', price: 60, many: 4 },
  // boots: the first pair, then one of four better ones in its place (they cost what is missing). ad, ap: blows and spells harder. arm, mr: armour, magic resist. as: strikes faster. run: speed. pen: goes through so much of armour or magic resist
  { id: 'boots', icon: 'boot0', group: 0, boot: 1, name: 'Boots', text: 'You run faster', price: 250, run: .07 },
  { id: 'iron', icon: 'boot1', group: 0, boot: 2, name: 'Iron Boots', text: 'Speed and armour', price: 650, run: .09, arm: 25 },
  { id: 'warded', icon: 'boot2', group: 0, boot: 2, name: 'Warded Boots', text: 'Speed and magic resist', price: 650, run: .09, mr: 25 },
  { id: 'fast', icon: 'boot3', group: 0, boot: 2, name: 'Quick Boots', text: 'Speed and attack speed', price: 650, run: .09, as: .25 },
  { id: 'wind', icon: 'boot4', group: 0, boot: 2, name: 'Wind Boots', text: 'Much more speed', price: 650, run: .17 },
  { id: 'blade', icon: 'w:swordV', group: 1, name: 'Violet Edge', text: 'Blows are a fifth harder', price: 450, ad: .2 },
  { id: 'spark', icon: 'w:storm', group: 1, name: 'Storm Bolt', text: 'Attack speed, every fourth hit is lightning', price: 500, as: .22 },
  { id: 'blood', icon: 'w:blood', group: 1, name: 'Blood', text: 'Your hits heal you', price: 480, ad: .08, drink: .12 },
  { id: 'venom', icon: 'w:venom', group: 1, name: 'Venom', text: 'Harder blows, heals of the foe work half', price: 420, ad: .12 },
  { id: 'tip', icon: 'w:harpoon', group: 1, name: 'Harpoon Tip', text: 'Harder blows, go through armour', price: 480, ad: .12, pen: .4 },
  { id: 'wand', icon: 'w:wandW', group: 2, name: 'Witch Wand', text: 'Spells are a quarter harder', price: 420, ap: .24 },
  { id: 'witch', icon: 'w:witch', group: 2, name: 'Witchfire', text: 'Harder spells, they burn on', price: 480, ap: .12 },
  { id: 'rime', icon: 'w:rime', group: 2, name: 'Rime', text: 'Harder spells, they slow. Some life', price: 420, ap: .12, life: 40 },
  { id: 'star', icon: 'w:star', group: 2, name: 'Fallen Star', text: 'Spells are almost half harder', price: 850, ap: .45 },
  { id: 'void', icon: 'w:void', group: 2, name: 'Void', text: 'Harder spells, go through magic resist', price: 500, ap: .15, pen: .4 },
  { id: 'heart', icon: 'heart', group: 3, name: 'Sturdy Heart', text: '110 more life', price: 380, life: 110 },
  { id: 'cloak', icon: 'w:cloak', group: 3, name: 'Fog Cloak', text: 'Magic resist and some life', price: 380, mr: 28, life: 30 },
  { id: 'scale', icon: 'w:scale', group: 3, name: 'Serpent Scale', text: 'Armour. Saves you once every two minutes', price: 650, arm: 22 },
  { id: 'crow', icon: 'w:crowcloak', group: 3, name: 'Crow Cloak', text: 'Badly hurt, nobody sees you for a second', price: 450, arm: 10, mr: 10 },
  { id: 'thorns', icon: 'w:roots', group: 3, name: 'Thorn Bark', text: 'Armour. Who strikes you is hurt too', price: 450, arm: 26 }];
export const GROUPS = ['Boots', 'Attack', 'Magic', 'Defence'], PLACES = 6; // how many things one can carry
export const FLASK = { heal: 90, slow: .45, start: 2, max: 8 };
export const MATCH = { longest: 22 * 60, end: 12 }; // when nobody has won by then, the side with more towers, then more life in its fire, has; end: how long the room stays after the win
export const NAMES = { map: 'The Glowing Wood', hearth: 'Hearthfire', teams: ['Blue', 'Ember'], tower: 'Ember tower', shop: 'Tallow\'s magic' };
