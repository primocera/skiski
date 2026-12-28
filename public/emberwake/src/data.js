// Everything you would tune: weapons, foes, food, story.
export const DEG = Math.PI / 180;

// wind / act / rec in seconds, arc in degrees, push = own lunge in metres
export const WEAPONS = {
  sword: { name: 'Ember blade', steps: [
    { anim: 'atk1', fx: 'sword1', wind: .07, act: .08, rec: .17, dmg: 11, reach: 2.2, arc: 130, push: .7, stop: .045, knock: 1.6, poise: 10 },
    { anim: 'atk2', fx: 'sword2', wind: .06, act: .08, rec: .18, dmg: 12, reach: 2.2, arc: 130, push: .7, stop: .045, knock: 1.6, poise: 10 },
    { anim: 'atk3', fx: 'sword3', wind: .13, act: .10, rec: .30, dmg: 23, reach: 2.6, arc: 170, push: 1.3, stop: .09, knock: 4.5, poise: 26 }] },
  spear: { name: 'Bridge spear', steps: [
    { anim: 'atk1', fx: 'spear', wind: .10, act: .07, rec: .20, dmg: 14, reach: 3.5, arc: 34, push: .9, stop: .05, knock: 2.2, poise: 14 },
    { anim: 'atk2', fx: 'spear', wind: .09, act: .07, rec: .20, dmg: 14, reach: 3.5, arc: 34, push: .9, stop: .05, knock: 2.2, poise: 14 },
    { anim: 'atk3', fx: 'spear', wind: .18, act: .10, rec: .32, dmg: 30, reach: 4.2, arc: 40, push: 2.2, stop: .1, knock: 5, poise: 34 }] },
  bow: { name: 'Willow bow', steps: [
    { anim: 'bow', shot: true, wind: .24, act: .05, rec: .22, dmg: 12, reach: 13, arc: 0, push: 0, stop: .03, knock: 1.4, poise: 8 }] },
  dagger: { name: 'Blood dagger', steps: ['atk1', 'atk2', 'atk3', 'atk4'].map((anim, i) => ({ anim, fx: 'spear', snd: 'dagger1', wind: .05, act: .06, rec: i < 3 ? .09 : .16, dmg: i < 3 ? 6 : 10, reach: 1.75, arc: 80, push: i < 3 ? .45 : .9, stop: .02, knock: i < 3 ? .4 : 1.6, poise: i < 3 ? 5 : 10 })) },
};
export const SKILLS = {
  wave: { name: 'Ember wave', cost: 35, dmg: 34, key: 'Q', f: 'skwave' },
  burst: { name: 'Lantern burst', cost: 60, dmg: 62, key: 'R', f: 'skburst' },
};
export const PARRY = { perfect: .19, guard: .36, rec: .14, grace: .07 };
export const DODGE = { time: .34, dist: 4.1, from: .0, to: .27, cool: .1 };

export const FOES = {
  imp:   { name: 'Bog imp', hp: 34, speed: 3.5, dmg: 11, see: 8.5, reach: 1.5, r: .4, h: 1.2, poise: 18, tell: .55, act: .12, rec: .75, lunge: 1.7, shape: 'cone', arc: 100, range: 2, drop: ['root', 'mushroom', 'berry'], embers: 3 },
  husk:  { name: 'Husk soldier', hp: 72, speed: 2.7, dmg: 17, see: 9.5, reach: 2, r: .45, h: 1.9, poise: 40, tell: .7, act: .14, rec: .85, lunge: 1.5, shape: 'cone', arc: 120, range: 2.6, drop: ['root', 'herb'], embers: 6, second: .55 },
  archer:{ name: 'Wisp archer', hp: 42, speed: 3, dmg: 13, see: 13, reach: 9, r: .4, h: 1.7, poise: 20, tell: .8, act: .1, rec: 1.3, shot: true, drop: ['berry', 'herb'], embers: 6 },
  brute: { name: 'Shell brute', hp: 170, speed: 2, dmg: 26, see: 9, reach: 2.4, r: .85, h: 2.3, poise: 90, tell: 1, act: .16, rec: 1.3, shape: 'circle', range: 3.3, shell: true, drop: ['mushroom', 'root', 'mushroom'], embers: 15 },
  treant:{ name: 'Waking oak', hp: 58, speed: 2.2, dmg: 15, see: 40, reach: 2.3, r: .6, h: 4.3, poise: 46, tell: .9, act: .14, rec: 1.1, lunge: .7, shape: 'cone', arc: 70, range: 3.3, drop: ['root'], embers: 3 },
};
export const BOSS = { name: 'The Cinder Warden', hp: 1900, r: 1.35, h: 4.2, poise: 100, embers: 120 };

export const ITEMS = {
  minnow: { name: 'Minnow', kind: 'fish' }, trout: { name: 'Mere trout', kind: 'fish' }, glowcarp: { name: 'Lantern carp', kind: 'fish' },
  // out of the fog; as: what it counts as in the pan and at Hobb's
  gminnow: { name: 'Ghost minnow', kind: 'fish', as: 'minnow' }, gtrout: { name: 'Ghost trout', kind: 'fish', as: 'trout' }, gglowcarp: { name: 'Ghost carp', kind: 'fish', as: 'glowcarp' },
  gminnowshiny: { name: 'Shiny minnow', kind: 'fish', as: 'minnow' }, gtroutshiny: { name: 'Shiny trout', kind: 'fish', as: 'trout' }, gglowcarpshiny: { name: 'Shiny carp', kind: 'fish', as: 'glowcarp' }, gglowcarpshade: { name: 'Shadow fish', kind: 'fish', as: 'glowcarp' },
  herb: { name: 'Bitterleaf', kind: 'green' }, root: { name: 'Bog root', kind: 'root' }, mushroom: { name: 'Brown cap', kind: 'cap' }, berry: { name: 'Duskberry', kind: 'berry' },
};
export const BUFFS = { might: 'Hits harder', ward: 'Takes less damage', swift: 'Moves faster', focus: 'Fills focus', stone: 'Skin of stone', ghost: 'Nobody sees her' };
// first match wins; need = kinds that must be in the pot
export const DISHES = {
  lanternsteak: { name: 'Lantern steak', how: 'grill', need: ['glowcarp'], heal: 70, buff: 'might', time: 90 },
  herbfish: { name: 'Bitterleaf fish', how: 'grill', need: ['fish', 'green'], heal: 60, buff: 'ward', time: 60 },
  campfish: { name: 'Camp fish', how: 'grill', need: ['fish'], heal: 45 },
  toastcaps: { name: 'Toasted caps', how: 'grill', need: ['cap'], heal: 28, buff: 'might', time: 45 },
  ferrystew: { name: "Ferryman's stew", how: 'boil', need: ['fish', 'root'], heal: 100, buff: 'ward', time: 60 },
  moorbroth: { name: 'Moor broth', how: 'boil', need: ['cap', 'green'], heal: 40, buff: 'ward', time: 120 },
  berrytea: { name: 'Dusk tea', how: 'boil', need: ['berry'], heal: 20, buff: 'swift', time: 90 },
  bogfry: { name: 'Bog fry', how: 'fry', need: ['fish', 'cap'], heal: 65, buff: 'might', time: 90 },
  fritters: { name: 'Berry fritters', how: 'fry', need: ['berry', 'root'], heal: 40, buff: 'focus', time: 90 },
};
export const MUSH = { name: 'Burnt mush', heal: 6 };
export function cook(how, ids) {
  ids = ids.map(i => ITEMS[i]?.as || i);
  for (const [id, d] of Object.entries(DISHES)) {
    if (d.how !== how) continue; const pot = [...ids];
    if (d.need.every(n => { const i = pot.findIndex(x => x === n || ITEMS[x].kind === n); if (i < 0) return false; pot.splice(i, 1); return true; })) return id;
  }
  return 'mush';
}

export const CHESTS = [
  { items: { berry: 2, herb: 2 }, embers: 40, text: 'Somebody hid their supper here' }, { heart: 20, text: 'You feel sturdier' }, { items: { herb: 3, berry: 3 }, text: 'Bitterleaf and duskberries' },
  { heart: 20, text: 'You feel sturdier' }, { items: { glowcarp: 1, mushroom: 3 }, text: 'A lantern carp, still warm' }, { flask: 1, text: 'One more flask' }, { heart: 20, text: 'You feel sturdier' },
];

export const ECHESTS = [
  { items: { trout: 1, berry: 3 }, text: 'A trout and duskberries' }, { heart: 10, text: 'You feel sturdier' }, { items: { glowcarp: 1, herb: 2 }, text: 'A lantern carp, still warm' }, { flask: 1, text: 'One more flask' }, { heart: 20, embers: 150, text: 'Embers from the old tower' }, { items: { trout: 1, mushroom: 3 }, embers: 60, text: 'Somebody hid their supper here' }, { items: { glowcarp: 1, root: 2 }, embers: 90, text: 'A lantern carp, still warm' }, { heart: 10, embers: 120, text: 'You feel sturdier' },
  { heart: 20, embers: 150, text: 'Dry, after all this time' }, // behind the second falls
  { items: { root: 2, trout: 1 }, embers: 100, text: 'Kept cool all these years' }, { items: { berry: 3, mushroom: 2 }, embers: 100, text: 'Something put this by for the winter' }, // the cellar, the hollow oak
];
export const DCHESTS = [{ items: { mushroom: 3, root: 2 }, embers: 90, text: 'Somebody hid their supper here' }, { heart: 20, embers: 120, text: 'You feel sturdier' }];
export const HCHESTS = [{ items: { berry: 3, herb: 3 }, embers: 100, text: 'A watchman\'s bag' }, { heart: 20, embers: 120, text: 'You feel sturdier' }, { flask: 1, embers: 160, text: 'One more flask' }, { items: { berry: 2, herb: 3 }, embers: 110, text: 'She liked things that shine' }];
// chapter 2
export const MATS = [['plank', -9, -11], ['plank', 13, -15], ['rope', -12, -28], ['lantern', 14, -38], ['plank', -16, -50], ['sail', 18, -51]], MAT = { plank: 'Plank', rope: 'Rope', sail: 'Sail', lantern: 'Lantern' }; // what the boat needs, all over the islet
export const CH2 = { sea: 1, wood: 1, high: 1, lake: 1, peaks: 1, waste: 1, grove: 1, ash: 1, swords: 1, skyland: 1, locke: 1, back: 1, city: 1, desert: 1, jungle: 1 }, NAMES2 = { back: 'The Giant\'s Back', sea: 'The Sea of Cloud', wood: 'The Bone Wood', high: 'The Highlands', lake: 'The Frozen Lake', peaks: 'The Frozen Peaks', waste: 'The Storm Plain', grove: 'The Glowing Wood', ash: 'The Burning Sands', swords: 'The Graveyard of Swords', skyland: 'The Sky Ruins', locke: 'Locke Town', city: 'Tetherlight', desert: 'The Dune Sea', jungle: 'The Green Deep' }, CHAPTER = { grove: 3, high: 4, waste: 5 };
// who lives in a land whose camps are empty: one in each of `n` camps, spread over all of them. Nothing happens while the creature is not in foes2.js and sprites.js
export const LIVES = { waste: { kind: 'shaman', n: 7 }, ash: { kind: 'firegolem', n: 10 }, grove: { kind: 'vat', n: 0 } }; // the camps of the grove name their own creatures
export const CHESTS2 = {
  grove: [{ items: { mushroom: 3, root: 2 }, embers: 170, text: 'Somebody turned the wrong way' }, { items: { berry: 3, herb: 2 }, embers: 260, text: 'Wrapped in old silk' }, { heart: 20, embers: 240, text: 'You feel sturdier' }],
  wood: [{ items: { berry: 3, mushroom: 2 }, embers: 120, text: 'Somebody waited here for a boat' }, { heart: 20, embers: 140, text: 'You feel sturdier' }, { flask: 1, embers: 160, text: 'One more flask' }, { items: { berry: 3, mushroom: 2 }, embers: 120, text: 'Somebody waited here for a boat' }, { heart: 20, embers: 140, text: 'You feel sturdier' }, { flask: 1, embers: 160, text: 'One more flask' }, { items: { berry: 2, herb: 2 }, embers: 180, text: 'Nobody has sat here for a long time' }, { items: { root: 2, mushroom: 2 }, embers: 240, text: 'The wood gives something back' }],
  peaks: [{ items: { root: 3, trout: 1 }, embers: 200, text: 'A climber\'s supper' }, { heart: 20, embers: 220, text: 'You feel sturdier' }, { flask: 1, embers: 260, text: 'One more flask' }, { items: { trout: 2 }, embers: 240, text: 'A climber\'s supper' }, { items: { root: 2, herb: 2 }, embers: 280, text: 'A watchman\'s bag' }, { heart: 20, embers: 320, text: 'You feel sturdier' }, { items: { trout: 1, herb: 3 }, embers: 260, text: 'Somebody saved this for the way home' }, { items: { berry: 3, trout: 1 }, embers: 280, text: 'The one in front carried it' }],
  high: [{ items: { root: 2, herb: 2 }, embers: 180, text: 'A goatherd\'s supper' }, { items: { trout: 1, mushroom: 2 }, embers: 200, text: 'It fell with the bridge' }, { items: { berry: 3, herb: 2 }, embers: 240, text: 'Griffins like shiny things' }],
  lake: [{ items: { trout: 1, herb: 2 }, embers: 180, text: 'Somebody hid their supper here' }, { items: { root: 2, mushroom: 2 }, embers: 200, text: 'A watchman\'s bag' }, { items: { mushroom: 3, herb: 2 }, embers: 240, text: 'Dry and still warm' }, { items: { mushroom: 2, root: 2 }, embers: 260, text: 'Left behind when the water came' }],
  city: [{ items: { herb: 3, mushroom: 2 }, embers: 260, text: 'Somebody hid their supper here' }, { items: { berry: 3, root: 2 }, embers: 280, text: 'A watchman\'s bag' }],
  waste: [{ heart: 20, embers: 340, text: 'You feel sturdier' }, { items: { root: 2, herb: 3 }, embers: 300, text: 'Out of the wind' }, { items: { trout: 2, berry: 2 }, embers: 320, text: 'Nobody came back for it' }],
  ash: [{ heart: 20, embers: 420, text: 'You feel sturdier' }, { items: { berry: 3, herb: 3 }, embers: 380, text: 'The wind kept it' }, { items: { mushroom: 3, root: 3 }, embers: 400, text: 'Somebody laid the table' }],
  swords: [{ items: { berry: 3, root: 2 }, embers: 280, text: 'They kept watch over it' }, { heart: 20, embers: 320, text: 'You feel sturdier' }],
  skyland: [{ items: { herb: 3, trout: 2 }, embers: 440, text: 'Somebody trusted the air' }, { items: { root: 4, mushroom: 2 }, embers: 420, text: 'Hung up among the roots' }, { heart: 20, embers: 480, text: 'You feel sturdier' }],
};
// The list is read top to bottom; the first one not done is what the player sees.
export const STORY = [
  { id: 'hobb', text: 'Talk to Hobb by the water', at: 'hobb', done: s => s.f.hobb },
  { id: 'imps', text: 'Chase the bog imps off', n: 3, count: s => s.kills.imp, at: 'imp', done: s => s.kills.imp >= 3 },
  { id: 'fish', text: 'Catch a fish from the dock', at: 'dock', done: s => s.f.fished },
  { id: 'cook', text: 'Cook it at the camp fire', at: 'fire', done: s => s.f.cooked },
  { id: 'lamp1', text: 'Light the lake beacon', at: 'beacon0', done: s => s.beacons[0] },
  { id: 'spear', text: 'Go north and find the bridge spear', at: 'spear', done: s => s.spear },
  { id: 'lamp2', text: 'Light the beacon in the ruins', at: 'beacon1', done: s => s.beacons[1] },
  { id: 'gate', text: 'Enter the Kiln Court', at: 'gate', done: s => s.f.court },
  { id: 'boss', text: 'Break the Cinder Warden', at: 'boss', done: s => s.won },
  { id: 'bow', text: 'Take the bow the Warden dropped', at: 'bow', done: s => s.bow || s.beacons[2] },
  { id: 'lamp3', text: 'Light the last beacon', at: 'beacon2', done: s => s.beacons[2] },
  { id: 'skills', text: 'Take what the beacon dropped', at: 'skills', done: s => s.f.skwave && s.f.skburst },
  { id: 'east', text: 'Talk to Hobb by the water', at: 'hobb', done: s => s.f.east },
  { id: 'flames', text: 'Go east and light the four flames', n: 4, count: s => (s.flames || []).length, at: 'gorge', done: s => (s.flames || []).length >= 4 },
  { id: 'smoke', text: 'Tell Hobb about the four flames', at: 'hobb', done: s => s.f.smoke },
  { id: 'under', text: 'Ask Hobb about the fire in the hills', at: 'hobb', done: s => s.f.under || s.f.stair },
  { id: 'below', text: 'Climb down the old drain in the ruins', at: 'drain', done: s => s.f.stair },
  { id: 'hills', text: 'Climb the old stair to the hills', at: 'drain', done: s => s.f.kept },
  { id: 'brother', text: 'Tell Hobb who lit the fire', at: 'hobb', done: s => s.f.brother },
];
const UNDER = ['The hill road fell into the river. But the old drains run under the town, and one stair comes out up there.', 'A gate shuts it, two wheels lift it. Look for a drain in the ruins, or the hatch in the bell yard.'];
export const TALK = {
  hobb: ['You are the lamplighter? Good. The whole valley went dark in one night.', 'Three beacons need lighting. Start with ours, but nobody wakes a beacon hungry.', 'Imps came with the dark. When the ground glows amber you can parry. When it glows red, step aside.', 'And mind the dogs, I look after all three. The black one is Bello.'],
  imps: ['They are still about, past the far bank.'],
  fish: ['Peace at last! The fish bite well from the dock. Hold, let go, then wait.'],
  cook: ['Now roast that at the fire on the island. Try things. I once boiled a boot.'],
  lamp1: ['You look warmer already. Go on, wake the beacon.'],
  spear: ['Look at it burn! The next one stands in the ruins, north past the falls.', 'There is a good spear up there, if you can climb.'],
  lamp2: ['The ruins? Take soup. Soup and a sharp stick.'],
  gate: ['The Warden sits in the Kiln Court. It took the light because it was cold.'],
  boss: ['When it raises both arms, do not be there.'],
  bow: ['Did it drop something? Go and look.'], skills: ['Something fell out of the fire up there. Pick it up.'],
  lamp3: ['Is it done? Then light the last one!'],
  east: ['You did it. Listen, frogs again!', 'But the east is still black. Four flames stood there: by the water, in the forest, in the bell yard and at the old tower.', 'Two of them have something big sleeping next to them. Go through the gorge and light all four.'],
  flames: ['Through the gorge, right side of the lake. By the water, in the forest, in the bell yard, at the tower.', 'The hill in the forest is not a hill. Take soup.'],
  smoke: ['All four? I saw it from here. The whole sky went gold.', 'And look up there, over the ruins. Smoke! Nobody has lived in those hills since I was a boy.', ...UNDER],
  under: UNDER, below: ['The old drain, in the ruins past the falls. A corner with half a wall, right of the broken tower.', 'Two wheels, one gate.', 'Something long swims down there. It never bit me. I was also very fast.'],
  hills: ['The gate is open? Then up you go. Down the drain, past the wheels, up the stair.', 'I will watch the hills from here. I have watched them for fifty years.'],
  brother: ['Tam? My brother Tam? He went up with a lantern the night the road fell. I looked for him until my knees gave out.', 'He says I was never fast? Ha! That is him. That is truly him.', 'Tonight we both have a light to look at. Thank you, lamplighter.'],
  tam: ['Who is there? Oh. A lamplighter. A real one, with hair and everything.', 'I am Tam. I saw four flames wake below, so I lit my little fire. It was all the wood I could carry.', 'The high beacon stands up there. My brother and I were to keep it together. Then the road fell, and I could not get down, and it went cold.', 'Light it, and every tower along the coast can see us. But the dark will see it too. Stay by the fire until it stands tall.'],
  tamGo: ['Up the path, to the very top. When it burns, they will come. Three times, my father said. Always three times.'],
  tamDone: ['Look at it. Look! And there, across the clouds. Somebody answers.', 'You came through the old drains? Then you know a fat little man by a lake. Straw hat. Says he was fast.', 'He was never fast. Tell him Tam still has his lantern.'],
  tamEnd: ['One light calls the next. That is all a beacon is.', 'Sit down a while. The soup is mostly water, but it is warm water.'],
  end: ['Listen. Frogs again. You did that.'],
  // Locke Town
  vane: ['Stand still. No spots, no cough. Good. You may come closer.', 'I was sent here to cure the town. The town did not agree.', 'My medicine is still in the pot. It is not ready until it stops moving.'],
  harl: ['People ask about the arm. It was a good arm. That is all.', 'I mend brass, iron and sometimes tempers.', 'The fire is still too cold to work. Come back another day.'],
  pim: ['Mind your toes. One of them got out this morning.', 'They are not pets, so I give them no names. That one is Gerald.', 'No bait today. The rats ate it.'],
  wick: ['Everything I own is on my back, dear. Some of it was yours once.', 'The clock is wrong. It was wrong before the big one stopped.', 'Do not look at the lamps for too long. They look back.'],
  tock: ['I built this hand. It turns time back. Only a little. Mostly it ruins soup.', 'The tower clock stands still. That was not me. Probably.', 'Do not touch the dial. I have told you that twice already.'],
  nemo: ['You are looking at the mask. Good. Everybody should.', 'The ones in the trees wear it too. We do not talk about them.', 'The chest stays shut today. It is better for both of us.'],
};
