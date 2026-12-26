// The ghost wolf waits under the king of all swords. Whoever climbs on is carried once round the blade, up through the cloud, and down on the first floor of the Sky Ruins.
// A scene like those of the sea and the giant: update(dt), view(camera), who (where she is), veil 0..1. `ride`: she sits on what she rides
import * as THREE from 'three';
export const DEN = { x: 6, z: -107 }, KING = { x: -9, z: -104 };
export const createSkyride = G => {
  const { fx, audio, world } = G, P = new THREE.Vector3(), Q = new THREE.Vector3(), E = new THREE.Vector3(), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = u => u * u * (3 - 2 * u), v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const dog = new THREE.Group(); let sits = null;
  const wind = (p, n) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random() * .8; fx.bit({ x: p.x + Math.sin(a) * r, y: p.y + .3 + Math.random() * 1.4, z: p.z + Math.cos(a) * r, vx: (Math.random() - .5) * 1.4, vy: -.4 - Math.random(), vz: (Math.random() - .5) * 1.4, life: .5 + Math.random() * .6, size: .07 + Math.random() * .13, c: fx.c3(['#4ea8ff', '#bfe4ff', '#ffffff'][i % 3]), cells: [4, 4, 15], mode: 1, drag: 1.5, rot: Math.random() * 6, a: .7 }); } };
  // path: a curve through points, T seconds; eye(u, p, out) where the camera stands, aim(u, p, out) what it looks at
  function scene({ pts, T, ease = u => u, eye, aim, veil, beats = [], ended, sfx, shake }) {
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 300; let t = 0, first = true, puff = 0, step = .016; const who = { x: 0, y: 0, z: 0, dx: 0, dz: -1, an: 'ride' }, at = Q.clone(), look = Q.clone(), left = [...beats];
    const api = { who, ride: 1, veil: veil(0), update(dt) { t += dt; step = dt; const u = clamp(t / T), s = clamp(ease(u)); c.getPointAt(s, P); c.getTangentAt(Math.min(.999, s), E); who.x = P.x; who.y = P.y; who.z = P.z; const l = Math.hypot(E.x, E.z); if (l > .12) { who.dx = E.x / l; who.dz = E.z / l; } api.veil = veil(u); while (left.length && t >= left[0][0]) left.shift()[1]({ sfx, shake, p: P }); if ((puff -= dt) < 0) { puff = .035; wind(P, 2); } if (t >= T) ended(); },
      view(cam) { eye(clamp(t / T), P, at); aim(clamp(t / T), P, look); if (first) { E.copy(at); api.a = at.clone(); api.l = look.clone(); first = false; } const k = 1 - Math.exp(-step * 7); api.a.lerp(at, k); api.l.lerp(look, 1 - Math.exp(-step * 16)); cam.position.copy(api.a); cam.lookAt(api.l); if (Math.abs(cam.fov - 50) > .1) { cam.fov += (50 - cam.fov) * .06; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); } };
    return api;
  }
  return { DEN,
    // round the sword: she runs off over the field, takes to the air, and the blade turns by beside her
    up: o => { const g = (x, z) => world.heightAt(x, z), pts = [o.from.clone(), v3(13, g(13, -112), -112), v3(15, g(15, -120) + 1.4, -120)], R = 17; for (let i = 0; i <= 11; i++) { const a = 2.45 + i * .56, r = R - i * .35; pts.push(v3(KING.x + Math.sin(a) * r, 5 + i * 3.4 + i * i * .16, KING.z + Math.cos(a) * r)); } const e = pts.at(-1); pts.push(v3(e.x * .4 + KING.x * .6, e.y + 12, e.z), v3(KING.x, e.y + 30, KING.z - 4));
      return scene({ ...o, pts, T: 9.5, ease: u => .1 * u + .9 * u * u * (1.6 - .6 * u), veil: u => soft(clamp((u - .86) / .13)), beats: [[.05, x => { x.sfx('ready', { pitch: .7 }); }], [1.9, x => { x.sfx('wave', { pitch: .6 }); x.shake(.25); fx.dust(x.p); }], [4.4, x => x.sfx('wave', { pitch: .5, vol: .7 })], [7.6, x => { x.sfx('wave', { pitch: .42 }); x.shake(.2); }]],
        eye(u, p, q) { const x = p.x - KING.x, z = p.z - KING.z, l = Math.hypot(x, z) || 1, k = soft(clamp((u - .12) / .3)); q.set(p.x + x / l * (3 + 10 * k), p.y + 5.5 - 3.6 * k, p.z + z / l * (3 + 10 * k) + 7 * (1 - k)); q.y = Math.max(q.y, g(q.x, q.z) + 1.3); }, aim(u, p, q) { const k = soft(clamp((u - .2) / .4)); q.set(p.x + (KING.x - p.x) * .1 * k, p.y + 1.4 + 2.6 * k, p.z + (KING.z - p.z) * .1 * k); } }); },
    // out of the cloud below the ruins, over the edge, and down on the first floor
    down: o => { const a = o.to, y = world.heightAt(a.x, a.z), pts = [v3(-17, -15, 40), v3(-15, -3, 27), v3(-7, 9, 21), v3(2, 8.6, 17), v3(a.x + 1, y + 2.4, a.z + 5), v3(a.x, y, a.z)];
      return scene({ ...o, pts, T: 5.6, ease: u => 1 - (1 - u) ** 1.7, veil: u => 1 - soft(clamp(u / .22)), beats: [[.1, x => x.sfx('wave', { pitch: .5 })], [2.4, x => x.sfx('wave', { pitch: .7, vol: .6 })], [5.1, x => { x.sfx('step'); fx.dust(x.p); }]],
        eye(u, p, q) { const k = soft(clamp((u - .45) / .5)); q.set(p.x * (1 - .5 * k) - 3 * (1 - k), p.y + 4 + 10 * k, p.z + 11 + 4 * k); }, aim(u, p, q) { q.set(p.x, p.y + 1.4, p.z - 3 * (1 - soft(clamp((u - .45) / .5)))); } }); },
    // the wolf that waits: only as long as he is not hers
    wait(here, dt, H) { if (!here) { if (sits) { sits.remove(); sits = null; } return; } if (!sits) { G.sprites.pre('dog'); sits = G.sprites.make('dog'); sits.scale = 1.15; sits.setAnim('sit', { loop: true }); const y = world.heightAt(DEN.x, DEN.z); sits.group.position.set(DEN.x, y, DEN.z); sits.glow = .4; } const x = H.p.x - DEN.x, z = H.p.z - DEN.z; if (Math.hypot(x, z) < 26) sits.face(x, z); if (Math.random() < dt * 3) wind(E.copy(sits.group.position).setZ(DEN.z - .5), 1); }
  };
};
