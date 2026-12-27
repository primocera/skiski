// The vegetable garden: she sows, waters and picks. Watered beds grow one step with every service, ripe vegetables go into her dishes.
import * as THREE from 'three';
import { U, clamp } from './shared.js';
import { kitMat } from './kit.js';
import { PLOT, BEDS, CROPS, GROWN, bedGeo, plotGeo, soilGeo, canGeo } from './places/plot.js';

const EMPTY = 0, SOWN = 1, RIPE = 3, TIME = { sow: 0.9, water: 1.9, pick: 1.0 }, ROWS = [1.4, 4.02, 6.9]; // ROWS: the free lanes between the beds
/** The garden as it is found the first time: something to pick, something to water, the rest to sow. */
export const newGarden = () => ({ beds: [[RIPE, 0], [2, 0], [EMPTY, 0], [EMPTY, 0], [EMPTY, 0], [SOWN, 0]], stock: {} });

export function createGrowing({ scene, layout, chef, P, S, fx, audio, save }) {
  const root = new THREE.Group(), mat = kitMat({ side: THREE.DoubleSide }), at = { x: 0 }, T = S.garden; mat.userData.u.uCut.value = 999; scene.add(root);
  const add = (g, cast = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; root.add(m); return m; };
  add(plotGeo()); const soil = add(soilGeo(), false); const beds = BEDS.map((b, i) => { const m = add(undefined); m.position.set(b.x, 0, b.z); return { ...b, m, i, key: '' }; });
  const can = new THREE.Mesh(canGeo(), kitMat({ side: THREE.DoubleSide })); can.castShadow = true; can.position.set(0, 0.06, 0.06); can.visible = false; chef.hold.add(can);
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.024, 7, 5), new THREE.MeshStandardMaterial({ color: '#bfeaff', roughness: 0.15, emissive: '#4ab0ea', emissiveIntensity: 0.35 }), 48); drops.frustumCulled = false; drops.visible = false; scene.add(drops);
  const M = new THREE.Matrix4(), V = new THREE.Vector3(), G = { root, beds, stock: T.stock, act: null, got: null };
  const kind = b => { const [s, w] = T.beds[b.i]; return s === RIPE ? 'pick' : s === EMPTY ? 'sow' : w ? '' : 'water'; };
  G.kind = kind;
  const dress = b => { const [s, w] = T.beds[b.i], key = s + ',' + w; if (b.key === key) return; b.key = key; b.m.geometry.dispose(); b.m.geometry = bedGeo(b, s, w); };
  /** Bigger rooms push the garden aside, so that it always lies next to the wall. */
  G.shade = on => { if (on !== G.dark) { G.dark = on; for (const m of root.children) if (m !== soil) m.castShadow = on; } };
  G.sync = () => { at.x = Math.max(0, layout.W / 2 - 4); root.position.x = at.x; U.uPlot.value.set(PLOT.x0 - 0.6 + at.x, PLOT.z0 - 0.5, PLOT.x1 + 0.5 + at.x, PLOT.z1 + 0.5); beds.forEach(dress); };
  G.grow = () => { for (const q of T.beds) if (q[1] && q[0] < RIPE) { q[0]++; q[1] = 0; } G.sync(); };
  const n = c => T.stock[c] || 0;
  G.has = r => (GROWN[r] || []).find(c => n(c) > 0);
  G.use = r => { const c = G.has(r); if (c) T.stock[c]--; return c; };
  G.back = c => { if (c) T.stock[c] = n(c) + 1; };

  // ---------- walking ----------
  const stand = b => [(b.x < PLOT.mid ? 8.85 : b.crop === 'pumpkin' ? 8.75 : 9.25) + at.x, b.z], near = b => { const [x, z] = stand(b); return Math.hypot(P.x - x, P.z - z) < 0.3; };
  G.enter = () => { G.sync(); P.x = PLOT.gate + at.x; P.z = PLOT.z1 + 0.6; P.yaw = Math.PI; P.act = null; P.goal = null; P.path = [[PLOT.gate + at.x, 7.6], [PLOT.mid + at.x, 6.7]]; };
  G.leave = () => { G.act = null; can.visible = drops.visible = false; chef.state.carry = false; chef.state.work = ''; };
  G.go = b => {
    if (G.act || !kind(b)) return false; const start = () => { G.act = { b, kind: kind(b), t: 0 }; P.yawTo = Math.atan2(b.x + at.x - P.x, b.z - P.z); audio.sfx({ pick: 'pick', water: 'water', sow: 'plop' }[G.act.kind]); }; P.goal = { x: b.x + at.x, z: b.z }; if (near(b)) { P.path = null; start(); return true; }
    const p = [], mid = PLOT.mid + at.x; if (Math.abs(P.x - mid) > 0.45) { const r = ROWS.reduce((a, c) => Math.abs(c - P.z) < Math.abs(a - P.z) ? c : a); p.push([P.x, r], [mid, r]); } p.push([mid - 0.05, b.z], stand(b)); P.path = p; P.act = start; return true;
  };
  G.suggest = () => { if (G.act) return null; const o = beds.filter(kind).sort((a, b) => (kind(b) === 'pick') - (kind(a) === 'pick') || rank(a) - rank(b))[0]; if (!o) return null; const k = kind(o); return { icon: { pick: 'pick', water: 'can', sow: 'seed' }[k], label: { pick: 'Pick', water: 'Water', sow: 'Sow' }[k], far: !near(o), go: () => G.go(o) }; };
  const rank = b => { const [x, z] = stand(b); return Math.hypot(P.x - x, P.z - z); };
  G.tap = (x, z) => { const b = beds.find(q => Math.abs(x - at.x - q.x) < q.w / 2 + 0.25 && Math.abs(z - q.z) < q.d / 2 + 0.3); return b ? G.go(b) : null; };
  G.collide = push => { P.x = clamp(P.x, PLOT.x0 + 0.35 + at.x, PLOT.x1 - 0.35 + at.x); P.z = clamp(P.z, PLOT.z0 + 0.5, PLOT.z1 - 0.35); for (const b of beds) push(b.x - b.w / 2 + at.x, b.z - b.d / 2, b.x + b.w / 2 + at.x, b.z + b.d / 2); push(9.3 + at.x, 6.75, 10.3 + at.x, 8.3); push(8.7 + at.x, -1.2, 9.2 + at.x, -0.7); };

  function done(a) {
    const q = T.beds[a.b.i], x = a.b.x + at.x, z = a.b.z; if (a.kind === 'sow') { q[0] = SOWN; q[1] = 0; audio.sfx('place'); fx.dust(x, 0.4, z, 8); }
    else if (a.kind === 'water') { q[1] = 1; audio.sfx('good'); fx.sparkle(x, 0.7, z, 12, '#bfeaff', 0.9); }
    else { q[0] = EMPTY; q[1] = 0; T.stock[a.b.crop] = n(a.b.crop) + CROPS[a.b.crop].n; G.got = { x, z, n: CROPS[a.b.crop].n, crop: a.b.crop, t: 1.3 }; audio.sfx('perfect'); fx.sparkle(x, 0.9, z, 22, '#ffe08a', 0.9); chef.cheer(); }
    dress(a.b); save();
  }
  G.update = dt => {
    const a = G.act, st = chef.state; if (G.got && (G.got.t -= dt) < 0) G.got = null; if (P.path && a) { G.act = null; }
    const on = G.act; st.work = on && on.kind !== 'water' ? 'stir' : ''; st.carry = can.visible = drops.visible = !!on && on.kind === 'water'; if (!on) return; on.t += dt;
    if (on.kind === 'water') { // the same curved spray as in the picture
      can.scale.setScalar(Math.min(1, on.t * 7)); chef.group.updateMatrixWorld(); const w = can.localToWorld(V.set(0, -0.14, 0.5)), sx = Math.sin(P.yaw), sz = Math.cos(P.yaw);
      for (let i = 0; i < 48; i++) { const u = (on.t * 1.7 + i / 48) % 1, sp = ((i * 7) % 10 / 9 - 0.5) * 0.4, t = u * 0.42, k = on.t > u * 0.6 + 0.15 ? 1 : 0; M.makeScale(k, 1.7 * k, k).setPosition(w.x + sx * t * 1.6 + sz * sp * u, w.y + 0.25 * t - 5.4 * t * t, w.z + sz * t * 1.6 - sx * sp * u); drops.setMatrixAt(i, M); } drops.instanceMatrix.needsUpdate = true;
    }
    if (on.t > TIME[on.kind]) { G.act = null; G.update(0); done(on); }
  };
  G.lane = PLOT.mid; G.at = at; G.sync(); return G;
}
