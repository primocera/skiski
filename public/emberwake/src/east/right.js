// The right side of the Millrace (user, 27 Dec: the zone ended too soon there). Same ground, same creatures, more of it. Plain data; map.js lays it out after the old part, so nothing of that moves.
const PI2 = Math.PI / 2;
export const RIGHT = 52, RIGHT_LAKE = 55; // where the land ends now: night part, lake part
export const EPATHS = [
  [[20, 13], [27, 12.4], [34, 10], [41, 5], [44.5, -3], [42.5, -13], [44.5, -23], [42, -34], [39.5, -45], [43, -55], [40.5, -66], [38.5, -77], [40, -87], [36, -94], [27, -97.5], [20, -97.4], [13, -96.2]],
  [[7, -22], [16, -24.4], [26, -25.6], [35, -24.6], [44.5, -23]],
  [[36, -94], [42, -102], [45.5, -111], [42, -120], [44.5, -126]],
];
export const POND = { p: [[46.5, -86.5], [48.5, -89], [47.6, -91.5]], r: 2.5, k: 0.8 };
export const ECAMPS = [
  { x: 46, z: -2, r: 3.8, kinds: ['imp', 'imp', 'imp'] }, { x: 44, z: -31, r: 3.8, kinds: ['husk', 'imp', 'imp'] }, { x: 45, z: -51, r: 3.4, kinds: ['husk', 'archer'] },
  { x: 43, z: -72, r: 3.6, kinds: ['husk', 'husk'] }, { x: 44, z: -98, r: 3.4, kinds: ['archer', 'imp', 'imp'] }, { x: 44, z: -118, r: 3.5, kinds: ['husk', 'archer'] },
];
export const ECHEST_AT = [{ x: 51, z: -13.5 }, { x: 49.6, z: -59.2 }, { x: 47.4, z: -128.6 }];
export const EWALLS = [[49.6, -60.8, 7, 0.8, 2.4, 0, 0.55], [46.4, -57.4, 4, 0.8, 1.6, PI2, 0.6], [47.5, -105, 5, 0.8, 1.5, 0.3, 0.7], [49, -39, 4, 0.8, 1.2, -0.4, 0.7]];
export const ECOLUMNS = [[53.4 - 1.6, -56.6, 2.6], [46.2, -62.4, 1.4], [44.4, -130.2, 2.4], [50.4, -129.4, 1.4]];
export const EFIRES = [[47.6, 6.2], [42.2, -8.4], [47.6, -22], [42.2, -40.6], [46.8, -46.6], [51.4, -57.4], [43.8, -66.4], [43.2, -83], [42.2, -93.4], [48.6, -112], [42, -126.4]].map(([x, z]) => ({ x, z, y: 1.75, size: 0.6, r: 9, k: 1.5, kind: 'post' }));
