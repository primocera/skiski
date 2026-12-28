// Small places to try one thing without playing up to it: /emberwake/?try=rootback. Such a game is never saved, so the real one stays as it is.
const F = { hobb: 1, moved: 1, swung: 1, dodged: 1, parried: 1, ate: 1, fished: 1, cooked: 1, court: 1, drops: 1 }, SK = { skwave: 1, skburst: 1 }, base = { v: 1, kills: { imp: 3, husk: 0, archer: 0, brute: 0 }, spear: true, hare: true, chests: [0], time: 1, maxHp: 160, hp: 160 }, DAWN = { ...base, won: true, bow: true, beacons: [true, true, true], time: 2 };
const TRY = {
  rootback: { ...DAWN, region: 'east', f: { ...F, ...SK, ended: 1, east: 1 }, pos: [-16, -46] },
  beacon: { ...base, won: true, beacons: [true, true, false], f: F, pos: [0, -165] }, // the bow of the Warden, the last beacon and the two spells
  flames: { ...DAWN, region: 'east', f: { ...F, ...SK, ended: 1, east: 1 }, flames: [1, 2, 3], guards: { rootback: 1, gravewarden: 1 }, pos: [-12, 11] },
  bonewood: { ...DAWN, region: 'wood', f: { ...F, ...SK, ended: 1, east: 1, landed: 1, been_east: 1 }, flames: [0, 1, 2, 3], guards: { rootback: 1, gravewarden: 1 }, c2: { wood: { chests: [], fires: [0, 1] } }, pos: [17.1, -43.5] }, // two fires still dark
};
const LANDS = ['east', 'landed', 'been_east', 'at_grove', 'at_high', 'at_waste'].reduce((o, k) => ({ ...o, [k]: 1 }), {}); TRY.storm = { ...DAWN, region: 'waste', f: { ...F, ...SK, ended: 1, ...LANDS }, flames: [0, 1, 2, 3], guards: { rootback: 1, gravewarden: 1 }, pos: [4, -14] }; // the lower camera of the Storm Plain
TRY.dunes = { ...TRY.storm, region: 'locke', pos: [-2.9, -34] }; // the lane out of Locke Town, where the sand begins
TRY.ice = { ...TRY.storm, region: 'peaks', guards: { rootback: 1, gravewarden: 1, skaldra: 1 }, pos: [1.5, -100] }; // Skaldra is beaten, the way north is open
TRY.swords = { ...TRY.storm, region: 'grove', pos: [-82, -30] }; // the side way to the thousand swords
const id = new URLSearchParams(location.search).get('try');
export const TRIAL = TRY[id] ? JSON.parse(JSON.stringify(TRY[id])) : null;
