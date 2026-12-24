// The road ribbon, glowing wind strips, bounce caps, item pods and rolling snowballs.
import * as THREE from 'three';
import { heightAt, cur, QUALITY, U } from '../shared.js';
import { detailTexture, NIGHT_GLSL, CLOUD_GLSL, baseUniforms, Kit, lin } from './util.js';

export function createRoad(scene) {
  const T = cur.track, P = [], N = [], R = [], I = [], cols = QUALITY ? 10 : 8, step = QUALITY ? 1 : 2, nv = new THREE.Vector3();
  T.paths.forEach((p, k) => {
    if (p.deck) return; const n = p.closed ? Math.ceil(p.n / step) : Math.floor((p.n - 1) / step) + 1; let prev = -1; const W = p.half + 1.1;
    for (let a = 0; a <= (p.closed ? n : n - 1); a++) {
      const i = p.closed ? (a * step) % p.n : Math.min(p.n - 1, a * step), row = P.length / 3; if (p.closed && a === n && i !== 0) {} const gap = p === T.main && T.inGap({ path: p, m: i * p.st });
      if (gap) { prev = -1; continue; }
      for (let c = 0; c <= cols; c++) { const l = (c / cols * 2 - 1) * W, x = p.X[i % p.n] - p.TZ[i % p.n] * l, z = p.Z[i % p.n] + p.TX[i % p.n] * l; P.push(x, heightAt(x, z) + (k ? 0.045 : 0.06), z); const e = 0.7; nv.set(heightAt(x - e, z) - heightAt(x + e, z), 2 * e, heightAt(x, z - e) - heightAt(x, z + e)).normalize(); N.push(nv.x, nv.y, nv.z); R.push(l, a * step * p.st, p.half, p.ice ? 1 : 0); }
      if (prev >= 0) for (let c = 0; c < cols; c++) { const q = prev + c, w = row + c; I.push(q, q + 1, w, q + 1, w + 1, w); }
      prev = row;
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(R, 4)); g.setIndex(I);
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), kind = T.def.snow ? 2 : T.def.mush ? 1 : 0;
  mat.onBeforeCompile = s => {
    baseUniforms(s); s.uniforms.uDetail = { value: detailTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aR; varying vec4 vR; varying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = aR; vWP = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec4 vR; varying vec3 vWP; uniform sampler2D uDetail; vec3 rGlow;\n${NIGHT_GLSL}${CLOUD_GLSL}
      float h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }`)
      .replace('#include <color_fragment>', /* glsl */`
      vec3 d1 = texture2D(uDetail, vWP.xz * .11).rgb, d3 = texture2D(uDetail, vWP.xz * .34).rgb; float al = abs(vR.x), e = al - vR.z;
      if (e + (d1.r - .5) * 1.9 + (d3.b - .5) * .7 > .35) discard;
      float wear = exp(-pow((al - 1.5) * 1.3, 2.)) , mid = exp(-al * al * .7), cam = length(vViewPosition), near_ = smoothstep(60., 18., cam);
      vec3 c; rGlow = vec3(0.);
      ${kind === 0 ? `
      // packed honey-coloured earth with set stones towards the edges
      c = mix(vec3(.50, .32, .16), vec3(.67, .46, .25), d1.r * 1.2); c = mix(c, vec3(.46, .29, .15), wear * .42); c *= .78 + .42 * d3.g; c = mix(c, vec3(.36, .44, .13), smoothstep(-.9, .4, e + (d1.g - .5) * 1.6) * .75);
      vec2 cs = vec2(vR.x * 1.25 + (d1.g - .5) * .22, vR.y * 1.02 + (d1.r - .5) * .2); cs.x += step(1., mod(floor(cs.y), 2.)) * .5; vec2 id = floor(cs), f = abs(fract(cs) - .5); float jo = length(max(f - .30, 0.)), st = smoothstep(.17, .12, jo + (d3.r - .5) * .05), rimd = smoothstep(.23, .15, jo) * (1. - st); c *= 1. - rimd * .34 * step(.60, h2(id) + smoothstep(-3.6, -.6, e) * .42 - smoothstep(-.7, .2, e)); st *= step(.60, h2(id) + smoothstep(-3.6, -.6, e) * .42 - smoothstep(-.7, .2, e)); c = mix(c, mix(vec3(.56, .50, .42), vec3(.80, .72, .59), h2(id + 7.)) * (.74 + .46 * d3.r), st * .88);` : kind === 1 ? `
      // dark slate cobbles with light seeping through the joints
      vec2 cs = vec2(vR.x * .8, vR.y * .62); cs.x += step(1., mod(floor(cs.y), 2.)) * .5; cs += (d1.rg - .5) * .16; vec2 id = floor(cs), f = abs(fract(cs) - .5); float jo = max(f.x, f.y), st = smoothstep(.49, .40, jo);
      c = mix(vec3(.17, .20, .25), mix(vec3(.36, .40, .47), vec3(.52, .54, .62), h2(id)), st) * (.75 + .5 * d3.g); c = mix(c, vec3(.16, .30, .17), smoothstep(-1.2, .3, e + (d1.g - .5) * 1.8) * .8);
      float pulse = .55 + .45 * sin(vR.y * .12 - uTime * 2.2); rGlow = vec3(.10, .75, .95) * (1. - st) * near_ * (.10 + .30 * pulse * smoothstep(-3.5, 0., e)) * uNight;` : `
      // rolled snow with sledge tracks, ice where the shortcut crosses the lake
      c = mix(vec3(.70, .78, .92), vec3(.93, .95, .99), d1.r * 1.3); float tr = smoothstep(.55, .95, abs(sin(vR.x * 5.2))) * smoothstep(3.3, 2.2, al); c *= 1. - tr * .10 - wear * .10; c *= .88 + .2 * d3.g; c = mix(c, vec3(.55, .62, .80), smoothstep(.55, .85, d1.g) * .35);
      float cr = smoothstep(.035, .0, abs(d1.r - .5)) + smoothstep(.02, .0, abs(d3.r - .47)); vec3 ice = mix(vec3(.18, .52, .74), vec3(.44, .78, .92), d1.g) + cr * vec3(.35, .4, .42); c = mix(c, ice, vR.w);
      vec3 V = normalize(vViewPosition); rGlow = vR.w * vec3(.9, .55, .4) * pow(1. - abs(dot(normalize(vNormal), V)), 3.) * .35;`}
      diffuseColor.rgb = nightTone(c, vec3(.42, .46, .92), .45) * mix(cloudShade(vWP.xz, uTime), 1., uNight * .6);`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += rGlow;');
  };
  const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m);

  // wind strips: chevrons that run forward
  const add = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 };
  { const p = [], u = [], ix = []; for (const s of T.pads) { const b = p.length / 3, ry = s.yaw, fx = Math.sin(ry), fz = Math.cos(ry); for (let j = 0; j <= 6; j++) for (const l of [-1, 0, 1]) { const x = s.x + fx * (j / 6 - 0.5) * 5 - fz * l * 1.8, z = s.z + fz * (j / 6 - 0.5) * 5 + fx * l * 1.8; p.push(x, heightAt(x, z) + 0.12, z); u.push(l, j / 6); } for (let j = 0; j < 6; j++) for (let l = 0; l < 2; l++) { const a = b + j * 3 + l; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
    const pm = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...add, uniforms: { uTime: U.uTime }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float uTime; varying vec2 vUv; void main(){ float x = abs(vUv.x), v = fract(vUv.y * 3. + x * .55 - uTime * 2.6); float ch = smoothstep(.0, .12, v) * smoothstep(.55, .42, v), ed = smoothstep(1., .86, x), rim = smoothstep(.80, .90, x) * ed, f = smoothstep(0., .08, vUv.y) * smoothstep(1., .92, vUv.y); vec3 c = mix(vec3(.05, .55, .75), vec3(.55, 1.35, 1.2), ch) ; float a = (ch * ed * .95 + rim * .9 + .22 * ed) * f; gl_FragColor = vec4(c * a * 1.25, a * .8);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); pm.renderOrder = 3; scene.add(pm); }

  // giant bouncy caps
  const caps = T.caps.map((c, i) => {
    const k = new Kit(), pts = []; for (let j = 0; j <= 9; j++) { const t = j / 9 * 1.6; pts.push(new THREE.Vector2(Math.sin(t) * c.r, Math.cos(t) * 2.6 - 2.6)); } pts.reverse(); const col = i ? ['#7a4fd8', '#d9b8ff'] : ['#e8485a', '#fff0d8'];
    k.add(new THREE.LatheGeometry(pts, 30), col[0], { glow: 0.42, vary: 0 }).cyl(c.r * 0.97, 2.4, 1.6, '#ffe9d2', { y: -3.2, glow: 0.8 }, 24).cyl(1.7, 2.3, 6, '#f1e3cf', { y: -6, glow: 0.12 }, 14);
    for (let j = 0; j < 17; j++) { const a = j * 2.4, e = Math.sqrt((j + 0.4) / 17) * 1.35; k.ball(0.45 + (j % 3) * 0.25, col[1], { x: Math.sin(e) * Math.cos(a) * c.r, z: Math.sin(e) * Math.sin(a) * c.r, y: Math.cos(e) * 2.6 - 2.62, sy: 0.25, glow: 0.9, vary: 0 }, 1); }
    return { c, k };
  });
  const pods = podMesh(T, scene), balls = [];
  return { mesh: m, caps, pods, balls, dress(propMat) { // these borrow the prop material so night glow matches
      for (const o of caps) { o.m = new THREE.Mesh(o.k.build(), propMat); o.m.position.set(o.c.x, o.c.y + 0.02, o.c.z); o.m.castShadow = o.m.receiveShadow = true; scene.add(o.m); }
      const k = new Kit(); k.ball(1.7, '#f3f7ff', {}, 2); for (let i = 0; i < 14; i++) { const a = i * 2.4, y = 1 - 2 * (i + 0.5) / 14, q = Math.sqrt(1 - y * y); k.ball(0.55, i % 4 ? '#ffffff' : '#c9d8f2', { x: Math.cos(a) * q * 1.4, y: y * 1.4, z: Math.sin(a) * q * 1.4 }, 1); } if (T.balls.length) { const g = k.build(); for (const b of T.balls) { const m = new THREE.Mesh(g, propMat); m.castShadow = true; scene.add(m); balls.push(m); } } },
    update(race, dt) {
      for (const o of caps) { const s = o.c.sq, w = Math.sin(s * 9) * s * 0.3; o.m.scale.set(1 + w * 0.35, 1 - w, 1 + w * 0.35); }
      balls.forEach((m, i) => { const b = race?.balls[i] || T.balls[i]; m.position.set(b.x, b.y || heightAt(b.x, b.z) + 1.6, b.z); if (race) { m.rotation.set(0, 0, 0); m.rotateOnWorldAxis(AX.set(b.tx, 0, b.tz).normalize(), -(b.spin || 0)); } });
      pods.update(race, dt);
    } };
}
const AX = new THREE.Vector3();
function podMesh(T, scene) { // pods: seed lanterns with a spinning star inside, one draw for all shells and one for all stars
  const n = T.podSpots.length, shell = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.82, 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uTime: U.uTime },
    vertexShader: 'varying vec3 vN, vV; varying float vI; varying vec3 vO; void main(){ vO = position; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vI = instanceMatrix[3].x + instanceMatrix[3].z; vN = normalize(mat3(instanceMatrix) * normal); vV = cameraPosition - w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uTime; varying vec3 vN, vV, vO; varying float vI; void main(){ vec3 n = normalize(vN), v = normalize(vV); float f = pow(1. - abs(dot(n, v)), 2.2); vec3 a = .5 + .5 * cos(6.283 * (vec3(0., .33, .67) + vI * .07 + n.y * .25 + uTime * .12)); vec3 c = mix(a, vec3(1., .95, .8), .25); float s = pow(max(dot(reflect(-v, n), normalize(vec3(.4, .8, .3))), 0.), 40.); float k = f * .95 + .14; gl_FragColor = vec4(c * k * 1.3 + s, clamp(k * .75 + s, 0., 1.));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }), n);
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + Math.PI / 2, r = i % 2 ? 0.2 : 0.46; star[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const sg = new THREE.ExtrudeGeometry(star, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }); sg.translate(0, 0, -0.06);
  const core = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ color: '#ffcf4a', emissive: '#ff9a1a', emissiveIntensity: 0.75, roughness: 0.35 }), n), o = new THREE.Object3D(), k = new Float32Array(n).fill(1);
  shell.frustumCulled = core.frustumCulled = false; shell.renderOrder = 4; scene.add(core, shell); const base = T.podSpots.map(p => heightAt(p.x, p.z)); T.podSpots.forEach((p, i) => { if (p.path.deck) base[i] = p.path.Y[p.i]; });
  return { update(race, dt) { const t = U.uTime.value, vis = !race || race.o.items; shell.visible = core.visible = vis; if (!vis) return; T.podSpots.forEach((p, i) => { const on = !race || race.pods[i].off <= 0; k[i] += ((on ? 1 : 0) - k[i]) * Math.min(1, dt * (on ? 6 : 16)); const s = Math.max(0.001, k[i]); o.position.set(p.x, base[i] + 1.15 + Math.sin(t * 2 + i) * 0.13, p.z); o.rotation.set(0, t * 1.6 + i, 0); o.scale.setScalar(s); o.updateMatrix(); core.setMatrixAt(i, o.matrix); o.scale.setScalar(s * (on ? 1 : 2.2 - s)); o.updateMatrix(); shell.setMatrixAt(i, o.matrix); }); shell.instanceMatrix.needsUpdate = core.instanceMatrix.needsUpdate = true; } };
}
