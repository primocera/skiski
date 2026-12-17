// The halfpipe's dressing on top of the snow: icy walls with groomer lines, a dyed line along each
// deck edge that glows at night, and the coping. All of it follows the snow (baseHeight).
import * as THREE from 'three';
import { PIPE, PIPE_HALF, baseHeight, pipeAmt } from './terrain';
import { glow, patchSnowGlow } from './night';

/** How far up the wall at u (distance from the middle), 0 at the floor's edge, 1 at the coping. */
function upAt(u: number): number {
  return Math.asin(Math.min(1, Math.max(0, u - PIPE.floor) / PIPE.R)) / PIPE.maxA;
}

/**
 * A strip along one side of the pipe through the distances `us` out from the middle, lifted a little
 * off the snow. Its uv: how far up the wall, and how much of the pipe is there (0 at the very ends).
 */
function strip(side: number, us: number[], lift: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const rows: number[] = [];
  for (let s = PIPE.s0 + 1; s < PIPE.s1 - 1; s += 1) rows.push(s);
  rows.push(PIPE.s1 - 1);
  for (const s of rows) {
    for (const u of us) {
      const x = PIPE.x + side * u;
      pos.push(x, baseHeight(x, -s) + lift, -s);
      uv.push(upAt(u), pipeAmt(s));
    }
  }
  const n = us.length;
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1;
    if (side > 0) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('wallUv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // lift along the normal, so it stays clear of the snow even where the wall is nearly upright
  const p = geo.attributes.position as THREE.BufferAttribute, nm = geo.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + nm.getX(i) * lift, p.getY(i) + nm.getY(i) * lift, p.getZ(i) + nm.getZ(i) * lift);
  return geo;
}

/** A see-through layer on the snow that still gets the lamp light at night. */
function overlay(name: string, color: string, frag: string): THREE.MeshLambertMaterial {
  const mat = new THREE.MeshLambertMaterial({ color, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = (sh) => {
    patchSnowGlow(sh); // this also brings the nightAmt uniform
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 wallUv;\nvarying vec2 vWall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWall = wallUv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vWall;')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${frag}`);
  };
  // the same compile code with different shader text: tell three they are different programs
  mat.customProgramCacheKey = () => `pipe-${name}`;
  return mat;
}

// the walls: icier (bluer) the higher up, with faint lines along the pipe where the groomer cut it
const WALL = `
  float up = vWall.x;
  float dm = abs(fract(up * 6.0 + 0.5) - 0.5) * ${(PIPE.R * PIPE.maxA / 6).toFixed(3)};
  float line = (1.0 - smoothstep(0.015, 0.05, dm)) * smoothstep(0.05, 0.15, up) * (1.0 - smoothstep(0.9, 0.97, up));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.66, 0.92), line * 0.7);
  diffuseColor.a *= (0.05 * smoothstep(0.0, 0.2, up) + 0.4 * up * up + 0.22 * line) * smoothstep(0.3, 0.9, vWall.y);`;

// the deck edge: a dyed line, lit up at night with brighter dots every few metres
const EDGE = `
  diffuseColor.a *= 0.8 * smoothstep(0.1, 0.5, vWall.y);
  float led = 1.0 - smoothstep(0.08, 0.16, abs(fract(-vGlowXZ.y / 3.0) - 0.5));
  totalEmissiveRadiance += vec3(0.35, 0.85, 1.0) * nightAmt * (0.55 + 0.9 * led);`;

/** The coping and deck edge, and the icy walls. */
export function pipeDressing(): THREE.Group {
  const g = new THREE.Group();
  // the same half metre columns as the snow (world.ts acrossLines), so it lies right on it
  const wallUs: number[] = [];
  for (let u = PIPE.floor; u < PIPE_HALF + 0.5; u += 0.5) wallUs.push(u);
  const edgeUs = [PIPE_HALF + 0.35, PIPE_HALF + 0.7];
  const wallMat = overlay('wall', '#b8ccff', WALL);
  const edgeMat = overlay('edge', '#6f66de', EDGE);
  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(strip(side, wallUs, 0.015), wallMat);
    const edge = new THREE.Mesh(strip(side, edgeUs, 0.02), edgeMat);
    g.add(wall, edge);
  }
  // the coping: a dark tube along the top of each wall that glows a little at night
  const coping = new THREE.MeshLambertMaterial({ color: '#4a40b8' });
  coping.onBeforeCompile = (sh) => {
    sh.uniforms.nightAmt = glow.nightAmt;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float nightAmt;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.35, 0.65) * 0.8 * nightAmt;');
  };
  for (const side of [-1, 1]) {
    const pts: THREE.Vector3[] = [];
    for (let s = PIPE.s0 + PIPE.easeIn * 0.45; s <= PIPE.s1 - PIPE.ease * 0.6; s += 2) {
      const x = PIPE.x + side * (PIPE_HALF - 0.04);
      pts.push(new THREE.Vector3(x, baseHeight(x, -s) + 0.05, -s));
    }
    const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.11, 6), coping);
    tube.castShadow = true;
    g.add(tube);
  }
  return g;
}
