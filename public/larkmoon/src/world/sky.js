import * as THREE from 'three';
import { heightAt, REGION, WORLD_R, LANDS, landMix, landAt, QUALITY, U, env, mulberry, lerp } from '../shared.js';
import { canvas, detailTexture, fbm, noise, lin } from './util.js';

function cloudTexture() { // 360 degrees wide, horizon to 60 degrees up; puffs painted back to front
  const w = QUALITY ? 4096 : 2048, h = w / 4, [c, g] = canvas(w, h), r = mulberry(17), S = w / 4096, wrap = x => [x, x - w, x + w];
  const puff = (x, y, R, low) => { for (const X of wrap(x)) { if (X < -R * 2 || X > w + R * 2) continue; const q = g.createRadialGradient(X - R * 0.28, y - R * 0.42, R * 0.05, X, y, R); const t = low; q.addColorStop(0, `rgba(255,${254 - t * 14},${252 - t * 6},1)`); q.addColorStop(0.42, `rgba(${250 - t * 50},${252 - t * 36},${255 - t * 12},.98)`); q.addColorStop(0.88, `rgba(${186 - t * 26},${210 - t * 26},${243 - t * 14},.5)`); q.addColorStop(1, 'rgba(200,220,246,0)'); g.fillStyle = q; g.save(); g.translate(0, y); g.scale(1, 1.25); g.translate(0, -y); g.beginPath(); g.arc(X, y, R, 0, 6.3); g.fill(); g.restore(); } };
  const cloud = (cx, base, W, H, n) => { const p = []; for (let i = 0; i < n * (QUALITY ? 2.6 : 1.8); i++) { const u = (r() + r()) - 1, e = Math.pow(1 - Math.abs(u), 0.7) * (0.65 + 0.35 * Math.sin(u * 5 + cx)), v = r(); p.push([cx + u * W, base - v * e * H, (0.055 + 0.1 * r()) * H * (1.15 - v * 0.35) + 8 * S, 1 - v * e]); } p.sort((a, b) => a[1] - b[1]); for (const q of p) puff(q[0], q[1], q[2], Math.pow(q[3], 2.2)); };
  for (let i = 0; i < 9; i++) cloud((i + r() * 0.7) / 9 * w, h * 0.965, (90 + r() * 110) * S, (50 + r() * 60) * S, 60); // low bank
  for (const [u, W, H, n] of [[0.035, 250, 250, 230], [0.16, 170, 150, 140], [0.29, 270, 290, 240], [0.45, 180, 170, 140], [0.58, 280, 270, 240], [0.735, 170, 150, 130], [0.875, 260, 300, 230]]) cloud(u * w, h * 0.95, W * S, H * S, n);
  for (let i = 0; i < 9; i++) cloud(r() * w, h * (0.2 + r() * 0.34), (70 + r() * 100) * S, 34 * S, 22);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
const key = (d, s, n) => ({ d: lin(d), s: lin(s), n: lin(n) });
const BASE = {
  zen: key('#1169dc', '#4866b8', '#0c1640'), mid: key('#4a9fee', '#d88ab0', '#182a62'), haze: key('#a4dcf2', '#ffc088', '#2e5088'), fog: key('#7cc0c9', '#f2b494', '#1f3464'),
  sun: key('#ffe9bd', '#ffb46e', '#b4ccff'), hs: key('#b9d8ff', '#f0c4d0', '#8597e0'), hg: key('#b4c48c', '#c08a5c', '#54509a'), cl: key('#ffffff', '#ffb9a0', '#33488f'),
};
const K = {}; for (const k in BASE) K[k] = { d: new THREE.Color(), s: new THREE.Color(), n: new THREE.Color() }; // what the sky wears right now, melted together from the lands around
const col = (out, k, dusk, night) => out.copy(k.d).lerp(k.s, dusk).lerp(k.n, night);
export const MOON = new THREE.Vector3(-0.34, 0.36, -1).normalize();

export function createSky(scene, renderer) {
  const uAurora = { value: 0 }, uPeak = { value: 0 }, uHill = { value: 0 };
  const u = { uZen: { value: new THREE.Color() }, uMid: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() }, uCl: { value: new THREE.Color() }, uLight: { value: new THREE.Vector3(0, 1, 0) }, uLightCol: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3() }, uMoon: { value: MOON } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { ...u, uClouds: { value: cloudTexture() }, uDetail: { value: detailTexture() }, uNight: U.uNight, uDusk: U.uDusk, uTime: U.uTime, uEclipse: U.uEclipse, uAurora },
    vertexShader: 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); }',
    fragmentShader: /* glsl */`uniform sampler2D uClouds, uDetail; uniform vec3 uZen, uMid, uHaze, uCl, uSun, uMoon; uniform float uNight, uDusk, uTime, uEclipse, uAurora; varying vec3 vD;
    #include <common>
    float h21(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    void main(){
      vec3 d = normalize(vD); float e = asin(clamp(d.y, -1., 1.)) * 57.2958, az = atan(d.x, -d.z);
      vec3 c = mix(uHaze, uMid, smoothstep(0., 8., e)); c = mix(c, uZen, smoothstep(6., 24., e));
      float sd = max(dot(d, uSun), 0.); c += vec3(1., .62, .3) * (pow(sd, 6.) * .35 * uDusk + pow(sd, 60.) * .35) * (1. - uNight); c += vec3(1., .85, .6) * smoothstep(.9988, .9993, sd) * 2. * (1. - uNight);
      // stars
      vec2 sp = vec2(az * 38. * max(.25, cos(e / 57.3)), e * .72); vec2 id = floor(sp), f = fract(sp) - .5; float r = h21(id);
      float tw = .6 + .4 * sin(uTime * (1. + r * 3.) + r * 50.); vec2 off = vec2(h21(id + 3.), h21(id + 7.)) * .7 - .35;
      float st = step(.72, r) * smoothstep(.09 + .05 * step(.96, r), .0, length(f - off)) * tw * smoothstep(3., 22., e); c += vec3(.75, .9, 1.2) * st * uNight * 1.3;
      float mw = smoothstep(.55, .85, texture2D(uDetail, vec2(az * .5 + e * .012, e * .012)).r) * smoothstep(12., 40., e); c += vec3(.12, .12, .34) * mw * uNight * .5;
      if (uAurora * uNight > .01) { // slow curtains of light over the high country
        for (int i = 0; i < 2; i++) { float k = float(i), b = 13. + k * 13. + 7. * sin(az * (1.7 + k) + uTime * .045 + k * 2.) + 3.5 * sin(az * 4.3 - uTime * .06), q = e - b;
          float ray = .35 + 1.1 * smoothstep(.3, .75, texture2D(uDetail, vec2(az * (1.1 + k * .5) + uTime * .004, .31 + k * .2)).g), body = smoothstep(-1.2, 1.6, q) * exp(-max(q, 0.) / (9. + k * 5.));
          c += mix(vec3(.05, .85, .62), vec3(.52, .18, .95), smoothstep(0., 16., q)) * body * ray * (.62 - k * .2) * (.55 + .45 * sin(az * 2.1 + uTime * .08 + k)) * uAurora * uNight; }
      }
      // crescent moon, becomes a black disc with a corona in the eclipse
      vec3 mx = normalize(cross(uMoon, vec3(0, 1, 0))), my = cross(mx, uMoon); vec2 m = vec2(dot(d, mx), dot(d, my)) / .13; float front = step(0., dot(d, uMoon)), ml = length(m);
      float disc = smoothstep(1., .975, ml), bite = smoothstep(.93, .96, length(m - vec2(.42, .34) * (1. - uEclipse) ) + uEclipse * .02);
      float cres = disc * bite * front; float glow = exp(-ml * 1.15) * front;
      vec3 mc = mix(vec3(.10, .72, .86), vec3(.28, .98, 1.08), smoothstep(.2, 1., ml)); 
      c = mix(c, vec3(.01, .015, .06), disc * front * uEclipse); c += (mc * cres * .72 + vec3(.10, .32, .52) * glow * (1. + uEclipse * 2.)) * uNight;
      // clouds
      vec2 cuv = vec2(az / 6.28318 + uTime * .0006, e / 60.);
      if (e > 0. && e < 60.) {
        vec2 wob = (texture2D(uDetail, vec2(az * 3., e * .09)).rb - .5) * vec2(.0035, .012); vec4 q = texture2D(uClouds, cuv + wob);
        float a = smoothstep(.12, .8, q.a) * smoothstep(0., 3., e); vec3 cc = q.rgb; 
        float edge = pow(max(dot(d, uSun), 0.), 5.) * uDusk; float lum = dot(cc, vec3(.33));
        vec3 day = pow(cc, vec3(1.35)) * uCl * 1.3, ngt = uCl * (.55 + .75 * lum); vec3 k = mix(day, ngt, uNight) + vec3(1., .5, .2) * edge * .5; c = mix(c, k, a * mix(1., .42, uNight));
      }
      c = mix(c, uHaze, smoothstep(5., -1., e));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);

  // Three layered ranges, flat colours fading into haze like a gouache backdrop
  const P = [], Y = [], I = [], seg = 180, layers = [[330, 23, 9, 3.1], [460, 35, 17, 2.6], [640, 56, 32, 2.2]];
  layers.forEach(([R, hh, amp, fr], l) => { const b = P.length / 3; for (let i = 0; i <= seg; i++) { const a = i / seg * 6.283185, nx = Math.cos(a) * fr + l * 9 + 20, ny = Math.sin(a) * fr + 20, n = fbm(nx, ny), rid = 1 - Math.abs(noise(nx * 2.4, ny * 2.4) * 2 - 1), H = hh - amp + amp * 2.1 * n * n * 1.6 + amp * 0.42 * rid; P.push(Math.cos(a) * R, -30, Math.sin(a) * R, Math.cos(a) * R, H, Math.sin(a) * R); Y.push(l, 0, l, 1); if (i < seg) { const k = b + i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } });
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('aL', new THREE.Float32BufferAttribute(Y, 2)); mg.setIndex(I);
  const mount = new THREE.Mesh(mg, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uHaze: u.uHaze, uNight: U.uNight, uDusk: U.uDusk, uPeak, uHill, uDetail: { value: detailTexture() } },
    vertexShader: 'attribute vec2 aL; varying vec2 vL; varying vec3 vP; void main(){ vL = aL; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: /* glsl */`uniform vec3 uHaze; uniform float uNight, uDusk, uPeak, uHill; uniform sampler2D uDetail; varying vec2 vL; varying vec3 vP;
    void main(){ float l = vL.x; vec3 a = l < .5 ? vec3(.05,.20,.25) : l < 1.5 ? vec3(.085,.25,.42) : vec3(.17,.38,.62); vec3 n = l < .5 ? vec3(.022,.045,.15) : l < 1.5 ? vec3(.03,.065,.21) : vec3(.045,.10,.29); a = mix(a, l < .5 ? vec3(.17,.17,.40) : l < 1.5 ? vec3(.21,.24,.52) : vec3(.29,.35,.66), uHill); n = mix(n, l < .5 ? vec3(.05,.045,.19) : l < 1.5 ? vec3(.055,.065,.25) : vec3(.06,.10,.32), uHill);
      a = mix(a, a * vec3(1.5,.8,.85), uDusk); vec3 c = mix(a, n, uNight); float ang = atan(vP.z, vP.x); float t = texture2D(uDetail, vec2(ang * 5., vP.y * .012)).r; c *= .88 + .24 * t;
      if (uPeak > 0. && l > .5) { float sn = smoothstep(l < 1.5 ? 27. : 36., l < 1.5 ? 36. : 50., vP.y + (texture2D(uDetail, vec2(ang * 9., vP.y * .03)).g - .5) * 22.); c = mix(c, mix(vec3(.74,.84,.98), vec3(.12,.2,.48), uNight), sn * uPeak * .85); }
      float hz = smoothstep(l < .5 ? 24. : l < 1.5 ? 36. : 58., 4., vP.y); c = mix(c, uHaze * mix(1., .55, uNight), hz * .62); gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); mount.frustumCulled = false; scene.add(mount);

  // Fireflies at night, pollen by day
  const N = QUALITY ? 4200 : 1900;
  const uPx = { value: 700 }; let flyMat = null;
  /** the lights of one land, in its own coordinates */
  function* flies(root) { const fp = new Float32Array(N * 3), fs = new Float32Array(N * 4), r = mulberry(8); for (let i = 0; i < N; i++) { if (i % 300 === 299) yield; const a = r() * 6.283, d = (WORLD_R + 4) * Math.sqrt(r()), x = Math.cos(a) * d, z = Math.sin(a) * d; fp.set([x, Math.max(heightAt(x, z), REGION.water ?? -1.1) + 0.3 + r() * r() * 3.2, z], i * 3); const big = r(); fs.set([r(), big > 0.93 ? 2.3 : 0.6 + big * 0.8, r() < 0.42 ? 1 : 0, r()], i * 4); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3)); fg.setAttribute('aS', new THREE.BufferAttribute(fs, 4));
  const pts = new THREE.Points(fg, flyMat ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime, uNight: U.uNight, uPx },
    vertexShader: /* glsl */`attribute vec4 aS; uniform float uTime, uNight, uPx; varying vec3 vC; varying float vA;
    void main(){ vec3 p = position; float t = uTime * .5 + aS.x * 60.; p += vec3(sin(t * .7) * 1.2 + sin(t * 1.9) * .3, sin(t * 1.1 + aS.w * 9.) * .5, cos(t * .6 + 2.) * 1.2); vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
      float bl = .35 + .65 * pow(.5 + .5 * sin(uTime * (.8 + aS.w * 1.6) + aS.x * 40.), 1.5); vA = mix(.10 * step(aS.w, .5), bl, uNight) * smoothstep(75., 45., -mv.z) * smoothstep(.8, 2.5, -mv.z);
      vC = mix(vec3(1., .97, .8), mix(vec3(.25, .95, 1.), vec3(1., .78, .28), aS.z), uNight); gl_PointSize = min(uPx * mix(.05, .42, uNight) * aS.y / -mv.z + 1., 70.); }`,
    fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard; float g = pow(1. - d, 2.6), k = smoothstep(.26, .08, d); gl_FragColor = vec4((vC * g * .75 + (vC * .6 + .6) * k * 1.6) * vA, 1.);\n#include <colorspace_fragment>\n}` }));
  fg.computeBoundingSphere(); pts.renderOrder = 5; pts.userData.lim = 74; root.add(pts); }

  const sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; const ext = QUALITY ? 34 : 26, sm = QUALITY ? 2048 : 1024;
  sun.shadow.mapSize.set(sm, sm); Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 170 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1); scene.add(sun, sun.target, hemi); scene.fog = new THREE.Fog('#9cf', 34, 300);
  const dir = new THREE.Vector3(), snap = 2 * ext / sm * 8, size = new THREE.Vector2();
  const looks = LANDS.map(d => { const o = d.sky || {}, l = { aurora: o.aurora || 0, peaks: o.peaks || 0, hills: o.hills || 0, near: o.fogNear || 34, far: o.fogFar || 300 }; for (const k in BASE) l[k] = o[k] ? key(...o[k]) : BASE[k]; return l; }), mixed = [0, 0, 0]; let at = null;
  /** light and haze follow the place, so nothing changes from one step to the next */
  const blend = z => {
    if (at === z) return; at = z; landMix(z, mixed); let a = 0, p = 0, hl = 0, near = 0, far = 0; for (const k in K) for (const t in K[k]) K[k][t].setRGB(0, 0, 0);
    looks.forEach((l, i) => { const w = mixed[i]; if (!w) return; a += l.aurora * w; p += l.peaks * w; hl += l.hills * w; near += l.near * w; far += l.far * w; for (const k in K) for (const t in K[k]) { const c = K[k][t], q = l[k][t]; c.r += q.r * w; c.g += q.g * w; c.b += q.b * w; } });
    uAurora.value = a; uPeak.value = p; uHill.value = hl; scene.fog.near = near; scene.fog.far = far;
  };
  return { ...u, sun, flies, update(player, camera) {
    blend(player.z);
    const n = U.uNight.value, ds = U.uDusk.value, a = (env.clock - 0.25) * 6.283185;
    u.uSun.value.set(Math.cos(a) * 0.85, Math.sin(a) * 0.95, -0.42).normalize();
    col(u.uZen.value, K.zen, ds * 0.8, n); col(u.uMid.value, K.mid, ds, n); col(u.uHaze.value, K.haze, ds, n); col(u.uCl.value, K.cl, ds, n); col(scene.fog.color, K.fog, ds, n);
    if (n < 0.5) { dir.copy(u.uSun.value); dir.z = 0.45; dir.y = Math.max(dir.y, 0.42); dir.normalize(); sun.intensity = 3.7 * (1 - n * 2) * (1 - ds * 0.15); col(sun.color, K.sun, ds, 0); }
    else { dir.set(MOON.x * 0.9, 0.85, MOON.z * 0.75).normalize(); sun.intensity = 2.1 * (n * 2 - 1); sun.color.copy(K.sun.n); }
    col(hemi.color, K.hs, ds, n); col(hemi.groundColor, K.hg, ds, n); hemi.intensity = lerp(2.35, 1.8, n);
    u.uLight.value.copy(n < 0.5 ? u.uSun.value : MOON); u.uLightCol.value.copy(sun.color).multiplyScalar(0.8); U.uSunDir.value.copy(dir);
    const px = Math.round(player.x / snap) * snap, pz = Math.round(player.z / snap) * snap, py = Math.round(player.y);
    // look a little ahead of the player, where the camera sees most of the shadow map
    camera.getWorldDirection(sun.target.position); const fx = sun.target.position.x, fz = sun.target.position.z, fl = Math.hypot(fx, fz) || 1, ah = ext * 0.45, ax = Math.round(fx / fl * ah / snap) * snap, az = Math.round(fz / fl * ah / snap) * snap;
    sun.target.position.set(px + ax, py, pz + az); sun.position.copy(sun.target.position).addScaledVector(dir, 80);
    renderer.toneMappingExposure = lerp(1.12 + ds * 0.1, 1.3, n); renderer.getDrawingBufferSize(size); uPx.value = size.y; mount.position.set(player.x * 0.75, 0, player.z * 0.93); // the hills stay far away on the whole walk
  } };
}
