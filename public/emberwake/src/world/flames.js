// Pixel flames, their glow, the waterfall and what floats in the air
import * as THREE from 'three';
import { U, GLSL } from './light.js';
import { mulberry, props, WL } from './map.js';
export function createFlames(scene, list) { // list: {x,y,z,size,blue,on}
  const n = list.length, quad = new THREE.PlaneGeometry(1, 1), mk = (g0, frag, order) => {
    const g = new THREE.InstancedBufferGeometry(); g.index = g0.index; g.attributes.position = g0.attributes.position; g.attributes.uv = g0.attributes.uv; const P = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4), K = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
    list.forEach((f, i) => { P.setXYZW(i, f.x, f.y, f.z, f.size); K.setXY(i, f.on ?? 1, i * 7.13 % 10); }); g.setAttribute('iP', P); g.setAttribute('iK', K); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: order === 5 ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: U, vertexShader: `attribute vec4 iP; attribute vec2 iK; varying vec2 vUv; varying vec2 vK; varying float vS; void main() { vUv = uv; vK = iK; vS = iP.w; vec4 v = viewMatrix * vec4(iP.xyz, 1.); ${order === 5 ? 'v.xy += position.xy * iP.w * 7.5 * step(.01, iK.x);' : 'v.xyz += (viewMatrix * vec4(vec3(position.x, position.y + .40, 0.) * iP.w * vec3(1.15, 1.9, 1.) * iK.x, 0.)).xyz; v.xyz *= .985;'} gl_Position = projectionMatrix * v; }`, fragmentShader: `uniform sampler2D uNoise; uniform float uTime, uNight, uFire; varying vec2 vUv; varying vec2 vK; varying float vS;\nvoid main() { ${frag} }` })); m.frustumCulled = false; m.renderOrder = order; scene.add(m); return K;
  };
  const a = mk(quad, /* glsl */`
    float R = max(12., 30. * vS); vec2 q = (floor(vUv * vec2(R, R * 1.65)) + .5) / vec2(R, R * 1.65); float x = (q.x - .5) * 2., y = q.y;
    float n = texture2D(uNoise, vec2(q.x * .22 + vK.y * .13, y * .20 - uTime * .42 + vK.y)).b, n2 = texture2D(uNoise, vec2(q.x * .11 - vK.y * .07, y * .10 - uTime * .25)).r;
    x += (n2 - .5) * 1.5 * y; float w = (.78 - .70 * y) * smoothstep(-.04, .16, y); float d = 1. - abs(x) / max(w, .02) - y * .55 + (n - .5) * 1.5 * (y + .2);
    if (d < .06) discard; vec3 c = d > .80 ? vec3(1.7, 1.25, .52) : d > .5 ? vec3(1.55, .68, .12) : d > .24 ? vec3(1.25, .30, .03) : vec3(.62, .09, .01); gl_FragColor = vec4(c, 1.);`, 4);
  const b = mk(quad, /* glsl */`float r = length(vUv - .5) * 2.; float a = pow(max(1. - r, 0.), 2.6); float f = .9 + .1 * sin(uTime * 8. + vK.y * 9.); gl_FragColor = vec4(vec3(1., .42, .11) * a * f * mix(.10, .34, uNight) * min(1., .5 + vS * .4), 1.);`, 5);
  return { set(i, v) { a.setX(i, v); b.setX(i, v); a.needsUpdate = b.needsUpdate = true; } };
}
export function createFall(scene) {
  const f = props.waterfall, H = 8, g = new THREE.PlaneGeometry(f.w, H, 12, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + H / 2, t = y / H; p.setXYZ(i, p.getX(i) * (1.12 - t * 0.2) + f.x, WL - 0.1 + y, f.z + 0.55 - 1.5 * Math.pow(t, 5) + Math.cos(p.getX(i) * 1.7) * 0.12); }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, uniforms: U, vertexShader: 'varying vec2 vUv; varying vec3 vP; void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', fragmentShader: /* glsl */`uniform sampler2D uNoise; uniform float uTime, uNight; varying vec2 vUv; varying vec3 vP; void main() {
    vec2 q = floor(vec2(vP.x, vP.y) * 20.) / 20.; float a = texture2D(uNoise, vec2(q.x * .30, q.y * .035 + uTime * .30)).b, b = texture2D(uNoise, vec2(q.x * .13 + .4, q.y * .02 + uTime * .20)).r, e = min(vUv.x, 1. - vUv.x);
    float s = a * .6 + b * .5; if (e < .05 * a * 2.) discard; vec3 c = mix(vec3(.10, .24, .28), vec3(.26, .46, .52), smoothstep(.38, .56, s)); c = mix(c, vec3(.72, .86, .90), smoothstep(.60, .74, s)); c = mix(c, vec3(.82, .92, .95), smoothstep(.20, .02, vUv.y + (a - .5) * .2)); c *= mix(vec3(1.15, 1.02, .8), vec3(.42, .62, .95), uNight);
    gl_FragColor = vec4(c, .90); }` })); m.renderOrder = 2; scene.add(m);
  const n = 34, P = new Float32Array(n * 3), S = new Float32Array(n), r = mulberry(4); for (let i = 0; i < n; i++) { P.set([f.x + (r() - 0.5) * 7, WL, f.z + 0.6 + r() * 2.4], i * 3); S[i] = r(); } const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(P, 3)); mg.setAttribute('s', new THREE.BufferAttribute(S, 1)); mg.boundingSphere = new THREE.Sphere(new THREE.Vector3(f.x, 1, f.z), 8);
  const mist = new THREE.Points(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uPx: PX }, vertexShader: 'attribute float s; uniform float uTime, uPx; varying float a; void main(){ float t = fract(s * 7. + uTime * .16); vec3 p = position + vec3((s - .5) * t * 2., t * 2.2, t * 1.4); a = sin(t * 3.14) * .14; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uPx * (1.4 + t * 2.2) / -v.z; }', fragmentShader: 'uniform float uNight; varying float a; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(mix(vec3(.9, .9, .8), vec3(.4, .62, .85), uNight), a * smoothstep(1., .1, r)); }' })); mist.renderOrder = 3; scene.add(mist);
}
export const PX = { value: 700 }; // pixels that one metre covers at one metre distance
export function createAir(scene, mobile) { // golden pollen, fireflies at night, sparks in the court
  const n = mobile ? 90 : 160, P = new Float32Array(n * 3), S = new Float32Array(n), r = mulberry(8); for (let i = 0; i < n; i++) { P.set([r() * 34, r() * 5, r() * 30], i * 3); S[i] = r(); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('s', new THREE.BufferAttribute(S, 1));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uPx: PX }, vertexShader: /* glsl */`attribute float s; uniform float uTime, uNight, uPx; uniform vec3 uHero; varying vec4 c; void main() {
    float court = step(uHero.z, -145.), t = uTime; vec3 b = vec3(34., 5.5, 30.), p = position; p += vec3(sin(t * .5 + s * 40.) * .8 + t * mix(.35, .10, uNight), mix(sin(t * .7 + s * 60.) * .5, t * (.5 + s), court), cos(t * .43 + s * 90.) * .8);
    vec3 o = uHero - vec3(17., .2, 17.); p = o + mod(p - o, b); if (uHero.z < -230.) p.y = -99.; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float tw = smoothstep(.1, .9, sin(t * (1. + s * 2.) + s * 50.) * .5 + .5);
    vec3 day = vec3(1., .80, .42) * .5, fly = vec3(.75, 1., .30) * 1.6 * tw * step(.55, s), dust = vec3(.35, .55, .8) * .22; c = vec4(mix(day, max(fly, dust), uNight), 1.); if (court > .5) c.rgb = vec3(1.8, .55, .12) * tw; gl_PointSize = max(1.5, uPx * (.045 + .04 * s) * (1. + court * .3) / -v.z); }`, fragmentShader: 'varying vec4 c; void main() { gl_FragColor = c; }' })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m);
}
