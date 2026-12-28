// Small rooms off the edge of a land (a cave, a cellar, a hollow tree): where one can stand in them, and the ways in and out. No three.js here. Built in rooms.js, walked through by game/secrets.js.
// room: { x, z, parts: [[x0, z0, x1, z1, radius]] (from its middle), solids: [[x, z, r]] (land), outside: { x, z } (where the map shows her) }
// gate: { x, z, w, dir: -1 walks in to the north, 1 to the south, to: [x, z], need? } : she has to walk that way, standing there does nothing
const { max, min, hypot, sin } = Math;
export function inside(R, X, Z) { const x = X - R.x, z = Z - R.z; let d = -99; for (const [a, b, c, e, r] of R.parts) { const u = c - a, v = e - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); d = max(d, r - hypot(x - a - u * t, z - b - v * t)); } return d + (R.brick ? 0 : sin(X * 1.7) * sin(Z * 1.9) * .16); }
export const floor = (x, z) => .04 + sin(x * 1.3) * sin(z * 1.1) * .05;
export const roomOf = (rooms, x) => rooms.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a);
export function withRooms(m, rooms, edge) {
  const { heightAt: h, waterAt: w, collide: c, ground: g } = m, own = (x, z) => z < edge && Math.abs(roomOf(rooms, x).x - x) < 16;
  return { ...m, heightAt: (x, z) => own(x, z) ? floor(x, z) : h(x, z), ground: (x, z) => own(x, z) ? floor(x, z) : g(x, z), waterAt: (x, z) => own(x, z) ? false : w(x, z), collide(p, r = .35) { if (!own(p.x, p.z)) return c(p, r); const R = roomOf(rooms, p.x), f = (x, z) => inside(R, x, z);
    for (let q = 0; q < 7; q++) { const d = f(p.x, p.z), e = .1; if (d < r) { const gx = f(p.x + e, p.z) - f(p.x - e, p.z), gz = f(p.x, p.z + e) - f(p.x, p.z - e), l = hypot(gx, gz) || 1, n = min(r - d, .8); p.x += gx / l * n; p.z += gz / l * n; } for (const [x, z, s] of R.solids) { const dx = p.x - x, dz = p.z - z, l = hypot(dx, dz) || .01; if (l < s + r) { p.x = x + dx / l * (s + r); p.z = z + dz / l * (s + r); } } } return p; } };
}
