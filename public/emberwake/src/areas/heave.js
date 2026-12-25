// The whole zone is the giant: from the head in the fog down over the beacon on his belly to his foot by the Broken Watch. When he gets up, the land north of a line rolls up like the bow of a wave, torn into slabs.
// uHeave: [z of the line, how sharply it bends, how torn it is, how far all of it is lifted], uTop: the steepest it gets. The same bend in GLSL and here.
// Used only by twins of the ordinary materials, and only while he moves: area.heave(true) puts them on the same meshes. The ordinary ground shader knows nothing of it.
const { sin, cos, max, min, floor } = Math, fr = v => v - floor(v);
export const HEAVE = /* glsl */`uniform vec4 uHeave; uniform float uTop; varying vec3 vO; varying float vSl;
  float hv(vec2 i) { return fract(sin(dot(i, vec2(12.9898, 78.233))) * 43758.5453); }
  vec3 heave(vec3 p, out float slab, out float turn) { slab = 0.; turn = 0.; float s = uHeave.x - p.z + sin(p.x * .31) * 1.6 + sin(p.x * .83 + 2.) * .7; if (s <= 0. || uHeave.y < 1e-5) return p;
    float k = uHeave.y, a = min(k * s, uTop), L = uTop / k, o = max(0., s - L), y = (1. - cos(a)) / k + o * sin(a), d = sin(a) / k + o * cos(a); turn = a;
    vec2 q = p.xz + vec2(sin(p.z * .7) * .7, sin(p.x * .6) * .9), c = floor(q / vec2(5.2, 4.4)); slab = (hv(c) - .35) * 2.6 * uHeave.z * smoothstep(0., 3., s) * smoothstep(60., 14., s); float h = p.y + slab;
    return vec3(p.x + (hv(c + 7.) - .5) * uHeave.z * .8 * smoothstep(0., 6., s), y + h * cos(a) + uHeave.w * smoothstep(0., 9., s), p.z + s - d + h * sin(a)); }`;
export const heaveAt = (x, y, z, [Z, k, t, up], top) => { const s = Z - z + sin(x * .31) * 1.6 + sin(x * .83 + 2) * .7; if (s <= 0 || k < 1e-5) return [x, y, z, 0]; const a = min(k * s, top), o = max(0, s - top / k), q = min(1, s / 9); return [x, (1 - cos(a)) / k + o * sin(a) + y * cos(a) + up * q * q * (3 - 2 * q), z + s - sin(a) / k - o * cos(a) + y * sin(a), a]; };
export const heaveU = () => ({ uHeave: { value: [0, 0, 0, 0] }, uTop: { value: 1.35 } });
// The edge that runs after her. It comes close and stays close, but it never overtakes: whoever stops only feels it shake
export function createEdge(uniforms, land) {
  const e = { on: false, z: 0, grown: 1, start(z, grown = 1) { e.on = true; e.z = z; e.grown = grown; land().heave(true); uniforms.uTop.value = 1.2; e.put(); }, stop() { if (e.on) land().heave(false); e.on = false; uniforms.uHeave.value = [0, 0, 0, 0]; },
    put(k = .05, t = 1, w = 0) { uniforms.uHeave.value = [e.z, k * e.grown, t, w]; },
    update(dt, p) { if (!e.on) return; e.grown = Math.min(1, e.grown + dt / 1.4); const gap = p.z - e.z; e.z += dt * (gap > 11 ? 11 : gap > 4.6 ? 6.4 * Math.min(1, (gap - 4.6) / 1.6 + .15) : 0); e.put(); },
    hold(p) { if (e.on && p.z < e.z + 2.6) p.z = e.z + 2.6; return p; }, at: (x, y, z) => heaveAt(x, y, z, uniforms.uHeave.value, uniforms.uTop.value) }; return e;
}
