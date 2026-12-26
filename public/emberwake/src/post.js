import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
// tilt shift: sharp band around the hero, soft above and below
const BLUR = `uniform sampler2D tDiffuse; uniform float uFocus, uBlur, uSoft; uniform vec2 uPx; varying vec2 vUv;
float amt(float y) { float d = y - uFocus; return (d > 0. ? smoothstep(.22 - uSoft, .62 - uSoft, d) : smoothstep(.24 - uSoft * .6, .60 - uSoft, -d) * .9) * uBlur; }
vec3 soft(vec2 dir) { float a = amt(vUv.y); vec3 c = texture2D(tDiffuse, vUv).rgb; if (a > .05) { vec2 s = dir * uPx * a; c *= .227; for (int i = 1; i < 4; i++) { float f = float(i) * 1.35, w = i == 1 ? .195 : i == 2 ? .122 : .0695; c += (texture2D(tDiffuse, vUv + s * f).rgb + texture2D(tDiffuse, vUv - s * f).rgb) * w; } } return c; }`;
// phones: blur, tone and grade in one full size pass instead of four, and the glow at half size
const DISC = `void main(){ float a = amt(vUv.y); vec3 c = texture2D(tDiffuse, vUv).rgb;
  if (a > .05) { vec2 s = uPx * a * 3.1; c = c * .2 + .1 * (texture2D(tDiffuse, vUv + s * vec2(.92, .38)).rgb + texture2D(tDiffuse, vUv + s * vec2(-.38, .92)).rgb + texture2D(tDiffuse, vUv + s * vec2(-.92, -.38)).rgb + texture2D(tDiffuse, vUv + s * vec2(.38, -.92)).rgb + texture2D(tDiffuse, vUv + s * vec2(.35, .35)).rgb + texture2D(tDiffuse, vUv + s * vec2(-.35, .35)).rgb + texture2D(tDiffuse, vUv + s * vec2(-.35, -.35)).rgb + texture2D(tDiffuse, vUv + s * vec2(.35, -.35)).rgb); }
  gl_FragColor = vec4(max(c, 0.), 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  c = gl_FragColor.rgb;`;
export function createPost(renderer, scene, camera, { mobile = false, U, east = false } = {}) {
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.08;
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 }));
  const first = new RenderPass(scene, camera), plain = first.render.bind(first); let under = null; composer.addPass(first);
  // something drawn behind everything else, with a view of its own (areas/behind.js)
  first.render = (r, w, read, ...a) => { if (!under?.on) return plain(r, w, read, ...a); const auto = r.autoClear, bg = scene.background; r.autoClear = false; r.setRenderTarget(read); r.clear(); under.draw(r); r.clearDepth(); scene.background = null; r.render(scene, camera); scene.background = bg; r.autoClear = auto; };
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.4, 0.62, 0.9), hp = bloom.materialHighPassFilter; // one bad pixel must not spread through the blur
  hp.fragmentShader = hp.fragmentShader.replace(/vec4 texel = texture2D\(\s*tDiffuse, vUv\s*\);/, 'vec4 texel = texture2D( tDiffuse, vUv ); texel = vec4( texel.r >= 0. && texel.r < 60. ? texel.r : 0., texel.g >= 0. && texel.g < 60. ? texel.g : 0., texel.b >= 0. && texel.b < 60. ? texel.b : 0., 1. );');
  composer.addPass(bloom); if (!mobile) composer.addPass(new OutputPass());
  const px = new THREE.Vector2(1, 1), un = () => ({ tDiffuse: { value: null }, uFocus: { value: 0.45 }, uBlur: { value: 1 }, uSoft: { value: 0 }, uPx: { value: px } });
  const h = new ShaderPass({ uniforms: un(), vertexShader: VS, fragmentShader: BLUR + 'void main(){ gl_FragColor = vec4(soft(vec2(1., 0.)), 1.); }' });
  const v = new ShaderPass({ uniforms: { ...un(), uNight: { value: 0 }, uEast: { value: 0 }, uFade: { value: 1 }, uVeil: { value: 0 }, uKeep: { value: 0 }, tOld: { value: null }, uOld: { value: 0 }, uFlash: { value: new THREE.Vector4(1, 1, 1, 0) } }, vertexShader: VS, fragmentShader: 'uniform sampler2D tOld; uniform float uOld, uNight, uEast, uFade, uVeil, uKeep; uniform vec4 uFlash;' + BLUR + (mobile ? DISC : 'void main(){ vec3 c = max(soft(vec2(0., 1.)), 0.);') + ` vec2 q = vUv - .5; float l = dot(c, vec3(.3, .59, .11));
    c = mix(vec3(l), c, mix(.95, .94, uNight)); c.g -= max(c.g - max(c.r, c.b), 0.) * .45 * uNight * uEast; vec3 s = c * c * (3. - 2. * c); c = mix(c, s, mix(.30, .22, uNight));
    c += mix(vec3(.030, .012, -.020), vec3(.020, .004, -.012), uNight) * smoothstep(.3, .9, l) + mix(vec3(.004, .010, -.004), mix(vec3(-.004, .012, .026), vec3(.006, .020, .046), uEast), uNight) * smoothstep(.45, .0, l);
    c = mix(c * vec3(.965, .98, .97) + vec3(.003, .010, .038), c, max(uNight, 1. - uEast)); // day: thin warm haze, no pure darks
    c *= 1. - dot(q, q) * mix(mix(.40, .46, uEast), mix(.62, .95, uEast), uNight); c = mix(c, vec3(.385, .455, .545) * (1. - dot(q, q) * .55), uVeil * (1. - uKeep * smoothstep(.50, .68, vUv.y))); c = mix(c, uFlash.rgb, uFlash.a) * uFade; if (uOld > 0.) c = mix(c, texture2D(tOld, vUv).rgb, uOld); gl_FragColor = vec4(c, 1.); }` });
  for (const p of [h, v]) p.uniforms.uPx = p.material.uniforms.uPx = { value: px }; if (!mobile) composer.addPass(h); composer.addPass(v);
  let fl = 0, old = null, oldT = 0; const sz = new THREE.Vector2();
  return {
    renderer, composer, bloom, land(u, e) { U = u; east = e; v.uniforms.uEast.value = e ? 1 : 0; }, dim(k) { v.uniforms.uFade.value = 1 - k; }, veil(k, keep = 0) { v.uniforms.uVeil.value = k; v.uniforms.uKeep.value = keep; /* 1: the upper part of the picture, his face, stays clear */ }, under(o) { under = o; },
    // the picture as it stands now stays a moment and melts into what comes after it
    hold() { oldT = 0; v.uniforms.uOld.value = 0; composer.render(0); renderer.getDrawingBufferSize(sz); if (!old || old.image.width !== sz.x || old.image.height !== sz.y) { old?.dispose(); old = new THREE.FramebufferTexture(sz.x, sz.y); } renderer.setRenderTarget(null); renderer.copyFramebufferToTexture(old); v.uniforms.tOld.value = old; oldT = 1; v.uniforms.uOld.value = 1; },
    setSize(w, hh, pr) { composer.setPixelRatio(pr); composer.setSize(w, hh); if (mobile) bloom.setSize(w * pr / 2, hh * pr / 2); const k = hh * pr / 720; px.set(k * 1.25 / (w * pr), k * 1.25 / (hh * pr)); },
    setFocus(y) { h.uniforms.uFocus.value = v.uniforms.uFocus.value = y; },
    flash(hex, a = 0.5) { const c = new THREE.Color(hex).convertLinearToSRGB(); v.uniforms.uFlash.value.set(c.r, c.g, c.b, a); fl = a; },
    render(dt = 0.016) { const n = U.uNight.value; v.uniforms.uNight.value = n; h.uniforms.uSoft.value = v.uniforms.uSoft.value = mobile ? -.12 : 0; h.uniforms.uBlur.value = v.uniforms.uBlur.value = mobile ? .4 : 1; bloom.strength = 0.22 + n * (east ? 0.22 : 0.3); if (fl > 0) { fl = Math.max(0, fl - dt * 3.2 * Math.max(fl, 0.15)); if (fl < 0.01) fl = 0; v.uniforms.uFlash.value.w = fl; } if (oldT > 0) { oldT = Math.max(0, oldT - Math.min(dt, .05) / .75); v.uniforms.uOld.value = oldT * oldT * (3 - 2 * oldT); } composer.render(dt); },
  };
}
