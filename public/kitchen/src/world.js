import * as THREE from 'three';
import { createGround, createWater } from './world/ground.js';
import { createGrass } from './world/grass.js';
import { placeTrees, createTrees } from './world/trees.js';
import { createGarden } from './world/garden.js';
import { createSky } from './world/sky.js';
import { createWildlife } from './creatures/wildlife.js';

// Everything outside the restaurant.
export function createWorld(scene, renderer) {
  const land = new THREE.Group(); scene.add(land); const colliders = [], sky = createSky(scene, renderer), trees = placeTrees(colliders), garden = createGarden(land, colliders);
  createGround(land); createTrees(land, trees); createWater(land, sky); const grass = createGrass(land, colliders), wild = createWildlife(land);
  return { colliders, sky,
    /** While the truck is out, the meadow is not drawn. */
    show(on) { land.visible = sky.mount.visible = sky.flies.visible = on; },
    update(dt, center, camera, who) { sky.update(center, camera); garden.update(dt); grass(camera.position); wild.update(dt, who); } };
}
