// Sky dome (stars, moon, aurora, sunrise), key and fill light, fog, mountains and falling snow.
import * as THREE from 'three';
import { QUALITY, U, mulberry, lerp, smooth, clamp } from './shared.js';
import { HASH, fbm, noise, propMat } from './kit.js';

export const MOON = new THREE.Vector3(-0.42, 0.42, 0.9).normalize(); // hangs over the runway, behind the village lights
const c = h => new THREE.Color(h), mix = (out, a, b, t) => out.copy(a).lerp(b, t);
const K = { fogN: c('#22397c'), fogD: c('#e2a184'), fogS: c('#6d86bd'), keyN: c('#a9c0ff'), keyD: c('#ffb066'), hsN: c('#4468d8'), hsD: c('#9db9ff'), hgN: c('#2c2560'), hgD: c('#c98f92') };

export function createSky(scene, renderer) {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 28), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { uTime: U.uTime, uDawn: U.uDawn, uDip: U.uDip, uAurora: U.uAurora, uStorm: U.uStorm, uMoon: { value: MOON }, uFog: U.uHaze },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); }',
    fragmentShader: /* glsl */`uniform float uTime,uDawn,uDip,uAurora,uStorm; uniform vec3 uMoon,uFog; varying vec3 vD;
    #include <common>
    ${HASH}
    void main(){
      vec3 d=normalize(vD); float e=asin(clamp(d.y,-1.,1.))*57.2958+uDip; float az=atan(d.x,-d.z);
      vec3 zen=mix(vec3(.010,.026,.125),vec3(.085,.21,.56),uDawn), mid=mix(vec3(.030,.095,.36),vec3(.60,.34,.46),uDawn), haze=mix(vec3(.20,.22,.52),vec3(1.05,.50,.22),uDawn);
      vec3 col=mix(haze,mid,smoothstep(-1.,mix(15.,18.,uDawn),e)); col=mix(col,zen,smoothstep(8.,52.,e));
      float west=pow(max(0.,dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(-.8,0.,-.5)))),3.); col+=vec3(.52,.16,.20)*west*smoothstep(17.,0.,e)*(1.-uDawn)*.55; // last pink of the day
      // stars
      vec2 sp=vec2(az*34.*max(.25,cos(e/57.3)),e*.66), id=floor(sp), f=fract(sp)-.5; float r=h21(id); vec2 of=vec2(h21(id+3.),h21(id+7.))*.7-.35; float big=step(.965,r);
      float st=step(.70,r)*smoothstep(.085+.09*big,0.,length(f-of))*(.55+.45*sin(uTime*(1.+r*3.)+r*50.))*smoothstep(2.,22.,e); col+=mix(vec3(.75,.88,1.2),vec3(1.25,1.,.75),step(.5,fract(r*37.)))*st*(1.-uDawn)*1.5;
      col+=vec3(.10,.12,.32)*pow(vn(vec2(az*2.5+e*.05,e*.06))*vn(vec2(az*7.,e*.16)),1.4)*(1.-uDawn)*smoothstep(8.,40.,e);
      // aurora: curtains seen from below, green at the hem and violet above
      if(e>5.&&uAurora>.01){
        vec2 q=normalize(d.xz)*cos(e/57.3)/(sin(e/57.3)+.16); vec3 au=vec3(0.); float side=smoothstep(.45,-.35,d.z);
        for(int i=0;i<${QUALITY ? 9 : 6};i++){ float k=float(i)/${QUALITY ? '9.' : '6.'}; vec2 p=q*(1.+k*.42)+vec2(uTime*.012,0.); float w=vn(p*vec2(1.1,1.5)+vec2(0.,uTime*.035))*2.4; float b=abs(sin(p.y*1.9+w*2.2+p.x*.5)); float c2=pow(1.-b,5.); float ray=.55+.75*vn(vec2(p.x*13.+w*4.,uTime*.25)); au+=mix(vec3(.06,1.,.50),mix(vec3(.10,.55,1.),vec3(.75,.16,.95),smoothstep(.4,1.,k)),smoothstep(.05,.6,k))*c2*ray*(1.-k*.72); }
        col+=au*${QUALITY ? '.17' : '.25'}*side*smoothstep(6.,21.,e)*uAurora*(1.-uDawn);
      }
      // moon by night, sun rising ahead
      float md=dot(d,uMoon), ml=acos(clamp(md,-1.,1.))/.085; vec2 mp=vec2(dot(d,normalize(cross(uMoon,vec3(0,1,0)))),d.y-uMoon.y)*30.;
      float disc=smoothstep(1.,.95,ml); vec3 mc=vec3(1.05,1.02,.90)*(.78+.34*smoothstep(.25,.7,vn(mp*1.3)*.6+vn(mp*3.1)*.4)); col=mix(col,mc*1.25,disc*(1.-uDawn)); col+=vec3(.34,.44,.85)*(exp(-ml*.62)*.62+exp(-ml*.16)*.22)*(1.-uDawn);
      vec3 sd=normalize(vec3(.22,sin((1.5-uDip)/57.3),-1.)); float s=max(0.,dot(d,sd)); col+=uDawn*(vec3(1.4,.62,.22)*pow(s,7.)*.55+vec3(1.5,.95,.5)*pow(s,90.)*.8+vec3(3.,2.3,1.4)*smoothstep(.9982,.9990,s));
      // thin clouds near the horizon
      float cl=smoothstep(.45,.85,vn(vec2(az*3.+uTime*.006,e*.22))*.6+vn(vec2(az*9.,e*.6))*.4)*smoothstep(1.,6.,e)*smoothstep(30.,9.,e); col=mix(col,mix(vec3(.16,.19,.46),vec3(1.2,.55,.42),uDawn),cl*.5);
      col=mix(col,uFog,smoothstep(3.5,-1.5,e)*.95); col=mix(col,uFog*1.0,uStorm*.86*smoothstep(75.,10.,e));
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);

  // a real ring of snowy peaks, lit by the same key light
  const seg = 190, rows = 12, P = [], C = [], G = [], Wm = [], I = [], a = c('#e9f1ff'), b = c('#5d6f9c');
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= seg; i++) {
    const t = j / rows, an = i / seg * 6.283185, nx = Math.cos(an) * 5 + 30, ny = Math.sin(an) * 5 + 30, R = 88 + t * 150, rid = 1 - Math.abs(noise(nx * 2.2 + t, ny * 2.2) * 2 - 1), big = fbm(nx * 0.9, ny * 0.9);
    const gap = 1 - 0.8 * Math.exp(-(((Math.atan2(Math.cos(an), Math.sin(an))) / 0.3) ** 2)); // a low saddle in the south for the runway
    const H = (16 + 64 * big * (0.45 + rid * 0.8)) * gap * Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.62) + noise(nx * 9 + t * 7, ny * 9) * 9 * t * gap - 3 * (1 - t) + (j ? 4 * gap : 0);
    P.push(Math.cos(an) * R, H, Math.sin(an) * R); const k = c(0).copy(a).lerp(b, smooth(0.62, 0.35, noise(nx * 7 + t * 5, ny * 7 - t * 3)) * smooth(0.1, 0.4, t) * 0.85); C.push(k.r, k.g, k.b); G.push(0, 0); Wm.push(0, 0, 0);
    if (i < seg && j < rows) { const q = j * (seg + 1) + i; I.push(q, q + seg + 1, q + 1, q + 1, q + seg + 1, q + seg + 2); }
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); mg.setAttribute('aGlow', new THREE.Float32BufferAttribute(G, 2)); mg.setAttribute('aWarm', new THREE.Float32BufferAttribute(Wm, 3)); mg.setIndex(I); mg.computeVertexNormals();
  const mm = propMat({ see: false, side: THREE.DoubleSide, key: 'm' }); mm.flatShading = true; const mount = new THREE.Mesh(mg, mm); mount.frustumCulled = false; scene.add(mount);

  // falling snow wraps around the camera
  const N = QUALITY ? 2600 : 1500, r = mulberry(5), sp = new Float32Array(N * 3), ss = new Float32Array(N * 2); for (let i = 0; i < N; i++) { sp.set([r(), r(), r()], i * 3); ss.set([r(), i / N], i * 2); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('aS', new THREE.BufferAttribute(ss, 2));
  const su = { uOff: { value: new THREE.Vector3() }, uPx: { value: 700 }, uTime: U.uTime, uStorm: U.uStorm, uDawn: U.uDawn, uNose: U.uNose, uNoseK: U.uNoseK, uAmt: { value: 0.5 } };
  const snow = new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: su,
    vertexShader: `attribute vec2 aS; uniform vec3 uOff,uNose; uniform float uPx,uTime,uStorm,uNoseK,uAmt,uDawn; varying vec4 vC;
      void main(){ vec3 B=vec3(36.,22.,36.); vec3 p=position*B+uOff+vec3(sin(uTime*.9+aS.x*40.),0.,cos(uTime*.7+aS.x*60.))*.5; p=mod(p-cameraPosition,B)-B*.5+cameraPosition; vec4 mv=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
        float on=step(aS.y,uAmt+uStorm); float dn=length(p-uNose); vec3 lit=vec3(1.,.30,.16)*uNoseK*9./(3.+dn*dn); vC=vec4(mix(vec3(.72,.82,1.),vec3(1.,.90,.82),uDawn)*.85+lit,on*smoothstep(18.,11.,-mv.z)*smoothstep(.4,1.6,-mv.z)*.85);
        gl_PointSize=min(uPx*(.040+.05*aS.x*aS.x)/max(.5,-mv.z)+.8,22.); }`,
    fragmentShader: 'varying vec4 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.25,d)*vC.a; if(a<.02) discard; gl_FragColor=vec4(vC.rgb,a);\n#include <colorspace_fragment>\n}' })); snow.frustumCulled = false; snow.renderOrder = 7; scene.add(snow);

  const sun = new THREE.DirectionalLight('#fff', 3), sm = QUALITY ? 2048 : 1024; sun.castShadow = true; sun.shadow.mapSize.set(sm, sm); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
  const hemi = new THREE.HemisphereLight('#fff', '#888', 1), nose = new THREE.PointLight('#ff3a1c', 0, 16, 1.5); scene.add(sun, sun.target, hemi, nose); scene.fog = new THREE.Fog('#223', 30, 260);
  const dn = new THREE.Vector3(-0.66, 0.60, 0.45).normalize(), dd = new THREE.Vector3(-0.55, 0.42, 0.62).normalize(), dir = new THREE.Vector3(), size = new THREE.Vector2(); let ext = 0;
  const api = { dome, mount, snow, su, sun, hemi, nose, extent: 26, fogNear: 34, fogFar: 270, wind: new THREE.Vector3(-1.2, -2.2, 0.6),
    update(dt, focus, cam) {
      const w = U.uDawn.value, s = U.uStorm.value; dir.copy(dn).lerp(dd, w).normalize(); U.uKey.value.copy(dir);
      if (ext !== api.extent) { ext = api.extent; Object.assign(sun.shadow.camera, { left: -ext, right: ext, top: ext, bottom: -ext, near: 1, far: 170 }); sun.shadow.camera.updateProjectionMatrix(); }
      const sn = 2 * ext / sm * 8; cam.getWorldDirection(sun.target.position); const fx = sun.target.position.x, fz = sun.target.position.z, l = Math.hypot(fx, fz) || 1, ah = ext * 0.5;
      sun.target.position.set(Math.round((focus.x + fx / l * ah) / sn) * sn, Math.round(focus.y), Math.round((focus.z + fz / l * ah) / sn) * sn); sun.position.copy(sun.target.position).addScaledVector(dir, 80);
      mix(sun.color, K.keyN, K.keyD, w); sun.intensity = lerp(2.75, 3.7, w) * (1 - s * 0.55); mix(hemi.color, K.hsN, K.hsD, w); mix(hemi.groundColor, K.hgN, K.hgD, w); hemi.intensity = lerp(1.5, 1.55, w) * (1 - s * 0.1);
      const f = scene.fog; mix(f.color, K.fogN, K.fogD, w).lerp(K.fogS, s * 0.42 * (1 - w)); U.uHaze.value.copy(f.color); const cut = clamp(U.uNoseK.value - 0.35); f.near = lerp(api.fogNear, lerp(3, 14, cut), s); f.far = lerp(api.fogFar, lerp(21, 62, cut), s);
      su.uOff.value.addScaledVector(api.wind, dt * (1 + s * 2.2)); if (s > 0.02) su.uOff.value.x -= dt * s * 9; renderer.getDrawingBufferSize(size); su.uPx.value = size.y;
      nose.position.copy(U.uNose.value); nose.intensity = lerp(3.2, 34, clamp(U.uNoseK.value - 0.35)) * lerp(1, 0.55, w); nose.distance = lerp(9, 24, clamp(U.uNoseK.value - 0.35));
      renderer.toneMappingExposure = lerp(1.22, 1.06, w);
    } };
  return api;
}
