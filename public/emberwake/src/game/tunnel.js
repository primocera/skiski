// Ways through the dark that nobody tells her about: the hole in the rock between the grotto of the Frozen Lake and the old watch of the Frozen Peaks, and the cracks in the ice that lead down to a street of the drowned town and up again.
// She walks into the dark on one side and out on the other, like the gorge in the valley. After she has come out nothing opens again until she has stepped away.
const HOLES = { lake: [{ x: 129.8, z: -66.2, to: 'peaks', out: [69.5, 14.3], gate: 1 },
  { x: -15.5, z: -55, to: 'lake', out: [-43, 20.9], crack: 1 }, { x: -43, z: 18.2, to: 'lake', out: [-13.3, -55.4] }, { x: 14, z: -73.4, to: 'lake', out: [-17.7, 21.3], crack: 1 }, { x: -17.5, z: 18.6, to: 'lake', out: [11.8, -73.8] }],
peaks: [{ x: 69.3, z: 12.1, to: 'lake', out: [129.8, -63.4], gate: 1 }] };
export function createTunnel(open) { let shut = false; const far = (e, p) => Math.hypot(p.x - e.x, p.z - e.z), by = (e, p) => e.crack ? far(e, p) < 1.9 : Math.abs(p.x - e.x) <= 1.8 && p.z <= e.z + 2.9 && p.z >= e.z - 2;
  return { near: (land, p, r = 30) => { const e = HOLES[land]?.find(e => e.gate); return e && open() && far(e, p) < r ? e.to : ''; }, // the far side is built while she is still on the way
    at(land, p) { const e = HOLES[land]?.find(e => by(e, p)); if (!e) { shut = false; return null; } if (shut || e.gate && !open()) return null;
      return { id: e.to, to: e.out, door: 1, dark: p => e.crack ? (1.7 - far(e, p)) / 1.1 : (e.z + 2.7 - p.z) / 2.5, over: p => (e.crack ? far(e, p) < .6 : p.z < e.z + .25) && (shut = true) }; } }; }
