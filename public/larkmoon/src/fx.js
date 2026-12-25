// All combat effects. Everything is pooled: a fight allocates nothing on the GPU.
import * as THREE from 'three';
import { heightAt, QUALITY, U, clamp, lerp } from './shared.js';

const ADD = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide };
const NOISE = `float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1)*.3+vn(p*4.3)*.15;}`;
const VERT = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const R = (a = 1, b) => (b === undefined ? (Math.random() - 0.5) * 2 * a : a + Math.random() * (b - a));
const tmpC = new THREE.Color();

export function createFx(scene) {
  const root = new THREE.Group(); scene.add(root);

  // ---------- particles ----------
  const N = QUALITY ? 2200 : 1100;
  const P = { pos: new Float32Array(N * 3), col: new Float32Array(N * 4), size: new Float32Array(N), vel: new Float32Array(N * 3), life: new Float32Array(N), max: new Float32Array(N), s0: new Float32Array(N), s1: new Float32Array(N), grav: new Float32Array(N), drag: new Float32Array(N), swirl: new Float32Array(N), shape: new Float32Array(N) };
  const pg = new THREE.BufferGeometry();
  const aPos = new THREE.BufferAttribute(P.pos, 3).setUsage(THREE.DynamicDrawUsage), aCol = new THREE.BufferAttribute(P.col, 4).setUsage(THREE.DynamicDrawUsage), aSize = new THREE.BufferAttribute(P.size, 1).setUsage(THREE.DynamicDrawUsage), aShape = new THREE.BufferAttribute(P.shape, 1).setUsage(THREE.DynamicDrawUsage);
  pg.setAttribute('position', aPos); pg.setAttribute('aCol', aCol); pg.setAttribute('aSize', aSize); pg.setAttribute('aShape', aShape);
  const pm = new THREE.ShaderMaterial({
    ...ADD, uniforms: { uScale: { value: 600 } },
    vertexShader: `attribute vec4 aCol; attribute float aSize,aShape; uniform float uScale; varying vec4 vC; varying float vS;
      void main(){ vC=aCol; vS=aShape; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(220.,aSize*uScale/max(.5,-m.z)); }`,
    fragmentShader: `varying vec4 vC; varying float vS;
      void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); float a;
        if(vS<.5) a=pow(max(0.,1.-r),2.)*1.1+smoothstep(.35,.0,r)*.9;
        else if(vS<1.5){ float s=max(0.,1.-r); a=s*s*.6+ s*(.05/(abs(p.x)+.05)+.05/(abs(p.y)+.05))*.55; }
        else { vec2 q=vec2(p.x*1.9,p.y); a=smoothstep(1.,.55,length(q)); }
        if(a*vC.a<.004) discard; gl_FragColor=vec4(vC.rgb*a*vC.a,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }`,
  });
  const points = new THREE.Points(pg, pm); points.frustumCulled = false; points.renderOrder = 6; root.add(points);
  let pi = 0;
  function spark(x, y, z, vx, vy, vz, color, gain, life, s0, s1 = 0, o = {}) {
    const i = pi; pi = (pi + 1) % N;
    P.pos[i * 3] = x; P.pos[i * 3 + 1] = y; P.pos[i * 3 + 2] = z;
    P.vel[i * 3] = vx; P.vel[i * 3 + 1] = vy; P.vel[i * 3 + 2] = vz;
    tmpC.set(color); P.col[i * 4] = tmpC.r * gain; P.col[i * 4 + 1] = tmpC.g * gain; P.col[i * 4 + 2] = tmpC.b * gain;
    P.life[i] = P.max[i] = life; P.s0[i] = s0; P.s1[i] = s1;
    P.grav[i] = o.g ?? 0; P.drag[i] = o.drag ?? 1.5; P.swirl[i] = o.swirl ?? 0; P.shape[i] = o.shape ?? 0;
  }
  function burst(p, n, color, { speed = 5, up = 2, life = 0.6, size = 0.28, gain = 1.6, g = -6, drag = 2, shape = 0, spread = 0.2, swirl = 0 } = {}) {
    for (let k = 0; k < n; k++) {
      const a = R(0, 6.283), e = R(-0.3, 1), s = speed * R(0.3, 1), c = Math.sqrt(1 - Math.min(1, e * e));
      spark(p.x + R(spread), p.y + R(spread), p.z + R(spread), Math.cos(a) * c * s, e * s + up * R(0.3, 1), Math.sin(a) * c * s, color, gain * R(0.6, 1.2), life * R(0.5, 1.1), size * R(0.5, 1.2), 0, { g, drag, shape, swirl });
    }
  }
  function updateParticles(dt) {
    for (let i = 0; i < N; i++) {
      if (P.life[i] <= 0) { P.size[i] = 0; continue; }
      P.life[i] -= dt; const j = i * 3, k = clamp(P.life[i] / P.max[i]);
      const d = Math.exp(-P.drag[i] * dt); P.vel[j] *= d; P.vel[j + 1] = P.vel[j + 1] * d + P.grav[i] * dt; P.vel[j + 2] *= d;
      if (P.swirl[i]) { const s = P.swirl[i] * dt, vx = P.vel[j], vz = P.vel[j + 2]; P.vel[j] = vx * Math.cos(s) - vz * Math.sin(s); P.vel[j + 2] = vx * Math.sin(s) + vz * Math.cos(s); }
      P.pos[j] += P.vel[j] * dt; P.pos[j + 1] += P.vel[j + 1] * dt; P.pos[j + 2] += P.vel[j + 2] * dt;
      P.size[i] = lerp(P.s1[i], P.s0[i], k); P.col[i * 4 + 3] = Math.min(1, k * 2.2);
    }
    aPos.needsUpdate = aCol.needsUpdate = aSize.needsUpdate = aShape.needsUpdate = true;
  }

  // ---------- blade ribbons ----------
  const SEG = 22;
  const ribbons = [0, 1].map(() => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array(SEG * 6), uv = new Float32Array(SEG * 4), ix = [];
    for (let i = 0; i < SEG; i++) { uv.set([i / (SEG - 1), 0, i / (SEG - 1), 1], i * 4); if (i < SEG - 1) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: new THREE.Color('#4fe3ff') }, uA: { value: 0 } }, vertexShader: VERT,
      fragmentShader: `uniform vec3 uC; uniform float uA; varying vec2 vUv; void main(){ float t=1.-vUv.x; float a=t*t*smoothstep(0.,.5,vUv.y)*uA; vec3 c=mix(uC,vec3(1.),smoothstep(.72,1.,vUv.y)*t)*1.7; gl_FragColor=vec4(c*a,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 5; root.add(mesh);
    return { mesh, pos, m, on: 0, fresh: true };
  });
  function ribbon(i, base, tip, active, color, dt) {
    const r = ribbons[i]; r.on = clamp(r.on + (active ? dt * 14 : -dt * 7));
    r.mesh.visible = r.on > 0.01; r.m.uniforms.uA.value = r.on; if (color) r.m.uniforms.uC.value.set(color);
    if (!r.mesh.visible) { r.fresh = true; return; }
    if (r.fresh) { for (let k = 0; k < SEG; k++) { base.toArray(r.pos, k * 6); tip.toArray(r.pos, k * 6 + 3); } r.fresh = false; }
    else { r.pos.copyWithin(6, 0, (SEG - 1) * 6); base.toArray(r.pos, 0); tip.toArray(r.pos, 3); }
    r.mesh.geometry.attributes.position.needsUpdate = true;
  }

  // ---------- generic pool of timed meshes ----------
  function pool(n, make, tick) {
    const items = Array.from({ length: n }, () => { const o = make(); o.mesh.visible = false; o.mesh.frustumCulled = false; root.add(o.mesh); o.t = 0; o.d = 0; return o; });
    let i = 0;
    return {
      get(d) { const o = items[i]; i = (i + 1) % n; o.t = 0; o.d = d; o.mesh.visible = true; o.tick = null; return o; },
      update(dt) { for (const o of items) if (o.mesh.visible) { o.t += dt; if (o.t >= o.d) { o.mesh.visible = false; continue; } tick(o, o.t / o.d, dt); o.tick && o.tick(o, o.t / o.d, dt); } },
      clear() { for (const o of items) o.mesh.visible = false; },
    };
  }

  // sweeping sword arcs, flat in XZ, centred on +Z
  const arcGeo = (() => {
    const g = new THREE.BufferGeometry(), p = [], u = [], ix = [], S = 40;
    for (let i = 0; i <= S; i++) { const t = i / S, a = (t - 0.5) * Math.PI * 1.9; for (const r of [0.45, 1]) { p.push(Math.sin(a) * r, 0, Math.cos(a) * r); u.push(t, r === 1 ? 1 : 0); } if (i < S) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g;
  })();
  const arcs = pool(14, () => {
    const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() }, uDir: { value: 1 }, uFire: { value: 0 }, uT: U.uTime }, vertexShader: VERT,
      fragmentShader: `uniform float uK,uDir,uFire,uT; uniform vec3 uC; varying vec2 vUv; ${NOISE}
      void main(){ float u=uDir>0.?vUv.x:1.-vUv.x; float head=uK*1.7; float d=head-u; float a=step(0.,d)*exp(-d*3.2)*smoothstep(0.,.08,u)*smoothstep(1.,.86,u);
        float thin=smoothstep(uK*.75,1.,vUv.y+ .12*sin(u*3.14)); float n=mix(.75+.5*vn(vec2(u*16.,vUv.y*4.)),smoothstep(.2,.8,fbm(vec2(u*9.-uT*5.,vUv.y*3.)))*1.6,uFire);
        float edge=smoothstep(.8,1.,vUv.y); a*=thin*n*(1.-uK*uK); gl_FragColor=vec4(mix(uC*1.5,vec3(2.2),edge*.75*(1.-uFire*.5))*a,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    return { mesh: new THREE.Mesh(arcGeo, m), m };
  }, (o, k) => { o.m.uniforms.uK.value = k; });
  function arc(pos, yaw, { r = 3, color = '#58e6ff', roll = 0, pitch = 0, dir = 1, d = 0.32, fire = 0, y = 1 } = {}) {
    const o = arcs.get(d); o.mesh.position.set(pos.x, pos.y + y, pos.z); o.mesh.rotation.set(pitch, yaw, roll, 'YXZ'); o.mesh.scale.setScalar(r); o.mesh.renderOrder = 5;
    const u = o.m.uniforms; u.uC.value.set(color); u.uDir.value = dir; u.uFire.value = fire; u.uK.value = 0; return o;
  }

  // ground decals that hug the terrain. type 0 shockwave, 1 danger zone, 2 magic circle, 3 rift, 4 sound ring that travels outward at a steady speed
  const RS = 40, RR = 6;
  const decals = pool(26, () => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array((RS + 1) * (RR + 1) * 3), uv = [], ix = [];
    for (let r = 0; r <= RR; r++) for (let s = 0; s <= RS; s++) { const a = s / RS * 6.28318; uv.push(Math.cos(a) * r / RR, Math.sin(a) * r / RR); if (r < RR && s < RS) { const k = r * (RS + 1) + s; ix.push(k, k + 1, k + RS + 1, k + 1, k + RS + 2, k + RS + 1); } }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ ...ADD, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() }, uType: { value: 0 }, uT: U.uTime }, vertexShader: VERT,
      fragmentShader: `uniform float uK,uType,uT; uniform vec3 uC; varying vec2 vUv; ${NOISE}
      float ring(float r,float c,float w){ return smoothstep(w,0.,abs(r-c)); }
      void main(){ float r=length(vUv), a=atan(vUv.y,vUv.x), v=0.; if(r>1.) discard;
        if(uType<.5){ float f=1.-pow(1.-uK,2.5); v=(ring(r,f*.94,.1)*(.7+.6*vn(vec2(a*6.,uK*4.)))+smoothstep(f,f-.7,r)*step(r,f)*.22)*(1.-uK)*1.6; }
        else if(uType<1.5){ v=ring(r,.96,.035)*1.2+step(r,uK)*.34+ring(r,uK,.05)*.6+ .08; v*=smoothstep(0.,.08,uK); }
        else if(uType<2.5){ float rot=a+uT*.9, rt2=a-uT*1.4; float sp=ring(r,.95,.025)+ring(r,.78,.018)+ring(r,.34,.02);
          sp+=ring(r,.865,.05)*step(.45,fract(rot*3.82))*step(.35,h21(floor(vec2(rot*3.82,3.)))); 
          float st=abs(cos(rt2*2.5)); sp+=ring(r,mix(.34,.78,st),.03)*.8; v=sp*smoothstep(0.,.15,uK)*smoothstep(1.,.75,uK)+ (1.-r)*.16*(1.-uK); }
        else if(uType>3.5){ v=ring(r,uK,.035)*1.05+smoothstep(uK-.12,uK,r)*step(r,uK)*.16; v*=.75+.35*sin(a*24.+uT*6.); v*=smoothstep(0.,.05,uK)*smoothstep(1.,.93,uK); }
        else { float sw=fbm(vec2(a*2.+r*7.-uT*5.,r*5.)); v=smoothstep(1.,.5,r)*sw*1.7+ring(r,.7+.1*sw,.08); v*=smoothstep(0.,.12,uK)*smoothstep(1.,.6,uK); }
        gl_FragColor=vec4(uC*v*1.5,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    return { mesh: new THREE.Mesh(g, m), m, pos };
  }, (o, k) => { o.m.uniforms.uK.value = k; });
  function decal(x, z, r, type, color, d) {
    const o = decals.get(d); let j = 0;
    for (let i = 0; i <= RR; i++) for (let s = 0; s <= RS; s++) { const a = s / RS * 6.28318, px = x + Math.cos(a) * r * i / RR, pz = z + Math.sin(a) * r * i / RR; o.pos[j++] = px; o.pos[j++] = heightAt(px, pz) + 0.12; o.pos[j++] = pz; }
    o.mesh.geometry.attributes.position.needsUpdate = true; o.m.uniforms.uType.value = type; o.m.uniforms.uC.value.set(color); o.m.uniforms.uK.value = 0; o.mesh.renderOrder = 4; return o;
  }

  // danger lanes: a strip on the ground that fills from the near end. The hit comes when it is full.
  const LS = 26, lanes = pool(9, () => {
    const g = new THREE.BufferGeometry(), pos = new Float32Array((LS + 1) * 9), uv = [], ix = [];
    for (let i = 0; i <= LS; i++) for (let j = 0; j < 3; j++) { uv.push(j / 2, i / LS); if (i < LS && j < 2) { const k = i * 3 + j; ix.push(k, k + 1, k + 3, k + 1, k + 4, k + 3); } }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const m = new THREE.ShaderMaterial({ ...ADD, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() }, uR: { value: 1 } }, vertexShader: VERT,
      fragmentShader: `uniform float uK,uR; uniform vec3 uC; varying vec2 vUv; void main(){ float x=abs(vUv.x*2.-1.), y=vUv.y; float e=max(smoothstep(.86,.97,x),max(smoothstep(.05/uR,0.,y),smoothstep(1.-.05/uR,1.,y))); float ch=smoothstep(.35,.5,abs(fract(y*uR*1.1-x*.5-uK*1.5)-.5)); float v=e*1.1+step(y,uK)*(.26+ch*.24)+.07+smoothstep(.03,0.,abs(y-uK))*.7; v*=smoothstep(0.,.1,uK); gl_FragColor=vec4(uC*v*1.5,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    return { mesh: new THREE.Mesh(g, m), m, pos };
  }, (o, k) => { o.m.uniforms.uK.value = k; });
  function lane(x, z, yaw, len, w, color, d) {
    const o = lanes.get(d), sx = Math.sin(yaw), sz = Math.cos(yaw); let j = 0;
    for (let i = 0; i <= LS; i++) for (let q = -1; q < 2; q++) { const px = x + sx * len * i / LS + sz * q * w, pz = z + sz * len * i / LS - sx * q * w; o.pos[j++] = px; o.pos[j++] = heightAt(px, pz) + 0.13; o.pos[j++] = pz; }
    o.mesh.geometry.attributes.position.needsUpdate = true; o.m.uniforms.uC.value.set(color); o.m.uniforms.uK.value = 0; o.m.uniforms.uR.value = len / (w * 2); o.mesh.renderOrder = 4; return o;
  }

  // vertical light: heal, level up, quest beacon
  const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
  const beamMat = () => new THREE.ShaderMaterial({ ...ADD, side: THREE.FrontSide, uniforms: { uK: { value: 0 }, uC: { value: new THREE.Color() }, uT: U.uTime }, vertexShader: 'varying vec2 vUv; varying float vF; void main(){ vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vec3 n=normalize(normalMatrix*vec3(normal.x,0.,normal.z)); vF=abs(dot(n,normalize(vec3(m.x,0.,m.z)))); gl_Position=projectionMatrix*m; }',
    fragmentShader: `uniform float uK,uT; uniform vec3 uC; varying vec2 vUv; varying float vF; ${NOISE} void main(){ float s=.35+.9*vn(vec2(vUv.x*22.,vUv.y*3.-uT*3.)); float a=pow(1.-vUv.y,1.7)*pow(clamp(vF,0.,1.),2.)*1.5*s*smoothstep(0.,.12,uK)*smoothstep(1.,.45,uK); gl_FragColor=vec4(uC*a,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
  const beams = pool(4, () => { const m = beamMat(); return { mesh: new THREE.Mesh(beamGeo, m), m }; }, (o, k) => { o.m.uniforms.uK.value = k; });
  function beam(p, r, h, color, d) { const o = beams.get(d); o.mesh.position.copy(p); o.mesh.scale.set(r, h, r); o.m.uniforms.uC.value.set(color); o.mesh.renderOrder = 5; return o; }
  const beacon = new THREE.Mesh(beamGeo, beamMat()); beacon.material.uniforms.uK.value = 0.3; beacon.material.uniforms.uC.value.set('#ffd76a').multiplyScalar(0.55); beacon.scale.set(0.7, 26, 0.7); beacon.visible = false; beacon.frustumCulled = false; root.add(beacon);

  // ice shards
  const ICE = 64, iceState = Array.from({ length: ICE }, () => ({ t: 9, d: 1, delay: 0, p: new THREE.Vector3(), q: new THREE.Quaternion(), s: 1 }));
  const iceMat = new THREE.MeshStandardMaterial({ color: '#9fe8ff', emissive: '#2aa9e8', emissiveIntensity: 0.9, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.86, flatShading: true });
  const ice = new THREE.InstancedMesh(new THREE.ConeGeometry(0.32, 1.7, 5).translate(0, 0.75, 0), iceMat, ICE); ice.frustumCulled = false; ice.count = 0; root.add(ice);
  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), eul = new THREE.Euler(); let icei = 0, iceLive = 0;
  function shard(x, z, yaw, tilt, s, delay, d) { const o = iceState[icei]; icei = (icei + 1) % ICE; o.t = -delay; o.d = d; o.s = s; o.p.set(x, heightAt(x, z) - 0.15, z); o.q.setFromEuler(eul.set(tilt, yaw, 0, 'YXZ')); iceLive = 1; }
  function updateIce(dt) {
    if (!iceLive) return; iceLive = 0; ice.count = ICE;
    for (let i = 0; i < ICE; i++) { const o = iceState[i]; o.t += dt; let k = 0; if (o.t < o.d) { iceLive = 1; if (o.t > 0) { const a = clamp(o.t / 0.12); k = (a + Math.sin(a * 3.14) * 0.35) * (1 - Math.pow(clamp((o.t - o.d + 0.35) / 0.35), 2)); } } ice.setMatrixAt(i, m4.compose(o.p, o.q, v3.setScalar(Math.max(0.0001, k * o.s)))); }
    ice.instanceMatrix.needsUpdate = true; if (!iceLive) ice.count = 0;
  }

  // flying crescents (player) and spores (shrooms) and meteors share one projectile list
  const crescents = pool(5, () => { const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: new THREE.Color('#5de8ff') }, uT: U.uTime, uK: { value: 0 } }, vertexShader: VERT,
    fragmentShader: `uniform vec3 uC; uniform float uT,uK; varying vec2 vUv; ${NOISE} void main(){ float e=sin(vUv.x*3.1416); float a=smoothstep(1.-e*.95,1.,vUv.y)*pow(e,.6); a*=.7+.6*vn(vec2(vUv.x*20.,uT*20.)); gl_FragColor=vec4(mix(uC*1.8,vec3(2.6),smoothstep(.85,1.,vUv.y))*a*smoothstep(1.,.8,uK),1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    return { mesh: new THREE.Mesh(arcGeo, m), m, vel: new THREE.Vector3() }; }, (o, k, dt) => { o.m.uniforms.uK.value = k; o.mesh.position.addScaledVector(o.vel, dt); const p = o.mesh.position; p.y = lerp(p.y, heightAt(p.x, p.z) + 0.95, 0.3); });
  function crescent(p, yaw, r, speed, color, d, roll = 0) { const o = crescents.get(d); o.mesh.position.set(p.x, p.y + 0.95, p.z); o.mesh.rotation.set(0, yaw, roll, 'YXZ'); o.mesh.scale.set(r, r, r * 0.8); o.vel.set(Math.sin(yaw) * speed, 0, Math.cos(yaw) * speed); o.m.uniforms.uC.value.set(color); return o; }

  const orbGeo = new THREE.IcosahedronGeometry(1, 2);
  const orbs = pool(24, () => { const m = new THREE.ShaderMaterial({ ...ADD, side: THREE.FrontSide, uniforms: { uC: { value: new THREE.Color() } }, vertexShader: 'varying float vF; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vF=max(0.,dot(normalize(normalMatrix*normal),normalize(-m.xyz))); gl_Position=projectionMatrix*m; }', fragmentShader: 'uniform vec3 uC; varying float vF; void main(){ gl_FragColor=vec4(mix(uC,vec3(2.),pow(vF,3.))*vF*2.,min(.8,vF)); }' });
    return { mesh: new THREE.Mesh(orbGeo, m), m, vel: new THREE.Vector3(), g: 0, color: '#fff' }; }, (o, k, dt) => { o.vel.y += o.g * dt; const p = o.mesh.position; p.addScaledVector(o.vel, dt); if (Math.random() < dt * 60) spark(p.x, p.y, p.z, R(0.4), R(0.4), R(0.4), o.color, 1.4, 0.45, o.mesh.scale.x * 1.7, 0); });
  function orb(p, vx, vy, vz, r, color, d, g = 0) { const o = orbs.get(d); o.mesh.position.copy(p); o.vel.set(vx, vy, vz); o.g = g; o.mesh.scale.setScalar(r); o.color = color; o.m.uniforms.uC.value.set(color).multiplyScalar(1.4); return o; }

  // cyclone funnel
  const cg = new THREE.CylinderGeometry(1, 0.28, 1, 32, 14, true).translate(0, 0.5, 0);
  const cyclones = pool(2, () => { const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uK: { value: 0 }, uT: U.uTime, uC: { value: new THREE.Color('#8f7bff') }, uC2: { value: new THREE.Color('#5df0ff') } },
    vertexShader: 'uniform float uT; varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; p.x+=sin(uT*5.+p.y*5.)*.13*p.y; p.z+=cos(uT*4.3+p.y*5.)*.13*p.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: `uniform float uK,uT; uniform vec3 uC,uC2; varying vec2 vUv; ${NOISE} void main(){ vec2 q=vec2(vUv.x*6.-uT*2.6+vUv.y*3.,vUv.y*5.-uT*1.2); float n=vn(vec2(fract(vUv.x)*8.-uT*9.+vUv.y*7.,vUv.y*7.)); float b=smoothstep(.45,.9,sin((vUv.x*3.+vUv.y*2.4-uT*2.2)*6.2832)*.5+.5); float a=(b*.8+n*.35)*smoothstep(1.,.7,vUv.y)*smoothstep(0.,.08,vUv.y)*smoothstep(0.,.1,uK)*smoothstep(1.,.82,uK); gl_FragColor=vec4(mix(uC,uC2,b*vUv.y)*a*1.25,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    return { mesh: new THREE.Mesh(cg, m), m }; }, (o, k) => { o.m.uniforms.uK.value = k; });
  function cyclone(p, r, h, d) { const o = cyclones.get(d); o.mesh.position.copy(p); o.mesh.scale.set(r, h, r); return o; }

  // loot: coins and xp motes, popped out and then pulled in
  const LN = 48, loot = Array.from({ length: LN }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0, kind: 0 }));
  const coin = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffc93c', emissive: '#ff9a1a', emissiveIntensity: 0.75, roughness: 0.3, metalness: 0.4 }), LN); coin.frustumCulled = false; root.add(coin);
  const qy = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0); let li = 0;
  function drop(p, n, kind) { for (let k = 0; k < n; k++) { const o = loot[li]; li = (li + 1) % LN; o.on = true; o.kind = kind; o.t = R(0, 0.2); o.p.set(p.x, p.y + 0.6, p.z); const a = R(0, 6.28); o.v.set(Math.cos(a) * R(1.5, 3.5), R(4, 7), Math.sin(a) * R(1.5, 3.5)); } }
  function updateLoot(dt, hero, onPick) {
    for (let i = 0; i < LN; i++) {
      const o = loot[i]; let s = 0;
      if (o.on) {
        o.t += dt; const dx = hero.x - o.p.x, dy = hero.y + 0.9 - o.p.y, dz = hero.z - o.p.z, d = Math.hypot(dx, dy, dz);
        if (o.t > 0.75 && d < (o.kind ? 40 : 6)) { const sp = Math.min(26, 5 + (o.t - 0.75) * 22); o.p.x += dx / d * Math.min(d, sp * dt); o.p.y += dy / d * Math.min(d, sp * dt); o.p.z += dz / d * Math.min(d, sp * dt); if (d < 0.6) { o.on = false; onPick(o.kind); } }
        else { o.v.y -= 18 * dt; o.p.addScaledVector(o.v, dt); const g = heightAt(o.p.x, o.p.z) + 0.3; if (o.p.y < g) { o.p.y = g; o.v.y *= -0.45; o.v.x *= 0.6; o.v.z *= 0.6; } }
        if (o.t > 60) o.on = false;
        if (o.kind) { if (Math.random() < dt * 40) spark(o.p.x, o.p.y, o.p.z, R(0.3), R(0.3), R(0.3), '#7cf7d0', 1.8, 0.35, 0.3); } else s = 1;
      }
      coin.setMatrixAt(i, m4.compose(o.p, qy.setFromAxisAngle(UP, o.t * 5), v3.setScalar(s || 0.0001)));
    }
    coin.instanceMatrix.needsUpdate = true;
  }

  const light = new THREE.PointLight('#5de8ff', 0, 16, 1.6); root.add(light); let lightK = 0, lightI = 0;
  function flashLight(p, color, i = 60) { light.position.set(p.x, p.y + 1.6, p.z); light.color.set(color); lightI = i * lerp(0.16, 0.6, U.uNight.value); lightK = 1; }

  return {
    spark, burst, ribbon, arc, decal, lane, beam, beacon, shard, crescent, orb, cyclone, drop, updateLoot, flashLight, R,
    setScale(h, fov) { pm.uniforms.uScale.value = h / (2 * Math.tan(fov * Math.PI / 360)); },
    /** wipe everything in flight, for a change of region */
    clear() { P.life.fill(0); for (const p of [arcs, decals, lanes, beams, crescents, orbs, cyclones]) p.clear(); for (const o of loot) o.on = false; for (const o of iceState) o.t = 99; iceLive = 1; },
    update(dt) { updateParticles(dt); arcs.update(dt); decals.update(dt); lanes.update(dt); beams.update(dt); crescents.update(dt); orbs.update(dt); cyclones.update(dt); updateIce(dt); lightK = Math.max(0, lightK - dt * 3.2); light.intensity = lightI * lightK * lightK; },
  };
}
