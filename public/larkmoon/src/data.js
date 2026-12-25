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
  // taught by the story: `gift` is the word in the save that unlocks them
  { id: 'guard',    key: '6', name: 'Lantern guard', cd: 16, mp: 20, lv: 1, gift: 'guard', desc: 'A shell of light takes the next three hits, then bursts.', from: 'Maren teaches it' },
  { id: 'tide',     key: '7', name: 'Bell wave',   cd: 11,  mp: 24, lv: 1, gift: 'tide', desc: 'One deep note. Throws enemies back and breaks any guard.', from: 'A gift from Tolla' },
  { id: 'echo',     key: '8', name: 'Moon echo',   cd: 26,  mp: 34, lv: 1, gift: 'echo', desc: 'A moonlit twin copies your sword for eight seconds.', from: 'Sleeps in the three seals' },
];
export const ITEMS = {
  dawnsteel: { name: 'Dawnsteel', desc: 'A plain sword with a clear glow.', color: '#4fe3ff', atk: 10, rarity: 'common' },
  orchard:   { name: 'Orchard Edge', desc: 'Smells faintly of apples.', color: '#ffb347', atk: 15, rarity: 'fine', price: 50 },
  thornfang: { name: 'Thornfang', desc: 'Dropped by thorn boars.', color: '#8dff6a', atk: 19, rarity: 'rare' },
  mooncut:   { name: 'Mooncutter', desc: 'Sharper after dark.', color: '#b58cff', atk: 24, rarity: 'rare', price: 160 },
  mossheart: { name: 'Mossheart', desc: "Grown from Mosshorn's antler.", color: '#5dffb8', atk: 32, rarity: 'epic' },
  reedwhisper:  { name: 'Reedwhisper', desc: 'Found in the reeds. Skills come back faster.', color: '#7dffd0', atk: 37, rarity: 'rare', perk: 'haste', where: 'A chest in the willow grove' },
  shellbreaker: { name: 'Shellbreaker', desc: 'Heavy. The third swing cracks any guard.', color: '#ff9a7a', atk: 42, rarity: 'rare', perk: 'crack', where: 'Forge it with Bram', make: { plate: 5, reed: 4 }, price: 120 },
  bellmetal:    { name: 'Bellmetal', desc: 'Hums when you swing. A gift from Tolla.', color: '#ffd76a', atk: 48, rarity: 'epic', perk: 'ring', where: 'Calm Tolla' },
  duskfang:     { name: 'Duskfang', desc: 'Quick as a fox. More critical hits.', color: '#9a8cff', atk: 53, rarity: 'rare', perk: 'fang', where: 'Forge it with Bram', make: { fang: 6, wisp: 4 }, price: 180 },
  starglass:    { name: 'Starglass', desc: 'Every critical hit drops a small star.', color: '#8fe8ff', atk: 60, rarity: 'epic', perk: 'star', where: 'Forge it with Bram', make: { star: 6, rune: 4 }, price: 240 },
  moonrise:     { name: 'Moonrise', desc: 'The light Vesper gave back. Swings send out moonlight.', color: '#fff1b0', atk: 70, rarity: 'legendary', perk: 'moon', where: 'Calm Vesper' },
};
export const MATS = {
  reed: { name: 'Silver reed', color: '#a8d86a', from: 'Croakers' }, wisp: { name: 'Wisp light', color: '#a99bff', from: 'Wisps' }, plate: { name: 'Shell plate', color: '#ff9a7a', from: 'Pincers' },
  fang: { name: 'Fox charm', color: '#8c7cf0', from: 'Dusk foxes' }, rune: { name: 'Rune stone', color: '#c7a2ff', from: 'Sentinels' }, dust: { name: 'Moth dust', color: '#ffc8e6', from: 'Mothlings' }, star: { name: 'Starglass shard', color: '#8fe8ff', from: 'Falling stars' },
};
// +1 to +3 at the forge: each step adds a seventh of the sword's own strength
export const UPGRADES = [{ coins: 60, low: 3 }, { coins: 130, low: 5 }, { coins: 240, low: 8 }];
export const LOW = ['reed', 'wisp', 'plate', 'fang', 'dust', 'rune'];
export const CHARMS = {
  whistle: { name: 'Frog whistle', desc: 'Dash comes back much sooner.', color: '#8be05a', where: "Bring Pip home" },
  core:    { name: 'Golden core', desc: 'Heals you slowly, even in a fight.', color: '#ffcf4a', where: "Tilda's golden apples" },
  tusk:    { name: 'Tusk ring', desc: 'Your sword hits 12% harder.', color: '#f1e6cf', where: 'Old Bristle' },
  stone:   { name: 'Balanced stone', desc: 'The first hit of every fight does nothing.', color: '#c6b8e8', where: 'The Great Cairnling' },
  scale:   { name: 'Moon scale', desc: 'Your sword hits 20% harder at night.', color: '#8fb8ff', where: 'The Moon Dragon' },
  crown:   { name: 'Reed crown', desc: 'Skills are 20% stronger.', color: '#7dd8a0', where: 'The Reed King' },
  feather: { name: 'Lark feather', desc: 'You run 12% faster.', color: '#8fd8ff', where: "Win Pip's race" },
  coin:    { name: 'Old moon coin', desc: '10% more critical hits.', color: '#c9b8ff', where: 'Find all six tablets' },
  bell:    { name: "Pedlar's bell", desc: 'Twice the coins, stronger potions.', color: '#ff9a6a', where: "Tilda's parcels" },
};
export const POTIONS = { hp: { name: 'Red potion', desc: 'Restores 45% health.', price: 8 }, mp: { name: 'Blue potion', desc: 'Restores 50% mana.', price: 8 } };
export const FOES = {
  slime:    { name: 'Dew slime',   hp: 46,  atk: 7,  speed: 2.5, aggro: 8,  reach: 1.7, wind: 0.6, rest: 1.3, xp: 12, coins: 2 },
  shroom:   { name: 'Shroomling',  hp: 74,  atk: 10, speed: 2.1, aggro: 13, reach: 10,  wind: 0.8, rest: 1.9, xp: 22, coins: 3 },
  boar:     { name: 'Thorn boar',  hp: 135, atk: 17, speed: 3.4, aggro: 11, reach: 8,   wind: 0.9, rest: 1.7, xp: 36, coins: 5 },
  mosshorn: { name: 'Mosshorn',    hp: 1500, atk: 26, speed: 2.7, aggro: 60, reach: 5.2, wind: 1.0, rest: 1.2, xp: 300, coins: 40, big: 2, die: '#5dffb8' },
  croaker:  { name: 'Croaker',     hp: 128, atk: 16, speed: 3.2, aggro: 12, reach: 8.5, wind: 0.75, rest: 1.5, xp: 40, coins: 5, mat: 'reed', die: '#a8f06a', note: 'It jumps where you stand. Step out of the ring, then hit it.' },
  wisp:     { name: 'Wisp',        hp: 88,  atk: 14, speed: 3.4, aggro: 14, reach: 9,   wind: 1.0, rest: 2.2, xp: 40, coins: 5, mat: 'wisp', die: '#9fb4ff', note: 'Its light follows you. Dash through it. It blinks away when hit.' },
  pincer:   { name: 'Pincer',      hp: 170, atk: 22, speed: 2.5, aggro: 10, reach: 2.9, wind: 0.95, rest: 2.0, xp: 58, coins: 8, mat: 'plate', die: '#ffb08a', note: 'The big claw blocks. Go round it, or wait for the slam.' },
  fox:      { name: 'Dusk fox',    hp: 105, atk: 14, speed: 5.4, aggro: 14, reach: 6.5, wind: 0.7, rest: 1.2, xp: 52, coins: 7, mat: 'fang', die: '#a08cff', note: 'They circle and take turns. Watch for the one that crouches.' },
  sentinel: { name: 'Sentinel',    hp: 300, atk: 27, speed: 1.9, aggro: 11, reach: 4.2, wind: 1.1, rest: 1.9, xp: 110, coins: 14, mat: 'rune', die: '#d0b0ff', armor: 1, note: 'Nothing makes it flinch. Hit it after the big slam.' },
  mothling: { name: 'Mothling',    hp: 76,  atk: 13, speed: 3.8, aggro: 15, reach: 7,   wind: 0.85, rest: 1.5, xp: 44, coins: 6, mat: 'dust', die: '#ffc8f0', note: 'It dives in a line and leaves sleepy dust behind.' },
  cairnling: { name: 'Cairnling',  hp: 120, atk: 14, speed: 2.4, aggro: 12, reach: 2.6, wind: 0.85, rest: 1.6, xp: 30, coins: 4, die: '#cfc6e0', note: 'It falls on you on purpose. Step aside, then hit it.' },
  moondragon: { name: 'The Moon Dragon', hp: 7400, tough: 0.7, atk: 48, speed: 2.6, aggro: 60, reach: 7, wind: 1, rest: 1.2, xp: 640, coins: 70, big: 2, lv: 10, die: '#bcd4ff', note: 'After a chain it needs to breathe, and the moon goes dim. Then.' },
  book:     { name: 'Restless book', hp: 60, atk: 10, speed: 3.6, aggro: 40, reach: 7, wind: 0.9, rest: 1.5, xp: 40, coins: 4, die: '#cfd8f0', note: 'It folds up before it dives. Step aside, then hit it.' },
  mirrored: { name: 'Kess, the Quiet Knife', hp: 5200, tough: 0.8, atk: 36, speed: 4.6, aggro: 60, reach: 3, wind: 0.6, rest: 0.8, xp: 620, coins: 80, big: 1, lv: 13, die: '#a78bff', note: 'His shadows do what he does, a little later. Lead him into the light.' },
  keeper:   { name: 'Ilvane, the Last Hour', hp: 5200, tough: 0.8, atk: 36, speed: 4, aggro: 60, reach: 6, wind: 1, rest: 1.2, xp: 760, coins: 90, big: 1, lv: 14, die: '#cfdcff', note: 'Ring the bell and she stands still. Run from her when she draws you in.' },
  warden:   { name: 'Madam Vellum', hp: 5200, tough: 0.8, atk: 36, speed: 2.4, aggro: 60, reach: 6, wind: 1, rest: 1.2, xp: 520, coins: 60, big: 1, lv: 12, die: '#cfdcff', note: 'After three blows she has to read on. Then.' },
  cairnboss: { name: 'The Great Cairnling', hp: 3300, tough: 0.6, atk: 35, speed: 2.5, aggro: 60, reach: 6, wind: 1, rest: 1.2, xp: 380, coins: 45, big: 2, lv: 8, die: '#ffb45a', note: 'When it has fallen over, the stones lie still. Hit them.' },
  bristle:  { name: 'Old Bristle', hp: 3400, atk: 34, speed: 3.6, aggro: 60, reach: 9, wind: 0.9, rest: 1.4, xp: 420, coins: 40, big: 1, lv: 8, scale: 1.9, die: '#e8f0c0', note: 'Let him run into something hard.' },
  king:     { name: 'The Reed King', hp: 5200, atk: 38, speed: 3, aggro: 60, reach: 12, wind: 0.9, rest: 1.2, xp: 520, coins: 50, big: 1, lv: 10, scale: 2.3, die: '#ffd86a', note: 'Three jumps, then he is out of breath.' },
  tolla:    { name: 'Tolla, the Bell Tortoise', hp: 8200, atk: 46, speed: 1.9, aggro: 80, reach: 6, wind: 1, rest: 1.2, xp: 620, coins: 70, big: 2, lv: 11, scale: 1.12, die: '#8ff3ff', note: 'Dash through the rings of sound. After the spin she is dizzy.' },
  vesper:   { name: 'Vesper, who drank the moon', hp: 13500, atk: 52, speed: 3.2, aggro: 80, reach: 8, wind: 1, rest: 1.2, xp: 1000, coins: 120, big: 2, lv: 15, scale: 1.15, die: '#fff1b0', note: 'When she hides the light, wake the three lenses.' },
};
export const CAMPS = [
  ...[[12, -18], [18, -26], [8, -30], [22, -17], [14, -34], [5, -20], [27, -28]].map(([x, z]) => ({ kind: 'slime', x, z, lv: 1 })),
  ...[[-26, 52], [-32, 38]].map(([x, z]) => ({ kind: 'slime', x, z, lv: 2 })),
  ...[[-58, 34], [-66, 38], [-70, 47], [-60, 51], [-54, 46], [-64, 56]].map(([x, z]) => ({ kind: 'shroom', x, z, lv: 3 })),
  ...[[50, 60], [60, 58], [66, 68], [56, 74], [46, 72]].map(([x, z]) => ({ kind: 'boar', x, z, lv: 5 })),
];
export const REGION_CAMPS = { meadow: CAMPS,
  toad: [
    ...[[-36, -10], [-44, -8], [-40, -20], [-48, -18], [-34, -20]].map(([x, z]) => ({ kind: 'shroom', x, z, lv: 6 })),
    ...[[28, 36], [36, 28], [42, 36], [-34, 38]].map(([x, z]) => ({ kind: 'croaker', x, z, lv: 6 })),
    ...[[30, -22], [38, -28], [36, -16]].map(([x, z]) => ({ kind: 'wisp', x, z, lv: 7 })),
  ],
  hang: [
    ...[[-30, 12], [-38, 18], [-34, 6]].map(([x, z]) => ({ kind: 'fox', x, z, lv: 7 })),
    ...[[30, 12], [36, 4], [40, 14]].map(([x, z]) => ({ kind: 'mothling', x, z, lv: 8 })),
    ...[[-13, 2], [14, -2]].map(([x, z]) => ({ kind: 'sentinel', x, z, lv: 8 })),
  ],
  mere: [
    ...[[-56, 42], [-70, 28], [-78, 12], [-70, -4], [-84, -14], [-52, 34]].map(([x, z]) => ({ kind: 'croaker', x, z, lv: 8 })),
    ...[[64, 18], [74, 4], [78, 18], [66, -4], [84, 10]].map(([x, z]) => ({ kind: 'pincer', x, z, lv: 9 })),
    ...[[-56, -60], [-68, -62], [-58, -74], [-46, -70], [26, -80], [42, -66]].map(([x, z]) => ({ kind: 'wisp', x, z, lv: 9 })),
    ...[[58, -44], [52, -60]].map(([x, z]) => ({ kind: 'croaker', x, z, lv: 10 })),
  ],
  heights: [
    ...[[-50, 32], [-60, 24], [-52, 18], [-62, 34], [-46, 22]].map(([x, z]) => ({ kind: 'fox', x, z, lv: 12 })),
    ...[[50, 30], [58, 18], [62, 28], [46, 16], [68, 8]].map(([x, z]) => ({ kind: 'mothling', x, z, lv: 12 })),
    ...[[-10, -28], [11, -36], [-38, -38], [38, -39]].map(([x, z]) => ({ kind: 'sentinel', x, z, lv: 13, behind: 1 })),
    ...[[-8, -46], [22, -34], [-26, -34]].map(([x, z]) => ({ kind: 'fox', x, z, lv: 13, behind: 1 })),
    ...[[-80, -2], [80, -4]].map(([x, z]) => ({ kind: 'mothling', x, z, lv: 13 })),
  ] };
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
