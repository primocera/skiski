import * as THREE from 'three';
import { X0, Z0, W, H, N, GW, GH, WL, LZ } from './map.js';
import { lit } from './light.js';
export function createGround(scene, map, mobile) {
  const mat = lit('ground', {
    head: `vec3 lay(vec2 p, float l) { return textureLod(uLay, vec3((p * 24. + .5) / 128., l), max(0., log2(24. * max(length(dFdx(vW)), length(dFdy(vW)))) - .5)).rgb * 1.4; }`,
    vhead: 'varying vec3 vN;', vert: 'vN = normal;', wrap: 0.3,
    color: /* glsl */`
      vec3 wn = normalize(vNw); vec2 px = floor(vW.xz * 24.) / 24.;
      vec4 nA = texture2D(uNoise, px * .045), nB = texture2D(uNoise, px * .21); vec2 jit = (nB.rb - .5) * .55; float rnd = texture2D(uNoise, px * 24. / 256.).a - .5;
      vec4 m = texture2D(uMask, maskUv(px + jit)); float wd = texture2D(uMask, maskUv(vW.xz)).r * 6. - 3.;
      float lake = step(${LZ.toFixed(1)}, vW.z); if (lake > .5 && wd < 0.) discard; // the shore line is cut here, crisp
      float big = nA.r;
      vec3 g = mix(vec3(.142, .208, .044), vec3(.212, .272, .056), smoothstep(.3, .7, big + rnd * .12)); g = mix(g, vec3(.275, .272, .062), smoothstep(.62, .8, nA.b * .5 + big * .5) * .5);
      g *= mix(vec3(1.), lay(px, 9.), .85) * 1.12;
      vec3 dirt = mix(vec3(.390, .165, .062), vec3(.460, .205, .080), nB.r) * mix(vec3(1.), lay(px, 10.), .9) * 1.06;
      vec3 pave = mix(vec3(.30, .255, .20), vec3(.40, .345, .27), big) * lay(vW.xz, 8.);
      dirt = mix(dirt, vec3(.385, .36, .345) * (dot(dirt, vec3(.45, .4, .15)) * 3.3), uNight * .8);
      float pt = step(.5, m.g + rnd * .24); vec3 c = mix(g, dirt, pt);
      c = mix(c, g * vec3(.80, .80, .70), step(abs(m.g + rnd * .2 - .42), .05));
      g = mix(g, vec3(dot(g, vec3(.35, .5, .15))) * vec3(1.10, 1., .72), uNight * .6);
      float moss = step(.60, nA.b * .55 + nB.r * .45 + rnd * .12);
      float pv = step(.5, m.b + rnd * .3 + (nB.r - .5) * .25); c = mix(c, mix(pave, g * .9, moss * ((vW.x > 1.5 && vW.x < 23. && vW.z > -72.4 && vW.z < -50.) ? .3 : .85)), pv);
      c = mix(c, vec3(.17, .105, .060) * lay(px, 10.), step(wd + jit.x * .5 + rnd * .2, .30) * step(vW.y, .6) * (1. - pv * .5) * (1. - lake)); // wet rim of the bank
      c = mix(c, c * vec3(.50, .42, .36), lake * smoothstep(.15, .05, wd + rnd * .05));
      float cl = step(wn.y, .80);
      vec3 rk = mix(vec3(.24, .165, .105), vec3(.37, .275, .185), nA.b) * lay(vec2(abs(wn.x) > abs(wn.z) ? vW.z : vW.x, vW.y), 3.);
      rk = mix(rk, vec3(.23, .125, .06) * lay(vec2(vW.x + vW.z, vW.y), 10.), step(vW.y, .35) * .75);
      if (lake > .5) { float y = floor(vW.y * 24.) / 24., ln = texture2D(uNoise, vec2(px.x * .05 + px.y * .05, y * .62)).b; rk = mix(vec3(.105, .042, .026), vec3(.300, .118, .052), smoothstep(.38, .60, ln * .5 + nB.r * .5) * smoothstep(-.3, .8, vW.y + rnd * .5)) * (.7 + .5 * lay(vec2(vW.x + vW.z, vW.y), 10.).r); }
      c = mix(c, rk, cl); c = mix(c, g * 1.05, cl * step(.62, wn.y + rnd * .2) * (1. - lake));
      float dep = (1. - lake) * clamp(${WL.toFixed(2)} - vW.y, 0., 2.);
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
    let shore = false; for (let j = j0; j <= Math.min(GH - 1, j0 + C * N) && !shore; j += 2) for (let k = k0; k <= k0 + C * N; k += 2) if (Z0 + j / N > LZ && map.water[j * GW + Math.min(GW - 1, k)] < 0) { shore = true; break; }
    const deep = (a, b) => Z0 + b / N > LZ && at(a, b) < WL - 0.6; // open water needs no ground
    const st = rough < 0.16 ? 6 : rough < 0.35 ? 3 : mobile && !shore ? 2 : 1, n = C * N / st, P = [], Nn = [], I = [];
    for (let j = -1; j <= n + 1; j++) for (let k = -1; k <= n + 1; k++) {
      const skirt = j < 0 || k < 0 || j > n || k > n, a = k0 + Math.min(n, Math.max(0, k)) * st, b = Math.min(GH - 1, j0 + Math.min(n, Math.max(0, j)) * st), y = at(a, b);
      P.push(X0 + a / N, y - (skirt ? 0.7 : 0), Z0 + b / N); const s = Math.min(st, 2), dx = (at(a + s, b) - at(a - s, b)) / (2 * s / N), dz = (at(a, b + s) - at(a, b - s)) / (2 * s / N), l = Math.hypot(dx, 1, dz); Nn.push(-dx / l, 1 / l, -dz / l);
    }
    const w = n + 3; for (let j = 0; j < n + 2; j++) for (let k = 0; k < n + 2; k++) { const i = j * w + k; if (shore) { const f = q => [k0 + Math.round((q[0]) * st), j0 + Math.round(q[1] * st)], A = Math.min(n, Math.max(0, k - 1)), B = Math.min(n, Math.max(0, j - 1)), A1 = Math.min(n, k), B1 = Math.min(n, j); if ([[A, B], [A1, B], [A, B1], [A1, B1]].every(q => deep(...f(q)))) continue; } I.push(i, i + w, i + 1, i + 1, i + w, i + w + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); g.setIndex(I); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.castShadow = rough > 0.6 && !shore; m.matrixAutoUpdate = false; scene.add(m); tris += I.length / 3;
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
      vec3 day = mix(vec3(.235, .335, .275), vec3(.085, .185, .180), dp), ngt = mix(vec3(.09, .17, .23), vec3(.022, .055, .105), dp);
      vec3 c = mix(day, ngt, uNight) * (.82 + .42 * smoothstep(.40, .62, rip));
      float line = smoothstep(.045, .0, abs(rip - .54)) * .35 + smoothstep(.78, .9, f.b) * .30; c += line * mix(vec3(.20, .23, .15), vec3(.10, .17, .24), uNight);
      float edge = -wd + (b.b - .5) * .35 + sin(uTime * 1.1 + px.x * 1.3 + px.y) * .05;
      float foam = step(edge, .16) + step(abs(edge - .46 - .08 * sin(uTime * .8 + px.x)), .035) * step(.42, a.b);
      float fall = max(smoothstep(4.2, .6, length((px - vec2(-8.35, -104.4)) * vec2(.8, 1.))), smoothstep(3.6, .5, length((px - vec2(15., -132.6)) * vec2(.95, 1.))));
      foam = max(foam, step(.62 - fall * .55, texture2D(uNoise, px * .3 + vec2(0., -uTime * .35)).b * step(.02, fall)));
      c = mix(c, mix(vec3(.58, .60, .47), vec3(.34, .50, .60), uNight), clamp(foam, 0., 1.) * .62);
      diffuseColor = vec4(c, mix(.60, .93, dp) + foam * .25);`,
    extra: /* glsl */`{
      float gl = texture2D(uNoise, px * vec2(.16, .5) + vec2(uTime * .03, uTime * .05)).b * texture2D(uNoise, px * vec2(.21, .62) - vec2(uTime * .025, 0.)).b;
      vec3 rf = vec3(0.); for (int i = 1; i < 5; i++) { float q = float(i) * 1.15; rf += vec3(1., .45, .13) * textureLod(uGlow, mapUv(vW.xz - vec2(0., q)), 0.).b * .26; }
      totalEmissiveRadiance += rf * rf * uFire * mix(1., .12, uNight) * (.10 + .55 * smoothstep(.20, .46, gl)) * 1.1;
      float sp = step(.985 - .02 * uNight, texture2D(uNoise, floor(px * 12.) / 256. + floor(uTime * 2.5) * .137).a) * step(.24, gl); totalEmissiveRadiance += sp * mix(vec3(1., .78, .42), vec3(.45, .72, 1.) * .12, uNight) * .9;
      totalEmissiveRadiance += smoothstep(.30, .5, gl) * mix(vec3(.16, .11, .04), vec3(.04, .09, .15), uNight); }`,
  });
  for (const [x0, x1, z0, z1] of [[-36, 36, -105.6, -78], [42, 53, -96, -82], [-36, 36, -134, -113]]) {
    const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, WL, (z0 + z1) / 2); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.renderOrder = 1; scene.add(m);
  }
}
// The lake is one opaque skin that paints its own depth: murky grey green clouds, thin light veins, weeds, leaves and small fish below
export function createLake(scene) {
  const mat = lit('lake', {
    wrap: 0.9, head: `float ridge(float a) { return 1. - abs(a * 2. - 1.); }
      vec4 decal(vec2 p, float cell, float size, float seed, float fill, float drift) { vec2 id = floor(p / cell); vec4 h = textureLod(uNoise, (id + seed + .5) / 256., 0.), h2 = textureLod(uNoise, (id.yx + seed * 3. + 37.5) / 256., 0.); if (h.a > fill) return vec4(0.); float r = fract(h2.a * 7.31), s = fract(h2.a * 13.7);
        vec2 c = (id + .5) * cell + (vec2(r, s) - .5) * (cell - size) + drift * vec2(sin(uTime * .21 + r * 40.), cos(uTime * .17 + s * 40.)) * .35; vec2 q = (p - c) / size + .5; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) return vec4(0.); q.y = 1. - q.y; if (r > .5) q.x = 1. - q.x; float k = floor(fract(h.a * 91.7) * 4.); return textureLod(uLay, vec3((q + vec2(k, seed > 20. ? 1. : seed > 10. ? 2. : 0.)) / 4., 12.), 0.); }`,
    color: /* glsl */`
      vec2 p = vW.xz; float wd = texture2D(uMask, maskUv(p)).r * 6. - 3., t = uTime;
      vec4 n0 = texture2D(uNoise, p * .013 + vec2(t * .0016, t * .0010)), n1 = texture2D(uNoise, p * vec2(.036, .046) + n0.rg * .06 - vec2(t * .003, t * .001)), n2 = texture2D(uNoise, p * vec2(.10, .15) + n1.rb * .10 + vec2(t * .006, -t * .004));
      float a = n1.r * .62 + n2.r * .38, dark = smoothstep(.47, .60, n0.r * .55 + n1.b * .20 + n2.r * .25);
      vec3 c = mix(vec3(.140, .196, .152), vec3(.196, .226, .160), smoothstep(.36, .64, a)); c = mix(c, vec3(.118, .188, .150), smoothstep(.50, .70, n1.b * .5 + n2.r * .5) * .5); c = mix(c, vec3(.090, .102, .100), dark * .72);
      float w1 = texture2D(uNoise, p * vec2(.17, .24) + n2.rb * .22 + t * .007).r, w2 = texture2D(uNoise, p * vec2(.29, .36) - n2.br * .20 - t * .008).r; // light veins
      float vein = pow(ridge(w1), 9.) * smoothstep(.45, .6, n2.b) + pow(ridge(w2), 10.) * smoothstep(.5, .62, n1.r) * .8; c += vein * vec3(.026, .031, .022) * (1. - uNight * .4);
      c *= .93 + .14 * texture2D(uNoise, p * vec2(.5, .9) + n2.rg * .1).b;
      vec4 d = decal(p, 1.55, .72, 3., .44, 0.); c = mix(c, d.rgb * vec3(1., 1., .9), d.a * .42); d = decal(p + 4.3, 1.9, .55, 14., .30, .3); c = mix(c, d.rgb * .5, d.a * .50); d = decal(p + 9.7, 6.1, .62, 25., .34, 2.4); c = mix(c, d.rgb, d.a * .62);
      c *= mix(.62, 1., smoothstep(.0, -.55, wd)); // the bank darkens the water at its foot
      c *= .52 + .48 * texture2D(uMask, maskUv(p)).a; c += vec3(.05) * smoothstep(.022, .004, abs(wd + .19 + .025 * sin(t * .9 + p.x * 3.))) * step(.5, n2.b) ;
      c = mix(c, c * vec3(.40, .62, .95) + vec3(.004, .012, .022), uNight); diffuseColor = vec4(c, 1.);`,
    extra: /* glsl */`totalEmissiveRadiance += c * .30 * (1. - uNight); { float gl = texture2D(uNoise, p * vec2(.16, .5) + vec2(uTime * .03, uTime * .05)).b * texture2D(uNoise, p * vec2(.21, .62) - vec2(uTime * .025, 0.)).b; vec3 rf = vec3(0.); for (int i = 1; i < 4; i++) rf += vec3(1., .45, .13) * textureLod(uGlow, mapUv(p - vec2(0., float(i) * 1.3)), 0.).b * .3;
      totalEmissiveRadiance += rf * rf * uFire * (.04 + .5 * smoothstep(.20, .46, gl)) * uNight; totalEmissiveRadiance += smoothstep(.30, .5, gl) * vec3(.02, .05, .09) * uNight; }`,
  });
  const g = new THREE.PlaneGeometry(31.5, 44); g.rotateX(-Math.PI / 2); g.translate(4.2, WL, 12); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.matrixAutoUpdate = false; scene.add(m);
}
