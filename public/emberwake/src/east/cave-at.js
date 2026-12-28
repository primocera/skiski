// Where the cave behind the second falls of the Millrace is, and how one stands in it. The building is in cave.js.
export const LEDGE = [[19.5, -132.1], [17.3, -132.4], [15.6, -132.9], [15.05, -133.6], [15.05, -134.7]], LY = -.4, GATE = { x: 15.05, z: -133.2 }, IN = -170; // the wet stones she can walk on, and the place where the water is thin
const seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
export const ledge = (x, z) => { let d = 9; for (let i = 1; i < LEDGE.length; i++) d = Math.min(d, seg(x, z, LEDGE[i - 1], LEDGE[i])); return d; }, ledgeY = x => LY + .55 * Math.max(0, Math.min(1, (x - 17.7) / 1.5));
export const ROOM = { x: 15, z: -200, dz: -60.5 }; // dz: from the falls to the mouth of the room
export const CAVE_CHEST = { x: 16.6, z: -202.1, secret: 1 }, LAMP = { x: 13.1, z: -201.5 };
export const CAVE_FIRES = [{ x: LAMP.x, z: LAMP.z, y: .62, size: .3, r: 6, k: 1.3, kind: 'none' }];
const wob = a => Math.sin(a * 3 + 1) * .3 + Math.sin(a * 5 + 2.3) * .22;
// above 0 inside: a round room and the short way in from the water
export const inside = (x, z) => { const dx = x - ROOM.x, dz = z - ROOM.z, a = Math.atan2(dx, dz); return Math.max((1 - Math.hypot(dx / 4.7, dz / 3.7)) * 3.9 + wob(a), Math.min(1.25 - Math.abs(dx - .1), -192.9 - z, z + 201), Math.min(.95 - Math.abs(dx), -201 - z, z + 206)); };
const SOLID = [[CAVE_CHEST.x, CAVE_CHEST.z, .55], [LAMP.x, LAMP.z, .42], [17.9, -199.4, .45], [12, -199.2, .4]];
export const floor = (x, z) => .04 + Math.sin(x * 1.3) * Math.sin(z * 1.1) * .05;
export function withCave(m) { // the room on top of what the land already knows
  const h = m.heightAt, w = m.waterAt, c = m.collide, g = m.ground;
  return { ...m, heightAt: (x, z) => z < IN ? floor(x, z) : h(x, z), ground: (x, z) => z < IN ? floor(x, z) : g(x, z), waterAt: (x, z) => z < IN ? false : w(x, z), collide(p, r = .35) { if (p.z > IN) return c(p, r);
    for (let q = 0; q < 6; q++) { const d = inside(p.x, p.z); if (d < r) { const e = .1; let gx = inside(p.x + e, p.z) - inside(p.x - e, p.z), gz = inside(p.x, p.z + e) - inside(p.x, p.z - e), l = Math.hypot(gx, gz) || 1; if (d < -3) { gx = ROOM.x - p.x; gz = ROOM.z - p.z; l = Math.hypot(gx, gz) || 1; } const n = Math.min(r - d, .6); p.x += gx / l * n; p.z += gz / l * n; } for (const [x, z, R] of SOLID) { const dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz) || .01; if (l < R + r) { p.x = x + dx / l * (R + r); p.z = z + dz / l * (R + r); } } } return p; } };
}
