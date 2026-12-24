import * as THREE from 'three';
import { cur, U, env, applyClock } from './shared.js';
import { Track, TRACKS } from './track.js';
import { plan } from './scenery.js';
import { createGround, createWater, paintGround, shadeSpot } from './world/ground.js';
import { createGrass } from './world/grass.js';
import { createTrees } from './world/trees.js';
import { createProps } from './world/props.js';
import { createRoad } from './world/road.js';
import { createSky } from './world/sky.js';

const tracks = {};
export const trackOf = id => { if (!tracks[id]) { tracks[id] = new Track(TRACKS[id]); plan(tracks[id]); } return tracks[id]; };
const breathe = () => new Promise(r => setTimeout(r, 0));

/** Builds one track's land into its own group. Everything is freed again when the next one is built. */
export async function createWorld(scene, renderer, id) {
  const T = cur.track = trackOf(id), g = new THREE.Group(); env.clock = T.def.clock; applyClock(); U.uSnow.value = T.def.snow ? 1 : 0;
  await breathe(); paintGround(); await breathe();
  for (const t of T.scene.trees) if (t.kind !== 'far' && Math.hypot(t.x, t.z) < 172) shadeSpot(t.x, t.z, (t.kind === 'bush' ? 2 : t.kind === 'pine' ? 3.4 : 5) * t.s, T.def.snow ? 0.3 : 0.55);
  const sky = createSky(g, renderer), props = createProps(g); await breathe(); createGround(g); const road = createRoad(g); road.dress(props.mat); createTrees(g, T.scene.trees); for (const w of T.water) createWater(g, sky, w); await breathe();
  const grass = createGrass(g, T.colliders); scene.add(g);
  g.traverse(o => { if (o.isMesh || o.isPoints) { o.matrixAutoUpdate = o.matrixAutoUpdate; } });
  return { T, sun: sky.sun, road, update(dt, at, camera, race) { sky.update(at, camera); props.update(dt); road.update(race, dt); grass(camera.position); },
    dispose() { scene.remove(g); scene.fog = null; const seen = new Set(), kill = o => { if (o && !seen.has(o)) { seen.add(o); o.dispose?.(); } }; g.traverse(o => { kill(o.geometry); if (o.isInstancedMesh || o.isLight) o.dispose?.(); for (const m of [].concat(o.material || [])) { if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v?.isTexture && !v.userData.keep) kill(v); } if (m.map) kill(m.map); kill(m); } }); } };
}
