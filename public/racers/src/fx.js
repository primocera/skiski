// Dust, sparks, trails, skid marks and gusts. Everything is pooled: a race allocates nothing on the GPU.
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
        else if(vS<2.5){ vec2 q=vec2(p.x*1.9,p.y); a=smoothstep(1.,.55,length(q)); }
        else { a=smoothstep(.95,.1,r+.06*sin(atan(p.y,p.x)*3.+vS*60.))*vC.a*.55; if(a<.01) discard; gl_FragColor=vec4(vC.rgb*a,a); return; }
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
  const ribbons = [0, 1, 2].map(() => {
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

  // ground decals that hug the terrain. type 0 shockwave, 1 danger zone, 2 magic circle, 3 rift
  const RS = 40, RR = 6;
  const decals = pool(18, () => {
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
        else { float sw=fbm(vec2(a*2.+r*7.-uT*5.,r*5.)); v=smoothstep(1.,.5,r)*sw*1.7+ring(r,.7+.1*sw,.08); v*=smoothstep(0.,.12,uK)*smoothstep(1.,.6,uK); }
        gl_FragColor=vec4(uC*v*1.5,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    return { mesh: new THREE.Mesh(g, m), m, pos };
  }, (o, k) => { o.m.uniforms.uK.value = k; });
  function decal(x, z, r, type, color, d) {
    const o = decals.get(d); let j = 0;
    for (let i = 0; i <= RR; i++) for (let s = 0; s <= RS; s++) { const a = s / RS * 6.28318, px = x + Math.cos(a) * r * i / RR, pz = z + Math.sin(a) * r * i / RR; o.pos[j++] = px; o.pos[j++] = heightAt(px, pz) + 0.12; o.pos[j++] = pz; }
    o.mesh.geometry.attributes.position.needsUpdate = true; o.m.uniforms.uType.value = type; o.m.uniforms.uC.value.set(color); o.m.uniforms.uK.value = 0; o.mesh.renderOrder = 4; return o;
  }

  // cyclone funnel
  const cg = new THREE.CylinderGeometry(1, 0.28, 1, 32, 14, true).translate(0, 0.5, 0);
  const cyclones = pool(2, () => { const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uK: { value: 0 }, uT: U.uTime, uC: { value: new THREE.Color('#8f7bff') }, uC2: { value: new THREE.Color('#5df0ff') } },
    vertexShader: 'uniform float uT; varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; p.x+=sin(uT*5.+p.y*5.)*.13*p.y; p.z+=cos(uT*4.3+p.y*5.)*.13*p.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: `uniform float uK,uT; uniform vec3 uC,uC2; varying vec2 vUv; ${NOISE} void main(){ vec2 q=vec2(vUv.x*6.-uT*2.6+vUv.y*3.,vUv.y*5.-uT*1.2); float n=vn(vec2(fract(vUv.x)*8.-uT*9.+vUv.y*7.,vUv.y*7.)); float b=smoothstep(.45,.9,sin((vUv.x*3.+vUv.y*2.4-uT*2.2)*6.2832)*.5+.5); float a=(b*.8+n*.35)*smoothstep(1.,.7,vUv.y)*smoothstep(0.,.08,vUv.y)*smoothstep(0.,.1,uK)*smoothstep(1.,.82,uK); gl_FragColor=vec4(mix(uC,uC2,b*vUv.y)*a*1.25,1.); gl_FragColor.a=min(.78,max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.62); }` });
    return { mesh: new THREE.Mesh(cg, m), m }; }, (o, k) => { o.m.uniforms.uK.value = k; });
  function cyclone(p, r, h, d) { const o = cyclones.get(d); o.mesh.position.copy(p); o.mesh.scale.set(r, h, r); return o; }

  // skid marks: one ring buffer of quads for everybody
  const SK = QUALITY ? 900 : 480, sp = new Float32Array(SK * 12), sa = new Float32Array(SK * 8), sg = new THREE.BufferGeometry(), sx = []; for (let i = 0; i < SK; i++) sx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2);
  const sP = new THREE.BufferAttribute(sp, 3).setUsage(THREE.DynamicDrawUsage), sA = new THREE.BufferAttribute(sa, 2).setUsage(THREE.DynamicDrawUsage); sg.setAttribute('position', sP); sg.setAttribute('aA', sA); sg.setIndex(sx);
  const skidMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, uniforms: { uT: U.uTime, uC: { value: new THREE.Color('#2a1c18') } }, vertexShader: 'attribute vec2 aA; uniform float uT; varying float vA; void main(){ vA = aA.y * smoothstep(9., 3., uT - aA.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'uniform vec3 uC; varying float vA; void main(){ if (vA < .01) discard; gl_FragColor = vec4(uC, vA); }' });
  const skids = new THREE.Mesh(sg, skidMat); skids.frustumCulled = false; skids.renderOrder = 2; root.add(skids); let si = 0, dirty = false;
  /** last: remembered end of this wheel's mark, or null to start a new one */
  function skid(last, x, y, z, px, pz, w, k) { const L = [x - px * w, y, z - pz * w], R_ = [x + px * w, y, z + pz * w]; if (last && Math.hypot(last[0] - x, last[2] - z) < 3) { sp.set([...last[3], ...last[4], ...L, ...R_], si * 12); const t = U.uTime.value; sa.set([t, k, t, k, t, k, t, k], si * 8); si = (si + 1) % SK; dirty = true; } return [x, y, z, L, R_]; }

  // honey puddles
  const HN = 40, honey = new THREE.InstancedMesh(new THREE.CircleGeometry(1.5, 14).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#f0a21c', emissive: '#a85a00', emissiveIntensity: 0.45, roughness: 0.12, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), HN); honey.frustumCulled = false; honey.count = 0; root.add(honey); const hm = new THREE.Object3D(), hn = new THREE.Vector3(), hup = new THREE.Vector3(0, 1, 0);
  function puddles(list) { const n = Math.min(HN, list.length); for (let i = 0; i < n; i++) { const h = list[list.length - 1 - i], k = Math.min(1, (h.max - h.life) * 5) * Math.min(1, h.life * 2); const e = 0.5; hn.set(heightAt(h.x - e, h.z) - heightAt(h.x + e, h.z), 2 * e, heightAt(h.x, h.z - e) - heightAt(h.x, h.z + e)).normalize(); hm.position.set(h.x, heightAt(h.x, h.z) + 0.1 + (h.id % 5) * 0.006, h.z); hm.quaternion.setFromUnitVectors(hup, hn); const s = 0.85 + (h.id * 0.37 % 1) * 0.35; hm.scale.set(k * s, 1, k * (1.9 - s)); hm.updateMatrix(); honey.setMatrixAt(i, hm.matrix); } honey.count = n; if (n) honey.instanceMatrix.needsUpdate = true; }

  const light = new THREE.PointLight('#5de8ff', 0, 16, 1.6); root.add(light); let lightK = 0, lightI = 0;
  function flashLight(p, color, i = 60) { light.position.set(p.x, p.y + 1.6, p.z); light.color.set(color); lightI = i * lerp(0.16, 0.6, U.uNight.value); lightK = 1; }

  return {
    spark, burst, ribbon, arc, decal, cyclone, flashLight, skid, puddles, R, skidMat,
    setScale(h, fov) { pm.uniforms.uScale.value = h / (2 * Math.tan(fov * Math.PI / 360)); },
    clear() { P.life.fill(0); sa.fill(0); dirty = true; honey.count = 0; arcs.clear(); decals.clear(); cyclones.clear(); for (const r of ribbons) { r.mesh.visible = false; r.on = 0; r.fresh = true; } lightK = 0; },
    update(dt) { updateParticles(dt); arcs.update(dt); decals.update(dt); cyclones.update(dt); if (dirty) { sP.needsUpdate = sA.needsUpdate = true; dirty = false; } lightK = Math.max(0, lightK - dt * 3.2); light.intensity = lightI * lightK * lightK; },
  };
}
