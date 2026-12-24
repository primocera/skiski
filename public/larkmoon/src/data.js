export const SKILLS = [
  { id: 'slash',    key: 'Space', name: 'Sword combo', cd: 0,   mp: 0,  lv: 1, desc: 'Three swings. The last one hits hardest.' },
  { id: 'ember',    key: '1', name: 'Ember whirl', cd: 5,   mp: 14, lv: 1, desc: 'Spin in fire and burn everything around you.' },
  { id: 'frost',    key: '2', name: 'Frost crown', cd: 8,   mp: 18, lv: 1, desc: 'Ice bursts from the ground and freezes enemies.' },
  { id: 'bloom',    key: '3', name: 'Bloom',       cd: 12,  mp: 20, lv: 1, desc: 'Heal, and keep healing for a few seconds.' },
  { id: 'crescent', key: '4', name: 'Crescent',    cd: 4,   mp: 12, lv: 1, desc: 'Throw a blade of moonlight that cuts through a line.' },
  { id: 'rift',     key: '5', name: 'Rift step',   cd: 7,   mp: 16, lv: 1, desc: 'Step through a rift. It tears open behind you.' },
  { id: 'starfall', key: 'Q', name: 'Starfall',    cd: 14,  mp: 28, lv: 3, desc: 'Call down stars on the enemies around you.' },
  { id: 'cyclone',  key: 'R', name: 'Cyclone',     cd: 18,  mp: 30, lv: 4, desc: 'A moonlit storm that pulls enemies in.' },
  { id: 'eclipse',  key: 'Z', name: 'Eclipse',     cd: 40,  mp: 45, lv: 6, desc: 'Put out the sun and cut everything in sight.' },
];
export const ITEMS = {
  dawnsteel: { name: 'Dawnsteel', desc: 'A plain sword with a clear glow.', color: '#4fe3ff', atk: 10, rarity: 'common' },
  orchard:   { name: 'Orchard Edge', desc: 'Smells faintly of apples.', color: '#ffb347', atk: 15, rarity: 'fine', price: 50 },
  thornfang: { name: 'Thornfang', desc: 'Dropped by thorn boars.', color: '#8dff6a', atk: 19, rarity: 'rare' },
  mooncut:   { name: 'Mooncutter', desc: 'Sharper after dark.', color: '#b58cff', atk: 24, rarity: 'rare', price: 160 },
  mossheart: { name: 'Mossheart', desc: "Grown from Mosshorn's antler.", color: '#5dffb8', atk: 32, rarity: 'epic' },
};
export const POTIONS = { hp: { name: 'Red potion', desc: 'Restores 45% health.', price: 8 }, mp: { name: 'Blue potion', desc: 'Restores 50% mana.', price: 8 } };
export const FOES = {
  slime:    { name: 'Dew slime',   hp: 46,  atk: 7,  speed: 2.5, aggro: 8,  reach: 1.7, wind: 0.6, rest: 1.3, xp: 12, coins: 2 },
  shroom:   { name: 'Shroomling',  hp: 74,  atk: 10, speed: 2.1, aggro: 13, reach: 10,  wind: 0.8, rest: 1.9, xp: 22, coins: 3 },
  boar:     { name: 'Thorn boar',  hp: 135, atk: 17, speed: 3.4, aggro: 11, reach: 8,   wind: 0.9, rest: 1.7, xp: 36, coins: 5 },
  mosshorn: { name: 'Mosshorn',    hp: 1500, atk: 26, speed: 2.7, aggro: 60, reach: 5.2, wind: 1.0, rest: 1.2, xp: 300, coins: 40 },
};
export const CAMPS = [
  ...[[12, -18], [18, -26], [8, -30], [22, -17], [14, -34], [5, -20], [27, -28]].map(([x, z]) => ({ kind: 'slime', x, z, lv: 1 })),
  ...[[-26, 52], [-32, 38]].map(([x, z]) => ({ kind: 'slime', x, z, lv: 2 })),
  ...[[-58, 34], [-66, 38], [-70, 47], [-60, 51], [-54, 46], [-64, 56]].map(([x, z]) => ({ kind: 'shroom', x, z, lv: 3 })),
  ...[[50, 60], [60, 58], [66, 68], [56, 74], [46, 72]].map(([x, z]) => ({ kind: 'boar', x, z, lv: 5 })),
];
// stage index = quest index. type decides what moves it forward.
export const QUESTS = [
  { type: 'talk', title: 'A bright morning', text: 'Talk to Rowan by the path', at: 'rowan' },
  { type: 'kill', kind: 'slime', of: 6, label: 'Dew slimes', title: 'Sticky business', text: 'Clear the slimes north of the village', at: 'slimes', xp: 85, coins: 30 },
  { type: 'kill', kind: 'shroom', of: 5, label: 'Shroomlings', title: 'Spore trouble', text: 'Quiet the mushroom hollow in the west', at: 'hollow', xp: 180, coins: 50 },
  { type: 'petal', of: 6, label: 'Moonpetals', title: 'Only after dark', text: 'Moonpetals open at night around the pond', at: 'pond', xp: 320, coins: 70 },
  { type: 'boss', kind: 'mosshorn', of: 1, label: 'Mosshorn', title: 'The stone ring', text: 'Step into the stone ring in the far north', at: 'arena', xp: 400, coins: 120 },
];
export const ROWAN = [
  { lines: ['There you are! The meadow woke up in a mood today.', 'Slimes have come up the north path. Six fewer would do nicely.'], yes: "I'm on it" },
  { lines: ['Not a drop of slime on you. Impressive.', 'The mushroom hollow in the west has started spitting. Watch for the spores.'], yes: 'Heading west' },
  { lines: ['The hollow is quiet again. Listen!', 'Now I need moonpetals from the pond. They only open at night, so wait for the dark or turn the sky yourself.'], yes: 'Under the moon, then' },
  { lines: ['Beautiful. Their light is waking something old.', 'Mosshorn sleeps in the stone ring up north. Bring potions. And be kind, afterwards.'], yes: "I'm ready" },
  { lines: ['The whole meadow is breathing easier. That was you.', 'Go and enjoy it. Mosshorn will always give you a rematch.'], yes: 'Thank you, Rowan' },
];
export const ROWAN_WAIT = ['Slimes, north path. You will hear them before you see them.', 'West, past the crossroads. Keep moving when they puff up.', 'The pond is east of here, past the orchard. At night.', 'Follow the path north until the stones are taller than you.'];
