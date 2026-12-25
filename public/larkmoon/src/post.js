import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { QUALITY, U } from './shared.js';

export function createPost(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 2 });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.35, 0.6, 0.88);
  // one bad pixel would spread through every blur level, so the bloom input is made safe first
  const hp = bloom.materialHighPassFilter;
  hp.fragmentShader = hp.fragmentShader.replace(/vec4 texel = texture2D\(\s*tDiffuse, vUv\s*\);/, 'vec4 texel = texture2D( tDiffuse, vUv ); texel = vec4( texel.r >= 0. && texel.r < 60. ? texel.r : 0., texel.g >= 0. && texel.g < 60. ? texel.g : 0., texel.b >= 0. && texel.b < 60. ? texel.b : 0., 1. );');
  if (!hp.fragmentShader.includes('60.')) console.warn('bloom guard did not apply');
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, uHurt: { value: 0 }, uKick: { value: 0 }, uDark: { value: 0 }, uNight: U.uNight, uEclipse: U.uEclipse },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uHurt,uKick,uDark,uNight,uEclipse; varying vec2 vUv;
    void main(){
      vec2 c=vUv-.5; float r=dot(c,c);
      vec3 col;
      vec2 o=c*r*uKick*.06;                                  // colour split, only on heavy hits
      col.r=texture2D(tDiffuse,vUv+o).r; col.g=texture2D(tDiffuse,vUv).g; col.b=texture2D(tDiffuse,vUv-o).b;
      float l=dot(col,vec3(.299,.587,.114));
      col=mix(vec3(l),col,mix(1.05,.98,uNight)-uEclipse*.35);
      float day=1.-uNight; col=pow(max(col,0.),vec3(mix(.88,.94,uNight))); vec3 sc=col*col*(3.-2.*col); col=mix(col,sc,.14*day+.18*uNight);
      float lm=dot(col,vec3(.299,.587,.114)); col+=day*(vec3(.030,.014,-.022)*smoothstep(.35,.9,lm)+vec3(-.022,.004,.030)*smoothstep(.5,.05,lm));
      col*=1.-r*mix(.22,.6,uNight);
      col=mix(col,col*vec3(.24,.24,.42),uDark*smoothstep(.0,.26,r));
      col=mix(col,vec3(.75,.05,.08),uHurt*smoothstep(.1,.55,r)*.7);
      gl_FragColor=vec4(col,1.);
    }`,
  });
  // ShaderPass clones uniforms, so point the shared ones back at the live objects
  grade.uniforms.uNight = grade.material.uniforms.uNight = U.uNight;
  grade.uniforms.uEclipse = grade.material.uniforms.uEclipse = U.uEclipse;
  composer.addPass(grade);
  // ---------- one look through an open door into a room that stands somewhere else ----------
  // The room is drawn first, seen from the same eye moved by `shift`; the doorway then shows that picture point for point, so walking through it changes nothing on the screen.
  const inner = new THREE.Scene(); inner.background = new THREE.Color('#0a0e1a'); inner.fog = new THREE.Fog('#0a0e1a', 1e5, 2e5); let rt = null; const tiny = new THREE.WebGLRenderTarget(32, 32, { type: THREE.HalfFloatType });
  const pane = new THREE.ShaderMaterial({ uniforms: { tRoom: { value: null }, uK: { value: 1 } }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform sampler2D tRoom; uniform float uK; void main(){ gl_FragColor = vec4(texelFetch(tRoom, ivec2(gl_FragCoord.xy), 0).rgb * uK, 1.); }' });
  /** what: { root, rest: things that stand there anyway, moved: things that are taken along by shift } */
  function within(what, f) {
    const old = renderer.getRenderTarget(), seen = what.root.visible, who = U.uPlayer.value; who.add(what.shift); what.root.visible = true; inner.children = [what.root, ...what.rest, ...what.moved]; for (const o of what.moved) o.position.add(what.shift); camera.position.add(what.shift); camera.updateMatrixWorld();
    try { return f(); } finally { renderer.setRenderTarget(old); who.sub(what.shift); for (const o of what.moved) o.position.sub(what.shift); camera.position.sub(what.shift); camera.updateMatrixWorld(); what.root.visible = seen; inner.children = []; }
  }
  const through = {
    on: null, pane, at: '',
    /** programs, buffers and textures of the room, a little in every picture */
    *warm(what) {
      let left = 0; const all = [], known = new Set(); for (const g of [what.root, ...what.moved]) g.traverse(o => { if ((o.isMesh || o.isPoints) && !known.has(o.material.uuid + o.receiveShadow)) { known.add(o.material.uuid + o.receiveShadow); all.push(o); } });
      for (const o of all) { left++; through.at = 'compile ' + (o.name || o.material.type); within(what, () => { renderer.setRenderTarget(tiny); renderer.compileAsync(o, camera, inner).then(() => { left--; }, () => { left--; }); }); yield; } while (left) yield 1;
      const list = [], lamps = [], alone = { ...what, rest: lamps }; for (const g of what.rest) g.traverse(o => { if (o.isLight) lamps.push(o); }); // the number of lamps decides which programs are made, so they always count for (const g of [what.root, ...what.moved]) g.traverse(o => { if (o.isMesh || o.isPoints) list.push(o); });
      for (const o of list) if (o.material.map) { through.at = 'picture ' + o.name; renderer.initTexture(o.material.map); yield 1; }
      for (const m of [null, ...list]) { through.at = 'draw ' + (m ? (m.name || m.material.type) + (m.isSkinnedMesh ? ' rig' : '') : 'nothing'); within(alone, () => { const v = list.map(o => o.visible), c = m?.frustumCulled; for (const o of list) o.visible = o === m; if (m) m.frustumCulled = false; renderer.setRenderTarget(tiny); renderer.render(inner, camera); if (m) m.frustumCulled = c; list.forEach((o, i) => { o.visible = v[i]; }); }); yield 1; }
      for (const o of what.extra) { through.at = 'extra ' + o.material.type; within({ ...alone, moved: [] }, () => { const v = [o.visible, o.frustumCulled], l = list.map(m => m.visible); for (const m of list) m.visible = false; o.visible = true; o.frustumCulled = false; inner.children.push(o); renderer.setRenderTarget(tiny); renderer.render(inner, camera); [o.visible, o.frustumCulled] = v; list.forEach((m, i) => { m.visible = l[i]; }); }); yield 1; }
      // once with everything, also what is hidden or out of sight now: shadows of the hero, the leaves, the doorway itself
      through.at = 'all'; within(what, () => { const old = []; for (const g of [...what.moved, ...what.extra]) g.traverse(o => { old.push([o, o.frustumCulled, g === o && what.extra.includes(o) ? o.visible : null]); o.frustumCulled = false; }); for (const o of what.extra) o.visible = true; inner.children.push(...what.extra); renderer.setRenderTarget(tiny); renderer.render(inner, camera); for (const [o, c, v] of old) { o.frustumCulled = c; if (v !== null) o.visible = v; } });
    },
    draw() { const { width: w, height: h } = composer.renderTarget1; if (!rt) rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 2 }); else if (rt.width !== w || rt.height !== h) rt.setSize(w, h); within(this.on, () => { renderer.setRenderTarget(rt); renderer.render(inner, camera); }); pane.uniforms.tRoom.value = rt.texture; pane.uniforms.uK.value = 1.15 / renderer.toneMappingExposure; },
    end() { this.on = null; pane.uniforms.tRoom.value = null; rt?.dispose(); rt = null; },
  };
  return {
    through, bloom, composer, grade: grade.uniforms,
    resize(w, h, pr) { composer.setPixelRatio(pr); composer.setSize(w, h); },
    render(dt) {
      bloom.strength = 0.24 + U.uNight.value * 0.4 + U.uEclipse.value * 0.25;
      if (through.on) through.draw(); composer.render(dt);
    },
  };
}
