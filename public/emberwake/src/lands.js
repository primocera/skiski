// The valley and the east, both ready at once and drawn one at a time. The rest of the game talks to one `world`, which is whichever land the hero stands in.
import * as THREE from 'three';
import * as valley from './world.js';
import * as east from './east.js';
export const PASS = { // the gorge between them: walking past x leads to the spot `to` in the other land
  '': { over: p => p.x > 28.2 && Math.abs(p.z - 4.6) < 4, dark: p => (p.x - 25.6) / 2.4, to: [-40.4, 11.6] },
  east: { over: p => p.x < -42.6, dark: p => (-40.2 - p.x) / 2.2, to: [26, 4.6] },
};
export function createLands(scene, region, opts) {
  const make = m => { const g = new THREE.Group(); g.visible = false; scene.add(g); return { g, w: m.createWorld(g, opts), U: m.U }; };
  const all = { '': make(valley), east: make(east) }; let cur;
  const api = {
    region: '',
    go(id) { if (cur) cur.g.visible = false; cur = all[id]; cur.g.visible = true; scene.fog = cur.g.fog; scene.background = cur.g.background; api.region = id; return cur; },
    get U() { return cur.U; }, get stage() { return cur.g; }, stageOf: id => all[id].g, of: id => all[id].w,
  };
  api.go(region);
  api.world = new Proxy({}, { get: (_, k) => cur.w[k], has: (_, k) => k in cur.w, set: (_, k, v) => { cur.w[k] = v; return true; } });
  return api;
}
