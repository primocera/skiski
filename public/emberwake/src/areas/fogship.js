// The airship of the Sky Ruins: it lies at the south west shore of the first island; for the fishing it hangs out over the near sea of cloud (approved picture: fishing in the fog).
import { hullKit, envKit } from './fogship-kit.js'; import { createCloud, puffs } from './fogship-cloud.js'; import { THREE } from './wood-kit.js';
const MOOR = { x: -12.4, y: -.35, z: 15, ry: .785 }, OUT = { x: -20, y: -8, z: 60, ry: .38 }, BASE = -20.6; // the cloud lies 12.6 under the deck
const FAR = [[-8, -11.5, 24, 46, 5, .4, .3, 1], [-40, -10.5, 8, 60, 7, .4, .35, 2], [-3, -10.6, 25.5, 10, 6, .9, .3, 6], [22, -11, 6, 50, 6, .4, .4, 3]], NEAR = [[3.6, .2, 4, 5, 2.2, .7, .1, 7], [3.2, .1, -1.5, 5, 2, .6, .1, 8], [2.6, .3, -6, 6, 2.6, .7, .1, 9], [4, .1, 8, 6, 2.6, .7, .1, 10]];
export function* shipSteps(scene, ctx) {
  const U = ctx.U, g = new THREE.Group(), far = scene.children.find(o => o.renderOrder === -10), mat = ctx.stuff('kit', 0); yield; const hull = new THREE.Mesh(hullKit({ lamps: [], fires: [], glows: [] }), mat); yield; const bag = new THREE.Mesh(envKit(), mat); yield;
  for (const m of [hull, bag]) { m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); } g.add(hull, bag); scene.add(g); let cloud = null, mist = null, old = null; const V = (x, y, z) => new THREE.Vector3(x, y, z), put = o => { g.position.set(o.x, o.y, o.z); g.rotation.y = o.ry; g.updateMatrixWorld(true); }; put(MOOR);
  const w = (x, y, z) => g.localToWorld(V(x, y, z)), LAMPS = [[1.6, 2.0, -2.6, 9, 1.5], [-1.8, 2.2, 4.6, 8, 1.3], [.6, 7.2, 3, 11, 1.1]];
  return { on: false, base: BASE, spot: { x: -8.6, z: 11.1 }, at: w, get cloud() { return cloud; },
    // out over the cloud and back; done while the picture is black
    sail(on) { this.on = on; put(on ? OUT : MOOR); U.uLow.value = on ? 1 : 0; if (far) far.visible = !on;
      if (on && !cloud) { cloud = createCloud(scene, { U }, BASE); mist = puffs(scene, { U }, NEAR.map(q => { const p = w(q[0], 0, q[2]); return [p.x, BASE + q[1], p.z, ...q.slice(3)]; }).concat(FAR)); cloud.u.uShip.value.set(OUT.x, OUT.z, 1e4, 1e4); }
      if (cloud) cloud.visible = mist.visible = on; if (on) old = LAMPS.map((_, i) => [U.uDyn.value[i].clone(), U.uDynC.value[i].clone()]); else if (old) { old.forEach(([a, b], i) => { U.uDyn.value[i].copy(a); U.uDynC.value[i].copy(b); }); old = null; } },
    height: (x, z) => Math.hypot(x - OUT.x, z - OUT.z) < 9 ? OUT.y : null,
    update() { if (this.on) LAMPS.forEach(([x, y, z, r, k], i) => { const p = w(x, y, z); U.uDyn.value[i].set(p.x, p.y, p.z, r); U.uDynC.value[i].set('#ff9d45').multiplyScalar(k); }); } }; }
