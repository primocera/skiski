import { createGround, createWater } from './world/ground.js';
import { createGrass } from './world/grass.js';
import { placeTrees, createTrees } from './world/trees.js';
import { createGarden } from './world/garden.js';
import { createSky } from './world/sky.js';
import { createWildlife } from './creatures/wildlife.js';

// Everything outside the restaurant.
export function createWorld(scene, renderer) {
  const colliders = [], sky = createSky(scene, renderer), trees = placeTrees(colliders), garden = createGarden(scene, colliders);
  createGround(scene); createTrees(scene, trees); createWater(scene, sky); const grass = createGrass(scene, colliders), wild = createWildlife(scene);
  return { colliders, sky, update(dt, center, camera, who) { sky.update(center, camera); garden.update(dt); grass(camera.position); wild.update(dt, who); } };
}
