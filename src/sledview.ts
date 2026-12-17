// The ski jet and its rental hut: what they look like. The machine is one merged mesh (its lamps shine like
// the town's windows do); the hut is put together with the town's own kit.
import * as THREE from 'three';
import { HUT, RENT } from './course';
import { Batch, DARK, MULTI, SHUTTERS, SNOW, STEADY, STEEL, TWINKLE, V, WARM, WINDOW, WOOD, floorOf, ground, slope, windowAt, type Kit, type Mats } from './chalet';
import { bannerTexture } from './world';

/** The ski jet's parts, facing `yaw` like a rider (0 = down the hill), standing at x, y, z. */
export function sledParts(body: Batch, lit: Batch, x: number, y: number, z: number, yaw: number, color: string): void {
  const rot = -yaw;
  const put = (b: Batch, g: THREE.BufferGeometry, c: string, px: number, py: number, pz: number, rx = 0) => {
    if (rx) g.rotateX(rx);
    b.put(g.translate(px, py, pz), c, x, y, z, rot);
  };
  const box = (w: number, h: number, d: number, c: string, px: number, py: number, pz: number, rx = 0) => put(body, new THREE.BoxGeometry(w, h, d), c, px, py, pz, rx);
  // the belt it drives on, the tunnel over it, the long seat
  box(0.42, 0.26, 1.7, '#16142a', 0, 0.16, 0.45);
  box(0.5, 0.16, 1.9, STEEL, 0, 0.38, 0.45);
  box(0.36, 0.2, 1.15, '#1d1a36', 0, 0.56, 0.42);
  box(0.34, 0.14, 0.3, color, 0, 0.66, 0.92);
  for (const sd of [-1, 1]) {
    box(0.2, 0.05, 1.15, STEEL, sd * 0.34, 0.24, 0.1);                 // a board for each foot
    box(0.15, 0.05, 1.15, color, sd * 0.5, 0.05, -1.0);                // a ski, its tip turned up
    box(0.15, 0.05, 0.3, color, sd * 0.5, 0.12, -1.66, 0.5);
    box(0.06, 0.4, 0.06, STEEL, sd * 0.45, 0.24, -0.95, -0.25);        // and the arm down to it
    box(0.16, 0.24, 1.0, color, sd * 0.3, 0.42, -0.65, 0.08);          // the hood's sides
    box(0.04, 0.05, 0.9, '#f7f3ff', sd * 0.385, 0.5, -0.65, 0.08);     // with a stripe
    box(0.22, 0.05, 0.05, '#16142a', sd * 0.3, 1.02, -0.32);           // the handlebar
  }
  // the hood, the windscreen, the column
  box(0.56, 0.2, 0.85, color, 0, 0.62, -0.62, 0.2);
  box(0.5, 0.18, 0.45, color, 0, 0.45, -1.18, 0.45);
  box(0.48, 0.36, 0.04, '#b9d4ff', 0, 0.9, -0.62, 0.65);
  box(0.06, 0.4, 0.06, '#16142a', 0, 0.85, -0.38, 0.25);
  box(0.46, 0.04, 0.12, STEEL, 0, 0.36, 1.48);                         // the rear bumper
  // lamps: two in front, one red behind
  for (const sd of [-1, 1]) put(lit, new THREE.BoxGeometry(0.17, 0.09, 0.05), '#fff0c9', sd * 0.14, 0.6, -1.15, 0.3);
  put(lit, new THREE.BoxGeometry(0.3, 0.07, 0.04), '#ff3b4e', 0, 0.58, 1.1);
}

/** The one you ride. */
export function buildSled(M: Mats, color = '#ff4f93'): THREE.Group {
  const g = new THREE.Group(), body = new Batch(), lit = new Batch(true);
  sledParts(body, lit, 0, 0, 0, 0, color);
  g.add(body.mesh(M.solid, true, [lit])!);
  return g;
}

/** The rental hut on the right as you ride into town, with two more ski jets standing outside. */
export function rentalHut(K: Kit): void {
  const { solid, glow, bulbs } = K, y = floorOf(HUT), x = HUT.x, z = -HUT.s, f = x - HUT.hx; // its front, on the street
  solid.box(HUT.hx * 2, HUT.h + 0.6, HUT.hs * 2, WOOD[0], x, y + (HUT.h - 0.6) / 2, z);
  for (const sd of [-1, 1]) slope(solid, SNOW, x, y + HUT.h - 0.35, z, HUT.hx + 0.5, 0.9, HUT.hs * 2 + 0.9, 0.28, sd, 0.14, true);
  // a wide lit counter window, a door, a lantern
  glow.plane(1.9, 1.0, WINDOW, f, y + 1.65, z + 0.7, -Math.PI / 2, 0.03);
  solid.box(0.35, 0.1, 2.1, WOOD[2], f - 0.12, y + 1.08, z + 0.7);
  solid.box(0.12, 1.9, 0.9, DARK, f - 0.02, y + 0.95, z - 1.35);
  windowAt(K, x, y + 1.6, z + HUT.hs, 0, 1.1, 0.8, SHUTTERS[0]);
  glow.box(0.26, 0.36, 0.26, WINDOW, f - 0.3, y + 2.1, z - 0.6);
  bulbs.add(f - 0.3, y + 2.1, z - 0.6, WARM, STEADY, 0, 2.2);
  const ex = x - HUT.hx - 0.55, ey = y + HUT.h - 0.5;
  bulbs.line(V(ex, ey, z - HUT.hs - 0.4), V(ex, ey, z + HUT.hs + 0.4), 0.32, { colors: MULTI, kind: TWINKLE }, 0.1);
  // the sign's posts (the sign itself is in rentalSign)
  for (const sd of [-1, 1]) solid.box(0.1, 1.5, 0.1, DARK, x - 0.6 + sd * 1.2 * Math.cos(SIGN), y + HUT.h + 0.75, z + 0.5 + sd * 1.2 * Math.sin(-SIGN));
  for (const [ds, c] of [[-1.9, '#3d9bff'], [1.9, '#ffb02e']] as const) {
    const s = RENT.s + ds;
    sledParts(solid, K.glow, 14.8, ground(14.8, s), -s, -Math.PI / 2, c);
  }
}

const SIGN = -0.62; // turned from facing up the street towards the middle of it
/** "Ski jet" over the hut, facing you as you come in. */
export function rentalSign(): THREE.Mesh {
  const face = new THREE.MeshBasicMaterial({ map: bannerTexture('SKI JET RENTAL', '#ff4f93', '#fff6fb') }), side = new THREE.MeshLambertMaterial({ color: '#b83268' });
  const m = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.85, 0.14), [side, side, side, side, face, face]);
  m.position.set(HUT.x - 0.6, floorOf(HUT) + HUT.h + 1.5, -HUT.s + 0.58);
  m.rotation.y = SIGN;
  return m;
}
