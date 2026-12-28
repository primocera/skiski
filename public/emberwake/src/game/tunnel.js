// The hole in the rock between the grotto of the Frozen Lake and the old watch of the Frozen Peaks: she walks into the dark on one side and out on the other, like the gorge in the valley.
// Both mouths look to the south, so after she has come out it only opens again when she has stepped away from it.
const ENDS = { lake: { x: 129.8, z: -66.2, to: 'peaks', out: [129.8, -63.4] }, peaks: { x: 69.3, z: 12.1, to: 'lake', out: [69.5, 14.3] } };
export function createTunnel(open) { let shut = false; const far = (e, p) => Math.hypot(p.x - e.x, p.z - e.z);
  return { near: (land, p, r = 30) => ENDS[land] && open() && far(ENDS[land], p) < r ? ENDS[land].to : '', // the far side is built while she is still on the way
    at(land, p) { const e = ENDS[land]; if (!e) return null; if (Math.abs(p.x - e.x) > 1.8 || p.z > e.z + 2.9 || p.z < e.z - 2) { shut = false; return null; } if (shut || !open()) return null;
      return { id: e.to, to: ENDS[e.to].out, door: 1, dark: p => (e.z + 2.7 - p.z) / 2.5, over: p => p.z < e.z + .25 && (shut = true) }; } }; }
