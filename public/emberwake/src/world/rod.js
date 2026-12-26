// The sign of every fishing place: a rod waiting in two forked sticks, its float over the water, and a wicker basket. (x, z) is where she stands, facing north; it stands at her left hand.
export const REST = { x: -1.15, z: .05, r: .3 }; // the basket, for the solid things of a land
export function rodRest(k, L, x, y, z) {
  const W = '#8a5f3a', D = '#4e3524', C = '#a07a46'; k.at(x + REST.x, y, z + REST.z);
  k.cyl(0, -.06, 0, .23, .28, .40, C, L.plank, 9, { shade: .3 }).cyl(0, .12, 0, .285, .29, .05, D, L.bark, 9).cyl(0, .33, 0, .30, .27, .07, '#b98f55', L.plank, 9).box(.02, .39, .02, .16, .05, .12, D, L.bark); // the basket
  for (const [a, h] of [[-.35, .62], [-1.0, .86]]) k.rod([.44, -.2, a], [.44, h, a], .035, D, L.bark).rod([.44, h - .03, a], [.35, h + .17, a], .026, D, L.bark).rod([.44, h - .03, a], [.53, h + .17, a], .026, D, L.bark);
  k.rod([.44, .46, .25], [.44, 1.06, -1.35], .033, W, L.bark).rod([.44, 1.06, -1.35], [.44, 1.62, -2.7], .02, '#b07c4a', L.bark).rod([.44, 1.62, -2.7], [.44, .55, -2.78], .008, '#e8dcc0', L.soft, { e: .12, shade: 0 }); // rod and line
  k.cyl(.44, .38, -2.78, .035, .075, .1, '#fff0d2', L.soft, 7, { e: .15, shade: 0 }).cyl(.44, .48, -2.78, .075, .03, .1, '#ff5a3c', L.soft, 7, { e: .3, shade: 0 }).end();
}
