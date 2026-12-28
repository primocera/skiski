// The lands of the game, drawn one at a time. The valley and the east are ready from the start; the deeps are built the first time somebody climbs down. The rest of the game talks to one `world`, which is whichever land the hero stands in.
import * as THREE from 'three';
import * as valley from './world.js';
import * as east from './east.js';
import { dressDoors } from './doors.js';
export const PASS = { // the gorge between them: walking past x leads to the spot `to` in the other land
  '': { over: p => p.x > 28.2 && Math.abs(p.z - 4.6) < 4, dark: p => Math.abs(p.z - 4.6) < 12 ? (p.x - 25.6) / 2.4 : 0, to: [-40.4, 11.6], id: 'east' },
  east: { over: p => p.x < -42.6, dark: p => (-40.2 - p.x) / 2.2, to: [26, 4.6], id: '' },
  // the bank of fog behind the high beacon: white closes in while she walks, and opens again on the other side. veil: fog instead of darkness
  hills: { over: p => p.z < -67.6, dark: p => (-62.2 - p.z) / 5, to: [-8.7, 20.4], id: 'fog', veil: 1 },
  fog: { over: p => p.z > 21.6, dark: p => (p.z - 16.4) / 4.8, to: [2.2, -66.4], id: 'hills', veil: 1 },
};
export const DOORS = [ // used with the action button, both ways. A door without a far side only answers with `shut`
  { id: 'hatch', needs: 'under', shut: 'It goes down a long way. Hobb may know where to.', a: { land: 'east', x: 2.9, z: -57.6, text: 'Climb down' }, b: { land: 'deeps', x: 5.9, z: -7.35, text: 'Climb up' } },
  { id: 'drain', needs: 'under', shut: 'It goes down a long way. Hobb may know where to.', a: { land: '', x: 23.1, z: -96.8, text: 'Climb down' }, b: { land: 'deeps', x: 7, z: -59.75, text: 'Climb up' } },
  { id: 'stair', needs: 'stair', a: { land: 'deeps', x: 12.6, z: -59.6, text: 'Go up' }, b: { land: 'hills', x: -28, z: 5.7, text: 'Go down' }, wait: 'The gate is down. Two wheels must lift it.', shut: 'Loose stones on the stair. Night wind comes down, and the smell of grass.' }, // the way up into the hills
];
const LATE = { deeps: async () => { const [d, l] = await Promise.all([import('./areas/deeps.js'), import('./areas/land.js')]); return { U: null, make: (g, o) => l.createLand(g, d.deeps, o) }; },
  hills: async () => { const [b] = await Promise.all([import('./areas/body.js')]); return { U: null, make: (g, o) => b.createHills(g, o) }; },
  sea: async () => { const [f] = await Promise.all([import('./areas/sea.js')]); return { U: null, make: (g, o) => f.createSea(g, o) }; },
  wood: async () => { const [f] = await Promise.all([import('./areas/wood.js')]); return { U: null, make: (g, o) => f.createWood(g, o), steps: f.steps }; },
  high: async () => { const [f] = await Promise.all([import('./areas/high.js')]); return { U: null, make: (g, o) => f.createHigh(g, o), steps: f.steps }; },
  lake: async () => { const [f] = await Promise.all([import('./areas/lake.js')]); return { U: null, make: (g, o) => f.createLake(g, o), steps: f.steps }; },
  peaks: async () => { const [f] = await Promise.all([import('./areas/peaks.js')]); return { U: null, make: (g, o) => f.createPeaks(g, o), steps: f.steps }; },
  waste: async () => { const f = await import('./areas/waste.js'); return { U: null, make: (g, o) => f.createWaste(g, o), steps: f.steps }; },
  grove: async () => { const f = await import('./areas/grove.js'); return { U: null, make: (g, o) => f.createGrove(g, o), steps: f.steps }; },
  swords: async () => { const f = await import('./areas/swords.js'); return { U: null, make: (g, o) => f.createSwords(g, o), steps: f.steps }; },
  back: async () => { const f = await import('./areas/back.js'); return { U: null, make: (g, o) => f.createBack(g, o), steps: f.steps }; },
  locke: async () => { const f = await import('./areas/locke.js'); return { U: null, make: (g, o) => f.createLocke(g, o), steps: f.steps }; },
  desert: async () => { const f = await import('./areas/desert.js'); return { U: null, make: (g, o) => f.createDesert(g, o), steps: f.steps }; },
  jungle: async () => { const f = await import('./areas/jungle.js'); return { U: null, make: (g, o) => f.createJungle(g, o), steps: f.steps }; },
  city: async () => { const f = await import('./areas/city.js'); return { U: null, make: (g, o) => f.createCity(g, o), steps: f.steps }; },
  skyland: async () => { const f = await import('./areas/skyland.js'); return { U: null, make: (g, o) => f.createSkyland(g, o), steps: f.steps }; },
  ash: async () => { const f = await import('./areas/ash.js'); return { U: null, make: (g, o) => f.createAsh(g, o), steps: f.steps }; },
  fog: async () => { const [f] = await Promise.all([import('./areas/waking.js')]); return { U: null, make: (g, o) => f.createFog(g, o) }; } };
export const BESIDE = { hills: 'fog', fog: 'hills', sea: 'wood' }; // lands one walks between are always built as a pair
export function createLands(scene, region, opts) {
  const stage = f => { const g = new THREE.Group(); g.visible = false; scene.add(g); const w = f(g); return { g, w }; }, make = m => ({ ...stage(g => m.createWorld(g, opts)), U: m.U });
  const all = { '': make(valley), east: make(east) }, files = {}, pend = {}; let cur; dressDoors(DOORS, all);
  const api = {
    region: '',
    go(id) { if (cur) cur.g.visible = false; cur = all[id]; cur.g.visible = true; scene.fog = cur.g.fog; scene.background = cur.g.background; api.region = id; return cur; },
    get U() { return cur.U; }, get stage() { return cur.g; }, stageOf: id => all[id].g, of: id => all[id]?.w,
    fetch: id => files[id] ||= LATE[id]().catch(e => { delete files[id]; throw e; }), // only the files, long before they are needed
    late: id => id in LATE,
    async load(id) { if (BESIDE[id]) await api.build(BESIDE[id]); await api.build(id); },
    // `slow`: a few thousandths of a second in every frame. Somebody who gets there sooner calls build again, and the rest is done at once
    build(id, slow, after) { if (all[id]) return Promise.resolve(); const p = pend[id]; if (p) { if (!slow) p.slow = false; return p.done; } const job = pend[id] = { slow: !!slow }; return job.done = (async () => { const m = await api.fetch(id); if (!m.steps) { const s = stage(g => m.make(g, opts)); all[id] = { ...s, get U() { return s.w.U; } }; return; }
      const g = new THREE.Group(); g.visible = false; scene.add(g); const it = m.steps(g, opts); let r, t = performance.now(); for (; !(r = it.next()).done;) if (job.slow && performance.now() - t > 5) { await new Promise(f => requestAnimationFrame(f)); t = performance.now(); }
      const w = r.value, land = { g, w, get U() { return w.U; } }; if (after) { const it = after(land, id); for (let k = 0; !it.next().done;) if (job.slow) { await new Promise(f => requestAnimationFrame(f)); k++; } } all[id] = land; })().finally(() => { delete pend[id]; }); },
    drop(...ids) { for (const id of ids) { const o = all[id]; if (!o || o === cur) continue; o.g.traverse(m => { m.geometry?.dispose(); for (const k of [].concat(m.material || [])) k.dispose(); m.shadow?.map?.dispose(); }); scene.remove(o.g); delete all[id]; } }, // gives the memory back; the land is built again when somebody goes there
    doors: id => DOORS.flatMap(d => [[d, d.a, d.b], [d, d.b, d.a]]).filter(l => l[1]?.land === id).map(([d, here, there]) => ({ ...d, here, there })),
  };
  api.go('');
  api.world = new Proxy({}, { get: (_, k) => cur.w[k], has: (_, k) => k in cur.w, set: (_, k, v) => { cur.w[k] = v; return true; } });
  return api;
}
