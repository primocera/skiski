// The way between the round island of the Sky Ruins and the city above the storm: one of the four great chains of the island, the one in the north-west, worn smooth by feet, with a small lamp on it. Shared by both lands, so that the chain runs on in the same direction.
// Nothing tells her. It carries her only while the World Serpent is beaten and quiet (ring.way, set by game/worldserpent.js and game.js).
export const PIECE = 5, DIR = [Math.sin((PIECE - 1) * Math.PI / 3), Math.cos((PIECE - 1) * Math.PI / 3)]; // seen from the middle of the island
// the chain as skyring.js hangs it: from the rim to far up in the storm; heights over the island
const R0 = 14.6, R1 = 66, Y0 = -1.2, Y1 = 40, SAG = 5; export const PASSES = 38; // how far from the middle the other land begins
export const chainY = r => { const t = (r - R0) / (R1 - R0); return Y0 + (Y1 - Y0) * t - 4 * SAG * t * (1 - t); };
// how far beside the chain, how far out along it
export const along = (x, z) => { const r = x * DIR[0] + z * DIR[1]; return [Math.abs(x * DIR[1] - z * DIR[0]), r]; };
export const wayD = (x, z) => { const [o, r] = along(x, z); return Math.max(o - .95, 12.6 - r, r - PASSES - 9); };
export const feetY = r => r <= R0 ? 0 : (chainY(r) + .72) * Math.min(1, (r - 13.6) / 2.2);
export const WORN = ['#a3968a', '#978a80', '#b0a294', '#8d827c']; // polished by feet
