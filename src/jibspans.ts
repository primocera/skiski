// Where the rails and boxes stand: plain data (how you ride them is in rails.ts).
export type JibType = 'box' | 'rail';
/** A point on the top: s down the hill, `up` metres above the snow there. */
export interface JibPoint { s: number; up: number }
export interface Jib {
  type: JibType;
  x: number;           // across the hill (every feature runs straight down)
  w: number;           // width of the top
  lead: 'ramp' | 'bump'; // ramp: ride straight on; bump: a hump to pop on from with a tap
  wobble: number;      // how hard it is to stay on, 1 = normal
  pts: JibPoint[];
}

/** An easy wide box at the top, a jib line in the side-hits zone and the open part, a rainbow over a finish roller. */
const rainbow: JibPoint[] = Array.from({ length: 9 }, (_, i) => ({ s: 916 + i * 2, up: 0.4 + 0.95 * Math.sin((Math.PI * i) / 8) }));
export const JIBS: Jib[] = [
  { type: 'box', x: 0, w: 1.0, lead: 'ramp', wobble: 0.4, pts: [{ s: 56, up: 0.35 }, { s: 68, up: 0.35 }] },
  { type: 'rail', x: 10, w: 0.1, lead: 'ramp', wobble: 0.65, pts: [{ s: 76, up: 0.4 }, { s: 87, up: 0.4 }] },
  { type: 'rail', x: -5, w: 0.1, lead: 'bump', wobble: 1, pts: [{ s: 432, up: 0.8 }, { s: 448, up: 0.8 }] },
  { type: 'rail', x: 5, w: 0.1, lead: 'bump', wobble: 1.15, pts: [{ s: 462, up: 0.75 }, { s: 470, up: 1.3 }, { s: 479, up: 0.45 }] },
  { type: 'box', x: -3.5, w: 0.6, lead: 'ramp', wobble: 0.75, pts: [{ s: 642, up: 0.4 }, { s: 654, up: 0.4 }] },
  { type: 'rail', x: 8, w: 0.1, lead: 'bump', wobble: 1, pts: [{ s: 662, up: 0.85 }, { s: 679, up: 0.85 }] },
  { type: 'box', x: -4, w: 0.6, lead: 'ramp', wobble: 1, pts: [{ s: 681, up: 0.45 }, { s: 688, up: 0.95 }, { s: 696, up: 0.4 }] },
  { type: 'box', x: 12, w: 0.7, lead: 'ramp', wobble: 1, pts: rainbow },
  { type: 'box', x: -6, w: 0.8, lead: 'ramp', wobble: 0.55, pts: [{ s: 965, up: 0.35 }, { s: 979, up: 0.35 }] },
  { type: 'rail', x: 6, w: 0.1, lead: 'ramp', wobble: 0.8, pts: [{ s: 966, up: 0.45 }, { s: 980, up: 0.45 }] },
  // down the town street
  { type: 'box', x: -5, w: 0.8, lead: 'ramp', wobble: 0.5, pts: [{ s: 1898, up: 0.4 }, { s: 1912, up: 0.4 }] },
  { type: 'rail', x: 5, w: 0.1, lead: 'ramp', wobble: 0.75, pts: [{ s: 1904, up: 0.45 }, { s: 1920, up: 0.45 }] },
];

/** The stretch of hill each one takes up, for whatever must keep clear of it. */
export const JIB_SPANS = JIBS.map((j) => ({ x: j.x, s0: j.pts[0].s, s1: j.pts[j.pts.length - 1].s }));
