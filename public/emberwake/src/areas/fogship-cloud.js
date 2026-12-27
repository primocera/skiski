// The sea of cloud close by: heaps with lit shoulders, light in the hollows from below.
import * as THREE from 'three'; import { EEL } from './lake-shadow.js';
const FN = `uniform sampler2D uNoise; uniform float uTime; uniform vec4 uShip; uniform float uBase;
float n1(vec2 p) { return texture2D(uNoise, p).r; }
float bil(vec2 p) { return 1. - abs(n1(p) * 2. - 1.) ; }
float hgt(vec2 p) { vec2 w = vec2(n1(p * .013 + .2), n1(p * .013 + .6)) * 5.; vec2 q = p + w + vec2(uTime * .15, uTime * .05); float big = n1(q * .0060); float mid = n1(q * .021 + .31), sm = n1(q * .055 + .67), fi = n1(q * .15 + .11); return big * .50 + mid * .30 + sm * .14 + fi * .06; }`;
export function createCloud(scene, W, base) {
  const U = W.U, u = { uNoise: U.uNoise, uTime: U.uTime, uShip: { value: new THREE.Vector4() }, uBase: { value: base }, uFl: { value: 0 }, uEelA: { value: new THREE.Vector4(0, 0, 0, 1) }, uEelB: { value: new THREE.Vector4(1, 0, 0, 0) }, uEelK: { value: 1 }, uSun: { value: new THREE.Vector3(-.12, .02, -.99).normalize() } };
  const N = 200, g = new THREE.PlaneGeometry(2, 2, N, N), p = g.attributes.position, sp = v => Math.sign(v) * (Math.abs(v) * .10 + Math.abs(v) ** 3 * .90); g.rotateX(-Math.PI / 2); for (let i = 0; i < p.count; i++) p.setXYZ(i, sp(p.getX(i)) * 460, 0, sp(p.getZ(i)) * 460);
  const m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: `${FN} varying vec3 vP; void main() { vec3 p = position; p.xz += uShip.xy; float h = hgt(p.xz); { vec2 q = p.xz - uShip.zw; h = mix(h, .5, exp(-dot(q, q) / 5.)); } /* a flat place for the float */ float d = length(p.xz - uShip.xy); p.y = uBase + (h - .5) * mix(7., 16., smoothstep(30., 160., d)); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
    fragmentShader: `${FN} uniform vec3 uSun; uniform float uFl; ${EEL.head} uniform float uEelK; varying vec3 vP;
    void main() { vec2 P = (floor(vP.xz * 24.) + .5) / 24.; vec3 r = vP - cameraPosition; float d = length(r); if (d > 60.) P = vP.xz; float e = .22 + d * .006, h = hgt(P);
      vec2 g = vec2(hgt(P + vec2(e, 0.)) - hgt(P - vec2(e, 0.)), hgt(P + vec2(0., e)) - hgt(P - vec2(0., e))) / (2. * e); vec2 g2 = vec2(hgt(P + vec2(3., 0.)) - hgt(P - vec2(3., 0.)), hgt(P + vec2(0., 3.)) - hgt(P - vec2(0., 3.))) / 6.;
      vec3 n = normalize(vec3(-g.x * 8. - g2.x * 9., 1., -g.y * 8. - g2.y * 9.)); float li = clamp(dot(n, normalize(vec3(-.45, .42, -.75))) * 1.15 - .05, 0., 1.);
      float thick = smoothstep(.34, .66, h); vec3 dark = vec3(.060, .075, .150), midc = vec3(.215, .240, .360), top = vec3(.60, .545, .53); vec3 c = mix(dark, midc, smoothstep(.0, .55, li)); c = mix(c, top, smoothstep(.42, .95, li) * (.35 + .65 * thick));
      // light from below comes out of the hollows
      float near = exp(-pow(length((P - uShip.xy) * vec2(1., .8)) / 34., 2.)); float hol = 1. - smoothstep(.36, .60, h + (texture2D(uNoise, P * .11).r - .5) * .06); vec3 glow = mix(vec3(.95, .52, .22), vec3(1.0, .72, .40), hol) * (.08 + .80 * hol * hol) * (.35 + .75 * near);
      c += glow;
      // the fish below: the shadow from under the ice of the lake (lake-shadow.js), laid on a plane deep under the heaps; uEelK: its size against the one of the lake
      if (d < 110. && r.y < -.01) { vec2 p = (cameraPosition.xz + r.xz * (uBase - .8 - cameraPosition.y) / r.y) / uEelK, sh = vec2(0.); float mid = n1(P * .035 + uTime * .004), mid2 = n1(P * .12); ${EEL.color}
        c = mix(c, mix(vec3(.030, .040, .085), vec3(.075, .092, .165), li), eel * mix(.95, .70, thick * li)) + vec3(.12, .08, .04) * rim2; }
      // where the float went in
      vec2 fl = vP.xz - uShip.zw; float R = length(fl) + (h - .5) * 1.2, A = atan(fl.x, fl.y); c = mix(c, vec3(1.15, .92, .62), uFl * (.55 * exp(-R * R * 5.) + .42 * exp(-pow((R - .85) * 7., 2.)) * (.55 + .45 * sin(A * 2. + 1.)) + .22 * exp(-pow((R - 1.6) * 6., 2.)) * (.5 + .5 * sin(A * 3.))));
      float f = 1. - exp(-pow(max(d - 34., 0.) / 150., 1.15)); vec3 q = r / d; vec3 lo = uSun; float s = pow(max(dot(normalize(vec3(q.x, 0., q.z)), normalize(vec3(lo.x, 0., lo.z))), 0.), 3.); vec3 hz = mix(vec3(.17, .185, .28), vec3(1.0, .62, .30), s * .80); c = mix(c, hz, f * .93); gl_FragColor = vec4(c, 1.); }` });
  const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); o.u = u;
  return o; }
// puffs of cloud round the hull and far out, soft against everything
export function puffs(scene, W, list) { const n = list.length, g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.attributes.position = b.attributes.position; g.attributes.uv = b.attributes.uv; const A = new Float32Array(n * 4), B = new Float32Array(n * 4); list.forEach(([x, y, z, w, h, al, wa, sd], i) => { A.set([x, y, z, sd], i * 4); B.set([w, h, al, wa], i * 4); }); g.setAttribute('a', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('b', new THREE.InstancedBufferAttribute(B, 4));
  const o = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uNoise: W.U.uNoise, uTime: W.U.uTime }, vertexShader: `attribute vec4 a, b; varying vec2 vU; varying vec3 vK; void main() { vU = uv; vK = vec3(a.w, b.z, b.w); vec4 p = viewMatrix * vec4(a.xyz, 1.); p.xy += position.xy * b.xy; gl_Position = projectionMatrix * p; }`,
    fragmentShader: `uniform sampler2D uNoise; uniform float uTime; varying vec2 vU; varying vec3 vK; void main() { vec2 q = vU * 2. - 1.; vec2 s = vU * vec2(.36, .17) + vK.x * .37 + vec2(uTime * .002, 0.); float n = texture2D(uNoise, s).r * .6 + texture2D(uNoise, s * 2.7).r * .28 + texture2D(uNoise, s * 6.).r * .12; float m = 1. - length(q * vec2(1., 1.)); float a = smoothstep(.0, .55, m + (n - .5) * .9) * smoothstep(0., .25, m) * vK.y; vec3 c = mix(vec3(.13, .15, .25), vec3(.55, .50, .52), clamp(n * 1.1 + q.y * .30 - .15, 0., 1.)); c = mix(c, vec3(1.0, .64, .33), vK.z * (.35 + .5 * n)); gl_FragColor = vec4(c, a); }` })); o.frustumCulled = false; o.renderOrder = 6; scene.add(o); return o; }
