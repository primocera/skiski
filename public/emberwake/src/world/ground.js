import * as THREE from 'three';
import { X0, Z0, W, H, N, GW, GH, WL, RAISED, waterD, STONES } from './map.js';
import { lit } from './light.js';
export function createGround(scene, map, mobile) {
  const mat = lit('ground', {
    head: `vec3 lay(vec2 p, float l) { return textureLod(uLay, vec3((p * 24. + .5) / 128., l), max(0., log2(24. * max(length(dFdx(vW)), length(dFdy(vW)))) - .5)).rgb * 1.4; }`,
    vhead: 'varying vec3 vN;', vert: 'vN = normal;', wrap: 0.3,
    color: /* glsl */`
      vec3 wn = normalize(vNw); vec2 px = floor(vW.xz * 24.) / 24.;
      vec4 nA = texture2D(uNoise, px * .045), nB = texture2D(uNoise, px * .21); vec2 jit = (nB.rb - .5) * .55; float rnd = texture2D(uNoise, px * 24. / 256.).a - .5;
      vec4 m = texture2D(uMask, maskUv(px + jit)); float wd = texture2D(uMask, maskUv(vW.xz)).r * 6. - 3.;
      float big = nA.r;
      vec3 g = mix(vec3(.095, .170, .052), vec3(.185, .265, .078), smoothstep(.3, .7, big + rnd * .12)); g = mix(g, vec3(.33, .30, .085), smoothstep(.62, .8, nA.b * .5 + big * .5) * .6);
      g *= lay(px, 9.); 
      vec3 dirt = mix(vec3(.300, .190, .105), vec3(.400, .275, .160), nB.r) * lay(px, 10.);
      vec3 pave = mix(vec3(.30, .255, .20), vec3(.40, .345, .27), big) * lay(vW.xz, 8.);
      float pt = step(.5, m.g + rnd * .24); vec3 c = mix(g, dirt, pt);
      c = mix(c, g * vec3(.72, .74, .66), step(abs(m.g + rnd * .2 - .40), .075));
      float moss = step(.60, nA.b * .55 + nB.r * .45 + rnd * .12);
      float pv = step(.5, m.b + rnd * .3 + (nB.r - .5) * .25); c = mix(c, mix(pave, g * .9, moss * (vW.z < -156. ? .35 : .85)), pv);
      c = mix(c, vec3(.17, .105, .060) * lay(px, 10.), step(wd + jit.x * .5 + rnd * .2, .30) * step(vW.y, .6) * (1. - pv * .5)); // wet rim of the bank
      float cl = step(wn.y, .80);
      vec3 rk = mix(vec3(.24, .165, .105), vec3(.37, .275, .185), nA.b) * lay(vec2(abs(wn.x) > abs(wn.z) ? vW.z : vW.x, vW.y), 3.);
      rk = mix(rk, vec3(.23, .125, .06) * lay(vec2(vW.x + vW.z, vW.y), 10.), step(vW.y, .35) * .75);
      c = mix(c, rk, cl); c = mix(c, g * 1.05, cl * step(.62, wn.y + rnd * .2) );
      float dep = clamp(${WL.toFixed(2)} - vW.y, 0., 2.);
      if (dep > 0.) { float weed = step(.58, nB.r * .6 + nA.b * .4 + rnd * .1); c = mix(vec3(.21, .20, .11), vec3(.055, .125, .05), weed) * lay(px, 10.); vec2 q = vW.xz * .16; float ca = texture2D(uNoise, q + vec2(uTime * .012, uTime * .009)).g * texture2D(uNoise, q * 1.13 - vec2(uTime * .011, -uTime * .008)).g; c *= .75 + 1.7 * smoothstep(.12, .75, ca) * (1. - uNight * .75); }
      c *= mix(m.a, 1., .12); diffuseColor.rgb = c;`,
    extra: '',
  });
  // the shader needs the smooth world normal of the vertex
  const obc = mat.onBeforeCompile; mat.onBeforeCompile = s => { obc(s); s.vertexShader = s.vertexShader.replace('varying vec3 vN;', 'varying vec3 vNw;').replace('vN = normal;', 'vNw = normal;'); s.fragmentShader = s.fragmentShader.replace('varying vec3 vW;', 'varying vec3 vW; varying vec3 vNw;'); };
  const C = mobile ? 24 : 12, G = map.G, at = (k, j) => G[Math.min(GH - 1, Math.max(0, j)) * GW + Math.min(GW - 1, Math.max(0, k))], nx = W / C, nz = Math.ceil(H / C);
  let tris = 0;
  for (let cj = 0; cj < nz; cj++) for (let ci = 0; ci < nx; ci++) {
    const k0 = ci * C * N, j0 = cj * C * N; let rough = 0; for (let j = j0; j < j0 + C * N; j += 2) for (let k = k0; k < k0 + C * N; k += 2) rough = Math.max(rough, Math.abs(at(k, j) - at(k + 2, j)), Math.abs(at(k, j) - at(k, j + 2)));
    const st = rough < 0.16 ? 6 : rough < 0.35 || mobile && ci * C >= 72 ? 3 : mobile ? 2 : 1, n = C * N / st, P = [], Nn = [], I = [];
    for (let j = -1; j <= n + 1; j++) for (let k = -1; k <= n + 1; k++) {
      const skirt = j < 0 || k < 0 || j > n || k > n, a = k0 + Math.min(n, Math.max(0, k)) * st, b = Math.min(GH - 1, j0 + Math.min(n, Math.max(0, j)) * st), y = at(a, b);
      P.push(X0 + a / N, y - (skirt ? 0.7 : 0), Z0 + b / N); const s = Math.min(st, 2), dx = (at(a + s, b) - at(a - s, b)) / (2 * s / N), dz = (at(a, b + s) - at(a, b - s)) / (2 * s / N), l = Math.hypot(dx, 1, dz); Nn.push(-dx / l, 1 / l, -dz / l);
    }
    const w = n + 3; for (let j = 0; j < n + 2; j++) for (let k = 0; k < n + 2; k++) { const i = j * w + k; if (Math.abs(P[i * 3 + 1] - P[(i + w) * 3 + 1]) + 0 > 1e9) continue; I.push(i, i + w, i + 1, i + 1, i + w, i + w + 1); }
    const cast = rough > 0.6 && !(mobile && ci * C >= 72), fine = I.length; if (mobile && cast && n === 48) { const o = P.length / 3; for (let j = 0; j <= n; j += 2) for (let k = 0; k <= n; k += 2) { const i = ((j + 1) * w + k + 1) * 3; P.push(P[i], P[i + 1] - 0.2, P[i + 2]); Nn.push(0, 1, 0); } for (let j = 0; j < 24; j++) for (let k = 0; k < 24; k++) { const i = o + j * 25 + k; I.push(i, i + 25, i + 1, i + 1, i + 25, i + 26); } } // phones: the shadow is thrown by a coarser copy of the same ground
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = cast; if (I.length > fine) { g.setDrawRange(0, fine); m.onBeforeShadow = () => g.setDrawRange(fine, I.length - fine); m.onAfterShadow = () => g.setDrawRange(0, fine); } m.matrixAutoUpdate = false; scene.add(m); tris += fine / 3;
  }
  return tris;
}
export function createWater(scene, map) {
  const mat = lit('water', {
    transparent: true, depthWrite: false, wrap: 0.9,
    color: /* glsl */`
      vec2 px = floor(vW.xz * 24.) / 24.; float wd = texture2D(uMask, maskUv(px)).r * 6. - 3.; if (wd > .12) discard;
      vec2 flow = vec2(uTime * .020, uTime * .008); vec4 a = texture2D(uNoise, px * .07 + flow), b = texture2D(uNoise, px * .11 - flow * 1.3 + .3), f = texture2D(uNoise, px * vec2(.10, .23) + flow * 2.);
      float dp = smoothstep(.1, 2.9, -wd), rip = a.r * .5 + b.r * .5;
      vec3 day = mix(vec3(.235, .335, .275), vec3(.085, .185, .180), dp), ngt = mix(vec3(.16, .32, .36), vec3(.05, .13, .20), dp);
      vec3 c = mix(day, ngt, uNight) * (.82 + .42 * smoothstep(.40, .62, rip));
      float line = smoothstep(.045, .0, abs(rip - .54)) * .35 + smoothstep(.78, .9, f.b) * .30; c += line * mix(vec3(.20, .23, .15), vec3(.10, .17, .24), uNight);
      float edge = -wd + (b.b - .5) * .35 + sin(uTime * 1.1 + px.x * 1.3 + px.y) * .05;
      float foam = step(edge, .16) + step(abs(edge - .46 - .08 * sin(uTime * .8 + px.x)), .035) * step(.42, a.b);
      vec2 wf = px - vec2(${(-17).toFixed(1)}, -112.6); float fall = smoothstep(4.6, .6, length(wf * vec2(.62, 1.))); foam = max(foam, step(.62 - fall * .55, texture2D(uNoise, px * .3 + vec2(0., -uTime * .35)).b * step(.02, fall)));
      c = mix(c, mix(vec3(.58, .60, .47), vec3(.34, .50, .60), uNight), clamp(foam, 0., 1.) * .62);
      diffuseColor = vec4(c, mix(.60, .93, dp) + foam * .25);`,
    extra: /* glsl */`{
      float gl = texture2D(uNoise, px * vec2(.16, .5) + vec2(uTime * .03, uTime * .05)).b * texture2D(uNoise, px * vec2(.21, .62) - vec2(uTime * .025, 0.)).b;
      vec3 rf = vec3(0.); for (int i = 1; i < 5; i++) { float q = float(i) * 1.15; rf += vec3(1., .45, .13) * textureLod(uGlow, mapUv(vW.xz - vec2(0., q)), 0.).b * .26; }
      totalEmissiveRadiance += rf * rf * uFire * (.10 + .55 * smoothstep(.20, .46, gl)) * 1.1;
      float sp = step(.985 - .02 * uNight, texture2D(uNoise, floor(px * 12.) / 256. + floor(uTime * 2.5) * .137).a) * step(.24, gl); totalEmissiveRadiance += sp * mix(vec3(1., .78, .42), vec3(.45, .72, 1.), uNight) * .9;
      totalEmissiveRadiance += smoothstep(.30, .5, gl) * mix(vec3(.16, .11, .04), vec3(.04, .09, .15), uNight); }`,
  });
  for (const [x0, x1, z0, z1] of [[-36, 36, -14, 14], [-36, -3, -113.05, -88], [-3, 48, -99, -72], [-36, -3, -88, -72]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, WL, (z0 + z1) / 2); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  }
}
