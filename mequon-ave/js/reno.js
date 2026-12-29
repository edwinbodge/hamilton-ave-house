// Renovation options for the Mequon Ave house. Each adds geometry to a tagged set; the as-built parts it replaces
// carry the opposite tag (data.js walls, build.js deck, site.js old garage + drive + beds, furnish.js laundry).
// Tags may combine: 'a&b' = both, 'a|b' = either, 'not:a'. Tags used here:
//   gar:0 | gar:A | gar:B | gar:C | gar:D   which garage: the existing one, or one of three new 3-car garages with a rec room above
//                                   (A east-facing at the end of the drive, B south-facing along the north line,
//                                   C a smaller south-facing one tucked in the rear corner). Each brings its own apron.
//   on:mud / off:mud                mudroom addition where the rear deck is (the deck goes; the laundry wall opens to it)
//   link:walk | link:bridge, brg    covered breezeway from the garage to the mudroom; 'brg' = an upper footbridge from the
//                                   rec room to the office's deck door as well (north-side garages only)
//   yard:A | yard:B | yard:C        yard plans: fire pit (Solo Stove + Adirondack chairs), play area, pergola, garden beds
//   on:front                        front yard: deeper planted beds, picket fence, paver walk, an ornamental tree
import * as THREE from 'three';
import { H, ROOFT, ENTRY, DECK, LOT, SHAFT, BATH_Y, NICHE_H, REAR, ENTRY_Y, SCUL_Y, BSTAIR, WELL_N, STAIRS } from './data.js';
import { Kit, V, addFloorPoly, addFloorRect, addSolid, swap, item, Batcher, PHYS, pip } from './geom.js';
import { LV, CTX, renoBat, renoGroup, roleRoom, buildWall, buildLabels, railing, roofMass, gableFill, gablePeak, dentilBand } from './build.js';
import {
  sofa, armchair, coffeeTable, floorLamp, plant, rug, runKit, recessed, flushDome, bed, nightstand, wallTV, mediaConsole, diningTable,
  powerRack, liftBench, dumbbellRack, pelotonBike, rubberFloor, treadmill, bookcase, shelving, adirondack, patioChair, exteriorLantern, car, sideTable,
  stackedLaundry, laundrySink, discZ, sectional, ottoman, closetRun, dresser, bench, officeDesk, officeChair, tub, toilet, vanity,
} from './furnish.js';
import { elev } from './terrain.js';
import { Plants, shrub, shadeTree, arborvitae, rounded, ribbon, curve, DRIVE, OLD_LEG, GROUND_Y as G } from './site.js';

const fab = (c) => 'fab:' + c;
const wood = (c) => 'wood:' + c;
export const RENO_LABELS = [];
export const RENO_ROOMS = []; // { rs, level, room } for the walk-mode room readout
const RED = '#6e2a2a';

// ------------------------------------------------------------------ shaker cabinetry (remodel finishes: rcab*, rcounter, rsplash)
function shaker(k, x0, x1, y0, y1, z, frame = 'rcabDoor', panel = 'rcabPanel') {
  const m = Math.min(0.22, (x1 - x0) * 0.2, (y1 - y0) * 0.2);
  k.box(frame, x0, y0, z, x0 + m, y1, z + 0.07); k.box(frame, x1 - m, y0, z, x1, y1, z + 0.07);
  k.box(frame, x0 + m, y0, z, x1 - m, y0 + m, z + 0.07); k.box(frame, x0 + m, y1 - m, z, x1 - m, y1, z + 0.07);
  k.box(panel, x0 + m, y0 + m, z, x1 - m, y1 - m, z + 0.035);
}
const pull = (k, x, y, z, vertical = false) => (vertical ? k.box('black', x - 0.025, y - 0.35, z + 0.07, x + 0.025, y + 0.35, z + 0.13) : k.box('black', x - 0.3, y - 0.025, z + 0.07, x + 0.3, y + 0.025, z + 0.13));
function baseRun(k, x0, x1, o = {}) {
  const d = 1.95, cab = o.cab || 'rcab', fr = o.frame || 'rcabDoor', pn = o.panel || 'rcabPanel';
  k.box(cab, x0, 0.35, 0, x1, 2.92, d);
  k.box('blackMatte', x0, 0, 0, x1, 0.35, d - 0.25);
  const w = x1 - x0, n = Math.max(1, Math.round(w / 1.6)), cw = w / n;
  for (let i = 0; i < n; i++) {
    const a = x0 + i * cw + 0.02, b = x0 + (i + 1) * cw - 0.02;
    if (o.drawers) { for (const [ya, yb] of [[2.2, 2.88], [1.3, 2.16], [0.4, 1.26]]) { shaker(k, a, b, ya, yb, d, fr, pn); pull(k, (a + b) / 2, yb - 0.18, d); } }
    else { shaker(k, a, b, 2.3, 2.88, d, fr, pn); pull(k, (a + b) / 2, 2.6, d); shaker(k, a, b, 0.4, 2.26, d, fr, pn); pull(k, i % 2 ? a + 0.18 : b - 0.18, 1.95, d, true); }
  }
}
function upperRun(k, x0, x1, y0 = 4.6, y1 = H.ceil1 - 0.2) { // 40" uppers with a crown to the 8 ft ceiling
  const d = 1.05;
  k.box('rcab', x0, y0, 0, x1, y1, d);
  k.box('rcabDoor', x0 - 0.04, y1, 0, x1 + 0.04, y1 + 0.2, d + 0.1);
  const w = x1 - x0, n = Math.max(1, Math.round(w / 1.4)), cw = w / n;
  for (let i = 0; i < n; i++) { const a = x0 + i * cw + 0.02, b = x0 + (i + 1) * cw - 0.02; shaker(k, a, b, y0 + 0.05, y1 - 0.05, d); pull(k, i % 2 ? a + 0.18 : b - 0.18, y0 + 0.45, d, true); }
}
function shelf(k, x0, x1, y) { k.box(wood('#b98d5f'), x0, y, 0, x1, y + 0.15, 0.9); }
function counterTop(k, x0, x1, d = 2.1, splashTop = 4.6) {
  k.box('rcounter', x0, 2.92, 0, x1, 3.08, d);
  if (splashTop) k.box('rsplash', x0, 3.08, 0, x1, splashTop, 0.04);
}
function farmSink(k, xc) {
  k.box('porcelain', xc - 1.5, 1.95, 1.7, xc + 1.5, 3.0, 2.02);
  k.box('col:#e3e1dc', xc - 1.35, 3.081, 0.35, xc + 1.35, 3.086, 1.75);
  k.cyl('black', xc, 0.25, 0.06, 0.05, 3.08, 4.2, 8); k.box('black', xc - 0.04, 4.1, 0.25, xc + 0.04, 4.18, 0.95);
}
function proRange(k, x0, x1) { // 36" range with a plaster hood to the ceiling
  const d = 2.2;
  k.box('steel', x0, 0, 0, x1, 3.0, d);
  k.box('black', x0, 3.0, 0, x1, 3.05, d);
  for (const zz of [0.6, 1.6]) for (let i = 0; i < 3; i++) k.cbox('blackMatte', x0 + 0.5 + i * ((x1 - x0 - 1) / 2), zz, 0.85, 0.85, 3.05, 3.12);
  k.box('black', x0 + 0.25, 0.55, d, x1 - 0.25, 2.2, d + 0.02);
  k.box('chrome', x0 + 0.3, 2.3, d + 0.02, x1 - 0.3, 2.37, d + 0.15);
  k.prof('plaster', [[0, 5.7], [1.9, 5.7], [1.9, 6.0], [1.0, H.ceil1 - 0.02], [0, H.ceil1 - 0.02]], x0 - 0.2, x1 + 0.2);
  k.box(wood('#b98d5f'), x0 - 0.25, 5.55, 0, x1 + 0.25, 5.75, 2.0);
  k.box('rsplash', x0, 3.05, 0, x1, 5.6, 0.04);
  k.solid(x0, 0, x1, d, 0, 3.05);
}
function builtInFridge(k, x0, x1) {
  const d = 2.1;
  k.box('steel', x0, 0, 0, x1, 6.9, d);
  const xm = (x0 + x1) / 2;
  k.box('black', xm - 0.01, 2.5, d, xm + 0.01, 6.85, d + 0.01); k.box('black', x0, 2.45, d, x1, 2.5, d + 0.01);
  for (const x of [xm - 0.15, xm + 0.15]) k.box('black', x - 0.03, 3.4, d + 0.04, x + 0.03, 5.8, d + 0.16);
  k.box('rcab', x0, 6.9, 0, x1, H.ceil1 - 0.02, 2.1); shaker(k, x0 + 0.02, x1 - 0.02, 6.92, H.ceil1 - 0.04, 2.1);
  k.solid(x0, 0, x1, d, 0, 7);
}
function tallPantry(k, x0, x1, top = H.ceil1 - 0.02) {
  k.box('rcab', x0, 0.35, 0, x1, top, 2.0); k.box('blackMatte', x0, 0, 0, x1, 0.35, 1.75);
  const xm = (x0 + x1) / 2;
  for (const [a, b] of [[x0 + 0.02, xm - 0.01], [xm + 0.01, x1 - 0.02]]) { shaker(k, a, b, 3.6, top - 0.03, 2.0); shaker(k, a, b, 0.4, 3.55, 2.0); }
  pull(k, xm - 0.15, 3.6, 2.0, true); pull(k, xm + 0.15, 3.6, 2.0, true);
  k.solid(x0, 0, x1, 2.0, 0, top);
}
function island(k, w = 9, d = 4.2, seat = 1.2) { // centered; working side faces +z, seating overhang on -z
  k.box('island', -w / 2 + 0.1, 0.35, -d / 2 + seat, w / 2 - 0.1, 2.92, d / 2);
  k.box('blackMatte', -w / 2 + 0.2, 0, -d / 2 + seat + 0.1, w / 2 - 0.2, 0.35, d / 2 - 0.25);
  const n = Math.round(w / 1.8), cw = (w - 0.2) / n;
  for (let i = 0; i < n; i++) {
    const a = -w / 2 + 0.1 + i * cw + 0.02, b = a + cw - 0.04;
    shaker(k, a, b, 2.3, 2.88, d / 2, 'island', 'island'); pull(k, (a + b) / 2, 2.6, d / 2);
    shaker(k, a, b, 0.4, 2.26, d / 2, 'island', 'island'); pull(k, (a + b) / 2, 2.0, d / 2);
  }
  k.box('rcounter', -w / 2, 2.92, -d / 2, w / 2, 3.1, d / 2 + 0.08);
  k.box('rcounter', -w / 2, 0, -d / 2, -w / 2 + 0.18, 2.92, d / 2 + 0.08);
  k.box('rcounter', w / 2 - 0.18, 0, -d / 2, w / 2, 2.92, d / 2 + 0.08);
  k.solid(-w / 2, -d / 2 + seat - 0.4, w / 2, d / 2, 0, 3.1);
}
function stool(k, color = '#c9b8a0') { // counter stool, 26" seat, faces +z
  for (const [x, z] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) k.cyl('black', x, z, 0.04, 0.05, 0, 1.95, 6);
  k.box('black', -0.5, 0.75, -0.5, 0.5, 0.8, 0.5);
  k.soft(fab(color), -0.7, 1.92, -0.65, 0.7, 2.15, 0.65, 0.1); // 26" seat top for a 36" counter
  k.soft(fab(color), -0.65, 2.1, -0.72, 0.65, 3.05, -0.55, 0.08);
  k.solid(-0.7, -0.72, 0.7, 0.65, 0, 2.15);
}
function pendant(k, ceilY, hang, key = 'black') {
  const y = ceilY - hang;
  k.cyl(key, 0, 0, 0.2, 0.2, ceilY - 0.06, ceilY, 10);
  k.cyl(key, 0, 0, 0.015, 0.015, y + 0.9, ceilY - 0.06, 4);
  k.cyl('shade', 0, 0, 0.12, 0.55, y + 0.4, y + 0.9, 14); k.cyl('shade', 0, 0, 0.55, 0.35, y, y + 0.4, 14);
}
function orb(k, ceilY, hang, r = 1.0) { // frosted globe pendant on a black stem
  const y = ceilY - hang;
  k.cyl('black', 0, 0, 0.25, 0.25, ceilY - 0.08, ceilY, 10); k.cyl('black', 0, 0, 0.03, 0.03, y + r, ceilY - 0.08, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI, r0 = Math.sin(a) * r, r1 = Math.sin(a + Math.PI / 6) * r; k.cyl('shade', 0, 0, r0, r1, y + r - Math.cos(a) * r, y + r - Math.cos(a + Math.PI / 6) * r, 16, 1, false); }
}
function linearPendant(k, ceilY, hang, len = 5) {
  const y = ceilY - hang;
  for (const x of [-len / 2 + 0.3, len / 2 - 0.3]) k.box('black', x - 0.01, y, -0.01, x + 0.01, ceilY, 0.01);
  k.box('black', -len / 2, y - 0.25, -0.25, len / 2, y, 0.25); k.box('shade', -len / 2 + 0.1, y - 0.27, -0.2, len / 2 - 0.1, y - 0.24, 0.2);
}

// ------------------------------------------------------------------ kitchen opened to the family room
function lockers(k, len, n) { // back at z = 0: open lockers over a bench, cubbies above
  const cw = len / n;
  k.box('rcab', 0, 0, 0, len, 7.2, 0.15);
  for (let i = 0; i <= n; i++) k.box('rcabDoor', i * cw - 0.04, 0, 0, i * cw + 0.04, 7.2, 1.6);
  k.box('rcabDoor', 0, 1.45, 0, len, 1.6, 1.6); k.soft('fab:#7c8a8f', 0.05, 1.6, 0.25, len - 0.05, 1.8, 1.55, 0.06);
  k.box('rcabDoor', 0, 5.6, 0, len, 5.7, 1.6); k.box('rcabDoor', 0, 7.1, 0, len, 7.25, 1.7);
  for (let i = 0; i < n; i++) { k.box('brass', i * cw + cw / 2 - 0.15, 4.6, 0.15, i * cw + cw / 2 + 0.15, 4.7, 0.4); k.box('fab:#6b5a48', i * cw + 0.2, 0.05, 0.25, i * cw + cw - 0.2, 1.0, 1.4); for (let j = 0; j < 2; j++) k.soft(fab(['#5d6b73', '#a9895f', '#7a4f44', '#3d4c5e'][(i + j) % 4]), i * cw + 0.25 + j * 0.6, 2.4, 0.2, i * cw + 0.75 + j * 0.6, 4.55, 0.5, 0.08); }
  k.solid(0, 0, len, 1.6, 0, 7.2);
}
function pergola(k, x0, x1, z0, z1, top = 8.6) {
  const W = wood('#8a5a34');
  for (const x of [x0, x1]) for (const z of [z0, z1]) { k.cbox(W, x, z, 0.5, 0.5, 0, top + 0.6); k.cbox('foundation', x, z, 0.9, 0.9, 0, 0.3); k.solid(x - 0.3, z - 0.3, x + 0.3, z + 0.3, 0, top); }
  for (const z of [z0, z1]) for (const dz of [-0.33, 0.33]) k.box(W, x0 - 1.2, top - 0.2, z + dz - 0.08, x1 + 1.2, top + 0.65, z + dz + 0.08);
  for (let x = x0 - 0.9; x <= x1 + 0.9; x += 1.4) k.box(W, x - 0.08, top + 0.65, z0 - 1.4, x + 0.08, top + 1.25, z1 + 1.4);
  for (let z = z0 - 1.0; z <= z1 + 1.0; z += 0.9) k.box(W, x0 - 1.3, top + 1.25, z - 0.06, x1 + 1.3, top + 1.4, z + 0.06);
  for (let x = x0; x <= x1; x += 1.3) for (const z of [z0 + (z1 - z0) / 4, z0 + (z1 - z0) / 2, z0 + (3 * (z1 - z0)) / 4]) k.cyl('bulb', x, z, 0.08, 0.08, top - 0.25, top - 0.1, 6);
}

// ------------------------------------------------------------------ garages with a rec room above
// Built in a local frame: u runs along the door wall (left to right seen from the drive), v from the back wall (0)
// to the door wall (D). Far side: two car bays. House side: one bay partitioned off as the gym / bike / toy room, with a
// U-shaped stair in its back corner (so nothing climbs over a car) and the door toward the house beside the stair foot.
// Upstairs: one big rec room, a full bath in the house-side front corner.
// Tags: gd:2 | gd:W | gd:3 = two single doors (the gym room gets a walk door and windows) | one double door + a single
// door to the gym room | three single doors. gr:G | gr:S = the house's steep gable roof with a cross gable (3'7" knee
// walls upstairs) | a shed roof rising to the south (6'7" at the back, about 12 ft at the door wall, tall south windows).
export const GAR = {
  A: { x0: 3.5, x1: 27.5, y0: 26.5, y1: 62.5, face: 'E', label: 'A · faces east, at the end of the drive', dims: "36' x 24'" },
  B: { x0: 4, x1: 44, y0: 3.5, y1: 29.5, face: 'S', label: 'B · faces south, along the north line', dims: "40' x 26'" },
  C: { x0: 3.5, x1: 39.5, y0: 3.5, y1: 27.5, face: 'S', label: 'C · faces south, compact, rear corner', dims: "36' x 24'" },
  D: { x0: 13, x1: 53, y0: 3.5, y1: 29.5, face: 'S', label: 'D · like B, 9 ft closer to the house', dims: "40' x 26'" },
  // E: counted as part of the house (Rs-5 / Rs-6 yards for a principal building): 25 ft off the rear line, 4 ft off the
  // north line, and joined straight onto the north mudroom block (no hallway between)
  E: { x0: 26, x1: 64, y0: 4, y1: 30, face: 'S', label: 'E · attached, inside the 25 ft rear setback', dims: "38' x 26'" },
  // F: the two-car version of E: 30 ft wide, so the house-side bay shrinks to a 9 ft entry / stair / bike strip
  F: { x0: 34, x1: 64, y0: 4, y1: 30, face: 'S', label: 'F · two-car, attached', dims: "30' x 26'" },
  // T: E flipped end for end: the two cars in the bays next to the house (the mudroom's door opens beside them), the gym
  // room and the stair at the far (west) end. The drive only has to reach the double door, so the lawn runs up to the gym.
  T: { x0: 26, x1: 64, y0: 4, y1: 30, face: 'S', mirror: true, flip: true, label: 'T · like E, flipped: cars next to the house', dims: "38' x 26'" },
  // G-L: detached, facing east (toward the street) in a back corner, sized to the city's limits for a detached garage:
  // 720 sq ft for all accessory buildings together, 20 ft to the ridge (Sec. 13-1-101(g), 13-1-240), 3 ft off lot lines, 10 ft off
  // the house, rear yard only. 9 ft lower story, 3 ft knee walls, a 7/12 roof on the 24 ft deep ones (8/12 on the 22 ft): 19.6-19.9 ft.
  // G, H, I = north-west corner (where the old garage stands); J, K, L = south-west corner, at the end of the drive.
  // compact = car bays across the whole width, a straight stair up the north wall instead of a stair room.
  // south = the walk door is in the south wall (the north wall is on the lot line).
  G: { x0: 3.5, x1: 27.5, y0: 3.5, y1: 27.5, face: 'E', label: 'G · two-car, north-west corner', dims: "24' x 24'", compact: true, south: true, uf: 9, kn: 3, pg: 7 / 12 },
  H: { x0: 3.5, x1: 27.5, y0: 3.5, y1: 33.5, face: 'E', label: 'H · two-and-a-half-car, north-west corner', dims: "30' x 24'", south: true, uf: 9, kn: 3, pg: 7 / 12 },
  I: { x0: 3.5, x1: 25.5, y0: 3.5, y1: 36.17, face: 'E', label: 'I · three-car, north-west corner', dims: "32'8\" x 22'", compact: true, south: true, uf: 9, kn: 3, pg: 8 / 12 },
  J: { x0: 3.5, x1: 27.5, y0: 38.5, y1: 62.5, face: 'E', label: 'J · two-car, south-west corner', dims: "24' x 24'", compact: true, uf: 9, kn: 3, pg: 7 / 12, pad: true },
  K: { x0: 3.5, x1: 27.5, y0: 32.5, y1: 62.5, face: 'E', label: 'K · two-and-a-half-car, south-west corner', dims: "30' x 24'", uf: 9, kn: 3, pg: 7 / 12, pad: true },
  // Q: K with one straight stair along the back (west) wall instead of the U: foot at the north end in the gym room, top
  // near the middle of the building under the rear gable (which is what gives it headroom there)
  Q: { x0: 3.5, x1: 27.5, y0: 32.5, y1: 62.5, face: 'E', label: 'Q · like K, one straight stair along the back wall', dims: "30' x 24'", bstair: true, pad: true, uf: 9, kn: 3, pg: 7 / 12 },
  L: { x0: 3.5, x1: 25.5, y0: 29.83, y1: 62.5, face: 'E', label: 'L · three-car, south-west corner', dims: "32'8\" x 22'", compact: true, uf: 9, kn: 3, pg: 8 / 12, pad: true },
  // M: K mirrored: the two cars on the north (higher) side, the stair / bike / toy strip on the low south side with its
  // floor two steps down, so less fill goes under the building
  M: { x0: 3.5, x1: 27.5, y0: 32.5, y1: 62.5, face: 'E', label: 'M · like K, cars on the north side, gym stepped down', dims: "30' x 24'", mirror: true, south: true, step: 1.4, pad: true, uf: 9, kn: 3, pg: 7 / 12 },
  // R: H mirrored, with Q's stair: the two cars on the north side, in line with where the old drive arrives; the gym room on
  // the south side toward the yard; one straight stair along the back (west) wall
  R: { x0: 3.5, x1: 27.5, y0: 3.5, y1: 33.5, face: 'E', label: 'R · like H, flipped: cars north, gym south', dims: "30' x 24'", mirror: true, bstair: true, uf: 9, kn: 3, pg: 7 / 12 },
  // N: long and narrow along the south line, the two cars nose to tail behind one door in the east end; the stair and a
  // gym galley run down the south side. 18 ft wide lets the ridge run the long way, so 5 ft knee walls fit under 20 ft.
  N: { x0: 3.5, x1: 43.5, y0: 44.5, y1: 62.5, face: 'S', label: 'N · tandem, along the south line', dims: "40' x 18'", tandem: true, pad: true, uf: 9, kn: 5, pg: 7 / 12 },
  // O: the two-car J plus an open, uncovered parking pad for a third car beside the apron (a pad is not a structure, so it
  // does not count toward the 720 sq ft)
  O: { x0: 3.5, x1: 27.5, y0: 38.5, y1: 62.5, face: 'E', label: 'O · two-car + an open pad for a third car', dims: "24' x 24'", compact: true, pad: true, spot: true, uf: 9, kn: 3, pg: 7 / 12 },
  // P: two cars wide but 30 ft deep: the gym runs across the back behind the cars, with the stair in its corner
  P: { x0: 3.5, x1: 33.5, y0: 38.5, y1: 62.5, face: 'E', label: 'P · two-car, gym across the back', dims: "24' x 30'", deep: true, pad: true, uf: 9, kn: 2.5, pg: 6 / 12 },
};
export const DRIVE_STATS = {}; // per north-west garage: sq ft of the old rear drive kept / new concrete poured (drv:old)
const NDOOR = 11.2; // the door toward the house on the north route: this far from the garage's back wall (y = 14.7)
const garageGeom = (id) => {
  const g = GAR[id], S = g.face === 'S';
  const Lw = S ? g.x1 - g.x0 : g.y1 - g.y0, D = S ? g.y1 - g.y0 : g.x1 - g.x0;
  const M = S ? (g.mirror ? (u, v) => [g.x1 - u, g.y0 + v] : (u, v) => [g.x0 + u, g.y0 + v]) : g.mirror ? (u, v) => [g.x0 + v, g.y0 + u] : (u, v) => [g.x0 + v, g.y1 - u];
  // detached garages sit at the ground's level along their door wall (the highest point there), so the apron runs
  // straight in; where the ground falls away behind, the foundation shows
  let dz = 0;
  if (g.pad && g.tandem) { dz = -99; for (let y = g.y0; y <= g.y0 + 10.5; y += 1.5) for (let d = 0; d <= 14; d += 3.5) dz = Math.max(dz, elev(g.x1 + d, y)); }
  else if (g.pad) { // a filled, level pad in front of the doors: as high as the highest ground under it, so it is all fill and no cut
    const uE = g.step ? (Lw >= 40 ? 22.5 : 21) : Lw; dz = -99;
    for (let t = 0; t <= 1.001; t += 0.1) for (let d = 0; d <= 14; d += 3.5) dz = Math.max(dz, elev(...M(uE * t, D + d)));
  } else if (g.x1 < 63) { dz = -99; for (let t = 0; t <= 1; t += 0.1) dz = Math.max(dz, elev(...M(Lw * t, D + 0.5))); }
  else if (S && !g.tandem) { for (let x = g.x0; x <= g.x1; x += 2) for (let y = g.y0; y <= g.y1; y += 2) dz = Math.max(dz, elev(x, y)); } // joined onto the house: the slab clears the highest ground under it (else the lawn shows through the floor)
  const GF = H.grade + 0.12 + dz, UF = GF + (g.uf || 9.8);
  return { g, S, Lw, D, M, rot: S ? 0 : 90, dz, mir: !!g.mirror, dU: S ? [g.mirror ? -1 : 1, 0] : g.mirror ? [0, 1] : [0, -1], dV: S ? [0, 1] : [1, 0], GF, UF, kn: g.kn || 3.6, pg: g.pg || 10 / 12, door: g.south ? M(0, D - 4.6) : M(Lw, D - 4.6), bridge: M(Lw, D / 2 - 0.2) };
};
function buildGarage(id) {
  const { g, Lw, D, M, rot, dU, dV, GF, UF, kn, pg, dz, mir } = garageGeom(id), tag = 'gar:' + id, sd = g.step || 0, rs_ = mir ? -1 : 1;
  const K = UF + kn, cg = 7, OV = 1.0, o = M(0, 0), fl = !!g.flip, jn = g.x1 >= 63 && g.face === 'S' && !g.tandem, OL = jn && fl ? 0.25 : OV, OR = jn && !fl ? 0.25 : OV; // fl: joined to the house at its u = 0 end
  const deep = !!g.deep, vG = 9.6; // deep: car bays across the whole width, the gym behind them (v < vG)
  const compact = !!g.compact, nc = compact && Lw > 30 ? 3 : 2;   // compact: all car bays, a straight stair on the house-side wall
  const cw = compact || deep ? Lw : Lw >= 40 ? 22.5 : 21, dw = Lw >= 40 ? 9.5 : 9;      // car zone width, overhead door width
  const stw = 0.72, sv0 = 2.4, sTopC = sv0 + 14 * stw, su0 = Lw - 3.7, su1 = Lw - 0.3; // the compact stair: 14 treads rising toward the door wall
  const bu = Lw - 8.4, vb = compact ? sTopC + 3.3 : D / 2 + 1.5, uc = bu / 2;   // bath: u > bu, v > vb; uc = middle of the rec room
  const bst = !!g.bstair, bF = Lw - 3.3, bT = bF - 14 * stw, bV = 3.7; // back-wall stair: rises south from bF to bT, v < bV
  const tandem = !!g.tandem, vL = 10.5, vS = 10.7, uF = bu - 0.6, uT = uF - 14 * stw; // tandem: car lane v < vL, straight stair along it rising west from uF to uT
  const narrow = compact || tandem || deep || Lw - cw < 12, joined = g.x1 >= 63 && g.face === 'S' && !g.tandem; // narrow: no room for a gym or a third door; joined: straight onto the mudroom
  const hN = 6.6, ps = 2.5 / 12, hS = hN + ps * D, Sh = (v) => UF + hN + ps * v; // shed roof: wall heights above the upper floor
  const tG = `${tag}&gr:G`, tS = `${tag}&gr:S`;
  const b1 = renoBat(tag, 'f1'), b2 = renoBat(tag, 'f2');
  const b2G = renoBat(tG, 'f2'), b2S = renoBat(tS, 'f2'), brG = renoBat(tG, 'roof'), brS = renoBat(tS, 'roof');
  const k1 = new Kit(b1, tag).at(o[0], o[1], 0, rot).mir(mir), krG = new Kit(brG, tG).at(o[0], o[1], 0, rot).mir(mir), krS = new Kit(brS, tS).at(o[0], o[1], 0, rot).mir(mir);
  const P4 = (u0, v0, u1, v1) => [M(u0, v0), M(u1, v0), M(u1, v1), M(u0, v1)];
  const rect = P4(0, 0, Lw, D);
  // on:xst (H, R): the stair moves out of the building into a 4 ft bump on the back wall, inside the jog in the rear lot
  // line (y < 21.5; 3 ft off the jog's south end). Two treads inside, a landing in the bump, ten treads south, a top landing.
  const xst = g.face === 'E' && g.y1 < 38 && !compact && !tandem;
  // (joined garages: with the two-story connector (mlink) the stair is in the connector, so this one is left out)
  const cst = joined && !compact && !g.bstair;
  const tIn = xst ? `${tag}&off:xst` : cst ? `${tag}&not:mlink` : tag, tOut = cst ? `${tag}&mlink` : `${tag}&on:xst`;
  const bS1 = xst || cst ? renoBat(tIn, 'f1') : b1, bS2 = xst || cst ? renoBat(tIn, 'f2') : b2, kS = xst || cst ? new Kit(bS1, tIn).at(o[0], o[1], 0, rot).mir(mir) : k1;
  const XB = { x0: -0.5, x1: g.x0, y0: g.y0, y1: 18.25, f0: g.y0 + 0.25, f1: g.y0 + 3.65, t0: g.y0 + 3.65 + 7.2, t1: 18.0 };
  const BR = [[XB.x0, XB.y0], [XB.x1, XB.y0], [XB.x1, XB.y1], [XB.x0, XB.y1]], uOf = (y) => (mir ? y - g.y0 : g.y1 - y);
  const neg = ([a, b]) => [-a, -b];
  const L1 = { ...LV.f1, floor: GF, extBottom: 0, extTop: UF - GF, intTop: UF - GF - 0.5, ceiling: UF - GF - 0.5, sill: 3.6, head: 6.9, grille: 'dh', _foot: [], _holes: [] };
  const L2 = { ...LV.f2, floor: UF, extBottom: 0, extTop: kn, intTop: 8, ceiling: 8, sill: 1.8, head: 5.9, grille: 'dh', _foot: [], _holes: [] };
  // (back-wall stair: the bath is a long galley on the house-side gable wall, over the stair's foot: uB = its inner wall, vB = its front end)
  const uB = Lw - 5.5, vB = 14;
  const recPoly = bst ? [M(0, 0), M(uB, 0), M(uB, vB), M(Lw, vB), M(Lw, D), M(0, D)] : [M(0, 0), M(Lw, 0), M(Lw, vb), M(bu, vb), M(bu, D), M(0, D)], bathPoly = bst ? P4(uB, 0, Lw, vB) : P4(bu, vb, Lw, D);
  const rooms1 = deep ? [
    roleRoom(L1, { name: 'Garage (new)', dims: `24' x ${Math.round(D - vG)}' · two cars`, floor: 'concrete', wall: 'paint:#e9e6df', bare: true, poly: P4(0, vG, Lw, D) }, 0, 'g' + id),
    roleRoom(L1, { name: 'Gym · stair', dims: `24' x 9'6" behind the cars`, floor: 'concrete', wall: 'paint:#e9e6df', bare: true, poly: P4(0, 0, Lw, vG) }, 1, 'g' + id),
  ] : tandem ? [
    roleRoom(L1, { name: 'Garage (new)', dims: `40' x 10'6" · two cars, nose to tail`, floor: 'concrete', wall: 'paint:#e9e6df', bare: true, poly: P4(0, 0, Lw, vL) }, 0, 'g' + id),
    roleRoom(L1, { name: 'Gym · stair · entry', dims: `40' x 7'6" · stair up to the rec room`, floor: 'concrete', wall: 'paint:#e9e6df', bare: true, poly: P4(0, vL, Lw, D) }, 1, 'g' + id),
  ] : [
    roleRoom(L1, { name: 'Garage (new)', dims: `${compact ? g.dims.split(' x ')[0] : cw + "'"} x ${D}' · ${compact ? (nc === 3 ? 'three cars, tight' : 'two cars') + ' · stair up the east wall' : 'two cars'}`, floor: 'concrete', wall: 'paint:#e9e6df', bare: true, poly: P4(0, 0, cw, D) }, 0, 'g' + id),
    ...(compact ? [] : [roleRoom(L1, { name: narrow ? (joined ? 'Entry · stair · bikes' : 'Gym · stair') : 'Gym · bikes · toys', dims: bst ? `9' x 20' · the stair runs along the back wall` : `${Lw - cw}' x ${D}' · stair up to the rec room`, floor: 'concrete', wall: 'paint:#e9e6df', bare: true, poly: P4(cw, 0, Lw, D) }, 1, 'g' + id)]),
  ];
  const rooms2 = [
    roleRoom(L2, { name: 'Rec Room (new)', dims: `${Math.round(bu)}' x ${D}' · sofa + TV · desk${(compact && Lw < 30) || tandem || bst ? '' : ' · Murphy bed'}`, floor: 'lvp:#b39468', wall: 'paint:#f1efe9', poly: recPoly }, 0, 'g' + id),
    roleRoom(L2, { name: 'Bath (new)', dims: bst ? `5' x 14' · along the ${mir ? 'south' : 'north'} wall, over the stair foot` : `8' x ${Math.round(D - vb)}' · tub + shower`, floor: 'tile:#e6e3dd', wall: 'paint:#e4e8e6', poly: bathPoly }, 1, 'g' + id),
  ];
  const sRoom = (L) => roleRoom(L, { name: 'Stair', floor: 'concrete', wall: 'paint:#f1efe9', bare: true, poly: BR }, 2, 'g' + id);
  const rooms1x = xst ? [...rooms1, sRoom(L1)] : rooms1, rooms2x = xst ? [...rooms2, sRoom(L2)] : rooms2;
  const into = (du, dv) => { const x = du * dU[0] + dv * dV[0], y = du * dU[1] + dv * dV[1]; return Math.abs(x) > Math.abs(y) ? (x > 0 ? '+x' : '-x') : (y > 0 ? '+y' : '-y'); };
  const W = (L, rooms, u0, v0, u1, v1, ops = [], opts = {}) => {
    if (Math.hypot(u1 - u0, v1 - v0) < 0.05) return;
    const [ax, ay] = M(u0, v0), [bx, by] = M(u1, v1), len = Math.hypot(u1 - u0, v1 - v0), horiz = Math.abs(bx - ax) >= Math.abs(by - ay);
    const cv = (t) => (horiz ? ax + ((bx - ax) * t) / len : ay + ((by - ay) * t) / len);
    const { kind = 'e', foot = [], ...rest } = opts;
    CTX.rooms = rooms; CTX.foot = [rect, ...foot];
    buildWall(L, [ax, ay, bx, by, kind, ops.map(([a, b, ty, oo]) => [cv(a), cv(b), ty, oo]), { rs: tag, ...rest }]);
    CTX.rooms = null; CTX.foot = null;
  };
  const win = { g: 'dh', red: true, apron: true }, walk = (i) => ({ hinge: 'lo', into: i, style: 'half', color: RED }), ohd = { sill: 0, head: 7.5 };
  // ---- ground floor: door wall in two parts (cars | gym room), each with its variants
  const m0 = (cw - 2 * dw - 1) / 2, gcn = (cw + Lw) / 2, dd = cw - 4.5;
  const mc = (Lw - nc * dw - (nc - 1)) / 2, carU = deep ? [Lw / 4 + 0.4, (3 * Lw) / 4 - 0.4] : compact ? Array.from({ length: nc }, (_, i) => ((Lw - 3.9) * (i + 0.5)) / nc) : fl ? [6.3, 14.7] : [m0 + dw / 2, m0 + dw * 1.5 + 1]; // (fl: a 3 ft aisle along the house wall, for the door from the mudroom)
  if (tandem) {
    const hi = { ...win, sill: 4.6 };
    W(L1, rooms1, 0, D, Lw, D, [[6, 8.6, 'w', hi], [14, 16.6, 'w', hi], [22, 24.6, 'w', hi]]);                       // south wall, on the lot line: high windows
    W(L1, rooms1, Lw, D, Lw, 0, [[2.7, 5.5, 'x', walk(into(-1, 0))], [D - 9.7, D - 0.7, 'g', ohd]]);                  // east end: the walk door and the one car door
    W(L1, rooms1, Lw, 0, 0, 0, [[5, 7.6, 'w', win], [15, 17.6, 'w', win], [25, 27.6, 'w', win], [33, 35.6, 'w', win]]); // north wall, toward the yard
    W(L1, rooms1, 0, 0, 0, D, [[12.2, 14.8, 'w', win]]);
    W(L1, rooms1, 0, vL, Lw - 9.5, vL, [[2.5, 5.5, 'o', { head: 7.0, cased: true }]], { kind: 'i' });
  } else {
  if (compact || deep) {
    W(L1, rooms1, 0, D, Lw, D, Array.from({ length: nc }, (_, i) => [mc + i * (dw + 1), mc + i * (dw + 1) + dw, 'g', ohd]), { rs: `${tag}&not:gd:W` });
    W(L1, rooms1, 0, D, Lw, D, nc === 2 ? [[Lw / 2 - 8.25, Lw / 2 + 8.25, 'g', ohd]] : [[1.6, 18.1, 'g', ohd], [Lw - 10.6, Lw - 1.6, 'g', ohd]], { rs: `${tag}&gd:W` });
  } else {
  W(L1, rooms1, 0, D, cw, D, [[m0, m0 + dw, 'g', ohd], [m0 + dw + 1, m0 + 2 * dw + 1, 'g', ohd]], { rs: `${tag}&not:gd:W` });
  W(L1, rooms1, 0, D, cw, D, [[cw / 2 - dd / 2, cw / 2 + dd / 2, 'g', ohd]], { rs: `${tag}&gd:W` });
  }
  if (compact || deep) { /* no entry strip */ } else if (narrow) W(L1, rooms1, cw, D, Lw, D, [[1.2, 4.0, 'x', { ...walk(into(0, -1)), ...(sd ? { drop: -sd } : {}) }], [5.2, 7.8, 'w', win]]);
  else {
    W(L1, rooms1, cw, D, Lw, D, [[2, 4.6, 'w', win], [gcn - cw - 1.4, gcn - cw + 1.4, 'x', walk(into(0, -1))], [Lw - cw - 4.6, Lw - cw - 2, 'w', win]], { rs: `${tag}&gd:2` });
    W(L1, rooms1, cw, D, Lw, D, [[gcn - cw - dw / 2, gcn - cw + dw / 2, 'g', ohd]], { rs: `${tag}&not:gd:2` });
  }
  W(L1, rooms1, Lw, 0, 0, 0, [...(narrow ? [] : [[Lw - (cw + (bu + 0.8 - cw) / 2) - 1.2, Lw - (cw + (bu + 0.8 - cw) / 2) + 1.2, 'w', { g: 'dh', red: true }]]), [Lw - cw / 2 - 1.2, Lw - cw / 2 + 1.2, 'w', { g: 'dh', red: true }]], { rs: tIn });
  if (cst) W(L1, rooms1, Lw, 0, 0, 0, [...(narrow ? [] : [[Lw - (cw + (bu + 0.8 - cw) / 2) - 1.2, Lw - (cw + (bu + 0.8 - cw) / 2) + 1.2, 'w', { g: 'dh', red: true }]]), [Lw - cw / 2 - 1.2, Lw - cw / 2 + 1.2, 'w', { g: 'dh', red: true }], [Lw - 5.2, Lw - 2.6, 'w', { g: 'dh', red: true }]], { rs: tOut });
  if (xst) { // the same wall with the bump behind it: open (full height) at the stair's foot, no window into the stairwell
    const ua = uOf(XB.f0), ub = uOf(XB.f1), hi = Math.max(ua, ub), lo = Math.min(ua, ub), wy = mir ? g.y0 + cw / 2 : g.y1 - cw / 2, wn = wy > XB.y1 + 1.5, wo = { g: 'dh', red: true };
    W(L1, rooms1x, Lw, 0, hi, 0, wn && cw / 2 > hi ? [[Lw - cw / 2 - 1.2, Lw - cw / 2 + 1.2, 'w', wo]] : [], { rs: tOut, foot: [BR] });
    W(L1, rooms1x, lo, 0, 0, 0, wn && cw / 2 < lo ? [[lo - cw / 2 - 1.2, lo - cw / 2 + 1.2, 'w', wo]] : [], { rs: tOut, foot: [BR] });
  }
  if (fl) { W(L1, rooms1, 0, 0, 0, D, [[NDOOR - 1.4, NDOOR + 1.4, 'x', walk(into(1, 0))]], { rs: `${tag}&not:mlink` }); W(L1, rooms1, 0, 0, 0, D, [[NDOOR - 1.4, NDOOR + 1.4, 'x', walk(into(1, 0))]], { rs: `${tag}&mlink` }); }
  else W(L1, rooms1, 0, 0, 0, D, g.south ? [[D - 6.0, D - 3.2, 'x', walk(into(1, 0))]] : [[D - 6.8, D - 4.2, 'w', win]]);
  // house-side wall: the walk door by the drive (middle route), or by the stair foot on the north route / hallway
  if (deep) { W(L1, rooms1, Lw, D, Lw, 0, [[3.2, 6.0, 'x', walk(into(-1, 0))]]); W(L1, rooms1, 0, vG, Lw, vG, [[Lw - 11.6, Lw - 8.6, 'o', { head: 7.0, cased: true }], [Lw - 7.3, Lw - 4.1, 'o', { head: 7.0 }]], { kind: 'i' }); } // the wall between cars and gym: one opening to the gym, one onto the stair foot
  else if (compact) W(L1, rooms1, Lw, D, Lw, 0, g.south ? [] : [[3.2, 6.0, 'x', walk(into(-1, 0))]]); // the stair runs along the rest of this wall
  else if (g.south) { W(L1, rooms1, Lw, D, Lw, 0, [[D - NDOOR - 1.2, D - NDOOR + 1.4, 'w', win]]); W(L1, rooms1, cw, 0, cw, D, [[NDOOR - 1.4, NDOOR + 1.6, 'o', { head: 7.0, cased: true }]], { kind: 'i' }); }
  else {
  if (fl) W(L1, rooms1, Lw, D, Lw, 0, [[3.3, 5.9, 'w', win], [D - NDOOR - 1.2, D - NDOOR + 1.4, 'w', win]]); // the far gable: windows only
  else {
  W(L1, rooms1, Lw, D, Lw, 0, [[3.2, 6.0, 'x', walk(into(-1, 0))], [D - NDOOR - 1.2, D - NDOOR + 1.4, 'w', win]], { rs: `${tag}&not:ndoor` });
  W(L1, rooms1, Lw, D, Lw, 0, [[3.3, 5.9, 'w', win], [D - NDOOR - 1.4, D - NDOOR + 1.4, 'x', walk(into(-1, 0))]], { rs: cst ? `${tag}&ndoor&not:mlink` : `${tag}&ndoor` });
  if (cst) W(L1, rooms1, Lw, D, Lw, 0, [[3.3, 5.9, 'w', win], [D - NDOOR - 1.4, D - NDOOR + 1.4, 'x', walk(into(-1, 0))]], { rs: `${tag}&mlink` });
  }
  // partition between the cars and the gym room (with the back-wall stair it starts in front of the stair)
  if (bst) { W(L1, rooms1, cw, bV + 0.2, cw, D, [[NDOOR - 1.4 - bV - 0.2, NDOOR + 1.6 - bV - 0.2, 'o', { head: 7.0, cased: true }]], { kind: 'i' }); k1.box('white', cw - 0.17, GF, 0.26, cw + 0.17, GF + 4.3, bV + 0.2); }
  else W(L1, rooms1, cw, 0, cw, D, [[NDOOR - 1.4, NDOOR + 1.6, 'o', { head: 7.0, cased: true }]], { kind: 'i' });
  }
  }
  if (sd) { // split level: the strip's slab is two steps below the cars', a concrete curb under its walls
    b1.prism({ top: 'floor:concrete', side: 'foundation' }, P4(0, 0, cw, D), GF - 5.5, GF); addFloorPoly(P4(0, 0, cw, D), [], GF, tag);
    b1.prism({ top: 'floor:concrete', side: 'foundation' }, P4(cw, 0, Lw, D), GF - 5.5, GF - sd); addFloorPoly(P4(cw, 0, Lw, D), [], GF - sd, tag);
    const CB = 'foundation';
    k1.box(CB, cw, GF - sd, -0.25, Lw + 0.25, GF, 0.25); k1.box(CB, Lw - 0.25, GF - sd, 0, Lw + 0.25, GF, D); k1.box(CB, cw, GF - sd, D - 0.25, cw + 1.2, GF, D + 0.25); k1.box(CB, cw + 4.0, GF - sd, D - 0.25, Lw + 0.25, GF, D + 0.25);
    k1.box(CB, cw - 0.17, GF - sd, 0, cw + 0.17, GF, D);
    // a step at the opening from the cars, and one at the stair foot
    k1.box(CB, cw + 0.17, GF - sd, NDOOR - 1.4, cw + 1.2, GF - sd / 2, NDOOR + 1.6); addFloorRect(...((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])])(M(cw + 0.17, NDOOR - 1.4), M(cw + 1.2, NDOOR + 1.6)), GF - sd / 2, tag);
    for (const [v0, top] of [[8.6, GF], [9.4, GF - sd / 2]]) { k1.box(wood('#8a6a48'), Lw - 7.4, top - 0.14, v0, Lw - 4.0, top, v0 + 0.88); k1.box('white', Lw - 7.4, GF - sd, v0 + 0.74, Lw - 4.0, top - 0.14, v0 + 0.8); addFloorRect(...((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])])(M(Lw - 7.4, v0), M(Lw - 4.0, v0 + 0.8)), top, tag); }
  } else {
  b1.prism({ top: 'floor:concrete', side: 'foundation' }, rect, GF - 5.5, GF);
  addFloorPoly(rect, [], GF, tag);
  }
  // ---- stair: a U in the gym room's back corner. Up 6 toward the back wall, a landing, 8 more back toward the middle.
  const r = (UF - GF) / 15, tw = 0.8, sA = Lw - 7.4, sB = Lw - 4.0, sC = Lw - 3.7, sD = Lw - 0.3, lv0 = 0.3, lv1 = 3.8, sTop = lv1 + 7 * tw, yL = GF + 7 * r;
  const aabb = (u0, v0, u1, v1) => { const a = M(u0, v0), b = M(u1, v1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])]; };
  const TR = wood('#8a6a48'), RL = { rail: wood('#5c3b26'), bal: 'trim' };
  let hole;
  if (tandem) {
    for (let i = 1; i <= 14; i++) {
      const u1 = uF - (i - 1) * stw, u0 = u1 - stw, top = GF + i * r;
      k1.box(TR, u0 - 0.08, top - 0.14, vS, u1, top, vS + 3.4); k1.box('white', u1 - 0.06, top - r, vS, u1, top - 0.14, vS + 3.4);
      addFloorRect(...aabb(u0, vS, u1, vS + 3.4), top, tag);
    }
    railing(b1, M(uF, vS + 3.45), M(uT, vS + 3.45), GF + r, UF, RL, tag, 'square', false);
    hole = [M(uT, vS - 0.1), M(uF - 4 * stw, vS - 0.1), M(uF - 4 * stw, vS + 3.5), M(uT, vS + 3.5)];
  } else if (bst) {
    for (let i = 1; i <= 14; i++) {
      const u1 = bF - (i - 1) * stw, u0 = u1 - stw, top = GF + i * r;
      kS.box(TR, u0 - 0.08, top - 0.14, 0.3, u1, top, bV); kS.box('white', u1 - 0.06, top - r, 0.3, u1, top - 0.14, bV);
      addFloorRect(...aabb(u0, 0.3, u1, bV), top, tIn);
    }
    railing(bS1, M(bF, bV + 0.05), M(bT, bV + 0.05), GF + r, UF, RL, tIn, 'square', false);
    hole = [M(bT, 0.26), M(bF - 4 * stw, 0.26), M(bF - 4 * stw, bV + 0.1), M(bT, bV + 0.1)];
  } else if (compact) {
    // straight stair on the house-side wall: foot near the back wall, top just past the ridge line (full headroom)
    for (let i = 1; i <= 14; i++) {
      const v0 = sv0 + (i - 1) * stw, v1 = v0 + stw, top = GF + i * r;
      k1.box(TR, su0, top - 0.14, v0 - 0.08, su1, top, v1); k1.box('white', su0, top - r, v0, su1, top - 0.14, v0 + 0.06);
      addFloorRect(...aabb(su0, v0, su1, v1), top, tag);
    }
    railing(b1, M(su0 - 0.05, sv0), M(su0 - 0.05, sTopC), GF + r, UF, RL, tag, 'square', false);
    const hv = sv0 + 4 * stw;
    hole = [M(su0 - 0.1, hv), M(Lw - 0.26, hv), M(Lw - 0.26, sTopC), M(su0 - 0.1, sTopC)];
  } else {
  for (let i = 1; i <= 6; i++) {
    const v1 = lv1 + (7 - i) * tw, v0 = v1 - tw, top = GF + i * r;
    kS.box(TR, sA, top - 0.14, v0, sB, top, v1 + 0.08); kS.box('white', sA, top - r, v1 - 0.06, sB, top - 0.14, v1);
    addFloorRect(...aabb(sA, v0, sB, v1), top, tIn);
  }
  kS.box(TR, sA, yL - 0.2, lv0, sD, yL, lv1); kS.box('white', sA, GF, lv1 - 0.08, sD, yL - 0.2, lv1); kS.box('white', sA - 0.08, GF, lv0, sA, yL - 0.2, lv1);
  addFloorRect(...aabb(sA, lv0, sD, lv1), yL, tIn);
  for (let j = 1; j <= 7; j++) {
    const v0 = lv1 + (j - 1) * tw, v1 = v0 + tw, top = yL + j * r;
    kS.box(TR, sC, top - 0.14, v0 - 0.08, sD, top, v1); kS.box('white', sC, top - r, v0, sD, top - 0.14, v0 + 0.06);
    addFloorRect(...aabb(sC, v0, sD, v1), top, tIn);
  }
  // a low wall between the two flights, a closet face under the upper one, rails
  kS.box('white', sB, GF, lv1, sC, yL + 3.0, sTop); kS.box('white', sC, GF, sTop - 0.12, sD, UF - 0.5, sTop);
  { const a = M(sB + 0.15, lv1), b = M(sB + 0.15, sTop); addSolid(V(Math.min(a[0], b[0]) - 0.15, 0, Math.min(a[1], b[1]) - 0.15), V(Math.abs(b[0] - a[0]) + 0.3, 0, 0), V(0, 0, Math.abs(b[1] - a[1]) + 0.3), GF, yL + 3, tIn); }
  railing(bS1, M(sA - 0.05, lv1 + 6 * tw), M(sA - 0.05, lv1), GF, yL, RL, tIn, 'square', false);
  railing(bS1, M(sC - 0.1, lv1), M(sC - 0.1, sTop), yL, UF, RL, tIn, 'square', false);
  hole = [M(Lw - 7.6, 0.26), M(Lw - 0.26, 0.26), M(Lw - 0.26, sTop), M(Lw - 7.6, sTop)];
  }
  // ---- upper floor: slab, finishes, guard around the stair
  bS2.prism({ top: 'subfloor', bottom: 'ceiling', side: 'white' }, rect, UF - 0.5, UF, [hole]);
  if (xst || cst) { const bo = renoBat(tOut, 'f2'); bo.prism({ top: 'subfloor', bottom: 'ceiling', side: 'white' }, rect, UF - 0.5, UF); bo.poly(rooms2[0].floorKey, recPoly, UF + 0.012); addFloorPoly(rect, [], UF, tOut); }
  bS2.poly(rooms2[0].floorKey, recPoly, UF + 0.012, [hole]); renoBat(`${tag}&ub:1`, 'f2').poly(rooms2[1].floorKey, bathPoly, UF + 0.012); renoBat(`${tag}&ub:0`, 'f2').poly(rooms2[0].floorKey, bathPoly, UF + 0.012); // ub:0 = no bath: one open loft
  addFloorPoly(rect, [hole], UF, tIn);
  if (tandem) {
    railing(b2, M(uT, vS - 0.1), M(uF - 4 * stw, vS - 0.1), UF, UF, RL, tag, 'square');
    railing(b2, M(uF - 4 * stw, vS - 0.1), M(uF - 4 * stw, vS + 3.5), UF, UF, RL, tag, 'square', false);
    railing(b2, M(uT, vS + 3.5), M(uF - 4 * stw, vS + 3.5), UF, UF, RL, tag, 'square');
  } else if (bst) {
    railing(bS2, M(bT, bV + 0.1), M(bF - 4 * stw, bV + 0.1), UF, UF, RL, tIn, 'square');
    railing(bS2, M(bF - 4 * stw, 0.4), M(bF - 4 * stw, bV + 0.1), UF, UF, RL, tIn, 'square', false);
  } else if (compact) {
    railing(b2, M(su0 - 0.1, sv0 + 4 * stw), M(su0 - 0.1, sTopC), UF, UF, RL, tag, 'square');
    railing(b2, M(su0 - 0.1, sv0 + 4 * stw), M(Lw - 0.3, sv0 + 4 * stw), UF, UF, RL, tag, 'square', false);
  } else {
  railing(bS2, M(Lw - 7.6, 0.4), M(Lw - 7.6, sTop), UF, UF, RL, tIn, 'square');
  railing(bS2, M(Lw - 7.6, sTop), M(sC - 0.1, sTop), UF, UF, RL, tIn, 'square', false);
  }
  const dentil = [[M(0, D), M(Lw, D), dV], [M(Lw, 0), M(0, 0), neg(dV)], [M(0, 0), M(0, D), neg(dU)], [M(Lw, D), M(Lw, 0), dU]];
  for (const [a, b, out] of dentil) dentilBand(b2, a, b, UF - 0.4, out, { h: 0.55 });
  for (const [u, v] of [[0, 0], [Lw, 0], [Lw, D], [0, D]]) { const [x, z] = M(u, v); b1.aabox('extTrim', x - 0.3, GF, z - 0.3, x + 0.3, UF, z + 0.3); }
  if (joined) { // the landing and steps inside the patio doorway, and its door standing open against the gable
    const t = `${tag}&rdk&not:mlink`, bb = renoBat(t, 'f2'), top = H.f2 - 0.08, n = 3, r = (top - UF) / n, bx = (u0, v0, u1, v1, y0, y1, key = wood('#7a4f2e')) => { const [xa, za] = M(u0, v0), [xb, zb] = M(u1, v1); bb.aabox(key, Math.min(xa, xb), y0, Math.min(za, zb), Math.max(xa, xb), y1, Math.max(za, zb)); if (key !== 'col:' + RED) addFloorRect(Math.min(xa, xb), Math.min(za, zb), Math.max(xa, xb), Math.max(za, zb), y1, t); };
    const U = fl ? (u) => Lw - u : (u) => u; // (fl: the patio is at the u = 0 end)
    bx(U(Lw - 3.0), D / 2 - 1.7, U(Lw - 0.2), D / 2 + 1.7, UF, top);
    for (let i = 1; i < n; i++) bx(U(Lw - 3.0 - i * 0.95), D / 2 - 1.7, U(Lw - 3.0 - (i - 1) * 0.95), D / 2 + 1.7, UF, top - i * r);
    { const [xa, za] = M(U(Lw + 0.2), D / 2 + 1.45), [xb, zb] = M(U(Lw + 0.32), D / 2 + 4.2); bb.aabox('col:' + RED, Math.min(xa, xb), top, Math.min(za, zb), Math.max(xa, xb), top + 6.6, Math.max(za, zb)); } // (inside the connector's hall the door is left off)
  }
  const bathDoor = [[2.9, 5.5, 'd', { hinge: 'lo', into: into(0, 1), style: 'panel2' }]];
  const eastMid = (t, slope) => { // the gable-end window by the stair head, or the door to the footbridge
    if (fl) { W(L2, rooms2, Lw, D / 2 + 2, Lw, D / 2 - 2, [[1.0, 3.4, 'w', win]], { ...slope, rs: t }); return; }
    W(L2, rooms2, Lw, D / 2 + 2, Lw, D / 2 - 2, [[1.0, 3.4, 'w', win]], { ...slope, rs: `${t}&not:brg&not:rdk` });
    W(L2, rooms2, Lw, D / 2 + 2, Lw, D / 2 - 2, [[0.9, 3.5, 'x', walk(into(-1, 0))]], { ...slope, rs: `${t}&brg` });
    // (on:rdeck, joined garages: a doorway onto the mudroom's roof patio, raised to the patio's level, with steps inside)
    W(L2, rooms2, Lw, D / 2 + 2, Lw, D / 2 - 2, [[0.6, 3.4, 'v', { sill: H.f2 - 0.08 - UF, head: H.f2 - 0.08 - UF + 6.7 }]], { ...slope, rs: `${t}&rdk&not:mlink` });
    W(L2, rooms2, Lw, D / 2 + 2, Lw, D / 2 - 2, [[0.6, 3.4, 'o', { head: 6.8, cased: true }]], { ...slope, rs: `${t}&rdk&mlink` }); // (two-story connector: the hall is at this floor's level)
  };
  const sideWin = fl ? [] : [[6.6, 9.2, 'w', win]]; // (fl: the TV goes on that stretch of wall)
  const pdoor = [0.6, 3.4, 'v', { sill: H.f2 - 0.08 - UF, head: H.f2 - 0.08 - UF + 6.7 }]; // fl: the doorway onto the mudroom's roof patio, in the u = 0 gable
  // ---- gable versions: gr:G = the house's steep gable with a small cross gable over the rec room's desk;
  // gr:H = the same roof with a tall center gable that comes up to the main ridge, like the house's street gable
  for (const [tG, uc, cg] of [[`${tag}&gr:G`, bu / 2, 7], [`${tag}&gr:H`, Lw / 2, Math.min(D / 2, Lw / 2)]]) { // (a center gable never wider than the building)
    const b2G = renoBat(tG, 'f2'), brG = renoBat(tG, 'roof'), krG = new Kit(brG, tG).at(o[0], o[1], 0, rot).mir(mir), big = cg > 8, full = cg >= D / 2 - 0.01, dbl = big && full && (g.face === 'E' || tandem); // dbl: the same gable on the back, for a view out the rear
    const rs = tG, hm = kn + pg * (D / 2 - 2), vf = Math.max(vb + 0.02, D - (8 - kn) / pg);
    if (dbl) {
      // (with the stair bump behind its north half, that half loses its windows and gets the opening onto the top landing)
      const segs = [[Lw, uc + cg, [], {}], [uc + cg, uc, [[cg - 5.75, cg - 3.15, 'w', win], [cg - 2.8, cg - 0.2, 'w', win]], { slope: [K, K + pg * cg] }], [uc, uc - cg, [[0.2, 2.8, 'w', win], [3.15, 5.75, 'w', win]], { slope: [K + pg * cg, K] }], [uc - cg, 0, [], {}]];
      segs.forEach(([ua, ub, ops, o2], i) => {
        const bump = xst && (mir ? i >= 2 : i <= 1);
        W(L2, rooms2, ua, 0, ub, 0, ops, { ...o2, rs: bump ? rs + '&off:xst' : rs });
        if (!bump) return;
        const a0 = Math.abs(ua - uOf(XB.t0 + 0.35)), a1 = Math.abs(ua - uOf(XB.t1 - 0.3));
        W(L2, rooms2x, ua, 0, ub, 0, i === 1 || i === 2 ? [[Math.min(a0, a1), Math.max(a0, a1), 'o', { head: 7.0, cased: true }]] : [], { ...o2, rs: rs + '&on:xst', foot: [BR] });
      });
    } else W(L2, rooms2, Lw, 0, 0, 0, [], { rs });
    W(L2, rooms2, 0, D, uc - cg, D, [], { rs });
    W(L2, rooms2, uc - cg, D, uc, D, big ? [[cg - 5.75, cg - 3.15, 'w', win], [cg - 2.8, cg - 0.2, 'w', win]] : [[cg - 3.1, cg - 0.6, 'w', win]], { slope: [K, K + pg * cg], rs });
    W(L2, rooms2, uc, D, uc + cg, D, big ? [[0.2, 2.8, 'w', win], [3.15, 5.75, 'w', win]] : [[0.6, 3.1, 'w', win]], { slope: [K + pg * cg, K], rs });
    W(L2, rooms2, uc + cg, D, Lw, D, [], { rs });
    W(L2, rooms2, 0, 0, 0, D / 2 - 2, sideWin, { slope: [K, UF + hm], rs });
    if (fl) { W(L2, rooms2, 0, D / 2 - 2, 0, D / 2 + 2, [], { top: hm, rs: rs + '&not:rdk' }); W(L2, rooms2, 0, D / 2 - 2, 0, D / 2 + 2, [pdoor], { top: hm, rs: rs + '&rdk&not:mlink' }); W(L2, rooms2, 0, D / 2 - 2, 0, D / 2 + 2, [[0.6, 3.4, 'o', { head: 6.8, cased: true }]], { top: hm, rs: rs + '&rdk&mlink' }); }
    else W(L2, rooms2, 0, D / 2 - 2, 0, D / 2 + 2, [], { top: hm, rs });
    W(L2, rooms2, 0, D / 2 + 2, 0, D, [[1.8, 4.4, 'w', win]], { slope: [UF + hm, K], rs });
    W(L2, rooms2, Lw, D, Lw, D / 2 + 2, [], { slope: [K, UF + hm], rs });
    eastMid(tG, { top: hm });
    W(L2, rooms2, Lw, D / 2 - 2, Lw, 0, [], { slope: [UF + hm, K], rs });
    if (bst) { // galley bath: its long wall follows the ceiling up from the back eave; the door is where the ceiling is flat
      const rb = rs + '&ub:1', hg = kn + pg * Math.max(0, cg - Math.abs(uB - uc)), v0 = Math.max(0.3, (hg - kn) / pg), v8 = (8 - kn) / pg;
      W(L2, rooms2, uB, 0, uB, v0, [], { kind: 'i', top: hg, rs: rb });
      W(L2, rooms2, uB, v0, uB, v8, [], { kind: 'i', slope: [UF + hg, UF + 8], rs: rb });
      W(L2, rooms2, uB, v8, uB, vB, [[1.0, 3.6, 'd', { hinge: 'lo', into: into(-1, 0), style: 'panel2' }]], { kind: 'i', top: 8, rs: rb });
      W(L2, rooms2, uB, vB, Lw, vB, [], { kind: 'i', top: 8, rs: rb });
    } else {
    W(L2, rooms2, bu, vb, Lw, vb, bathDoor, { kind: 'i', top: 8, rs: rs + '&ub:1' });
    W(L2, rooms2, bu, vb, bu, vf, [], { kind: 'i', top: 8, rs: rs + '&ub:1' });
    W(L2, rooms2, bu, vf, bu, D, [], { kind: 'i', slope: [UF + Math.min(8, kn + pg * (D - vf)), K], rs: rs + '&ub:1' });
    }
    // ceiling: flat at 8 ft, following the roof down to the knee walls, higher under the cross gable
    // (drawn an inch under the roof's own underside: on the same plane the two flicker in stripes)
    const gc = (u, v) => Math.min(8, Math.max(kn + pg * Math.min(v, D - v), Math.abs(u - uc) < cg && (dbl || v > D / 2) ? kn + pg * (cg - Math.abs(u - uc)) : 0) - 0.08);
    for (let v = 0; v < D - 1e-6; v += 0.5) {
      let run = null;
      const flush = () => { if (run) { brG.face('ceiling', [krG.P(run[0], UF + 8, v), krG.P(run[1], UF + 8, v), krG.P(run[1], UF + 8, v + 0.5), krG.P(run[0], UF + 8, v + 0.5)], V(0, -1, 0)); run = null; } };
      for (let u = 0; u < Lw - 1e-6; u += 0.5) {
        const h = [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]].map(([a, b]) => gc(a + (a === u ? 1e-3 : -1e-3), b + (b === v ? 1e-3 : -1e-3)));
        if (h.every((q) => q > 7.999)) { if (run) run[1] = u + 0.5; else run = [u, u + 0.5]; continue; }
        flush();
        brG.face('ceiling', [krG.P(u, UF + h[0], v), krG.P(u + 0.5, UF + h[1], v), krG.P(u + 0.5, UF + h[2], v + 0.5), krG.P(u, UF + h[3], v + 0.5)], V(0, -1, 0));
      }
      flush();
    }
    const E = K + ROOFT;
    // main roof: the south slope is cut away under the cross gable (along its two valleys) so no eave runs across its windows
    const plN = { o: M(0, 0), up: dV, h0: E, p: pg }, plS = { o: M(0, D), up: neg(dV), h0: E, p: pg };
    const tri = uc - cg <= 0.1;
    let nf;
    if (dbl) {
      nf = roofMass(brG, [...(tri ? [] : [M(-OL, -OV)]), M(uc - cg - OV, -OV), M(uc, D / 2), M(-OL, D / 2)], [plN], { skip: tri ? [0, 1] : [1, 2] });
      roofMass(brG, [...(tri ? [] : [M(uc + cg + OV, -OV)]), M(Lw + OR, -OV), M(Lw + OR, D / 2), M(uc, D / 2)], [plN], { skip: tri ? [1, 2] : [2, 3] });
    } else nf = roofMass(brG, [M(-OL, -OV), M(Lw + OR, -OV), M(Lw + OR, D / 2), M(-OL, D / 2)], [plN], { skip: [2] });
    const sf = roofMass(brG, full ? [M(-OL, D / 2), M(uc, D / 2), M(uc - cg - OV, D + OV), ...(uc - cg > 0.1 ? [M(-OL, D + OV)] : [])] : [M(-OL, D / 2), M(uc, D / 2), M(uc, D - cg), M(uc - cg - OV, D + OV), ...(uc - cg > 0.1 ? [M(-OL, D + OV)] : [])], [plS], { skip: full ? [0, 1] : [0, 1, 2] });
    roofMass(brG, full ? [M(uc, D / 2), M(Lw + OR, D / 2), ...(uc - cg > 0.1 ? [M(Lw + OR, D + OV)] : []), M(uc + cg + OV, D + OV)] : [M(uc, D / 2), M(Lw + OR, D / 2), ...(uc - cg > 0.1 ? [M(Lw + OR, D + OV)] : []), M(uc + cg + OV, D + OV), M(uc, D - cg)], [plS], { skip: full ? (uc - cg > 0.1 ? [0, 3] : [0, 2]) : uc - cg > 0.1 ? [0, 3, 4] : [0, 2, 3] });
    krG.box('shingle', -OL, E + pg * (D / 2) - 0.06, D / 2 - 0.3, Lw + OR, E + pg * (D / 2) + 0.08, D / 2 + 0.3);
    const vOf = (x, y) => (x - o[0]) * dV[0] + (y - o[1]) * dV[1], main = (x, y) => E + pg * Math.min(vOf(x, y), D - vOf(x, y)); void nf; void sf;
    // the cross gable's own roof: only the wedge between its two valleys, where it is the higher roof. (Drawn any wider,
    // its low edges run through the room under the main roof.)
    const crossPl = [{ o: M(uc - cg, 0), up: dU, h0: E, p: pg }, { o: M(uc + cg, 0), up: neg(dU), h0: E, p: pg }];
    roofMass(brG, [M(uc - cg - OV, D + OV), M(uc, D - cg), M(uc + cg + OV, D + OV)], crossPl, { skip: [0, 1] });
    if (dbl) roofMass(brG, [M(uc - cg - OV, -OV), M(uc + cg + OV, -OV), M(uc, cg)], crossPl, { skip: [1, 2] });
    for (const u of [0, Lw]) gableFill(brG, M(u, D / 2 - 2), M(u, D / 2 + 2), () => UF + hm, (x, y) => main(x, y) - ROOFT - 0.02, 'siding', 8, 'white');
    for (const [u, v] of [[0, 0], [Lw, 0], [Lw, D], [0, D]]) { const [x, z] = M(u, v); b2G.aabox('extTrim', x - 0.3, UF, z - 0.3, x + 0.3, K, z + 0.3); }
    if (uc - cg > 0.1) for (const [a, b] of [[M(0, D), M(uc - cg, D)], [M(uc + cg, D), M(Lw, D)]]) dentilBand(b2G, a, b, K - 0.5, dV, { dent: false, cap: false });
    if (!dbl) dentilBand(b2G, M(Lw, 0), M(0, 0), K - 0.5, neg(dV), { dent: false, cap: false });
    else { if (!tri) for (const [a, b] of [[M(Lw, 0), M(uc + cg, 0)], [M(uc - cg, 0), M(0, 0)]]) dentilBand(b2G, a, b, K - 0.5, neg(dV), { dent: false, cap: false }); gablePeak(brG, M(uc + cg, 0), M(uc - cg, 0), neg(dV), K, pg, UF + 7.4, big); }
    gablePeak(brG, M(0, 0), M(0, D), neg(dU), K, pg, UF + 7.4);
    gablePeak(brG, M(Lw, D), M(Lw, 0), dU, K, pg, UF + 7.4);
    gablePeak(brG, M(uc - cg, D), M(uc + cg, D), dV, K, pg, big ? UF + 7.4 : UF + 6.55, big);
    for (const [u, v] of [[uc - 7, D / 2], [uc + 7, D / 2], [uc, D / 2 + 5], [uc, D / 2 - 5], [Lw - 4.5, D / 2 + 0.6]]) recessed(new Kit(b2G, tG).at(...M(u, v), 0, 0), UF + 8);
    recessed(new Kit(b2G, tG).at(...(bst ? M(Lw - 3.4, 10.5) : M(bu + 4, vb + 3)), 0, 0), UF + 8);
  }
  // ---- on:xst: the stair bump on the back wall (goes with the tall-center-gable roof: its roof is the rear gable's north
  // slope carried 4 ft further out)
  if (xst) {
    const bo1 = renoBat(tOut, 'f1'), bo2 = renoBat(tOut, 'f2'), bor = renoBat(tOut, 'roof'), rX = (UF - GF) / 14, xi0 = XB.x0 + 0.25, xi1 = g.x0 - 0.25, xg = g.x0 + 0.25;
    const WB = (L, rooms, ax, ay, bx, by, ops = [], opts = {}) => { CTX.rooms = rooms; CTX.foot = [rect, BR]; buildWall(L, [ax, ay, bx, by, 'e', ops, { rs: tOut, ...opts }]); CTX.rooms = null; CTX.foot = null; };
    const hA = kn + pg * (XB.y0 - (g.y0 + 3)), hB = kn + pg * (XB.y1 - (g.y0 + 3)); // wall heights above the upper floor at the bump's two ends
    WB(L1, rooms1x, XB.x0, XB.y0, XB.x1, XB.y0); WB(L1, rooms1x, XB.x0, XB.y1, XB.x1, XB.y1);
    WB(L1, rooms1x, XB.x0, XB.y0, XB.x0, XB.y1, [[XB.f0 + 0.5, XB.f1 - 0.5, 'w', { g: 'dh', red: true, sill: 5.0, head: 8.0 }]]);
    WB(L2, rooms2x, XB.x0, XB.y0, XB.x1, XB.y0, [], { top: hA }); WB(L2, rooms2x, XB.x0, XB.y1, XB.x1, XB.y1, [], { top: hB });
    WB(L2, rooms2x, XB.x0, XB.y0, XB.x0, XB.y1, [[XB.t0 + 0.5, XB.t1 - 0.5, 'w', win]], { slope: [UF + hA, UF + hB] });
    roofMass(bor, [[XB.x0 - OV, XB.y0 - OV], [XB.x1, XB.y0 - OV], [XB.x1, XB.y1 + 0.25], [XB.x0 - OV, XB.y1 + 0.25]], [{ o: [g.x0, g.y0 + 3], up: [0, 1], h0: K + ROOFT, p: pg }], { skip: [1, 2], gutter: false });
    for (const y of [XB.y0, XB.y1]) { bo1.aabox('extTrim', XB.x0 - 0.3, GF, y - 0.3, XB.x0 + 0.3, UF, y + 0.3); bo2.aabox('extTrim', XB.x0 - 0.3, UF, y - 0.3, XB.x0 + 0.3, UF + (y === XB.y0 ? hA : hB), y + 0.3); }
    dentilBand(bo2, [XB.x0, XB.y0], [XB.x0, XB.y1], UF - 0.4, [-1, 0], { h: 0.55 });
    bo1.prism({ top: 'floor:concrete', side: 'foundation' }, BR, GF - 5.5, GF); addFloorPoly(BR, [], GF, tOut);
    bo1.aabox('white', g.x0 - 0.25, UF - 0.5, XB.f0, xg, UF, XB.f1);
    const TRx = wood('#8a6a48');
    for (let i = 1; i <= 2; i++) { // two treads inside the garage, rising west toward the back wall
      const xa = xg + (2 - i) * 0.72, top = GF + i * rX;
      bo1.aabox(TRx, xa - 0.06, top - 0.14, XB.f0, xa + 0.72, top, XB.f1); bo1.aabox('white', xa + 0.66, GF, XB.f0, xa + 0.72, top - 0.14, XB.f1); addFloorRect(xa, XB.f0, xa + 0.72, XB.f1, top, tOut);
    }
    bo1.aabox(TRx, xi0, GF + 3 * rX - 0.14, XB.f0, xg, GF + 3 * rX, XB.f1); bo1.aabox('white', xi0, GF, XB.f0, xg, GF + 3 * rX - 0.14, XB.f1); addFloorRect(xi0, XB.f0, xg, XB.f1, GF + 3 * rX, tOut);
    for (let j = 1; j <= 10; j++) { // then ten more, south along the wall
      const ya = XB.f1 + (j - 1) * 0.72, top = GF + (3 + j) * rX;
      bo1.aabox(TRx, xi0, top - 0.14, ya - 0.06, xi1, top, ya + 0.72); bo1.aabox('white', xi0, top - rX, ya, xi1, top - 0.14, ya + 0.06); addFloorRect(xi0, ya, xi1, ya + 0.72, top, tOut);
    }
    const land = [[xi0, XB.t0], [xg, XB.t0], [xg, XB.t1], [xi0, XB.t1]];
    bo2.prism({ top: 'subfloor', bottom: 'ceiling', side: 'white' }, land, UF - 0.5, UF); bo2.poly(rooms2[0].floorKey, land, UF + 0.012); addFloorPoly(land, [], UF, tOut);
    bo1.aabox('white', xi0, GF + 13 * rX, XB.t0, xi1, UF - 0.5, XB.t0 + 0.06);
  }
  // ---- shed-roof version: low at the back, high over the door wall, tall windows to the south
  {
    const rs = tS, tall = { g: 'dh', red: true, apron: true, sill: 2.4, head: 9.4 };
    W(L2, rooms2, Lw, 0, 0, 0, [], { top: hN, rs });
    W(L2, rooms2, 0, D, Lw, D, [...[0, 1, 2, 3, 4].map((i) => [(bu * (i + 0.5)) / 5 - 1.4, (bu * (i + 0.5)) / 5 + 1.4, 'w', tall]), [(bu + Lw) / 2 - 1.2, (bu + Lw) / 2 + 1.2, 'w', { g: 'dh', red: true, sill: 4.8, head: 8.2 }]], { top: hS, rs });
    if (fl) { W(L2, rooms2, 0, 0, 0, D, [[D / 2 + 3.8, D / 2 + 6.4, 'w', win]], { slope: [Sh(0), Sh(D)], rs: rs + '&not:rdk' }); W(L2, rooms2, 0, 0, 0, D, [[D / 2 - 1.4, D / 2 + 1.4, 'v', pdoor[3]], [D / 2 + 3.8, D / 2 + 6.4, 'w', win]], { slope: [Sh(0), Sh(D)], rs: rs + '&rdk&not:mlink' }); W(L2, rooms2, 0, 0, 0, D, [[D / 2 - 1.4, D / 2 + 1.4, 'o', { head: 6.8, cased: true }], [D / 2 + 3.8, D / 2 + 6.4, 'w', win]], { slope: [Sh(0), Sh(D)], rs: rs + '&rdk&mlink' }); }
    else W(L2, rooms2, 0, 0, 0, D, [...sideWin, [D / 2 + 3.8, D / 2 + 6.4, 'w', win]], { slope: [Sh(0), Sh(D)], rs });
    W(L2, rooms2, Lw, D, Lw, D / 2 + 2, [], { slope: [Sh(D), Sh(D / 2 + 2)], rs });
    eastMid(tS, { slope: [Sh(D / 2 + 2), Sh(D / 2 - 2)] });
    W(L2, rooms2, Lw, D / 2 - 2, Lw, 0, [], { slope: [Sh(D / 2 - 2), Sh(0)], rs });
    W(L2, rooms2, bu, vb, Lw, vb, bathDoor, { kind: 'i', top: hN + ps * vb, rs: rs + '&ub:1' });
    W(L2, rooms2, bu, vb, bu, D, [], { kind: 'i', slope: [Sh(vb), Sh(D)], rs: rs + '&ub:1' });
    brS.face('ceiling', [krS.P(0, Sh(0) - 0.03, 0), krS.P(Lw, Sh(0) - 0.03, 0), krS.P(Lw, Sh(D) - 0.03, D), krS.P(0, Sh(D) - 0.03, D)], V(0, -1, 0));
    roofMass(brS, [M(-OL, -OV), M(Lw + OR, -OV), M(Lw + OR, D + 2), M(-OL, D + 2)], [{ o: M(0, 0), up: dV, h0: Sh(0) + ROOFT, p: ps }]);
    for (const [u, v] of [[0, 0], [Lw, 0], [Lw, D], [0, D]]) { const [x, z] = M(u, v); b2S.aabox('extTrim', x - 0.3, UF, z - 0.3, x + 0.3, Sh(v), z + 0.3); }
    dentilBand(b2S, M(0, D), M(Lw, D), Sh(D) - 0.75, dV, { dent: false, cap: false, h: 0.7 });
    dentilBand(b2S, M(Lw, 0), M(0, 0), Sh(0) - 0.55, neg(dV), { dent: false, cap: false });
    for (const [u, v] of [[uc - 7, D / 2], [uc + 7, D / 2], [uc, D / 2 + 5], [uc, D / 2 - 5], [Lw - 4.5, D / 2 + 0.6], [bu + 4, vb + 3]]) recessed(new Kit(b2S, tS).at(...M(u, v), 0, 0), Sh(v) - 0.03);
  }
  // ---- gable-and-wing versions (gr:P | gr:F). One massing for both: a front gable over the two car bays
  // (12/12, ridge running front to back) and a lower wing over the gym room whose ridge runs the other way and dies
  // into it. 7'2" side walls, flat ceiling at 9'6". P = shingles; F = standing-seam metal + a timber truss
  // in the peak.
  if (!compact && !tandem && !deep) {
    const tX = `${tag}&grPFB`, tM = `${tX}&not:gr:P`, rs = tX, b2X = renoBat(tX, 'f2'), brX = renoBat(tX, 'roof'), krX = new Kit(brX, tX).at(o[0], o[1], 0, rot).mir(mir);
    const kx = 7.2, pa = 12 / 12, pw = 7 / 12, cap = 9.5, rc = cw / 2, KX = UF + kx, pkA = KX + pa * rc, uV = cw - (pw / pa) * (D / 2), vx = (pw / pa) * OV, FO = 1.6, TIM = wood('#b9814f');
    const hA = (u) => kx + pa * Math.min(u, cw - u), hB = (v) => kx + pw * Math.min(v, D - v), hR = (u, v) => (u <= rc ? hA(u) : Math.max(hA(u), hB(v)));
    const tallW = { g: 'dh', red: true, apron: true, sill: 2.2, head: 7.0 }, hm = kx + pw * (D / 2 - 2), vf = D - (cap - kx) / pw;
    W(L2, rooms2, 0, 0, 0, D, [...sideWin, [D / 2 + 3.8, D / 2 + 6.4, 'w', win]], { top: kx, rs });
    W(L2, rooms2, Lw, 0, cw, 0, [], { top: kx, rs });
    W(L2, rooms2, cw, 0, rc, 0, [], { slope: [KX, pkA], rs });
    W(L2, rooms2, rc, 0, 0, 0, [], { slope: [pkA, KX], rs });
    W(L2, rooms2, 0, D, rc, D, [[rc - 6.2, rc - 3.4, 'w', tallW], [rc - 3.0, rc - 0.2, 'w', tallW]], { slope: [KX, pkA], rs });
    W(L2, rooms2, rc, D, cw, D, [[0.2, 3.0, 'w', tallW], [3.4, 6.2, 'w', tallW]], { slope: [pkA, KX], rs });
    const cR = (cw + bu) / 2 - cw, cBt = (bu + Lw) / 2 - cw;
    W(L2, rooms2, cw, D, Lw, D, [...(cR > 1.8 ? [[cR - 1.3, cR + 1.3, 'w', win]] : []), [cBt - 1.3, cBt + 1.3, 'w', win]], { top: kx, rs });
    W(L2, rooms2, Lw, D, Lw, D / 2 + 2, [], { slope: [KX, UF + hm], rs });
    eastMid(tX, { top: hm });
    W(L2, rooms2, Lw, D / 2 - 2, Lw, 0, [], { slope: [UF + hm, KX], rs });
    W(L2, rooms2, bu, vb, Lw, vb, bathDoor, { kind: 'i', top: cap, rs: rs + '&ub:1' });
    W(L2, rooms2, bu, vb, bu, vf, [], { kind: 'i', top: cap, rs: rs + '&ub:1' });
    W(L2, rooms2, bu, vf, bu, D, [], { kind: 'i', slope: [UF + cap, KX], rs: rs + '&ub:1' });
    // ceiling: follows the roofs up from the side walls to a flat 9'6"
    const gc = (u, v) => Math.min(cap, hR(u, v));
    for (let v = 0; v < D - 1e-6; v += 0.5) {
      let run = null;
      const flush = () => { if (run) { brX.face('ceiling', [krX.P(run[0], UF + cap, v), krX.P(run[1], UF + cap, v), krX.P(run[1], UF + cap, v + 0.5), krX.P(run[0], UF + cap, v + 0.5)], V(0, -1, 0)); run = null; } };
      for (let u = 0; u < Lw - 1e-6; u += 0.5) {
        const h = [[u, v], [u + 0.5, v], [u + 0.5, v + 0.5], [u, v + 0.5]].map(([a2, b2]) => gc(a2 + (a2 === u ? 1e-3 : -1e-3), b2 + (b2 === v ? 1e-3 : -1e-3)));
        if (h.every((q) => q > cap - 0.001)) { if (run) run[1] = u + 0.5; else run = [u, u + 0.5]; continue; }
        flush();
        brX.face('ceiling', [krX.P(u, UF + h[0], v), krX.P(u + 0.5, UF + h[1], v), krX.P(u + 0.5, UF + h[2], v + 0.5), krX.P(u, UF + h[3], v + 0.5)], V(0, -1, 0));
      }
      flush();
    }
    // roofs, in convex pieces that meet along the two valleys
    const E = KX + ROOFT;
    const roofs = (bat, key) => {
      const plW = { o: M(0, 0), up: dU, h0: E, p: pa }, plE = { o: M(cw, 0), up: neg(dU), h0: E, p: pa }, plN = { o: M(0, 0), up: dV, h0: E, p: pw }, plS = { o: M(0, D), up: neg(dV), h0: E, p: pw };
      roofMass(bat, [M(-OL, -OV), M(rc, -OV), M(rc, D + FO), M(-OL, D + FO)], [plW], { key, skip: [1] });
      roofMass(bat, [M(rc, -OV), M(cw + vx, -OV), M(uV, D / 2), M(rc, D / 2)], [plE], { key, skip: [1, 2, 3] });
      roofMass(bat, [M(rc, D / 2), M(uV, D / 2), M(cw + vx, D + OV), M(cw + OV, D + FO), M(rc, D + FO)], [plE], { key, skip: [0, 1, 4] });
      const nf = roofMass(bat, [M(cw + vx, -OV), M(Lw + OR, -OV), M(Lw + OR, D / 2), M(uV, D / 2)], [plN], { key, skip: [2, 3] });
      const sf = roofMass(bat, [M(uV, D / 2), M(Lw + OR, D / 2), M(Lw + OR, D + OV), M(cw + vx, D + OV)], [plS], { key, skip: [0, 3] });
      return (x, y) => Math.min(nf(x, y), sf(x, y));
    };
    const wf = roofs(renoBat(`${tag}&gr:P`, 'roof'), 'shingle'); roofs(renoBat(tM, 'roof'), 'seam');
    gableFill(brX, M(Lw, D / 2 - 2), M(Lw, D / 2 + 2), () => UF + hm, (x, y) => wf(x, y) - ROOFT - 0.02, 'siding', 8, 'white');
    for (const [u, v] of [[0, 0], [Lw, 0], [Lw, D], [0, D], [cw, D]]) { const [x, z] = M(u, v); b2X.aabox('extTrim', x - 0.3, UF, z - 0.3, x + 0.3, KX, z + 0.3); }
    for (const [u, v] of [[uc - 7, D / 2], [uc + 7, D / 2], [uc, D / 2 + 5], [uc, D / 2 - 5], [Lw - 4.5, D / 2 + 0.6], [bu + 4, vb + 3]]) recessed(new Kit(b2X, tX).at(...M(u, v), 0, 0), UF + gc(u, v) - 0.03);
    // F, B: timber truss in the front gable's peak: tie beam, king post, two braces
    { const bT = renoBat(tM, 'roof'), tp = (u, y, off = 0.3) => { const [x, z] = M(u, D); return V(x + dV[0] * off, y, z + dV[1] * off); }, yT = pkA - 5.6, wT = 5.6 / pa - 0.9, dp = V(dV[0] * 0.45, 0, dV[1] * 0.45), al = (d) => V(dU[0] * d, 0, dU[1] * d);
      bT.box(TIM, tp(rc - wT, yT), al(2 * wT), V(0, 0.6, 0), dp);
      bT.box(TIM, tp(rc - 0.3, yT + 0.6), al(0.6), V(0, 4.3, 0), dp);
      for (const sgn of [-1, 1]) bT.box(TIM, tp(rc + sgn * 3.6, yT + 0.6), V(dU[0] * -sgn * 3.3, 3.0, dU[1] * -sgn * 3.3), V(0, 0.5, 0), dp); }
  }
  // lanterns on the door wall
  if (!narrow) { const [x, z] = M(cw + 0.9, D); exteriorLantern(new Kit(b1, tag).at(x + dV[0] * 0.27, z + dV[1] * 0.27, GF, rot), 6.6); }
  { const t = `${tag}&not:gd:W`, [x, z] = M(cw / 2, D); exteriorLantern(new Kit(renoBat(t, 'f1'), t).at(x + dV[0] * 0.27, z + dV[1] * 0.27, GF, rot), 6.6); }
  // ---- inside
  const F1b = renoBat(tag + '&furn', 'f1'), F2b = renoBat(tag + '&furn', 'f2'), ftag = tag + '&furn';
  const at1 = (u, v, r2 = 0) => { const [x, z] = M(u, v); return new Kit(F1b, ftag).at(x, z, GF, rot + rs_ * r2); };
  const at2 = (u, v, r2 = 0) => { const [x, z] = M(u, v); return new Kit(F2b, ftag).at(x, z, UF, rot + rs_ * r2); };
  // two cars on the far side, storage shelves on their back wall
  const upK = (lv, cond) => { const t = `${tag}&${cond}&furn`, bb = renoBat(t, lv); return (u, v, r2 = 0) => { const [x, z] = M(u, v); return new Kit(bb, t).at(x, z, lv === 'f1' ? GF : UF, rot + rs_ * r2); }; };
  const at1g = upK('f1', 'not:up:G&off:gymx'), at1w = upK('f1', 'up:G'), atR = upK('f2', 'up:R'), atG = upK('f2', 'up:G'), atS = upK('f2', 'up:S');
  if (tandem) for (const [u, c] of [[Lw - 10, '#5a6b5a'], [Lw - 28.5, '#2b2f36']]) item(at1(u, 5.2, -90), (k) => { car(k, c); k.solid(-3.05, -7.8, 3.05, 7.8, 0, 4.6); }, null, 'car');
  (tandem ? [] : carU).forEach((u, i) => item(at1(u, D - 9.6), (k) => { car(k, ['#5a6b5a', '#2b2f36', '#7c3f33'][i]); k.solid(-3.05, -7.8, 3.05, 7.8, 0, 4.6); }, null, 'car'));
  if (!tandem && !deep) item(at1(cw / 2 - (xst && mir ? 1.2 : 5), 0.45), (k) => shelving(k, 7, 1.6, 6.5)); // (R: clear of the two steps up to the stair bump)
  if (deep) { // the gym behind the cars
    item(at1g(8.2, 4.8), (k) => rubberFloor(k, 14, 8)); item(at1g(8.2, 0.45), (k) => powerRack(k)); item(at1g(8.2, 6.2), (k) => liftBench(k));
    item(at1g(0.5, 4.6, 90), (k) => dumbbellRack(k, 5)); item(at1g(13.6, 6.4, 180), (k) => pelotonBike(k));
    item(at1w(8.2, 0.45), (k) => { k.box(wood('#8a6a48'), -3, 2.85, 0, 3, 3.0, 2.1); for (const x of [-2.9, 2.7]) k.box('blackMatte', x, 0, 0.1, x + 0.2, 2.85, 2.0); k.solid(-3, 0, 3, 2.1, 0, 3); }, null, 'workbench'); item(at1w(0.5, 4.8, 90), (k) => shelving(k, 7, 1.6, 6.5), null, 'shelves');
    flushDome(new Kit(b1, tag).at(...M(8, 4.8), 0, 0), UF - 0.5);
  }
  // gym room: the rack and bench on rubber at the back beside the stair, the bike by the front windows; bikes hang on the
  // house-side wall, toy shelves and bins along the partition
  const gx = cw + (Lw - 7.6 - cw) / 2 + 0.6;
  if (!narrow) item(at1g(gx - 0.3, 4.9), (k) => rubberFloor(k, Lw - 7.6 - cw - 1.2, 9));
  if (!narrow) item(at1g(gx, 0.45), (k) => powerRack(k));
  if (!narrow) item(at1g(gx, 6.5), (k) => liftBench(k));
  if (!narrow) item(at1g(cw + 0.5, 4.2, 90), (k) => dumbbellRack(k, 5));
  if (!narrow) item(at1g(gcn + 1.5, D - 4.2, 180), (k) => pelotonBike(k));
  // with the gym upstairs (up:G) the ground room is a workshop + storage: a bench on the back wall, shelves
  if (!narrow) { item(at1w(gx, 0.45), (k) => { k.box(wood('#8a6a48'), -3, 2.85, 0, 3, 3.0, 2.1); for (const x of [-2.9, 2.7]) k.box('blackMatte', x, 0, 0.1, x + 0.2, 2.85, 2.0); k.box('col:#5b6770', -3, 3.9, 0, 3, 6.4, 0.06); k.solid(-3, 0, 3, 2.1, 0, 3); }, null, 'workbench'); item(at1w(cw + 0.5, 4.6, 90), (k) => shelving(k, 7, 1.6, 6.5), null, 'shelves'); }
  if (tandem) { // gym galley along the south side
    item(at1g(9.5, 14.4), (k) => rubberFloor(k, 17, 6)); item(at1g(0.5, 14.3, 90), (k) => powerRack(k)); item(at1g(6.8, 14.3, 90), (k) => liftBench(k));
    item(at1g(13, D - 0.5, 180), (k) => dumbbellRack(k, 5)); item(at1g(17.5, 15.6, 90), (k) => pelotonBike(k));
    item(at1w(1.0, 14.3, 90), (k) => { k.box(wood('#8a6a48'), -3, 2.85, 0, 3, 3.0, 2.1); for (const x of [-2.9, 2.7]) k.box('blackMatte', x, 0, 0.1, x + 0.2, 2.85, 2.0); k.solid(-3, 0, 3, 2.1, 0, 3); }, null, 'workbench');
    item(at1w(11, D - 0.5, 180), (k) => shelving(k, 7, 1.6, 6.5), null, 'shelves');
    for (const [u, v] of [[10, 5.2], [28, 5.2], [9, 14.3], [35, 14.3]]) flushDome(new Kit(b1, tag).at(...M(u, v), 0, 0), UF - 0.5);
  }
  if (narrow && !compact && !tandem && !deep && !joined) { // the 9 ft side room is the gym: rack against the stair's wall, bench, dumbbells on the partition
    if (bst) { // the whole side room in front of the stair: rack on the north wall, bench, dumbbells on the partition
      item(at1g(cw + 4.5, 11.5), (k) => rubberFloor(k, Lw - cw - 1.4, 12)); item(at1g(Lw - 0.45, 9.5, -90), (k) => powerRack(k)); item(at1g(Lw - 5.8, 9.5, -90), (k) => liftBench(k));
      item(at1g(cw + 0.5, 16.5, 90), (k) => dumbbellRack(k, 5)); item(at1g(cw + 2.2, 6.2, 180), (k) => pelotonBike(k));
      item(at1w(Lw - 0.45, 9.5, -90), (k) => { k.box(wood('#8a6a48'), -3, 2.85, 0, 3, 3.0, 2.1); for (const x of [-2.9, 2.7]) k.box('blackMatte', x, 0, 0.1, x + 0.2, 2.85, 2.0); k.solid(-3, 0, 3, 2.1, 0, 3); }, null, 'workbench');
    } else {
    const um = Lw - 2.5; // (beside the stair foot, which stays clear)
    item(at1g(um, sTop + 7.2), (k) => rubberFloor(k, 4.6, D - sTop - 1.2)); item(at1g(um, sTop + 0.2), (k) => powerRack(k)); item(at1g(um, sTop + 6.4), (k) => liftBench(k));
    item(at1g(cw + 0.5, sTop + 10.6, 90), (k) => dumbbellRack(k, 4));
    item(at1w(um, sTop + 0.2), (k) => { k.box(wood('#8a6a48'), -3, 2.85, 0, 3, 3.0, 2.1); for (const x of [-2.9, 2.7]) k.box('blackMatte', x, 0, 0.1, x + 0.2, 2.85, 2.0); k.solid(-3, 0, 3, 2.1, 0, 3); }, null, 'workbench');
    }
  }
  if (joined && fl) { /* the cubbies stay in the mudroom: the door opens beside a car */ }
  else if (joined) { const k = new Kit(b1, tag).at(...M(Lw - 0.28, NDOOR + 2.1), GF, rot - rs_ * 90); lockers(k, 6.8, 4); } // no hallway: the cubbies and bench go just inside the garage door
  else if (!tandem && (compact || deep || !narrow)) for (const dv of [0, 1.3, 2.6]) { const k = at1(Lw - 0.5, (deep ? 12.5 : NDOOR + 3.6) + dv, -90); k.box('col:#2f3d52', -0.08, 2.2, 0, 0.08, 5.6, 0.12); for (const y of [2.5, 5.0]) k.cyl('black', 0, 1.2, 1.1, 1.1, y - 0.06, y + 0.06, 16); k.box('col:' + ['#b33a2f', '#2f6f8b', '#d9a441'][Math.round(dv / 1.3)], -0.05, 3.4, 0.6, 0.05, 4.2, 1.8); }
  if (!narrow) item(at1(cw + 0.45, D - 6.8, 90), (k) => shelving(k, 7, 1.6, 6.5), null, 'toy shelves');
  if (!narrow) item(at1(cw + 4.2, D - 3.2, 20), (k) => { // a wagon, a ball bin, a ride-on
    k.box('col:#b33a2f', -1.5, 0.7, -0.75, 1.5, 1.5, 0.75); k.box('col:#8f2d25', -1.4, 0.9, -0.65, 1.4, 1.52, 0.65); for (const [x, z] of [[-1.1, -0.85], [1.1, -0.85], [-1.1, 0.85], [1.1, 0.85]]) discZ(k, 'black', x, 0.4, 0.4, z - 0.08, z + 0.08, 12); k.box('black', 1.5, 1.0, -0.04, 2.6, 1.08, 0.04);
    k.solid(-1.5, -0.85, 1.5, 0.85, 0, 1.5);
  }, null, 'wagon');
  if (!narrow) item(at1(cw + 1.4, D - 1.6, 0), (k) => { k.box('col:#9aa0a3', -1.1, 0, -0.9, 1.1, 2.2, 0.9); k.box('col:#22262a', -1.0, 0.1, -0.8, 1.0, 2.22, 0.8); for (const [x, z, c2] of [[-0.45, -0.3, '#d8642a'], [0.4, 0.25, '#f1efe9'], [0.35, -0.4, '#3b7f4a'], [-0.4, 0.4, '#d9a441']]) k.cyl('col:' + c2, x, z, 0.42, 0.3, 1.9, 2.6, 10); k.solid(-1.1, -0.9, 1.1, 0.9, 0, 2.3); }, null, 'ball bin');
  if (!tandem) for (const [u, v] of [...carU.map((u) => [u, D / 2]), ...(narrow ? [] : [[gx, 6]]), ...(compact || deep ? [] : [[gcn, D - 6]])]) flushDome(new Kit(b1, tag).at(...M(u, v), 0, 0), UF - 0.5);
  // rec room: the TV on the far gable wall, a 12 x 9 ft sectional facing it, a desk under the south windows, a Murphy
  // bed on the bath wall, a game table by the stair
  const vT = fl ? 6.6 : D / 2; // fl: the patio doorway is in the middle of that gable wall, so what backs onto it sits north of the door
  item(atR(0.3, vT, 90), (k) => wallTV(k, fl ? 65 : 77));
  item(atR(0.3, vT, 90), (k) => mediaConsole(k, fl ? 6.5 : 7.5));
  if (fl) { // a smaller L facing the TV, its return along the north knee wall; the way from the stair to the patio door stays clear
    item(atR(8.2, vT), (k) => rug(k, 9, 9, '#c9bfae', '#8e8576'));
    item(atR(14.6, 11.4, -90), (k) => sectional(k, 9.6, 8, { color: '#8a8f86', cushion: '#959a90', pillows: ['#6e2a2a', '#d8cfbd'] }), null, 'sectional');
    item(atR(8.4, vT + 0.4), (k) => ottoman(k, 3.6, 2.6, '#8a6a4c'), null, 'ottoman');
  } else {
  item(atR(8.6, D / 2 + 0.6), (k) => rug(k, 11, 13, '#c9bfae', '#8e8576'));
  item(atR(Math.min(15.6, bu - 2.4), D / 2 - (tandem ? 7.7 : 6), -90).mir(mir), (k) => sectional(k, 12, 9.2, { color: '#8a8f86', cushion: '#959a90', pillows: ['#6e2a2a', '#d8cfbd'] }), null, 'sectional');
  item(atR(9.2, D / 2 - 1.2), (k) => ottoman(k, 4.2, 3.0, '#8a6a4c'), null, 'ottoman');
  item(atR(7.2, D / 2 - 7.2, 20), (k) => armchair(k, { color: '#b9a98f' }));
  }
  item(atR(uc, D - 0.3, 180), (k) => officeDesk(k, 5.5), null, 'desk');
  item(atR(uc, D - 3.9), (k) => officeChair(k));
  // guests: a queen Murphy bed folded up into a cabinet on the bath wall (it drops 7 ft into the room)
  if (bst) { item(atR(Lw - 5, D - 5.5), (k) => { diningTable(k, 4, 4, { color: '#6b4a33' }); k.solid(-2, -2, 2, 2, 0, 2.5); }, null, 'game table'); for (const [du, dv2, r3] of [[-2.9, 0, 90], [2.9, 0, -90], [0, 2.9, 180], [0, -2.9, 0]]) item(atR(Lw - 5 + du, D - 5.5 + dv2, r3), (k) => patioChair(k)); } // the corner the old bath had
  if (!(compact && Lw < 30) && !tandem && !deep && !bst) item(atR(bu - 0.2, vb + 3.1, -90), (k) => {
    k.box('rcab', -2.75, 0, 0, 2.75, 7.0, 1.45); k.box('rcabDoor', -2.85, 7.0, 0, 2.85, 7.18, 1.55); k.box('blackMatte', -2.75, 0, 0, 2.75, 0.3, 1.3);
    for (const [x0, x1] of [[-2.7, -0.03], [0.03, 2.7]]) { shaker(k, x0, x1, 0.4, 6.9, 1.45); k.box('black', (x0 + x1) / 2 - 0.4, 5.6, 1.52, (x0 + x1) / 2 + 0.4, 5.66, 1.6); }
    k.solid(-2.75, 0, 2.75, 1.5, 0, 7);
  }, null, 'Murphy bed');
  if (!narrow) item(atR(bu - 5.6, 6.2), (k) => { diningTable(k, 4, 4, { color: '#6b4a33' }); k.solid(-2, -2, 2, 2, 0, 2.5); });
  if (!narrow) for (const [du, dv2, r3] of [[-2.9, 0, 90], [2.9, 0, -90], [0, 2.9, 180], [0, -2.9, 0]]) item(atR(bu - 5.6 + du, 6.2 + dv2, r3), (k) => patioChair(k));
  // up:G = the gym upstairs instead: rack against the far gable wall under the ridge, bench, dumbbells and the bike and
  // treadmill by the front windows, on rubber; a TV on the wall. (The floor framing has to be designed for the weights.)
  item(atG(Math.min(9, bu / 2), D / 2), (k) => rubberFloor(k, Math.min(17, bu - 2), D - 9));
  item(atG(0.5, vT, 90), (k) => powerRack(k)); item(atG(6.8, vT, 90), (k) => liftBench(k));
  item(atG(uc - 4.5, D - 0.5, 180), (k) => dumbbellRack(k, 5)); item(atG(uc + 1.5, D - 4.6, 180), (k) => pelotonBike(k)); item(atG(uc + 5, D - 4.9, 180), (k) => treadmill(k));
  item(atG(Math.min(bu - 3.2, 15), D / 2 - 4.5, 200), (k) => armchair(k, { color: '#b9a98f' }));
  // up:S = a guest suite / office: queen bed on the far gable wall, a desk under the front windows, a reading chair, a TV
  item(atS(0.3, vT, 90), (k) => bed(k, 'queen', { frame: '#2a2622', headboard: '#e6e0d3', base: '#e6e0d3', duvet: '#f6f4ef', accent: '#8f9a8a', sham: '#e9e2d4', pillow: '#a9683e' }), null, 'bed');
  for (const dv of [-3.6, 3.6]) item(atS(0.3, vT + dv, 90), (k) => nightstand(k, { color: '#6b4a33', front: '#7a5a40' }), null, 'nightstand');
  item(atS(6.5, vT), (k) => rug(k, 9, 10, '#c9bfae', '#8e8576'));
  item(atS(uc + 2, D - 0.3, 180), (k) => officeDesk(k, 5.5), null, 'desk'); item(atS(uc + 2, D - 3.9), (k) => officeChair(k));
  item(atS(Math.min(bu - 3.2, 15), D / 2 - 4, 250), (k) => armchair(k, { color: '#8a8f86' })); item(atS(Math.min(bu - 5.6, 12.5), D / 2 - 5.5), (k) => sideTable(k));
  // bath: tub + shower along the gable wall, toilet beyond it, vanity opposite
  const atB = upK('f2', 'ub:1'), atNB = upK('f2', 'ub:0');
  if (bst) { // in a row on the gable wall: tub under the rising ceiling, then the toilet, then the vanity by the door
    item(atB(Lw - 0.3, 5.9, -90), (k) => tub(k, 2.6, 5, { curtain: true }), null, 'tub'); item(atB(Lw - 0.3, 9.9, -90), (k) => toilet(k), null, 'toilet');
    item(atB(Lw - 0.3, 12.5, -90), (k) => vanity(k, 2.6, 1, { cab: 'rcab', door: 'rcabDoor', panel: 'rcabPanel', mirrorTop: 6.4 }), null, 'vanity');
  } else {
  item(atB(Lw - 0.3, vb + (compact ? 2.8 : 3.0), -90), (k) => tub(k, 2.6, 5, { curtain: true }), null, 'tub');
  if (compact) item(atB(bu + 3.4, D - 0.3, 180), (k) => toilet(k), null, 'toilet'); else item(atB(Lw - 0.3, vb + 7.3, -90), (k) => toilet(k), null, 'toilet');
  item(atB(bu + 0.2, vb + (compact ? 2.6 : 4.3), 90), (k) => vanity(k, compact ? 3 : 4.2, 1, { cab: 'rcab', door: 'rcabDoor', panel: 'rcabPanel', mirrorTop: 6.4 }), null, 'vanity');
  }
  // no bath (ub:0): the corner is part of the room: bookcases on the gable wall and a reading chair
  for (const dv of [2.2, 5.2]) item(atNB(Lw - 0.3, vb + dv, -90), (k) => bookcase(k, 2.8, 5.2), null, 'bookcase');
  item(atNB(bu + 3.2, Math.min(D - 3.5, vb + 5), 160), (k) => armchair(k, { color: '#b9a98f' }));
  // ---- apron (drv:full | drv:far): concrete across the whole door wall, or only to the two car doors; then the gym
  // room opens onto a small paver patio instead
  const R0 = DRIVE.rear + 0.2, S = g.face === 'S';
  for (const [lay, u1] of [['full', Lw + 1.2], ['far', cw + 0.9], ...(!S && g.y1 < 38 ? [['old', cw + 0.9]] : [])]) {
    const dt = `${tag}&drv:${lay}`, db = renoBat(dt, 'site'), u0 = -1.2;
    let apron;
    if (fl) { const xa = g.x1 - (lay === 'full' ? Lw + 1.2 : u1), xe = g.x1 - 0.6; apron = rounded([[R0, 38.75], [R0, DRIVE.south], [xa, DRIVE.south, lay === 'full' ? 0 : 5], [xa, g.y1], [xe, g.y1], [xe, 34.5, 3]]); } // only as far west as the doors it serves
    else if (S && !tandem) { const xa = g.x0 + u0, xb = g.x0 + u1; apron = rounded([[R0, 38.75], [R0, DRIVE.south], [xa, DRIVE.south], [xa, 43], [xa, g.y1], [xb, g.y1], [Math.min(xb + 3.3, R0 - 0.1), 38.75, 5]]); }
    else if (!S && g.y1 < 38 && lay !== 'full') {
      // less paving: the lane leaves its old line behind the house and curves north-west to the double door (much the way
      // the old drive ran to the old garage), with a pad one car length deep in front of the door. The south-west stays lawn.
      const dA = compact ? (nc === 2 ? Lw / 2 - 8.25 : 1.6) : cw / 2 - dd / 2, dB = compact ? (nc === 2 ? Lw / 2 + 8.25 : Lw - 1.6) : cw / 2 + dd / 2;
      const y0d = mir ? g.y0 + dA - 0.7 : g.y1 - dB - 0.7, y1d = mir ? g.y0 + dB + 0.7 : g.y1 - dA + 0.7, ym = (y0d + y1d) / 2, x1 = g.x1;
      // each edge is one smooth S-curve of its own, from the lane's edge to the door's jamb (no shoulders or notches), and
      // the piece overlaps the lane's end by a few inches so there is no seam
      const xs = DRIVE.rear + 0.4, xe = x1 + 5, N2 = 36;
      const edge = (ya, yb) => Array.from({ length: N2 + 1 }, (_, i) => { const t = i / N2, e = t * t * t * (t * (6 * t - 15) + 10); return [xs + (xe - xs) * t, ya + (yb - ya) * e]; });
      apron = [...edge(DRIVE.south, y1d), [x1, y1d], [x1, y0d], ...edge(38.75, y0d).reverse()];
      if (lay === 'old') {
        // drv:old: keep the old rear drive (the 10.5 ft leg that curves north-west behind the house to the old garage) on its
        // own line as far as it goes, and only widen its last stretch out to the double door's jambs
        const cl = curve(OLD_LEG, 26), keep = cl.filter(([x]) => x > x1 + 15), w = 5.25;
        const tan = (pts, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
        const sides = (pts) => { const So2 = [], No = []; pts.forEach((p, i) => { const [tx, ty] = tan(pts, i); So2.push([p[0] + ty * w, p[1] - tx * w]); No.push([p[0] - ty * w, p[1] + tx * w]); }); return [So2, No]; };
        const [sE, nE] = sides(keep), tL = tan(keep, keep.length - 1);
        const herm = (p0, p1) => { const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 1.1, m0 = [tL[0] * d, tL[1] * d], m1 = [-d, 0]; return Array.from({ length: 24 }, (_, i) => { const t = (i + 1) / 24, a = 2 * t ** 3 - 3 * t * t + 1, b = t ** 3 - 2 * t * t + t, c = -2 * t ** 3 + 3 * t * t, e = t ** 3 - t * t; return [a * p0[0] + b * m0[0] + c * p1[0] + e * m1[0], a * p0[1] + b * m0[1] + c * p1[1] + e * m1[1]]; }); };
        apron = [[DRIVE.rear - 0.4, sE[0][1]], ...sE, ...herm(sE.at(-1), [x1 + 3.5, y1d]), [x1, y1d], [x1, y0d], ...herm(nE.at(-1), [x1 + 3.5, y0d]).reverse(), ...nE.slice().reverse(), [DRIVE.rear - 0.4, nE[0][1]]];
        // how much of the old concrete that keeps (sampled on a 6 in grid)
        const [sA, nA] = sides(cl), oldLeg = [...sA, ...nA.slice().reverse()], oldPad = [[17.6, 5.7], [26.6, 7.2], [26.6, 20.9], [17.6, 18.9]]; let o1 = 0, kp = 0, nw2 = 0;
        for (let x = 17.85; x < 68; x += 0.5) for (let y = 0.25; y < 56; y += 0.5) { const o = pip(oldLeg, x, y) || pip(oldPad, x, y), n = pip(apron, x, y); if (o) o1++; if (o && n) kp++; if (n && !o) nw2++; }
        DRIVE_STATS[id] = { old: Math.round(o1 / 4), kept: Math.round(kp / 4), added: Math.round(nw2 / 4) };
      }
      void ym;
    }
    else if (!S && g.y1 < 38) { const xe = Math.min(g.x1 + 26, R0 - 0.1); apron = rounded([[R0, 38.75], [R0, DRIVE.south], [g.x1, DRIVE.south], [g.x1, g.y0 + 0.6], [xe, g.y0 + 0.6, 5], [xe, 38.75, 5]]); } // a 26 ft backing pad in front of the doors, down to the lane
    else { // at the end of the lane: the edges swing out to the doors in long, even S-curves
      const uA = sd ? cw + 0.9 : u1, ya = tandem ? g.y0 + 0.1 : g.spot ? g.y0 - 10.5 : Math.max(g.y0 + 0.6, mir ? g.y0 + u0 : g.y1 - uA), yb = tandem ? g.y0 + 10.4 : Math.min(g.y1 - 0.6, mir ? g.y0 + uA : g.y1 - u0), N = 38.75, So = DRIVE.south, xd = g.x1 + 5;
      const sweep = (y0, y1) => { const Lf = Math.max(10, Math.min(30, 2.6 * Math.abs(y1 - y0))), n = Math.max(2, Math.ceil(Lf / 1.5)); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, e = t * t * t * (t * (6 * t - 15) + 10); return [xd + Lf * (1 - t), y0 + (y1 - y0) * e]; }); };
      const sS = sweep(So, yb), sN = sweep(N, ya);
      apron = [[R0, N], [R0, So], ...sS, [g.x1, yb], [g.x1, ya], ...sN.reverse()];
      // planting along both edges of the flare: low shrubs and hydrangeas where it swings away from the lane (they also
      // hide the edge of the fill)
      { const P = new Plants(); let n = 0;
        for (const [edge, sgn] of [[sN, -1], [sS, 1]]) edge.forEach(([x, y], i) => { if (i % 3 !== 1 || x > g.x1 + 30 || Math.abs(y - (sgn < 0 ? N : So)) < 1.2) return; const yy = y + sgn * 2.4; if (yy > 63.6 || yy < g.y0 - 30) return; n++; shrub(P, x, yy, n % 3 ? 2.8 : 3.4, n % 3 ? 2.0 : 2.8, n % 3 ? 'box' : 'hydrangea', 700 + n * 7 + id.charCodeAt(0)); });
        P.build(renoGroup(dt, 'site')); }
    }
    if (g.pad) { // filled and level in front of the doors, easing down to the lane's own grade over about 20 ft
      const lev = dz, hf = (x, z) => { const w = Math.max(0, Math.min(1, (g.x1 + 34 - x) / 20)), e = w * w * (3 - 2 * w); return Math.max(e * lev + (1 - e) * elev(x, z), elev(x, z)); };
      const dense = []; apron.forEach((a2, i) => { const b2 = apron[(i + 1) % apron.length], n = Math.max(1, Math.ceil(Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) / 2.5)); for (let k = 0; k < n; k++) dense.push([a2[0] + ((b2[0] - a2[0]) * k) / n, a2[1] + ((b2[1] - a2[1]) * k) / n]); });
      const pb = new Batcher(), grp = new THREE.Group(); grp.userData.elevFn = hf;
      pb.prism({ top: 'drive', side: 'foundation' }, dense, G + 0.04 - 4.5, G + 0.04);
      if (g.spot) car(new Kit(pb, dt).at(g.x1 + 10.5, g.y0 - 5.2, G + 0.04, -90), '#7c3f33'); // the third car, outside on the open pad
      pb.build(grp); renoGroup(dt, 'site').add(grp);
      PHYS.floors.push({ pts: apron, holes: [], y: G + 0.04, tag: dt, fn: hf });
    } else {
    db.poly('drive', apron, G + 0.04);
    addFloorPoly(apron, [], G + 0.04, dt);
    }
    if ((lay === 'full' && !sd) || compact || tandem || deep) continue;
    // a few square stepping stones along the wall, from the side room's door to the edge of the drive (not a paved pad).
    // They stop a foot short of the concrete, so the drive keeps one clean edge.
    const ud = narrow ? cw + 2.6 : gcn, uEdge = !S && g.y1 < 38 ? (compact ? Lw - 1.6 : cw / 2 + dd / 2) + 0.7 : cw + 0.9;
    for (let u = ud; u - 1 > uEdge + 0.9 || u === ud; u -= 2.6) {
      if (u - 1 < uEdge + 0.3) break;
      const c = M(u, D + 1.6), st = [[c[0] - 1, c[1] - 1], [c[0] + 1, c[1] - 1], [c[0] + 1, c[1] + 1], [c[0] - 1, c[1] + 1]];
      db.poly('pavers', st, G + 0.06); addFloorPoly(st, [], G + 0.06, dt);
    }
  }
  // labels + walk-mode room names
  for (const [L, rooms, lv] of [[L1, rooms1, 'f1'], [L2, rooms2, 'f2']]) {
    for (const rm of rooms) RENO_ROOMS.push({ rs: tag, level: lv, room: rm });
    RENO_LABELS.push(...buildLabels(L, renoGroup(tag, lv), rooms).map((l, i) => ((l.userData.rs = lv === 'f2' && i === 1 ? `${tag}&ub:1` : tag), (l.userData.level = lv), l)));
  }
}

// ------------------------------------------------------------------ mudroom addition (where the rear deck is)
// One story, 11 x 12'6", floor at grade like the back entry (three steps up into the laundry through a new opening
// where the washer and dryer are). Doors to the driveway (south) and toward the garage (west).
// Three shapes: mudA (the one above, centered on the laundry), mudN (10 x 12'5" pushed north to line up with the house's
// north wall: it covers the bath window, comes in at the laundry's north-west corner and leaves the washer wall alone), and
// mudH (the mudN block plus an insulated hallway from the garage: see buildHall).
const MUD = { x0: 62, x1: 73, y0: 18, y1: 30.5, plate: 7.7, pitch: 6 / 12 };
const MUDW = { ...MUD, x0: 57 }; // the centered mudroom stretched 5 ft further west (mudAW)
// (owner's walk-through, 2026-11-28: from the house's north wall down to a foot short of the old deck's south end, and only
// 9 ft out from the house, to keep yard)
const MUDN = { x0: 64, x1: 73, y0: REAR.y0, y1: 29, plate: 7.7, pitch: 5 / 12 };
const MUD_IN = [22.9, 25.7]; // the way into the house: only where the laundry window is (bath to the north, basement stair to the south)
const HALL = { y0: REAR.y0, y1: REAR.y0 + 8, zc: REAR.y0 + 4, door: 3.5 + NDOOR }; // door: where the garage's house-side door lands (y = 14.7)
function buildMudroom(v, wide = false) {
  const N = v === 'N', rs = N ? 'mudN' : wide ? 'mudAW' : 'mudA&not:mudAW', m = N ? MUDN : wide ? MUDW : MUD, b = renoBat(rs, 'f1'), br = renoBat(`${N ? 'mudW&not:ofc:4' : rs}&not:mdeck`, 'roof'), bd = renoBat(`${rs}&mdeck`, 'roof');
  const [o0, o1] = MUD_IN, sdx = N ? 0.6 : 0, dy1 = m.y1; // (the roof deck covers the whole block)
  const rect = [[m.x0, m.y0], [m.x1, m.y0], [m.x1, m.y1], [m.x0, m.y1]];
  const LM = { ...LV.f1, floor: ENTRY, extBottom: H.grade - ENTRY, extTop: m.plate - ENTRY, intTop: m.plate - ENTRY, ceiling: m.plate - ENTRY - 0.1, sill: 3.2, head: 6.9, grille: 'dh', _foot: [], _holes: [] };
  const room = roleRoom(LM, { name: 'Mudroom (new)', dims: N ? "8'6\" x 18' · cubbies + bench · 3 steps up to the pantry" : wide ? "15'6\" x 12' · lockers + bench · 3 steps up to the laundry" : "10'6\" x 12' · lockers + bench · 3 steps up to the laundry", floor: null, wall: 'paint:#eeece6', poly: rect }, 0, 'mud' + v);
  const wall = (L, w, rooms = [room]) => { CTX.rooms = rooms; CTX.foot = [rect]; buildWall(L, w); CTX.rooms = null; CTX.foot = null; };
  const win = { g: 'dh', red: true, apron: true };
  wall(LM, [m.x0, m.y0, m.x1, m.y0, 'e', [...(wide ? [[59.2, 61.8, 'w', win]] : []), [65.2 + sdx, 67.8 + sdx, 'w', win]], { rs }]);
  if (N) { // west wall: its own door toward the garage, or (with the hallway) only the stub south of the hall
    // (a window beside that door, except where the gym addition covers the wall)
    wall(LM, [m.x0, m.y1, m.x0, m.y0, 'e', [[HALL.door - 1.4, HALL.door + 1.4, 'x', { hinge: 'lo', into: '+x', style: 'half', color: RED }], [17.5, 20.1, 'w', win]], { rs: 'mudW&off:gymx' }]);
    wall(LM, [m.x0, m.y1, m.x0, m.y0, 'e', [[HALL.door - 1.4, HALL.door + 1.4, 'x', { hinge: 'lo', into: '+x', style: 'half', color: RED }]], { rs: 'mudW&on:gymx' }]);
    wall(LM, [m.x0, m.y1, m.x0, HALL.y1, 'e', [], { rs: 'mudH&not:gar:E&not:gar:F&not:gar:T' }]);
  } else wall(LM, [m.x0, m.y1, m.x0, m.y0, 'e', [[23.0, 25.8, 'x', { hinge: 'lo', into: '+x', style: 'half', color: RED }]], { rs }]);
  wall(LM, [m.x1, m.y1, m.x0, m.y1, 'e', [...(wide ? [[58.6, 61.2, 'w', win]] : []), [64.0 + sdx, 66.8 + sdx, 'x', { hinge: 'hi', into: '-y', style: 'half', color: RED }], [68.6 + sdx, 71.0 + sdx, 'w', win]], { rs }]);
  // the old laundry wall, now inside: a cased opening where the washer and dryer were (mudN: at the laundry's north-west corner, the window stays)
  wall(LV.f1, [73, SHAFT.y0, 73, BATH_Y, 'e', [[o0, o1, 'o', { head: 7.0, cased: true }]], { rs, bottom: ENTRY }], [...LV.f1._rooms, room]);
  // slate floor on a slab, the steps up to the laundry
  b.prism({ top: 'slate', side: 'foundation' }, rect, H.grade - 0.3, ENTRY);
  addFloorPoly(rect, [], ENTRY, rs);
  for (let i = 0; i < 2; i++) { const xb = 72.83 - i * 0.95, xa = xb - 0.95, top = -(i + 1) * 0.6; b.aabox({ def: 'trim', pv: wood('#7a4f2e') }, xa, ENTRY, o0, xb, top, o1); addFloorRect(xa, o0, xb, o1, top, rs); }
  for (const z of [o0 - 0.1, o1 + 0.1]) railing(b, [70.9, z], [72.8, z], ENTRY + 0.4, 0, wood('#5c3b26'), rs, 'hand');
  // ceiling, lights
  b.poly('ceiling', rect, m.plate - 0.1, [], true);
  for (const z of [m.y0 + 3, m.y1 - 3]) for (const x of wide ? [m.x0 + 4, m.x0 + 11] : [m.x0 + 4.5]) recessed(new Kit(b, rs).at(x, z, 0, 0), m.plate - 0.1);
  // lockers with a bench on the north wall, hooks + boot tray by the driveway door, a closet-depth cabinet
  if (!N) { const k = new Kit(b, rs).at(m.x0 + 0.4, m.y0 + 0.28, ENTRY, 0); lockers(k, wide ? 11.9 : 6.8, wide ? 7 : 4); }
  else {
    // the block nearest the house can take the laundry (ml:N | E | T); the lockers stay unless the machines take their wall
    { const t = 'mudN&not:ml:N', k = new Kit(renoBat(t, 'f1'), t).at(m.x0 + 0.6, m.y0 + 0.28, ENTRY, 0); lockers(k, 6.8, 4); }
    // (ml:N: the machines take the north wall, so the four cubbies go on the west wall south of the door, and a coat closet on the house wall)
    { const t = 'mudN&ml:N', k = new Kit(renoBat(t, 'f1'), t).at(m.x0 + 0.28, 28.6, ENTRY, 90); lockers(k, 6.8, 4); }
    const closet = (k, w) => { k.box('rcab', -w / 2, 0, 0, w / 2, 7.3, 2.0); k.box('rcabDoor', -w / 2 - 0.05, 7.3, 0, w / 2 + 0.05, 7.5, 2.1); for (const [a2, c2] of [[-w / 2 + 0.03, -0.02], [0.02, w / 2 - 0.03]]) { shaker(k, a2, c2, 0.4, 7.2, 2.0); pull(k, a2 < 0 ? c2 - 0.15 : a2 + 0.15, 3.6, 2.0, true); } k.solid(-w / 2, 0, w / 2, 2.0, 0, 7.3); };
    const frontLoader = (k, x) => { k.soft('porcelain', x - 1.1, 0.05, 0.1, x + 1.1, 3.1, 2.5, 0.06); discZ(k, 'col:#c9cdd0', x, 1.6, 0.8, 2.5, 2.57, 24); discZ(k, 'col:#1d2227', x, 1.6, 0.62, 2.57, 2.6, 24); k.box('col:#2a2f34', x - 0.9, 2.75, 2.5, x + 0.9, 2.98, 2.53); };
    const uppers = (k, x0, x1) => { k.box('rcab', x0, 4.9, 0, x1, 7.3, 1.05); const n = Math.max(1, Math.round((x1 - x0) / 1.5)), w = (x1 - x0) / n; for (let i = 0; i < n; i++) { shaker(k, x0 + i * w + 0.02, x0 + (i + 1) * w - 0.02, 4.95, 7.25, 1.05); pull(k, x0 + i * w + (i % 2 ? 0.2 : w - 0.2), 5.35, 1.05, true); } };
    const lput = (ml, x, y, rot, fn, label) => { const t = `mudN&ml:${ml}`; return item(new Kit(renoBat(t, 'f1'), t).at(x, y, ENTRY, rot), fn, null, label); };
    // N: front-loaders side by side under a counter on the north wall (below the window), a sink at the house end, a rod above
    lput('N', m.x1 - 0.28, 14.2, -90, (k) => closet(k, 3.4), 'coat closet');
    lput('N', m.x0 + 3.0, m.y0 + 0.28, 0, (k) => {
      frontLoader(k, -1.2); frontLoader(k, 1.2); k.box(wood('#b98d5f'), -2.5, 3.15, 0, 2.5, 3.3, 2.65); k.box('rcab', -2.5, 0, 0, -2.4, 3.15, 2.6); k.box('rcab', 2.4, 0, 0, 2.5, 3.15, 2.6);
      k.box('steel', -2.3, 6.6, 1.1, 2.3, 6.66, 1.16); for (const [x, c] of [[-1.6, '#e9e5dc'], [-0.9, '#56606e'], [0.6, '#cbb9a2']]) k.box('col:' + c, x, 4.4, 0.8, x + 0.12, 6.6, 1.5);
      k.solid(-2.5, 0, 2.5, 2.65, 0, 3.3);
    }, 'washer + dryer');
    lput('N', m.x0 + 6.9, m.y0 + 0.28, 0, (k) => laundrySink(k), 'laundry sink');
    // E: the same pair against the house wall, backing onto the bath's plumbing; wall cabinets over, a sink beside; lockers stay
    lput('E', m.x1 - 0.28, 14.4, -90, (k) => {
      frontLoader(k, -1.2); frontLoader(k, 1.2); k.box(wood('#b98d5f'), -2.5, 3.15, 0, 2.5, 3.3, 2.65); k.box('rcab', -2.5, 0, 0, -2.4, 3.15, 2.6); k.box('rcab', 2.4, 0, 0, 2.5, 3.15, 2.6);
      uppers(k, -2.5, 2.5); k.solid(-2.5, 0, 2.5, 2.65, 0, 3.3);
    }, 'washer + dryer');
    lput('E', m.x1 - 0.28, 17.85, -90, (k) => laundrySink(k), 'laundry sink');
    lput('E', m.x1 - 0.28, 20.6, -90, (k) => closet(k, 2.6), 'coat closet');
    // T: a stacked pair in the corner by the house, a sink and a tall broom cabinet: the smallest footprint; lockers stay
    lput('T', m.x1 - 0.28, 13.1, -90, (k) => stackedLaundry(k), 'stacked washer + dryer');
    lput('T', m.x1 - 0.28, 15.5, -90, (k) => laundrySink(k), 'laundry sink');
    lput('T', m.x1 - 0.28, 18.9, -90, (k) => closet(k, 3.4), 'coat closet');
  }
  if (!N) { const k = new Kit(b, rs).at(72.6, 29.2, ENTRY, -90); k.box('rcab', -1.0, 0, 0, 2.4, 7.2, 1.5); for (const [a, c] of [[-0.95, 0.68], [0.72, 2.35]]) { k.box('rcabDoor', a, 0.4, 1.5, c, 7.1, 1.56); k.box('brass', (a + c) / 2 - 0.03, 3.4, 1.56, (a + c) / 2 + 0.03, 4.0, 1.62); } k.solid(-1.0, 0, 2.4, 1.5, 0, 7.2); }
  if (!N) { const k = new Kit(b, rs).at(64.9, m.y1 - 0.3, ENTRY, 180); k.box(wood('#6b4a33'), -2.3, 5.2, 0, -0.5, 5.5, 0.1); for (let i = 0; i < 4; i++) k.box('brass', -2.1 + i * 0.5, 5.0, 0.1, -2.0 + i * 0.5, 5.2, 0.3); }
  item(new Kit(renoBat(rs + '&furn', 'f1'), rs + '&furn').at(69.6, m.y1 - 1.1, ENTRY, 180), (k) => { k.box('blackMatte', -1.3, 0.02, -0.6, 1.3, 0.1, 0.6); for (const [x, c] of [[-0.8, '#6b4a33'], [0, '#2f3d52'], [0.75, '#7a4f44']]) k.box('col:' + c, x - 0.3, 0.1, -0.45, x + 0.3, 0.8, 0.45); }, null, 'boot tray');
  item(new Kit(renoBat(rs + '&furn', 'f1'), rs + '&furn').at(N ? m.x0 + 3.6 : m.x0 + 4.3, N ? 18 : 24.4, ENTRY, 90), (k) => rug(k, N ? 7 : 5.5, N ? 2.6 : 3, '#7c6a58', '#4b4038'));
  // stoops at the two doors
  const stoop = (bb, tg, x0, z0, x1, z1) => { bb.aabox('floor:paving', x0, H.grade - 0.2, z0, x1, ENTRY - 0.28, z1); addFloorRect(x0, z0, x1, z1, ENTRY - 0.28, tg); };
  const tw_ = 'mudW&off:gymx', bw = N ? renoBat(tw_, 'f1') : b, wz = N ? HALL.door : 24.4; // (with the gym addition that door is an inside door: no stoop or lantern)
  stoop(b, rs, 63.6 + sdx, m.y1 + 0.25, 67.2 + sdx, m.y1 + 3.2); stoop(bw, N ? tw_ : rs, m.x0 - 3.2, wz - 1.8, m.x0 - 0.25, wz + 1.8);
  exteriorLantern(new Kit(bw, N ? tw_ : rs).at(m.x0 - 0.27, wz + 2.2, ENTRY, -90), 6.2); exteriorLantern(new Kit(b, rs).at(67.5 + sdx, m.y1 + 0.27, ENTRY, 0), 6.2);
  for (const [x, z] of [[m.x0, m.y0], [m.x0, m.y1]]) b.aabox('extTrim', x - 0.3, H.grade, z - 0.3, x + 0.3, m.plate, z + 0.3);
  // roof: a small gable matching the house (fish-scale peak) ...
  const E = m.plate + ROOFT, ym = (m.y0 + m.y1) / 2;
  const rf = roofMass(br, [[m.x0 - 1, m.y0 - 1], [m.x1 - 0.25, m.y0 - 1], [m.x1 - 0.25, m.y1 + 1], [m.x0 - 1, m.y1 + 1]], [{ o: [0, m.y0], up: [0, 1], h0: E, p: m.pitch }, { o: [0, m.y1], up: [0, -1], h0: E, p: m.pitch }], { skip: [1] });
  gableFill(br, [m.x0, m.y0], [m.x0, m.y1], () => m.plate, (x, y) => rf(x, y) - ROOFT - 0.02, 'siding', 24, 'white');
  gablePeak(br, [m.x0, m.y1], [m.x0, m.y0], [-1, 0], m.plate, m.pitch, m.plate + 0.55, false);
  gableFill(br, [m.x1 - 0.27, m.y0], [m.x1 - 0.27, m.y1], (x, y) => rf(x, y) - 0.4, () => H.f2 - 0.3, 'siding', 24);
  // ... or, with the footbridge, a flat roof deck it lands on (the office keeps its door)
  { const top = H.f2 - 0.08;
    for (const [x0, z0, x1, z1] of [[m.x0 - 0.25, m.y0 - 0.25, m.x1 - 0.25, m.y0 + 0.25], [m.x0 - 0.25, m.y1 - 0.25, m.x1 - 0.25, m.y1 + 0.25], [m.x0 - 0.25, m.y0, m.x0 + 0.25, m.y1]]) bd.aabox('siding', x0, m.plate, z0, x1, top - 0.3, z1);
    bd.aabox({ def: 'extTrim', pv: 'col:#8b8478' }, m.x0 - 0.5, top - 0.3, m.y0 - 0.5, m.x1 - 0.25, top, dy1 + 0.5);
    addFloorRect(m.x0 - 0.5, m.y0 - 0.5, m.x1, dy1 + 0.5, top, `${rs}&mdeck`);
    if (dy1 > m.y1) { bd.aabox('extTrim', m.x0 - 0.3, H.grade, dy1 - 0.2, m.x0 + 0.2, top - 0.3, dy1 + 0.3); addSolid(V(m.x0 - 0.3, 0, dy1 - 0.2), V(0.5, 0, 0), V(0, 0, 0.5), H.grade, top, `${rs}&mdeck`); }
    const WR = { rail: 'extTrim', bal: 'extTrim' }, tg = `${rs}&mdeck`, tgB = `${rs}&brg`, bdB = renoBat(tgB, 'roof'), tgF = `${rs}&mdeck&not:brg&not:rdk`, bdF = renoBat(tgF, 'roof');
    railing(bd, [m.x0 - 0.3, m.y0 - 0.3], [m.x1 - 0.4, m.y0 - 0.3], top, top, WR, tg, 'square', true, 3.0);
    railing(bd, [m.x0 - 0.3, dy1 + 0.3], [m.x1 - 0.4, dy1 + 0.3], top, top, WR, tg, 'square', true, 3.0);
    // west side: a gap where the footbridge lands; closed as a patio; none against an attached garage's gable
    railing(bdB, [m.x0 - 0.3, m.y0 - 0.3], [m.x0 - 0.3, 23.0], top, top, WR, tgB, 'square', false, 3.0);
    railing(bdB, [m.x0 - 0.3, 26.6], [m.x0 - 0.3, dy1 + 0.3], top, top, WR, tgB, 'square', false, 3.0);
    railing(bdF, [m.x0 - 0.3, m.y0 - 0.3], [m.x0 - 0.3, dy1 + 0.3], top, top, WR, tgF, 'square', false, 3.0);
    if (N) { const tf = `${rs}&on:rdeck&mdeck&furn`, KD = (x, z, r) => new Kit(renoBat(tf, 'f2'), tf).at(x, z, top, r); // patio furniture
      item(KD(m.x0 + 2.2, m.y0 + 2.4, 60), (k) => patioChair(k), null, 'patio chair'); item(KD(m.x1 - 2.4, m.y0 + 2.2, -50), (k) => patioChair(k), null, 'patio chair');
      item(KD((m.x0 + m.x1) / 2, m.y0 + 3.6, 0), (k) => sideTable(k), null, 'side table'); item(KD(m.x0 + 1.4, 25.2, 90), (k) => bench(k, 4.5, 1.5, '#8a6a4c'), null, 'bench'); }
  }
  RENO_ROOMS.push({ rs, level: 'f1', room });
  RENO_LABELS.push(...buildLabels(LM, renoGroup(rs, 'f1'), [room]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f1'), l)));
}


// ------------------------------------------------------------------ mudroom hallway (garage <-> house, enclosed + insulated)
// 8 ft wide, in line with the house's north wall, from the garage's east wall to the mudN block: one heated room from the
// car to the laundry. Bench and lockers down the north side, windows and a door to the courtyard on the south side.
function buildHall(id) {
  const g = GAR[id], rs = `mudH&gar:${id}`, m = MUDN, x0 = g.x1, x1 = m.x0, len = x1 - x0, b = renoBat(rs, 'f1'), br = renoBat(`${rs}&not:mdeck`, 'roof');
  const none = len < 1; // garage E meets the block directly
  if (!none) {
  const rect = [[x0, HALL.y0], [x1, HALL.y0], [x1, HALL.y1], [x0, HALL.y1]];
  const LM = { ...LV.f1, floor: ENTRY, extBottom: H.grade - ENTRY, extTop: m.plate - ENTRY, intTop: m.plate - ENTRY, ceiling: m.plate - ENTRY - 0.1, sill: 3.2, head: 6.9, grille: 'dh', _foot: [], _holes: [] };
  const room = roleRoom(LM, { name: 'Mudroom hallway (new)', dims: `${Math.round(len)}' x 8' · heated · bench + lockers`, floor: null, wall: 'paint:#eeece6', poly: rect }, 0, 'hall' + id);
  const wall = (w) => { CTX.rooms = [room]; CTX.foot = [rect]; buildWall(LM, w); CTX.rooms = null; CTX.foot = null; };
  const win = { g: 'dh', red: true, apron: true }, nw = Math.max(1, Math.floor(len / 7)), xc = (x0 + x1) / 2;
  wall([x0, HALL.y0, x1, HALL.y0, 'e', Array.from({ length: nw }, (_, i) => { const c = x0 + (len * (i + 0.5)) / nw; return [c - 1.3, c + 1.3, 'w', { ...win, sill: 4.6 }]; }), { rs }]);
  // the south wall is all windows: the one outside door is the block's, facing the drive
  const ns = Math.max(2, Math.round(len / 4.5));
  wall([x1, HALL.y1, x0, HALL.y1, 'e', Array.from({ length: ns }, (_, i) => { const c = x0 + (len * (i + 0.5)) / ns; return [c - 1.3, c + 1.3, 'w', win]; }), { rs }]);
  b.prism({ top: 'slate', side: 'foundation' }, rect, H.grade - 0.3, ENTRY); addFloorPoly(rect, [], ENTRY, rs);
  b.poly('ceiling', rect, m.plate - 0.1, [], true);
  for (let i = 0; i < Math.max(2, Math.round(len / 7)); i++) recessed(new Kit(b, rs).at(x0 + (len * (i + 0.5)) / Math.max(2, Math.round(len / 7)), HALL.zc + 0.8, 0, 0), m.plate - 0.1);
  { const L = Math.min(len - 2, 13.6), k = new Kit(b, rs).at(xc - L / 2, HALL.y0 + 0.28, ENTRY, 0); lockers(k, L, Math.round(L / 1.7)); }
  item(new Kit(renoBat(rs + '&furn', 'f1'), rs + '&furn').at(xc, HALL.zc + 1.2, ENTRY, 0), (k) => rug(k, Math.min(len - 3, 12), 2.8, '#7c6a58', '#4b4038'));
  RENO_ROOMS.push({ rs, level: 'f1', room });
  RENO_LABELS.push(...buildLabels(LM, renoGroup(rs, 'f1'), [room]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f1'), l)));
  }
  // roof: one gable from the garage to the house (the hall's ridge carries on over the block), and a cross gable of the
  // same height over the block's south end, so the door to the drive sits under its own gable
  const E = m.plate + ROOFT, xe = m.x1 - 0.25, pc = 2 * m.pitch * (HALL.y1 - HALL.zc) / (m.x1 - m.x0);
  const slopes = [{ o: [0, HALL.y0], up: [0, 1], h0: E, p: m.pitch }, { o: [0, HALL.y1], up: [0, -1], h0: E, p: m.pitch }];
  const main = none ? (x, y) => E + m.pitch * Math.min(y - HALL.y0, HALL.y1 - y) : roofMass(br, [[x0 + 0.25, HALL.y0 - 1], [m.x0, HALL.y0 - 1], [m.x0, HALL.y1 + 1], [x0 + 0.25, HALL.y1 + 1]], slopes, { gutter: false, skip: [1, 3] });
  roofMass(br, [[m.x0, HALL.y0 - 1], [xe, HALL.y0 - 1], [xe, HALL.y1 + 1], [m.x0, HALL.y1 + 1]], slopes, { gutter: false, skip: [1, 2, 3] });
  const cross = roofMass(br, none ? [[m.x0, HALL.zc], [xe, HALL.zc], [xe, m.y1 + 1], [m.x0 + 0.25, m.y1 + 1], [m.x0 + 0.25, HALL.y1 + 1], [m.x0 + 0.26, HALL.y1 + 1]] : [[m.x0, HALL.zc], [xe, HALL.zc], [xe, m.y1 + 1], [m.x0 - 1, m.y1 + 1], [m.x0 - 1, HALL.y1 + 1], [m.x0, HALL.y1 + 1]], [{ o: [m.x0, 0], up: [1, 0], h0: E, p: pc }, { o: [m.x1, 0], up: [-1, 0], h0: E, p: pc }], { gutter: false, skip: [0, 1, 4, 5] });
  const hf = (x, y) => (y <= HALL.zc ? main(x, y) : Math.max(main(x, y), cross(x, y)));
  gableFill(br, [m.x0, m.y1], [m.x1, m.y1], () => m.plate, (x, y) => cross(x, y) - ROOFT - 0.02, 'siding', 24, 'white');
  gablePeak(br, [m.x1, m.y1], [m.x0, m.y1], [0, 1], m.plate, pc, m.plate + 0.55, false);
  gableFill(br, [m.x1 - 0.27, m.y0], [m.x1 - 0.27, m.y1], (x, y) => hf(x, y) - 0.4, () => H.f2 - 0.3, 'siding', 24);
}

// ------------------------------------------------------------------ two-story connector (mudK | mudL, together: mlink)
// Everything between an attached garage (E, F, T) and the house, 9 ft wide, from the garage's back wall (y = 4) south to
// the old mudroom's south wall (K, y = 29) or to the house's south wall (L). Its ground floor is at the house's level
// (a basement goes under it, so it is a framed floor, not a slab): flush into the pantry, three risers up from the garage.
// One straight stair on the house side climbs north to a landing under the north windows; the basement stair is stacked
// under it, entered from that landing's lower twin by a door. Upstairs (at the house's second-floor level): a hall from the
// rec room's doorway to the primary suite's door, built-in closets, and (L) a walk-in closet at the south end.
const LINK = { x0: 64, x1: 73, y0: 4, K: { y1: 29 }, L: { y1: REAR.y1 } };
// K (to the mudroom's south wall) is the garage carried on to the house: the garage's own roof, ridge and eaves run
// straight through. L (the house's full depth) is the house carried back to the garage: the house's rear roof runs on
// west over it, and its north slope simply continues down over the strip north of the house. No new roof slopes.
function buildConnector(v) {
  const rs = 'mud' + v, full = v === 'L', m = { x0: LINK.x0, x1: LINK.x1, y0: LINK.y0, y1: LINK[v].y1 }, NY = REAR.y0;
  const GG = garageGeom('E'), UF = GG.UF, GK = UF + GG.kn, pg = GG.pg, KR = H.f2 + H.kneeRear, pr = H.pitchRear, MF = ENTRY, NB = H.basement - 1.3;
  const b = renoBat(rs, 'f1'), b2 = renoBat(rs, 'f2'), br = renoBat(rs, 'roof'), bb = renoBat(rs, 'b');
  const rect = [[m.x0, m.y0], [m.x1, m.y0], [m.x1, m.y1], [m.x0, m.y1]], [o0, o1] = MUD_IN;
  const gU = (y) => GK + pg * Math.min(y - 4, 30 - y), hU = (y) => KR + pr * Math.min(y - REAR.y0, REAR.y1 - y); // undersides of the garage's and the house's roofs
  const under = full ? hU : gU, cAt = (y) => Math.min(8, under(y) - UF - 0.06), CL = UF - 0.6, PAINT = 'col:#eeece6', PAINT2 = 'col:#f1efe9';
  // the stairs, against the house: the upper one rises south from yF to yT (so it lands under the high part of the roof,
  // between the rec room's doorway and the suite's door); the lower one is under it and falls north from yT, entered by
  // a door at its south end, a few steps from the pantry
  const SX = 69.48, SXE = m.x1 - 0.25, yF = 7.8, tw = 0.82, nU = 15, rU = (UF - MF) / nU, yT = yF + (nU - 1) * tw, nB = 12, rB = (MF - NB) / nB, yBn = yT - (nB - 1) * tw, yH = yF + 3 * tw, yW = 22.4;
  const holeB = [[SX, yBn], [SXE, yBn], [SXE, yT], [SX, yT]], holeU = [[SX, yH], [SXE, yH], [SXE, yT], [SX, yT]];
  const LX = 70.6, holeP = [[LX, o0], [m.x1, o0], [m.x1, o1], [LX, o1]]; // the landing at the pantry's opening, at the house's floor level
  const win = { g: 'dh', red: true, apron: true }, w2w = { g: 'dh', red: true }, door = (o) => ({ style: 'half', color: RED, ...o });
  const DHS = { g: 'dh', apron: true, sill: 3.6, head: 8.7 }; // south wall: the house's own south windows (white 2852 double-hungs over a shingled apron)
  // ---- ground floor, at the garage's and the drive's level
  const LM = { ...LV.f1, floor: MF, extBottom: H.grade - MF, extTop: UF - MF, intTop: CL - MF, ceiling: CL - MF, sill: 4.2, head: 8.4, grille: 'dh', _foot: [], _holes: [] };
  const room = roleRoom(LM, { name: 'Mudroom (new)', dims: full ? "8'6\" x 33' · entry, laundry, stairs up and down · at the garage's level" : "8'6\" x 24'6\" · laundry, stairs up and down · at the garage's level", floor: null, wall: 'paint:#eeece6', poly: rect }, 0, 'lk' + v);
  const wall = (L, w, rooms = [room]) => { CTX.rooms = rooms; CTX.foot = [rect]; buildWall(L, w); CTX.rooms = null; CTX.foot = null; };
  wall(LM, [m.x0, m.y0, m.x1, m.y0, 'e', [[66.2, 68.4, 'w', { ...win, sill: 5.6 }], [70.0, 72.2, 'w', win]], { rs }]);
  wall(LM, [m.x1, m.y0, m.x1, NY, 'e', [[5.0, 7.2, 'w', win]], { rs }]);
  if (full) {
    wall(LM, [m.x0, m.y1, m.x0, 30, 'e', [[34.2, 37.0, 'x', door({ hinge: 'hi', into: '+x' })], [30.9, 33.3, 'w', win]], { rs }]);
    wall(LM, [m.x1, m.y1, m.x0, m.y1, 'e', [[65.3, 68.0, 'w', DHS], [69.0, 71.7, 'w', DHS]], { rs }]);
  } else wall(LM, [m.x1, m.y1, m.x0, m.y1, 'e', [[65.0, 67.8, 'x', door({ hinge: 'hi', into: '-y' })], [69.1, 71.8, 'w', DHS]], { rs }]);
  wall(LV.f1, [73, SHAFT.y0, 73, BATH_Y, 'e', [[o0, o1, 'o', { head: 7.0, cased: true }]], { rs, bottom: MF }], [...LV.f1._rooms, room]);
  // the wall that closes both stairs off from the room; the basement stair's door is at its south end
  wall(LM, [SX - 0.18, yF, SX - 0.18, yW, 'i', [[19.7, 22.1, 'd', { hinge: 'lo', into: '-x', style: 'panel2', closed: true }]], { rs }]);
  wall(LM, [SX - 0.18, yW, m.x1, yW, 'i', [], { rs }]);
  // inside faces over the garage's and the house's old outside walls
  const liner = (bat, x0, x1, ya, yb, lo, hi) => { if (yb - ya > 0.05 && hi - lo > 0.05) bat.aabox(PAINT, x0, lo, ya, x1, hi, yb); };
  const gy = Math.min(m.y1, 30) - 0.25, dG = LINK.y0 + NDOOR;
  liner(b, 64.25, 64.3, m.y0 + 0.25, dG - 1.5, MF, CL); liner(b, 64.25, 64.3, dG + 1.5, gy, MF, CL); liner(b, 64.25, 64.3, dG - 1.5, dG + 1.5, GG.GF + 7.0, CL);
  liner(b, 72.7, 72.74, NY, o0 - 0.1, MF, CL); liner(b, 72.7, 72.74, o1 + 0.1, m.y1 - 0.25, MF, CL); liner(b, 72.7, 72.74, o0 - 0.1, o1 + 0.1, 7.05, CL);
  // floor (framed, over the basement), ceiling
  b.prism({ top: 'slate', bottom: 'joist', side: 'white' }, rect, MF - 0.9, MF, [holeB, holeP]); addFloorPoly(rect, [holeB, holeP], MF, rs);
  b.poly('ceiling', rect, CL, [holeU], true);
  for (const [x, z] of [[66.6, 6.2], [66.6, 12], [66.6, 17.5], [66.6, 24], ...(full ? [[68.5, 30], [68.5, 35]] : [])]) recessed(new Kit(b, rs).at(x, z, 0, 0), CL);
  // the landing at the pantry's opening and its two steps down into the room (three risers): the way between the
  // two basements runs under this landing, where the floor above is still at the house's height
  const TR = wood('#8a6a48'), ST = { def: 'trim', pv: wood('#7a4f2e') };
  b.prism({ top: TR, bottom: 'joist', side: 'white' }, holeP, -0.7, 0); addFloorPoly(holeP, [], 0, rs);
  b.aabox('white', LX, MF - 0.9, o0 - 0.06, m.x1 - 0.26, -0.02, o0); b.aabox('white', LX, MF - 0.9, o1, m.x1 - 0.26, -0.02, o1 + 0.06); b.aabox('white', LX - 0.06, MF - 0.9, o0 - 0.06, LX, -0.02, o1 + 0.06);
  for (let i = 0; i < 2; i++) { const xb = LX - 0.06 - i * 0.95, xa = xb - 0.95, top = -(i + 1) * 0.6; b.aabox(ST, xa, MF, o0, xb, top, o1); addFloorRect(xa, o0, xb, o1, top, rs); }
  for (const z of [o0 - 0.1, o1 + 0.1]) { railing(b, [LX - 1.96, z], [LX, z], MF + 0.4, 0, wood('#5c3b26'), rs, 'hand'); railing(b, [LX, z], [m.x1 - 0.3, z], 0, 0, wood('#5c3b26'), rs, 'hand'); }
  // the stair up: 15 risers, oak treads between the wall and the house
  const RL = { rail: wood('#5c3b26'), bal: 'trim' };
  for (let i = 1; i < nU; i++) { const ya = yF + (i - 1) * tw, top = MF + i * rU; b.aabox(TR, SX, top - 0.14, ya - 0.08, SXE, top, ya + tw); b.aabox('white', SX, top - rU, ya, SXE, top - 0.14, ya + 0.06); addFloorRect(SX, ya, SXE, ya + tw, top, rs); }
  b.aabox('white', SX, UF - rU, yT, SXE, UF - 0.5, yT + 0.06);
  { const sh = (y) => MF + ((y - yF) / tw) * rU - 0.3, ya = yF + tw; b.face('white', [V(SX, sh(ya), ya), V(SXE, sh(ya), ya), V(SXE, sh(yT), yT), V(SX, sh(yT), yT)], V(0, -1, 0)); } // its soffit, over the basement stair
  railing(b, [SXE - 0.12, yF], [SXE - 0.12, yT], MF + rU, UF, wood('#5c3b26'), rs, 'hand');
  // the stair down, under it: 12 risers to the new basement's floor
  for (let j = 1; j < nB; j++) { const ya = yT - j * tw, top = MF - j * rB; bb.aabox(ST, SX, top - 0.14, ya - 0.08, SXE, top, ya + tw); bb.aabox('white', SX, top - rB, ya, SXE, top - 0.14, ya + 0.06); addFloorRect(SX, ya, SXE, ya + tw, top, rs); }
  railing(bb, [SXE - 0.12, yT], [SXE - 0.12, yBn], MF, NB + rB, wood('#5c3b26'), rs, 'hand');
  bb.aabox('white', SX - 0.35, NB, yBn - 0.3, SX, MF - 0.9, yT); addSolid(V(SX - 0.35, 0, yBn - 0.3), V(0.35, 0, 0), V(0, 0, yT - yBn + 0.3), NB, MF - 0.9, rs); // the wall beside the lower flight
  // fittings: laundry on the north wall, cubbies on the garage wall, a bench across from the basement door, a coat closet
  const ft = rs + '&furn', K1 = (x, z, r) => new Kit(renoBat(ft, 'f1'), ft).at(x, z, MF, r), KB = (x, z, r) => new Kit(b, rs).at(x, z, MF, r);
  item(KB(65.0, m.y0 + 0.28, 0), (k) => stackedLaundry(k), null, 'stacked washer + dryer');
  item(KB(67.3, m.y0 + 0.28, 0), (k) => laundrySink(k), null, 'laundry sink');
  lockers(KB(64.34, 13.4, 90), 6.2, 4);
  item(K1(65.05, 19.9, 90), (k) => bench(k, 4.5, 1.4, '#8a6a4c'), null, 'bench');
  item(K1(66.6, full ? 29.5 : 26.3, 90), (k) => rug(k, full ? 9 : 4.5, 2.8, '#7c6a58', '#4b4038'));
  const closet = (k, w) => { k.box('rcab', -w / 2, 0, 0, w / 2, 7.3, 2.0); k.box('rcabDoor', -w / 2 - 0.05, 7.3, 0, w / 2 + 0.05, 7.5, 2.1); for (const [a2, c2] of [[-w / 2 + 0.03, -0.02], [0.02, w / 2 - 0.03]]) { shaker(k, a2, c2, 0.4, 7.2, 2.0); pull(k, a2 < 0 ? c2 - 0.15 : a2 + 0.15, 3.6, 2.0, true); } k.solid(-w / 2, 0, w / 2, 2.0, 0, 7.3); };
  item(KB(m.x1 - 0.3, 27.3, -90), (k) => closet(k, 2.6), null, 'coat closet');
  if (full) { lockers(KB(m.x1 - 0.3, 29.0, -90), 6.8, 4); item(K1(66.4, m.y1 - 1.1, 180), (k) => { k.box('blackMatte', -1.3, 0.02, -0.6, 1.3, 0.1, 0.6); for (const [x, c] of [[-0.8, '#6b4a33'], [0, '#2f3d52'], [0.75, '#7a4f44']]) k.box('col:' + c, x - 0.3, 0.1, -0.45, x + 0.3, 0.8, 0.45); }, null, 'boot tray'); }
  // the outside door: one step, a paved pad just above the drive
  { const st = (x0, z0, x1, z1) => { b.aabox('floor:paving', x0, H.grade - 0.3, z0, x1, MF - 0.06, z1); addFloorRect(x0, z0, x1, z1, MF - 0.06, rs); };
    if (full) { st(60.6, 33.9, 63.75, 37.3); exteriorLantern(new Kit(b, rs).at(m.x0 - 0.27, 33.7, 0, -90), MF + 6.6); }
    else { st(64.5, m.y1 + 0.25, 68.3, m.y1 + 3.4); exteriorLantern(new Kit(b, rs).at(68.5, m.y1 + 0.27, 0, 0), MF + 6.6); } }
  for (const [x, z] of [[m.x0, m.y0], [m.x1, m.y0], [m.x0, m.y1]]) b.aabox('extTrim', x - 0.3, H.grade, z - 0.3, x + 0.3, UF, z + 0.3);
  RENO_ROOMS.push({ rs, level: 'f1', room });
  RENO_LABELS.push(...buildLabels(LM, renoGroup(rs, 'f1'), [room]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f1'), l)));
  // ---- second floor, at the rec room's level (three risers below the house's)
  const kN = under(m.y0) - UF, kS = under(m.y1) - UF;
  const L = { ...LV.f2, floor: UF, extBottom: 0, extTop: kN, intTop: 8, ceiling: 8, sill: 2.4, head: 6.4, grille: 'dh', _foot: [], _holes: [] };
  const ys = 27.0, rh = full ? [[m.x0, m.y0], [m.x1, m.y0], [m.x1, ys], [m.x0, ys]] : rect, rc = [[m.x0, ys], [m.x1, ys], [m.x1, m.y1], [m.x0, m.y1]];
  const hall = roleRoom(L, { name: 'Upper Hall (new)', dims: full ? "8'6\" x 22'6\" · level with the rec room, 3 steps up to the primary suite · closets" : "8'6\" x 24'6\" · level with the rec room, 3 steps up to the primary suite · closets", floor: 'oak', wall: 'paint:#f1efe9', poly: rh }, 0, 'lkh' + v);
  const wic = full ? roleRoom(L, { name: 'Walk-in Closet (new)', dims: "8'6\" x 10'6\" · above the entry", floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', poly: rc }, 1, 'lkc' + v) : null;
  const rooms2 = full ? [hall, wic] : [hall];
  const w2 = (w, rooms = rooms2) => { CTX.rooms = rooms; CTX.foot = [rect]; buildWall(L, w); CTX.rooms = null; CTX.foot = null; };
  w2([m.x0, m.y0, m.x1, m.y0, 'e', [], { top: kN, rs }]);
  w2([m.x1, m.y0, m.x1, NY, 'e', [[7.7, 9.9, 'w', { ...w2w, sill: 2.5, head: 5.9 }]], { slope: [under(m.y0), under(NY)], rs }]);
  if (full) {
    w2([m.x1, m.y1, m.x0, m.y1, 'e', [[65.3, 68.0, 'w', { ...win, sill: 3.2, head: 7.3 }], [69.0, 71.7, 'w', { ...win, sill: 3.2, head: 7.3 }]], { top: kS, rs }]);
    w2([m.x0, m.y1, m.x0, 30, 'e', [[32.6, 35.2, 'w', { ...w2w, sill: 3.2, head: 7.3 }]], { slope: [under(m.y1), under(30)], rs }]);
    w2([m.x0, ys, m.x1, ys, 'i', [[65.2, 67.8, 'd', { hinge: 'lo', into: '+y', style: 'panel2' }]], { rs }]);
  } else w2([m.x1, m.y1, m.x0, m.y1, 'e', [], { top: kS, rs }]);
  b2.prism({ top: 'subfloor', bottom: 'ceiling', side: 'white' }, rect, UF - 0.5, UF, [holeU]);
  b2.poly(hall.floorKey, rh, UF + 0.012, [holeU]); if (full) b2.poly(wic.floorKey, rc, UF + 0.012);
  addFloorPoly(rect, [holeU], UF, rs);
  railing(b2, [SX - 0.08, yH], [SX - 0.08, yT], UF, UF, RL, rs, 'square'); railing(b2, [SX - 0.08, yH], [SXE, yH], UF, UF, RL, rs, 'square', false);
  // three risers up to the primary suite's door (the house's floor is 1.7 ft above the rec room's)
  { const top = H.f2 - 0.02, n = 3, r = (top - UF) / n, sb = (x0, x1, y) => { b2.aabox(ST, x0, UF, 23.1, x1, y, 26.3); addFloorRect(x0, 23.1, x1, 26.3, y, rs); };
    sb(71.3, 72.7, top); sb(70.4, 71.3, top - r); sb(69.5, 70.4, top - 2 * r);
    for (const z of [23.0, 26.4]) railing(b2, [69.5, z], [72.6, z], UF + r, top, wood('#5c3b26'), rs, 'hand'); }
  // inside faces: the garage's gable (its doorway at y = 15.6-18.4) and the house's old gable (the suite's door at 23.4-26)
  const lin2 = (x, nx, ya, yb, lo = UF) => { for (let a = ya; a < yb - 0.01; a += 0.5) { const c = Math.min(yb, a + 0.5), ha = UF + cAt(a) - 0.03, hc = UF + cAt(c) - 0.03; if (Math.max(ha, hc) <= lo) continue; b2.face(PAINT2, [V(x, lo, a), V(x, lo, c), V(x, Math.max(lo, hc), c), V(x, Math.max(lo, ha), a)], V(nx, 0, 0)); } };
  lin2(64.3, 1, m.y0 + 0.25, 15.5); lin2(64.3, 1, 18.5, gy); lin2(64.3, 1, 15.5, 18.5, UF + 6.95);
  lin2(72.7, -1, NY, 23.3); lin2(72.7, -1, 26.1, m.y1 - 0.25); lin2(72.7, -1, 23.3, 26.1, H.f2 + 6.85);
  // ceiling (with the roof, so the floor views look in from above): flat at 8 ft, following the roof down to the knee walls
  for (let a = m.y0; a < m.y1 - 0.01; a += 0.5) { const c = Math.min(m.y1, a + 0.5); br.face('ceiling', [V(m.x0, UF + cAt(a), a), V(m.x1, UF + cAt(a), a), V(m.x1, UF + cAt(c), c), V(m.x0, UF + cAt(c), c)], V(0, -1, 0)); }
  // the roof: the garage's two planes (K) or the house's (L), and the pieces of gable that show above the other roof
  const gTop = (y) => gU(y) + ROOFT, hTop = (y) => hU(y) + ROOFT, und = (x, y) => under(y) - 0.02;
  if (full) {
    roofMass(br, [[m.x0 - 0.3, m.y0 - 1], [m.x1 + 0.02, m.y0 - 1], [m.x1 + 0.02, m.y1 + 1.1], [m.x0 - 0.3, m.y1 + 1.1]], [{ o: [0, REAR.y0], up: [0, 1], h0: KR + ROOFT + 0.08, p: pr }, { o: [0, REAR.y1], up: [0, -1], h0: KR + ROOFT + 0.08, p: pr }], { skip: [1] });
    gableFill(br, [m.x0, m.y0], [m.x0, 30], (x, y) => Math.min(und(x, y), gTop(y) - 0.3), und, 'siding', 52, 'white');
  } else {
    roofMass(br, [[63.9, 3], [m.x1, 3], [m.x1, 31], [63.9, 31]], [{ o: [0, 4], up: [0, 1], h0: GK + ROOFT + 0.08, p: pg }, { o: [0, 30], up: [0, -1], h0: GK + ROOFT + 0.08, p: pg }], { skip: [1, 3] }); // (a hair over the garage's roof, so its old rake trim is covered)
    gableFill(br, [m.x1, 30], [m.x1, NY], (x, y) => Math.min(und(x, y), hTop(y) - 0.3), und, 'siding', 40, 'white');
    b2.aabox('extTrim', m.x1 - 0.1, GK - 0.5, m.y1, m.x1 + 0.12, GK + 0.1, 31); // (the eave runs a foot past the wall, to the garage's line)
    // two roof windows in the south slope: under this roof the side walls are too low for windows
    for (const xa of [65.6, 69.0]) { const ya = 20.6, yb = 23.6, xb = xa + 2.2, t = (y) => gTop(y) + 0.14, nS = V(0, 1, pg).normalize();
      br.face('col:#2b2d30', [V(xa - 0.15, t(ya - 0.15) - 0.02, ya - 0.15), V(xb + 0.15, t(ya - 0.15) - 0.02, ya - 0.15), V(xb + 0.15, t(yb + 0.15) - 0.02, yb + 0.15), V(xa - 0.15, t(yb + 0.15) - 0.02, yb + 0.15)], nS);
      br.face('glass', [V(xa, t(ya), ya), V(xb, t(ya), ya), V(xb, t(yb), yb), V(xa, t(yb), yb)], nS);
      br.face('col:#f6f9fc', [V(xa, UF + 7.97, ya), V(xb, UF + 7.97, ya), V(xb, UF + 7.97, yb), V(xa, UF + 7.97, yb)], V(0, -1, 0)); }
  }
  for (const [x, z, y] of [[m.x0, m.y0, m.y0], [m.x1, m.y0, m.y0], ...(full ? [[m.x0, m.y1, m.y1]] : [])]) b2.aabox('extTrim', x - 0.3, UF, z - 0.3, x + 0.3, under(y), z + 0.3);
  for (const z of [m.y0 + 4.5, 11, 17, 21, ...(full ? [30, 35] : [25])]) recessed(new Kit(b2, rs).at(66.8, z, 0, 0), UF + cAt(z) - 0.02);
  // built-in closets down the garage side of the hall, either side of the rec room's doorway; (L) the walk-in closet
  const ft2 = rs + '&furn', K2 = (x, z, r) => new Kit(renoBat(ft2, 'f2'), ft2).at(x, z, UF, r), KW = (x, z, r) => new Kit(b2, rs).at(x, z, UF, r);
  const builtIn = (k, len, n) => { k.box('rcab', 0, 0, 0, len, 7.3, 2.0); k.box('rcabDoor', -0.04, 7.3, 0, len + 0.04, 7.5, 2.1); const w = len / n; for (let i = 0; i < n; i++) { shaker(k, i * w + 0.03, (i + 1) * w - 0.03, 0.35, 7.2, 2.0); pull(k, i % 2 ? i * w + 0.18 : (i + 1) * w - 0.18, 3.6, 2.0, true); } k.solid(0, 0, len, 2.0, 0, 7.3); };
  let yLo = m.y0 + 0.5, yHi = full ? ys - 0.3 : m.y1 - 0.5; while (cAt(yLo) < 7.6) yLo += 0.1; while (cAt(yHi) < 7.6) yHi -= 0.1; // (as far as the ceiling clears them)
  item(KW(64.32, 15.1, 90), (k) => builtIn(k, 15.1 - yLo, 4), null, 'linen closets');
  item(KW(64.32, yHi, 90), (k) => builtIn(k, yHi - 18.9, 4), null, 'built-in closets');
  item(K2(66.6, m.y0 + 1.1, 0), (k) => bench(k, 4.2, 1.4, '#8a6a4c'), null, 'window bench');
  item(K2(67.6, 20.8, 90), (k) => rug(k, 7, 2.4, '#b9a595', '#7a5d52'));
  if (!full) item(K2(68.2, m.y1 - 0.4, 180), (k) => dresser(k, 4, { color: '#efece6', front: '#f4f2ec', h: 3.2 }), null, 'dresser');
  if (full) {
    item(K2(m.x0 + 0.3, 33.2, 90), (k) => closetRun(k, 5.8, 3), null, 'hanging');
    item(K2(m.x1 - 0.3, 28.2, -90), (k) => closetRun(k, 7.6, 11), null, 'hanging');
    item(K2(68.5, m.y1 - 0.4, 180), (k) => dresser(k, 4, { color: '#efece6', front: '#f4f2ec', h: 3.2 }), null, 'dresser');
  }
  for (const r2 of rooms2) RENO_ROOMS.push({ rs, level: 'f2', room: r2 });
  RENO_LABELS.push(...buildLabels(L, renoGroup(rs, 'f2'), rooms2).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f2'), l)));
  // ---- basement: dug with the connector's foundation. With the mudroom's floor down at the garage's level its slab is
  // 1.3 ft below the house's, to keep 6'10" under the joists; the way through the old wall (data.js) is under the pantry
  // landing, with two steps down on this side
  const hB = MF - 0.9 - NB, LB = { ...LV.b, floor: NB, extTop: hB, intTop: hB, ceiling: hB, _foot: [], _holes: [] }, bx0 = m.x0 + 0.3;
  const rb = [[bx0, m.y0], [m.x1, m.y0], [m.x1, m.y1], [bx0, m.y1]];
  const cellar = roleRoom(LB, { name: 'Basement (new)', dims: full ? "8' x 33' · storage · 6'10\" clear · 2 steps down from the house's" : "8' x 24'6\" · storage · 6'10\" clear · 2 steps down from the house's", floor: 'concrete', wall: 'block', bare: true, poly: rb }, 0, 'lkb' + v);
  const wb = (w) => { CTX.rooms = [cellar]; CTX.foot = [rb]; buildWall(LB, w); CTX.rooms = null; CTX.foot = null; };
  wb([bx0, m.y0, m.x1, m.y0, 'e', [], { rs }]); wb([m.x1, m.y0, m.x1, NY, 'e', [], { rs }]); wb([m.x1, m.y1, bx0, m.y1, 'e', [], { rs }]); wb([bx0, m.y1, bx0, m.y0, 'e', [], { rs }]);
  bb.prism({ top: 'floor:concrete', side: 'foundation' }, rb, NB - 0.5, NB); addFloorPoly(rb, [], NB, rs);
  bb.aabox('foundation', m.x1 - 0.5, NB, NY, m.x1 - 0.02, H.basement, o0); bb.aabox('foundation', m.x1 - 0.5, NB, o1, m.x1 - 0.02, H.basement, m.y1 - 0.3); // the old footing, left standing on its bench
  { const mid = (NB + H.basement) / 2; bb.aabox('floor:concrete', 71.9, NB, o0, m.x1 + 0.3, H.basement, o1); addFloorRect(71.9, o0, m.x1 + 0.35, o1, H.basement, rs); bb.aabox('floor:concrete', 71.1, NB, o0, 71.9, mid, o1); addFloorRect(71.1, o0, 71.9, o1, mid, rs); }
  const KC = (x, z, r) => new Kit(renoBat(ft, 'b'), ft).at(x, z, NB, r);
  for (const z of full ? [8, 16, 31] : [8, 16]) item(KC(bx0 + 0.3, z + 3.5, 90), (k) => shelving(k, 7, 1.6, 6.2), null, 'storage shelves');
  RENO_ROOMS.push({ rs, level: 'b', room: cellar });
  RENO_LABELS.push(...buildLabels(LB, renoGroup(rs, 'b'), [cellar]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'b'), l)));
}

// ------------------------------------------------------------------ breezeway + footbridge (garage <-> mudroom / office)
// One covered walk: pavers, posts, a small gable roof. `leg` = [x, z] of a door off its line (garage A).
function breezeway(tag, x0, x1, zc, leg) {
  const b = renoBat(tag, 'site'), w = 5.6;
  const walk = [[x0, zc - w / 2 + 0.3], [x1, zc - w / 2 + 0.3], [x1, zc + w / 2 - 0.3], [x0, zc + w / 2 - 0.3]];
  b.poly('pavers', walk, G + 0.06); addFloorPoly(walk, [], G + 0.06, tag);
  if (leg) { const [dx, dz] = leg, l2 = [[dx - 2.5, zc], [dx + 2.5, zc], [dx + 2.5, dz - 0.3], [dx - 2.5, dz - 0.3]]; b.poly('pavers', l2, G + 0.06); addFloorPoly(l2, [], G + 0.06, tag); }
  // posts, beams, a little gable roof with the house's shingles; scroll brackets like the porch
  const eave = G + 8.4, n = Math.max(1, Math.round((x1 - x0) / 8.5));
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
    const x = x0 + 0.4 + ((x1 - x0 - 0.8) * i) / n, z = zc + s * (w / 2 - 0.3);
    b.aabox('extTrim', x - 0.25, G, z - 0.25, x + 0.25, eave, z + 0.25); b.aabox('extTrim', x - 0.32, G, z - 0.32, x + 0.32, G + 0.7, z + 0.32);
    for (let j = 0; j < 3; j++) for (const sx of [-1, 1]) if ((sx < 0 && i > 0) || (sx > 0 && i < n)) b.aabox('extTrim', x + sx * (0.25 + j * 0.22) - 0.11, eave - 0.3 - (2 - j) * 0.22, z - 0.05, x + sx * (0.25 + j * 0.22) + 0.11, eave - 0.3, z + 0.05);
    addSolid(V(x - 0.25, 0, z - 0.25), V(0.5, 0, 0), V(0, 0, 0.5), G, eave, tag);
  }
  for (const s of [-1, 1]) b.aabox('extTrim', x0, eave - 0.3, zc + s * (w / 2 - 0.3) - 0.2, x1, eave + 0.25, zc + s * (w / 2 - 0.3) + 0.2);
  roofMass(b, [[x0 - 0.6, zc - w / 2 - 0.6], [x1 + 0.2, zc - w / 2 - 0.6], [x1 + 0.2, zc + w / 2 + 0.6], [x0 - 0.6, zc + w / 2 + 0.6]], [{ o: [0, zc - w / 2], up: [0, 1], h0: eave + 0.6, p: 8 / 12 }, { o: [0, zc + w / 2], up: [0, -1], h0: eave + 0.6, p: 8 / 12 }], { gutter: false });
  b.poly('col:#b9c7c4', walk, eave + 0.2, [], true);
}
// Routes: rtM = the middle one (garage side door near the drive -> the mudroom's west door, or pavers on to mudN's south
// door), rtN = along the north side in line with the house's north wall (garages B, C, D: door at y = 13.5).
function buildLinks() {
  for (const id of ['A', 'B', 'C', 'D', 'J', 'K', 'L', 'M', 'O', 'P', 'Q']) {
    const gg = garageGeom(id), g = GAR[id], tm = `gar:${id}&rtM`, E = g.face === 'E';
    const [dx, dz] = gg.door, zc = E ? 23.6 : dz, x0 = E ? dx - 2.5 : dx + 0.3, x1 = MUD.x0 - 0.3, xw = MUDW.x0 - 0.3;
    breezeway(tm, x0, xw, zc, E ? gg.door : null); breezeway(`${tm}&not:mudAW`, xw, x1, zc, null);
    { const t = `${tm}&mudN`, bp = renoBat(t, 'site'), za = Math.max(zc - 2.5, MUDN.y1 + 0.3), ext = [[x1, za], [67.8, za], [67.8, za + 4.6], [x1, za + 4.6]]; bp.poly('pavers', ext, G + 0.058); addFloorPoly(ext, [], G + 0.058, t); }
    // without the mudroom: a paver path on around the deck to the back entry door
    { const t = `${tm}&off:mud`; ribbon(renoBat(t, 'site'), 'pavers', [[x1, zc], [64.5, 27], [63.5, 33], [66, 38.2], [70, 40.2]], 4, G + 0.055, t); }
    if (E) continue;
    breezeway(`gar:${id}&rtN&mudN`, g.x1 + 0.3, MUDN.x0 - 0.3, HALL.door);
    breezeway(`gar:${id}&rtN&off:mud`, g.x1 + 0.3, 65.5, HALL.door);
    { const t = `gar:${id}&rtN&off:mud`; ribbon(renoBat(t, 'site'), 'pavers', [[65.3, HALL.door], [64.4, 21], [63.6, 28], [63.8, 34], [66, 38.2], [70, 40.2]], 4, G + 0.055, t); }
    // footbridge from the rec room's gable door to the office door: lands on the deck, or on the mudroom's roof deck
    for (const [mud, xe] of [['off:mud', DECK.x0], ['mudA', MUD.x0 - 0.5], ['mudN', MUDN.x0 - 0.5]]) {
      const bt = `gar:${id}&brg&${mud}`, bb = renoBat(bt, 'f2'), [bx, bz] = gg.bridge, a = [bx + 0.25, bz], e = [xe, 24.6], ya = gg.UF - 0.02, ye = H.f2 - 0.08;
      const L = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / L, uz = (e[1] - a[1]) / L, hw = 2.1;
      bb.box({ def: 'extTrim', pv: 'col:#8b8478' }, V(a[0] + uz * hw, ya - 0.7, a[1] - ux * hw), V(e[0] - a[0], ye - ya, e[1] - a[1]), V(0, 0.7, 0), V(-uz * 2 * hw, 0, ux * 2 * hw));
      const steps = Math.ceil(L / 1.5);
      for (let i = 0; i < steps; i++) { const s0 = (i / steps) * L, s1 = ((i + 1) / steps) * L, q = (s) => [[a[0] + ux * s + uz * hw, a[1] + uz * s - ux * hw], [a[0] + ux * s - uz * hw, a[1] + uz * s + ux * hw]]; const [p0, p1] = q(s0), [p3, p2] = q(s1); addFloorPoly([p0, p1, p2, p3], [], ya + ((ye - ya) * (i + 0.5)) / steps, bt); }
      const WR = { rail: 'extTrim', bal: 'extTrim' };
      for (const s of [-1, 1]) railing(bb, [a[0] + uz * s * (hw - 0.15), a[1] - ux * s * (hw - 0.15)], [e[0] + uz * s * (hw - 0.15), e[1] - ux * s * (hw - 0.15)], ya, ye, WR, bt, 'square', true, 3.0);
      // covered: posts off the deck, a beam each side and a small gable roof that follows the walkway's slope
      { const rb = renoBat(bt, 'roof'), Hp = 7.3, np = Math.max(2, Math.round(L / 6.5)), dir = V(e[0] - a[0], ye - ya, e[1] - a[1]);
        for (const s of [-1, 1]) {
          const ox = uz * s * (hw - 0.15), oz = -ux * s * (hw - 0.15);
          for (let i = 0; i <= np; i++) { const f = (i + 0.04 * (i === 0) - 0.04 * (i === np)) / np, x = a[0] + ux * L * f + ox, z = a[1] + uz * L * f + oz, y = ya + (ye - ya) * f; bb.aabox('extTrim', x - 0.17, y, z - 0.17, x + 0.17, y + Hp, z + 0.17); }
          bb.box('extTrim', V(a[0] + ox - Math.abs(uz) * 0.15, ya + Hp - 0.5, a[1] + oz - Math.abs(ux) * 0.15), dir, V(0, 0.5, 0), V(Math.abs(uz) * 0.3, 0, Math.abs(ux) * 0.3));
          // one roof slope: from the eave (0.7 ft past the posts) up to the ridge over the centerline
          const ex = uz * s * (hw + 0.7), ez = -ux * s * (hw + 0.7);
          rb.box({ def: 'extTrim', pv: 'shingle', nv: 'col:#b9c7c4' }, V(a[0] + ex - ux * 0.4, ya + Hp - 0.25, a[1] + ez - uz * 0.4), dir.clone().multiplyScalar((L + 0.8) / L), V(0, 0.3, 0), V(-ex, 1.9, -ez));
        }
        for (const f of [0, 1]) rb.face('scallop', [V(a[0] + ux * L * f + uz * (hw + 0.2), ya + (ye - ya) * f + Hp, a[1] + uz * L * f - ux * (hw + 0.2)), V(a[0] + ux * L * f - uz * (hw + 0.2), ya + (ye - ya) * f + Hp, a[1] + uz * L * f + ux * (hw + 0.2)), V(a[0] + ux * L * f, ya + (ye - ya) * f + Hp + 1.75, a[1] + uz * L * f)], V(f ? ux : -ux, 0, f ? uz : -uz));
      }
      // two trestle posts under the span
      for (const f of [0.34, 0.68]) for (const s of [-1, 1]) { const x = a[0] + ux * L * f + uz * s * 1.6, z = a[1] + uz * L * f - ux * s * 1.6, top = ya + (ye - ya) * f - 0.7; bb.aabox('extTrim', x - 0.25, G, z - 0.25, x + 0.25, top, z + 0.25); addSolid(V(x - 0.25, 0, z - 0.25), V(0.5, 0, 0), V(0, 0, 0.5), G, top, bt); }
    }
  }
}

// ------------------------------------------------------------------ yard plans
function soloStove(k) { // stainless smokeless fire pit (27" across) on its stand, centered
  k.cyl('col:#55524d', 0, 0, 1.25, 1.25, 0, 0.12, 20);
  k.cyl('steel', 0, 0, 1.12, 1.12, 0.12, 1.5, 24);
  k.cyl('col:#2a2927', 0, 0, 1.0, 1.0, 1.5, 1.52, 24);
  k.cyl('steel', 0, 0, 1.16, 1.16, 1.36, 1.52, 24, 1, false);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; k.cbox('col:#3a3936', Math.cos(a) * 1.125, Math.sin(a) * 1.125, 0.09, 0.09, 0.3, 0.38); }
  for (const [x, z, r2] of [[0.2, 0.1, 20], [-0.3, 0.2, 70], [0.05, -0.3, 130]]) { const q = new Kit(k.bat, k.tag).at(k.P(x, 0, z).x, k.P(x, 0, z).z, k.oy + 1.42, r2); q.box(wood('#5b4332'), -0.7, 0, -0.12, 0.7, 0.24, 0.12); }
  k.cyl('bulb', 0, 0, 0.55, 0.15, 1.6, 2.3, 8);
  k.solid(-1.15, -1.15, 1.15, 1.15, 0, 1.5);
}
function firePitArea(tag, cx, cz, R, chairs = 5) {
  const b = renoBat(tag, 'site'), ftag = tag + '&furn', fb = renoBat(ftag, 'site');
  const ring = (r, n = 36) => [...Array(n)].map((_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cz + Math.sin((i / n) * Math.PI * 2) * r]);
  b.poly('col:#b3aa98', ring(R), G + 0.07); b.poly('col:#6f6b62', ring(R + 0.3), G + 0.05);
  addFloorPoly(ring(R + 0.3, 16), [], G + 0.07, tag);
  b.poly('pavers', ring(2.6, 20), G + 0.09);
  item(new Kit(fb, ftag).at(cx, cz, G + 0.09, 0), (k) => soloStove(k), null, 'Solo Stove fire pit');
  for (let i = 0; i < chairs; i++) {
    const a = ((i + 0.5) / chairs) * Math.PI * 2, x = cx + Math.cos(a) * (R - 2.6), z = cz + Math.sin(a) * (R - 2.6);
    item(new Kit(fb, ftag).at(x, z, G + 0.07, (Math.atan2(cx - x, cz - z) * 180) / Math.PI), (k) => swap(k, { glb: 'Chair44' }, (h) => adirondack(h, i % 2 ? '#f1efe9' : '#6e2a2a')));
  }
  // firewood rack and two stump tables
  { const k = new Kit(b, tag).at(cx + R * 0.72, cz - R * 0.72, G, 45); for (const x of [-1.6, 1.6]) k.box('black', x - 0.05, 0, -0.5, x + 0.05, 3, 0.5); k.box('black', -1.6, 0.2, -0.5, 1.6, 0.3, 0.5); for (let r2 = 0; r2 < 4; r2++) for (let c = 0; c < 7; c++) k.cyl(wood(r2 % 2 ? '#8a6a48' : '#6f5238'), -1.3 + c * 0.44, 0, 0.2, 0.2, 0.3 + r2 * 0.42, 0.7 + r2 * 0.42, 8); k.solid(-1.6, -0.5, 1.6, 0.5, 0, 2.2); }
  // string lights on four posts
  const posts = [0.25, 0.75, 1.25, 1.75].map((f) => [cx + Math.cos(f * Math.PI) * (R + 0.6), cz + Math.sin(f * Math.PI) * (R + 0.6)]);
  for (const [x, z] of posts) { b.aabox(wood('#4a3a2c'), x - 0.15, G, z - 0.15, x + 0.15, G + 9.5, z + 0.15); addSolid(V(x - 0.15, 0, z - 0.15), V(0.3, 0, 0), V(0, 0, 0.3), G, G + 9.5, tag); }
  posts.forEach(([x, z], i) => { const [x2, z2] = posts[(i + 1) % 4]; for (let j = 1; j < 9; j++) { const t = j / 9, sag = Math.sin(t * Math.PI) * 1.1; b.aabox('bulb', x + (x2 - x) * t - 0.09, G + 9.2 - sag, z + (z2 - z) * t - 0.09, x + (x2 - x) * t + 0.09, G + 9.4 - sag, z + (z2 - z) * t + 0.09); } });
  label(tag, 'Fire pit', 'Solo Stove · Adirondack chairs · pea gravel', cx, cz + 2);
}
function playArea(tag, cx, cz, w, d, rot) {
  const b = renoBat(tag, 'site');
  const kk = new Kit(b, tag).at(cx, cz, G, rot);
  kk.prism({ top: 'mulch', side: 'cedar' }, [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], 0, 0.12);
  for (const [x0, z0, x1, z1] of [[-w / 2 - 0.3, -d / 2 - 0.3, w / 2 + 0.3, -d / 2], [-w / 2 - 0.3, d / 2, w / 2 + 0.3, d / 2 + 0.3], [-w / 2 - 0.3, -d / 2, -w / 2, d / 2], [w / 2, -d / 2, w / 2 + 0.3, d / 2]]) kk.box('cedar', x0, 0, z0, x1, 0.45, z1);
  const k = new Kit(b, tag).at(cx, cz, G + 0.1, rot + 90);
  const Wd = 'cedar', fx = -6.0;
  for (const x of [fx - 2.5, fx + 2.5]) for (const z of [-2.5, 2.5]) k.cbox(Wd, x, z, 0.33, 0.33, 0, 10.2);
  k.box(Wd, fx - 2.6, 4.8, -2.6, fx + 2.6, 5.05, 2.6);
  for (const z of [-2.5, 2.5]) for (let y = 5.3; y < 7.6; y += 0.45) k.box(Wd, fx - 2.5, y, z - 0.05, fx + 2.5, y + 0.3, z + 0.05);
  k.box(Wd, fx - 2.5, 5.05, -2.5, fx - 2.45, 7.6, 2.5);
  k.prof('col:#6e2a2a', [[-3.1, 10.0], [3.1, 10.0], [0, 12.4]], fx - 3.0, fx + 3.0);
  for (let y = 0.9; y < 4.8; y += 0.95) k.box(Wd, fx + 2.55, y, -1.0, fx + 2.75, y + 0.15, 1.0);
  k.box(Wd, fx + 2.55, 0, -1.1, fx + 2.75, 5.0, -0.95); k.box(Wd, fx + 2.55, 0, 0.95, fx + 2.75, 5.0, 1.1);
  b.box('col:#3f9a46', k.P(fx - 1.0, 4.85, 2.6), k.ez().multiplyScalar(Math.min(8.0, w / 2 - 3.2)).add(V(0, -4.7, 0)), V(0, 0.15, 0), k.ex().multiplyScalar(2.0));
  k.box(Wd, fx + 2.5, 8.6, -0.25, 8.6, 9.1, 0.25);
  for (const s of [-1, 1]) b.box(Wd, k.P(8.4, 0, s * 3.0), k.ez().multiplyScalar(-s * 2.8).add(V(0, 8.9, 0)), k.ex().multiplyScalar(0.33), k.ez().multiplyScalar(0.33));
  for (const [x, kind] of [[0.2, 'swing'], [3.2, 'swing'], [6.2, 'glider']]) {
    for (const dz of [-0.75, 0.75]) k.box('col:#8c8c8c', x - 0.03, 1.8, dz - 0.03, x + 0.03, 8.6, dz + 0.03);
    k.box(kind === 'swing' ? 'col:#1e1e1e' : 'col:#2f6fbf', x - 0.4, 1.6, -0.85, x + 0.4, 1.8, 0.85);
  }
  k.solid(fx - 2.8, -2.8, fx + 2.8, 2.8, 0, 10);
  label(tag, 'Play area', 'play fort · slide · swings', cx, cz);
}
function pergolaPatio(tag, cx, cz, w, d) {
  const b = renoBat(tag, 'site'), ftag = tag + '&furn', fb = renoBat(ftag, 'site'), y = G + 0.12;
  const poly = [[cx - w / 2, cz - d / 2], [cx + w / 2, cz - d / 2], [cx + w / 2, cz + d / 2], [cx - w / 2, cz + d / 2]];
  b.prism({ top: 'pavers', side: 'foundation' }, poly, G - 0.1, y); addFloorPoly(poly, [], y, tag);
  pergola(new Kit(b, tag).at(cx, cz, y, 0), -w / 2 + 1, w / 2 - 1, -d / 2 + 1, d / 2 - 1, 8.4);
  const t = new Kit(fb, ftag).at(cx, cz, y, 0);
  for (const [px, pz, r2] of swap(t, { glb: 'Table03', w: 6, d: 3.4, h: 2.5 }, (h) => diningTable(h, 6, 3.4, { color: '#5a5148' }))) { const p = t.P(px, 0, pz); swap(new Kit(fb, ftag).at(p.x, p.z, y, r2), { glb: 'Chair04' }, (h) => patioChair(h)); }
  label(tag, 'Dining pergola', 'pavers · cedar pergola · string lights', cx, cz);
}
function gardenBeds(tag, list) {
  const b = renoBat(tag, 'site');
  for (const [x, z, rot] of list) { const k = new Kit(b, tag).at(x, z, G, rot); k.box('cedar', -4, 0, -1.6, 4, 1.3, 1.6); k.box('col:#4a3628', -3.85, 1.0, -1.45, 3.85, 1.2, 1.45); for (let i = 0; i < 9; i++) k.cyl('col:#4c7a3a', -3.3 + i * 0.82, i % 2 ? 0.5 : -0.5, 0.3, 0.12, 1.2, 1.9 + (i % 3) * 0.3, 6); k.solid(-4, -1.6, 4, 1.6, 0, 1.3); }
}
function label(tag, name, dims, x, z) {
  const L = { ...LV.f1, id: 'site' };
  RENO_LABELS.push(...buildLabels(L, renoGroup(tag, 'site'), [{ name, dims, pts: [[x - 3, z - 3], [x + 3, z - 3], [x + 3, z + 3], [x - 3, z + 3]], y: G + 1 }]).map((l) => ((l.userData.rs = tag), (l.userData.level = 'ext'), l)));
}
// Where things go depends on which garage is there: [fire pit near the house, fire pit in the far corner,
// play area for plan A, play area for plan B, pergola, garden beds, hedge line]
const ZONES = {
  0: { fire: [49.5, 11.5, 7.2], fire2: [15, 54, 6.5], play: [30, 57.5, 24, 13, 0], play2: [49, 11.5, 20, 14, 0], perg: [55, 58.5, 13, 10], beds: [[44, 4.2, 0], [54, 4.2, 0]] },
  A: { fire: [45, 12.5, 7.5], fire2: [13.5, 13, 6.5], play: [16, 13.5, 22, 15, 0], play2: [45, 12, 22, 15, 0], perg: [58, 60.6, 13, 9], beds: [[30, 4.2, 0], [40, 4.2, 0]] },
  B: { fire: [53.5, 12, 6.3], fire2: [18, 58.6, 5.4], play: [26, 58.6, 26, 10.5, 0], play2: [53.5, 12, 13, 18, 90], perg: [52, 58.6, 13, 9.5], beds: [[49, 3.6, 0], [58, 3.6, 0]] },
  C: { fire: [50.5, 12.5, 7.2], fire2: [18, 58.6, 5.4], play: [26, 58.6, 26, 10.5, 0], play2: [51, 12, 18, 15, 0], perg: [52, 58.6, 13, 9.5], beds: [[42, 3.6, 0], [51.5, 3.6, 0]] },
  // garage D sits 10 ft off the mudroom: the yard is the strip south of the drive and the 13 ft behind the garage
  D: { fire: [51, 58.8, 5.4], fire2: [6.6, 10.5, 4.6], play: [24, 58.6, 26, 10.5, 0], play2: [6.6, 27, 11, 18, 90], perg: [33, 58.6, 13, 9.5], beds: [[5.5, 20, 0], [5.5, 26, 0]] },
};
// with the walkway (or the hallway) on the north side, the court between garage and house opens south to the drive:
// the "by the house" pieces move into it
ZONES.E = { fire: [12, 40, 6.3], fire2: [12, 14, 6.3], play: [12, 16, 20, 15, 0], play2: [12, 41, 20, 14, 0], perg: [14, 58.6, 13, 9.5], beds: [[6, 4.2, 0], [16, 4.2, 0]] };
ZONES.Bn = { ...ZONES.B, fire: [53.5, 29, 6.3], play2: [53.5, 28.5, 13, 18, 90] };
ZONES.Cn = { ...ZONES.C, fire: [50.5, 29, 7.2], play2: [51, 28.5, 18, 15, 0] };
// G, H, I (north-west, facing east): the backing pad takes the middle of the north half; the yard is the south-west
// corner behind the lane's end and the strip along the south line
// ... and with the curved drive (drv:far) the south-west is lawn again: play there, the fire pit further east along the south
// line, the dining patio (RECTS.Gc.near) right off the mudroom's west door
ZONES.Gc = { fire: [28, 58.6, 5.4], fire2: [25.5, 58.2, 5.4], play: [14, 50, 20, 15, 0], play2: [52, 31, 13, 11, 0], perg: [54, 16, 13, 10], beds: [[6, 40, 0], [16, 40, 0]] };
// ... and with the old drive kept (drv:old) the lane runs diagonally through the middle: the same, with the second play spot south of it
ZONES.Go = { ...ZONES.Gc, play2: [47, 57, 13, 11, 0] };
ZONES.G = { fire: [50, 59.3, 5.4], fire2: [13, 57.5, 5.4], play: [14, 51, 20, 15, 0], play2: [38, 59.2, 22, 10.5, 0], perg: [33, 58.6, 13, 9.5], beds: [[6, 40, 0], [16, 40, 0]] };
// J, K, L (south-west, facing east): the whole north half between garage and house stays yard
ZONES.J = { fire: [47, 12.5, 7.2], fire2: [13.5, 13, 6.5], play: [18, 15, 22, 15, 0], play2: [45, 12, 22, 15, 0], perg: [46, 28, 13, 10], beds: [[30, 4.2, 0], [40, 4.2, 0]] };
const YARD_SETS = [['0', 'gar:0', '0'], ['A', 'gar:A', 'A'], ['B', 'gar:B&not:ncourt', 'B'], ['B', 'gar:B&ncourt', 'Bn'], ['C', 'gar:C&not:ncourt', 'C'], ['C', 'gar:C&ncourt', 'Cn'], ['D', 'gar:D', 'D'], ['E', 'gar:E', 'E'], ['F', 'gar:F', 'E'], ['T', 'gar:T', 'E'],
  ['G', 'gar:G&drv:full', 'G'], ['H', 'gar:H&drv:full', 'G'], ['I', 'gar:I&drv:full', 'G'], ['G', 'gar:G&drv:far', 'Gc'], ['H', 'gar:H&drv:far', 'Gc'], ['I', 'gar:I&drv:far', 'Gc'], ['R', 'gar:R&drv:full', 'G'], ['R', 'gar:R&drv:far', 'Gc'], ['G', 'gar:G&drv:old', 'Go'], ['H', 'gar:H&drv:old', 'Go'], ['I', 'gar:I&drv:old', 'Go'], ['R', 'gar:R&drv:old', 'Go'], ['J', 'gar:J', 'J'], ['K', 'gar:K', 'J'], ['L', 'gar:L', 'J'], ['M', 'gar:M', 'J'], ['N', 'gar:N', 'J'], ['O', 'gar:O', 'J'], ['P', 'gar:P', 'J'], ['Q', 'gar:Q', 'J']];
// with the gym addition off the mudroom (on:gymx) the pieces "by the house" move west, clear of it
for (let i = YARD_SETS.length - 1; i >= 0; i--) if (YARD_SETS[i][2] === 'J') { const [gid, gt] = YARD_SETS[i]; YARD_SETS.splice(i, 1, [gid, `${gt}&off:gymx`, 'J'], [gid, `${gt}&on:gymx`, 'Jg']); }
ZONES.Jg = { ...ZONES.J, fire: [40.5, 12.5, 7.2], play2: [38, 12, 20, 15, 0], perg: [42, 30, 13, 9] };
// Each distinct arrangement (zone key) is built once and shown through the derived tag ys:<key> (app.js picks the key
// from YARD_SETS): building every yard again for every garage position took more memory than a phone has.
export { YARD_SETS };
export const LAZY = []; // { tag, fn }: heavy planting that is only generated the first time its tag is shown
const YARD_KEYS = [...new Set(YARD_SETS.map((s) => s[2]))];
function buildYards() {
  for (const zk of YARD_KEYS) {
    const z = ZONES[zk], gt = `ys:${zk}`, gid = zk;
    // A: fire pit courtyard near the house, play area in the far part of the yard
    firePitArea(`yard:A&${gt}`, z.fire[0], z.fire[1], z.fire[2]);
    playArea(`yard:A&${gt}`, ...z.play);
    // B: fire pit in the back corner under the trees, play area close to the house
    firePitArea(`yard:B&${gt}`, z.fire2[0], z.fire2[1], z.fire2[2], z.fire2[2] < 6 ? 4 : 5);
    playArea(`yard:B&${gt}`, ...z.play2);
    // C: garden rooms, no play set: fire pit courtyard, dining pergola, raised beds
    firePitArea(`yard:C&${gt}`, z.fire[0], z.fire[1], z.fire[2]);
    pergolaPatio(`yard:C&${gt}`, ...z.perg);
    gardenBeds(`yard:C&${gt}`, z.beds);
    // planting that comes with every plan: a hedge to screen the fire pit, hydrangeas along the back of the house
    for (const y of ['A', 'B', 'C']) {
      const tag = `yard:${y}&${gt}`, grp = renoGroup(tag, 'site'), P = new Plants();
      const f = y === 'B' ? z.fire2 : z.fire;
      for (let i = 0; i < 6; i++) { const a = Math.PI * (1.15 + i * 0.14); shrub(P, f[0] + Math.cos(a) * (f[2] + 2.2), Math.max(2.2, Math.min(63.5, f[1] + Math.sin(a) * (f[2] + 2.2))), 2.6, 2.6, i % 2 ? 'hydrangea' : 'box', 500 + i + gid.charCodeAt(0)); }
      if (y === 'C') for (const [bx, bz] of z.beds) shrub(P, bx + 6, bz, 2.2, 2.0, 'box', 620 + Math.round(bx));
      P.build(grp);
    }
  }
}


// ---- more yard pieces. Each takes a rectangle [x0, z0, x1, z1] and fits itself into it.
function diningPatio(tag, [x0, z0, x1, z1]) {
  const b = renoBat(tag, 'site'), ftag = tag + '&furn', fb = renoBat(ftag, 'site'), y = G + 0.12;
  const w = Math.min(18, x1 - x0), d = Math.min(15, z1 - z0), cx = x1 - w / 2, cz = (z0 + z1) / 2;
  const poly = rounded([[cx - w / 2, cz - d / 2, 2], [cx + w / 2, cz - d / 2, 2], [cx + w / 2, cz + d / 2, 2], [cx - w / 2, cz + d / 2, 2]]);
  b.prism({ top: 'pavers', side: 'foundation' }, poly, G - 0.1, y); addFloorPoly(poly, [], y, tag);
  const t = new Kit(fb, ftag).at(cx - 1.5, cz + 0.5, y, w > d ? 0 : 90);
  for (const [px, pz, r2] of swap(t, { glb: 'Table03', w: 6.5, d: 3.4, h: 2.5 }, (h) => diningTable(h, 6.5, 3.4, { color: '#6b5a48' }))) { const p = t.P(px, 0, pz); swap(new Kit(fb, ftag).at(p.x, p.z, y, r2), { glb: 'Chair04' }, (h) => patioChair(h)); }
  // umbrella over the table
  { const k = new Kit(b, tag).at(cx - 1.5, cz + 0.5, y, 0); k.cyl('col:#3a3a3a', 0, 0, 0.08, 0.08, 0, 8.2, 8); k.cyl('fab:#e9e2d2', 0, 0, 4.6, 0.2, 7.2, 8.4, 8); }
  // grill station at the edge
  item(new Kit(fb, ftag).at(cx + w / 2 - 1.4, cz - d / 2 + 2.6, y, -90), (k) => { k.box('col:#2b2b2b', -1.4, 0, -1.0, 1.4, 2.9, 1.0); k.box('steel', -1.3, 2.9, -0.95, 1.3, 3.9, 0.95); k.box('col:#8a6a48', -2.6, 2.75, -0.9, -1.4, 2.9, 0.9); k.box('col:#8a6a48', 1.4, 2.75, -0.9, 2.6, 2.9, 0.9); k.solid(-1.4, -1, 1.4, 1, 0, 3.9); }, null, 'grill');
  label(tag, 'Dining patio', 'pavers · table for six · grill', cx, cz);
}
function spaDeck(tag, [x0, z0, x1, z1]) {
  const b = renoBat(tag, 'site'), w = Math.min(15, x1 - x0), d = Math.min(15, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = G + 0.5;
  const k = new Kit(b, tag).at(cx - w / 2, cz - d / 2, G, 0);
  k.box({ def: 'cedar', pv: 'col:#a98863' }, 0, 0, 0, w, 0.5, d); addFloorRect(cx - w / 2, cz - d / 2, cx + w / 2, cz + d / 2, y, tag);
  // hot tub (7 ft square) sunk half into the deck's corner
  k.box('col:#5a4a3c', 0.8, 0.5, d - 7.8, 7.8, 3.0, d - 0.8); k.box('col:#e9e6df', 1.0, 3.0, d - 7.6, 7.6, 3.1, d - 1.0); k.box('col:#4f9fb3', 1.5, 3.02, d - 7.1, 7.1, 3.14, d - 1.5);
  k.solid(0.8, d - 7.8, 7.8, d - 0.8, 0, 3.1);
  for (let i = 0; i < 2; i++) k.box('cedar', 7.8, 0.5, d - 5.5, 8.8 + i * 0.9, 1.3 + (1 - i) * 0.8, d - 3.0);
  // barrel sauna (6 ft across, 7 ft long) with a glass door end
  const sx = w - 7.6, R = 3.2, oct = [...Array(14)].map((_, i) => [3.6 + Math.cos((i / 14) * Math.PI * 2) * R, 0.5 + R + 0.25 + Math.sin((i / 14) * Math.PI * 2) * R]);
  k.prof('cedar', oct, sx, sx + 7, 'col:#8a6a48'); k.box('col:#2f3a3d', sx - 0.04, 1.0, 2.6, sx, 6.2, 4.6);
  for (const x of [sx + 1.2, sx + 5.8]) k.box('col:#4a3a2c', x - 0.25, 0.5, 1.2, x + 0.25, 1.3, 6.0);
  k.solid(sx, 0.5, sx + 7, 6.9, 0, 7.5);
  // slatted privacy screen on the two outer sides, string of planters
  for (let yy = 1.0; yy < 6.6; yy += 0.5) { k.box('cedar', 0, yy, d - 0.15, w, yy + 0.32, d); k.box('cedar', 0, yy, 0, 0.15, yy + 0.32, d); }
  for (const [xx, zz] of [[0.07, 0], [0.07, d], [w, d], [w / 2, d]]) k.cbox('col:#4a3a2c', xx, zz === d ? d - 0.07 : 0.07, 0.3, 0.3, 0.5, 6.9);
  k.solid(0, d - 0.2, w, d, 0, 6.6); k.solid(0, 0, 0.2, d, 0, 6.6);
  label(tag, 'Hot tub + sauna', 'cedar deck · barrel sauna · privacy screen', cx, cz);
}
function bocce(tag, [x0, z0, x1, z1]) { // court along the rectangle's long side
  const b = renoBat(tag, 'site'), long = x1 - x0 >= z1 - z0, len = Math.min(48, (long ? x1 - x0 : z1 - z0) - 1), wd = 9, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const k = new Kit(b, tag).at(cx, cz, G, long ? 0 : 90);
  k.box('cedar', -len / 2 - 0.4, 0, -wd / 2 - 0.4, len / 2 + 0.4, 0.55, wd / 2 + 0.4); k.box('col:#c9bfa6', -len / 2, 0.3, -wd / 2, len / 2, 0.56, wd / 2);
  for (const [bx, bz, c] of [[len * 0.3, 0.6, '#b33a2f'], [len * 0.33, -1.1, '#b33a2f'], [len * 0.27, 1.8, '#2f5a8b'], [len * 0.36, 0.2, '#2f5a8b'], [len * 0.31, -0.2, '#f1efe9']]) k.cyl('col:' + c, bx, bz, c === '#f1efe9' ? 0.08 : 0.18, 0.02, 0.56, c === '#f1efe9' ? 0.72 : 0.92, 10);
  { const p = k.P(0, 0, 0), a = k.P(-len / 2 - 0.4, 0, -wd / 2 - 0.4), c2 = k.P(len / 2 + 0.4, 0, wd / 2 + 0.4); addFloorRect(Math.min(a.x, c2.x), Math.min(a.z, c2.z), Math.max(a.x, c2.x), Math.max(a.z, c2.z), G + 0.56, tag); void p; }
  // a bench at one end
  k.box('cedar', -len / 2 - 3.2, 1.3, -2.5, -len / 2 - 1.8, 1.5, 2.5); for (const z of [-2.2, 2.2]) k.box('col:#4a3a2c', -len / 2 - 3.1, 0, z - 0.15, -len / 2 - 1.9, 1.3, z + 0.15); k.solid(-len / 2 - 3.2, -2.5, -len / 2 - 1.8, 2.5, 0, 1.5);
  label(tag, 'Bocce court', `${Math.round(len)} × ${wd} ft · crushed stone`, cx, cz);
}
function hoop(tag, x, z, rot) { // basketball hoop on the edge of the apron, backboard facing local +z
  const b = renoBat(tag, 'site'), k = new Kit(b, tag).at(x, z, G, rot);
  k.cbox('col:#2b2b2b', 0, -1.2, 0.5, 0.5, 0, 10.6); k.box('col:#2b2b2b', -0.2, 9.9, -1.2, 0.2, 10.3, 2.0);
  k.box('col:#f4f4f1', -3, 9.0, 2.0, 3, 12.5, 2.12); k.box('col:#c8452f', -1, 9.6, 2.12, 1, 11.1, 2.14); k.box('col:#f4f4f1', -0.9, 9.7, 2.13, 0.9, 11.0, 2.15);
  k.cyl('col:#d8642a', 0, 2.95, 0.78, 0.78, 10.0, 10.06, 16, 1, false); k.cyl('col:#f1efe9', 0, 2.95, 0.74, 0.5, 8.7, 10.0, 12, 1, false);
  k.solid(-0.3, -1.5, 0.3, -0.9, 0, 10.6);
  // painted key on the concrete
  for (const [x0, z0, x1, z1] of [[-6, 2.2, -5.8, 17], [5.8, 2.2, 6, 17], [-6, 16.8, 6, 17]]) k.box('col:#f1efe9', x0, 0.045, z0, x1, 0.055, z1);
  label(tag, 'Hoop', 'on the apron', k.P(0, 0, 9).x, k.P(0, 0, 9).z);
}
function kitchenGarden(tag, [x0, z0, x1, z1]) {
  const b = renoBat(tag, 'site'), w = x1 - x0, d = z1 - z0, cols = Math.max(2, Math.min(3, Math.floor((w - 9) / 5))), rows = Math.max(1, Math.min(3, Math.floor(d / 6)));
  b.poly('col:#b3aa98', [[x0, z0], [x1 - 9.5, z0], [x1 - 9.5, z1], [x0, z1]], G + 0.06);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const k = new Kit(b, tag).at(x0 + 2.6 + i * ((w - 12) / Math.max(1, cols - 1) || 0), z0 + 2.6 + j * ((d - 5.2) / Math.max(1, rows - 1) || 0), G, 90);
    k.box('cedar', -2.2, 0, -1.6, 2.2, 1.3, 1.6); k.box('col:#4a3628', -2.05, 1.0, -1.45, 2.05, 1.2, 1.45);
    for (let q = 0; q < 6; q++) k.cyl(['col:#4c7a3a', 'col:#6a8f3c', 'col:#3f6a33'][(i + j + q) % 3], -1.6 + (q % 3) * 1.6, q < 3 ? -0.7 : 0.7, 0.42, 0.15, 1.2, 1.8 + ((i + q) % 3) * 0.35, 6);
    k.solid(-2.2, -1.6, 2.2, 1.6, 0, 1.3);
  }
  // small greenhouse (8 x 10) at the house end
  { const k = new Kit(b, tag).at(x1 - 4.5, (z0 + z1) / 2, G, 0), gw = 4, gl = Math.min(5, d / 2 - 0.5);
    k.box('foundation', -gw, 0, -gl, gw, 0.5, gl);
    for (const [a, c, e, f] of [[-gw, -gl, -gw + 0.12, gl], [gw - 0.12, -gl, gw, gl], [-gw, -gl, gw, -gl + 0.12], [-gw, gl - 0.12, gw, gl]]) k.box('glass', a, 0.5, c, e, 6.5, f);
    for (const xx of [-gw, gw - 0.15]) for (let zz = -gl; zz <= gl; zz += gl / 2) k.box('extTrim', xx, 0.5, zz - 0.08, xx + 0.15, 6.5, zz + 0.08);
    k.prof('glass', [[-gl, 6.5], [gl, 6.5], [gl, 6.62], [-gl, 6.62]], -gw, gw);
    for (const sg of [-1, 1]) b.box('glass', k.P(sg * gw, 6.5, -gl), k.ez().multiplyScalar(2 * gl), V(0, 0.08, 0), k.ex().multiplyScalar(-sg * gw).add(V(0, 2.6, 0)));
    for (const zz of [-gl, gl - 0.12]) k.prof('extTrim', [[zz, 6.5], [zz + 0.12, 6.5], [zz + 0.12, 6.6], [zz, 6.6]], -gw, gw);
    k.box('extTrim', -0.1, 9.0, -gl, 0.1, 9.2, gl);
    k.box('extTrim', -1.3, 0.5, gl - 0.02, 1.3, 6.4, gl + 0.06); k.box('glass', -1.1, 0.7, gl + 0.02, 1.1, 6.2, gl + 0.08);
    k.solid(-gw, -gl, gw, gl, 0, 6.5); }
  label(tag, 'Kitchen garden', 'raised beds · greenhouse · fruit trees', (x0 + x1) / 2 - 4, (z0 + z1) / 2);
}
function lawnGames(tag, x, z, rot) {
  const b = renoBat(tag, 'site'), k = new Kit(b, tag).at(x, z, G, rot);
  for (const xx of [-6, 6]) k.cbox('extTrim', xx, 0, 0.25, 0.25, 0, 6.5); k.box('extTrim', -6, 6.3, -0.12, 6, 6.55, 0.12);
  for (const xx of [-6, 6]) b.box('extTrim', k.P(xx - 0.1, 0, -4), k.ez().multiplyScalar(4).add(V(0, 6.4, 0)), V(0, 0.15, 0), k.ex().multiplyScalar(0.2));
  for (const [cx2, cz2] of [[-3, 14], [3, 14]]) { b.box('wood:#d9c9a8', k.P(cx2 - 1, 0.25, cz2 - 2), k.ex().multiplyScalar(2), V(0, 0.12, 0), k.ez().multiplyScalar(4).add(V(0, 0.75, 0))); }
}
// rectangles per garage: `near` = the yard by the back of the house, `far` = the other open part; hoop = [x, z, rot]
const RECTS = {
  0: { near: [40, 3, 60.5, 20], far: [5, 46, 44, 64], hoop: [70, 52.3, 180] },
  A: { near: [36, 3, 60.5, 21], far: [4, 4, 31, 22], hoop: [47, 57.2, 180] },
  B: { near: [46.5, 3.2, 60.5, 21], far: [3, 53.2, 60, 64.4], hoop: [26, 52.2, 180] },
  C: { near: [41.5, 3.2, 60.5, 21], far: [3, 53.2, 60, 64.4], hoop: [20, 52.2, 180] },
  D: { near: [42, 53.2, 60, 64.4], far: [2, 4.5, 11.5, 37], hoop: [30, 52.2, 180] },
};
RECTS.E = { near: [3, 32, 22, 50], far: [3, 4.5, 23, 28], hoop: [44, 52.2, 180] };
RECTS.Bn = { ...RECTS.B, near: [46.5, 19.5, 60.5, 37.5] };
RECTS.Cn = { ...RECTS.C, near: [41.5, 19.5, 60.5, 37.5] };
RECTS.G = { near: [42, 53.2, 60, 64.4], far: [3, 39.5, 26, 64.4], hoop: [40, 5.4, 0] };
RECTS.Gc = { near: [50, 6.5, 63, 19], far: [3, 39.5, 30, 64.4], hoop: [38.5, 14.5, 90] };
RECTS.Go = { ...RECTS.Gc };
RECTS.J = { near: [36, 3, 60.5, 21], far: [4, 4, 31, 22], hoop: [47, 57.2, 180] };
RECTS.Jg = { ...RECTS.J, near: [31, 3, 49, 21] };
function buildYardsMore() {
  for (const zk of YARD_KEYS) {
    const z = ZONES[zk], r = RECTS[zk], [fx0, fz0, fx1, fz1] = r.far, gt = `ys:${zk}`;
    // D: dining patio by the house, fire pit out in the yard, open lawn with a goal and cornhole
    diningPatio(`yard:D&${gt}`, r.near);
    firePitArea(`yard:D&${gt}`, z.fire2[0], z.fire2[1], z.fire2[2], z.fire2[2] < 6 ? 4 : 5);
    if (fx1 - fx0 > 30) lawnGames(`yard:D&${gt}`, fx1 - 9, (fz0 + fz1) / 2, 90);
    // E: game yard: hoop on the apron, bocce court, fire pit by the house
    hoop(`yard:E&${gt}`, ...r.hoop);
    bocce(`yard:E&${gt}`, fx1 - fx0 >= fz1 - fz0 ? [fx0, (fz0 + fz1) / 2 - 5, fx1, (fz0 + fz1) / 2 + 5] : r.far);
    firePitArea(`yard:E&${gt}`, z.fire[0], z.fire[1], z.fire[2]);
    // F: spa retreat: hot tub + barrel sauna on a deck by the house, fire pit in the far corner
    spaDeck(`yard:F&${gt}`, r.near);
    firePitArea(`yard:F&${gt}`, z.fire2[0], z.fire2[1], z.fire2[2], z.fire2[2] < 6 ? 4 : 5);
    // G: kitchen garden: beds on gravel + greenhouse by the house, fruit trees, fire pit in the far corner
    kitchenGarden(`yard:G&${gt}`, r.near);
    firePitArea(`yard:G&${gt}`, z.fire2[0], z.fire2[1], z.fire2[2], z.fire2[2] < 6 ? 4 : 5);
    { const tag = `yard:G&${gt}`, grp = renoGroup(tag, 'site'); LAZY.push({ tag, fn: () => { const P = new Plants(); for (let i = 0; i < 3; i++) shadeTree(P, fx0 + (fx1 - fx0) * (0.55 + i * 0.17), fz1 - 3 - (i % 2) * 1.5, { h: 11, R: 4.2, seed: 140 + i, lod: 1, trunk: 3, rt: 0.22, leaders: 3, leaves: ['oval:linden'], card: 1.3, density: 1.5 }); P.build(grp); } }); }
    { const tag = `yard:F&${gt}`, P = new Plants(); for (let i = 0; i < Math.min(5, Math.floor((r.near[3] - r.near[1] - 2) / 3.4) + 1); i++) arborvitae(P, r.near[0] - 1.5, r.near[1] + 2 + i * 3.4, 9, 200 + i); P.build(renoGroup(tag, 'site')); }
  }
}

// ------------------------------------------------------------------ front yard
function buildFront() {
  const rs = 'on:front', b = renoBat(rs, 'site'), grp = renoGroup(rs, 'site');
  // deeper, curved beds around the street gable and north side, and one along the porch
  b.poly('mulch', rounded([[113.9, 12, 2], [121, 10.5, 4], [123, 22, 5], [121.5, 32.6, 4], [114, 32.6]]), G + 0.05);
  b.poly('mulch', rounded([[99.6, 9.8], [113.9, 9.8, 2], [113.9, 15.6], [99.6, 15.6]]), G + 0.05);
  b.poly('mulch', rounded([[111, 38.9], [116.5, 39.4, 2], [116.5, 41.6, 2], [100, 41.4, 1], [100, 38.9]].slice(0, 0).concat([[76, 51.2], [100, 51.4, 1], [100, 53.6, 1], [76, 53.4]])), G + 0.05);
  // brick-paver front walk laid over the concrete one, with a landing at the steps
  ribbon(b, 'pavers', [[113.6, 35.4], [118, 35.5], [126, 36.6], [133.4, 37.3]], 4.6, G + 0.07, rs);
  // white picket fence along the front line with a gate at the walk, returning a few feet up the north line
  const picket = (a, c) => {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l;
    for (const y of [0.7, 2.2]) b.box('extTrim', V(a[0] - uz * 0.04, G + y, a[1] + ux * 0.04), V(ux * l, 0, uz * l), V(0, 0.25, 0), V(uz * 0.08, 0, -ux * 0.08));
    for (let s = 0.2; s < l; s += 0.42) b.box('extTrim', V(a[0] + ux * s - uz * 0.08, G + 0.15, a[1] + uz * s + ux * 0.08), V(ux * 0.24, 0, uz * 0.24), V(0, 2.85, 0), V(uz * 0.07, 0, -ux * 0.07));
    for (const s of [0, l]) b.aabox('extTrim', a[0] + ux * s - 0.2, G, a[1] + uz * s - 0.2, a[0] + ux * s + 0.2, G + 3.5, a[1] + uz * s + 0.2);
    addSolid(V(a[0] - uz * 0.1, 0, a[1] + ux * 0.1), V(ux * l, 0, uz * l), V(uz * 0.2, 0, -ux * 0.2), G, G + 3, rs);
  };
  picket([131.6, 1], [131.6, 34.6]); picket([131.6, 1], [112, 1]);
  // an arbor over the gate
  { const k = new Kit(b, rs).at(131.6, 37.2, G, 0); for (const z of [-2.5, 2.5]) for (const x of [-0.9, 0.9]) k.cbox('extTrim', x, z, 0.3, 0.3, 0, 7.6); for (const z of [-2.5, 2.5]) k.box('extTrim', -1.4, 7.4, z - 0.12, 1.4, 7.8, z + 0.12); for (let x = -1.2; x <= 1.2; x += 0.6) k.box('extTrim', x - 0.08, 7.8, -3.1, x + 0.08, 8.05, 3.1); }
  const P = new Plants();
  // boxwood hedge under the gable windows, white hydrangeas behind and at the corners, columnar evergreens at the house corners
  for (let z = 17.2, i = 0; z < 31.5; z += 2.3, i++) shrub(P, 115.9, z, 2.2, 2.0, 'box', 700 + i);
  for (const [x, z] of [[118.6, 13.5], [119.8, 19], [120.2, 25], [119.6, 30.2], [110.5, 12.2], [105.5, 12.3], [101.2, 12.3]]) shrub(P, x, z, 3.2, 2.9, 'hydrangea', Math.round(x * 7 + z));
  arborvitae(P, 115.2, 14.2, 9, 71); arborvitae(P, 115.4, 33.9, 7, 73);
  for (let x = 78, i = 0; x < 99; x += 3.4, i++) shrub(P, x, 52.4, 2.4, 2.2, i % 2 ? 'hydrangea' : 'box', 760 + i);
  // an ornamental tree (serviceberry) in the north-east lawn
  shadeTree(P, 124.5, 9.5, { h: 16, R: 6.5, seed: 91, lod: 1, trunk: 4.5, rt: 0.3, leaders: 3, leaves: ['oval:linden'], card: 1.5, density: 1.4 });
  P.build(grp);
  label(rs, 'Front garden', 'boxwood + hydrangea beds · picket fence · paver walk', 122, 22);
}

// Planting that comes with the corner garages (G-N): a mulched bed of hydrangeas and boxwood along the wall that faces the
// yard, a pair of boxwoods at the door-wall corner, and (south-west
// ones) the existing red maple kept beside the drive.
// Laundry: the wall around the north end of the basement stair's well is cut down to counter height and the well decked
// over there (the stair is already 6 ft below by then), so the laundry gains a 3'3" x 1'6" counter-height shelf (owner: no more than that, and the stair keeps its width).
function buildNiche() {
  const rs = 'on:niche', b = renoBat(rs, 'f1'), y0 = SHAFT.y0, y1 = SHAFT.yN, x1 = SHAFT.x1;
  b.aabox('col:#eceae4', 73.17, NICHE_H - 0.15, y0 - 0.2, x1 + 0.25, NICHE_H, y1);                      // the counter, capping the cut walls
  b.aabox('white', 73.17, NICHE_H - 0.6, y0 + 0.17, x1 - 0.17, NICHE_H - 0.15, y1);                  // its framing, seen from the stair below
  b.aabox('white', 73.17, NICHE_H, y1 - 0.08, x1 + 0.17, H.ceil1, y1 + 0.17);                        // new wall above the counter, closing the stairwell
  b.aabox('trim', 73.17, NICHE_H, y1 - 0.1, x1 + 0.19, NICHE_H + 0.35, y1 - 0.08);
  addSolid(V(73.17, 0, y0 - 0.2), V(x1 + 0.25 - 73.17, 0, 0), V(0, 0, y1 + 0.17 - y0 + 0.2), 0, NICHE_H, rs);
  const k = new Kit(renoBat(rs + '&furn', 'f1'), rs + '&furn').at(74.9, y1 - 0.2, NICHE_H, 180);
  item(k, (q) => { for (const [x, c] of [[-0.9, '#c9b08a'], [0.3, '#8f9a8a']]) q.soft('col:' + c, x - 0.5, 0, 0.15, x + 0.5, 0.9, 1.1, 0.12); q.cyl('col:#e9e5dc', 1.15, 0.5, 0.18, 0.2, 0, 0.7, 10); }, null, 'baskets');
}
// A gym as an addition to the house, opening off the north mudroom's west door (so it counts as part of the house, not
// toward the detached garage's 720 sq ft). Floor at grade like the mudroom, which gives it a 9'5" ceiling.
function buildGymAdd() {
  const rs = 'mudW&on:gymx', m = MUDN, x0 = 50.5, x1 = m.x0, y0 = m.y0, y1 = 24, b = renoBat(rs, 'f1'), br = renoBat(rs, 'roof');
  const rect = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const LM = { ...LV.f1, floor: ENTRY, extBottom: H.grade - ENTRY, extTop: m.plate - ENTRY, intTop: m.plate - ENTRY, ceiling: m.plate - ENTRY - 0.1, sill: 3.2, head: 6.9, grille: 'dh', _foot: [], _holes: [] };
  const room = roleRoom(LM, { name: 'Gym (new)', dims: "13' x 14' · 9'5\" ceiling · off the mudroom", floor: null, wall: 'paint:#eeece6', poly: rect }, 0, 'gymx');
  const wall = (w) => { CTX.rooms = [room]; CTX.foot = [rect]; buildWall(LM, w); CTX.rooms = null; CTX.foot = null; };
  const win = { g: 'dh', red: true, apron: true }, hi = { ...win, sill: 4.6 };
  wall([x0, y0, x1, y0, 'e', [[52.8, 55.4, 'w', hi], [58.8, 61.4, 'w', hi]], { rs }]);
  wall([x0, y1, x0, y0, 'e', [[12.3, 14.9, 'w', win], [18.6, 21.2, 'w', win]], { rs }]);
  wall([x1, y1, x0, y1, 'e', [[52, 54.8, 'x', { hinge: 'lo', into: '-y', style: 'half', color: RED }], [57.6, 60.2, 'w', win]], { rs }]);
  b.prism({ top: 'col:#22262a', side: 'foundation' }, rect, H.grade - 0.3, ENTRY); addFloorPoly(rect, [], ENTRY, rs);
  b.poly('ceiling', rect, m.plate - 0.1, [], true);
  for (const x of [x0 + 3.5, x1 - 3.5]) for (const z of [y0 + 3.5, y1 - 3.5]) recessed(new Kit(b, rs).at(x, z, 0, 0), m.plate - 0.1);
  for (const [x, z] of [[x0, y0], [x0, y1]]) b.aabox('extTrim', x - 0.3, H.grade, z - 0.3, x + 0.3, m.plate, z + 0.3);
  b.aabox('floor:paving', 51.6, H.grade - 0.2, y1 + 0.25, 55.2, ENTRY - 0.28, y1 + 3.2); addFloorRect(51.6, y1 + 0.25, 55.2, y1 + 3.2, ENTRY - 0.28, rs);
  exteriorLantern(new Kit(b, rs).at(55.6, y1 + 0.27, ENTRY, 0), 6.2);
  const E = m.plate + ROOFT;
  const rf = roofMass(br, [[x0 - 1, y0 - 1], [x1, y0 - 1], [x1, y1 + 1], [x0 - 1, y1 + 1]], [{ o: [0, y0], up: [0, 1], h0: E, p: m.pitch }, { o: [0, y1], up: [0, -1], h0: E, p: m.pitch }], { skip: [1] });
  gableFill(br, [x0, y0], [x0, y1], () => m.plate, (x, y) => rf(x, y) - ROOFT - 0.02, 'siding', 24, 'white');
  gablePeak(br, [x0, y1], [x0, y0], [-1, 0], m.plate, m.pitch, m.plate + 0.55, false);
  const ft = rs + '&furn', K2 = (x, z, r) => new Kit(renoBat(ft, 'f1'), ft).at(x, z, ENTRY, r);
  item(K2(57.3, y0 + 0.45, 0), (k) => powerRack(k)); item(K2(57.3, y0 + 6.6, 0), (k) => liftBench(k));
  item(K2(x0 + 0.5, 16.8, 90), (k) => dumbbellRack(k, 5)); item(K2(61.3, 20.6, 180), (k) => pelotonBike(k)); item(K2(57.6, 20.2, 180), (k) => treadmill(k));
  RENO_ROOMS.push({ rs, level: 'f1', room });
  RENO_LABELS.push(...buildLabels(LM, renoGroup(rs, 'f1'), [room]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f1'), l)));
}
// The north mudroom carried up to the house's rear roof, with a walk-in closet over all of it, entered from the office
// through what was the deck door. Its roof is the house's own low rear gable continued west, so the two read as one.
function buildClosetAbove() {
  const rs = 'mudW&ofc:4', m = MUDN, F2 = H.f2, kr = H.kneeRear, pr = H.pitchRear, b = renoBat(rs, 'f2'), br = renoBat(rs, 'roof');
  const rect = [[m.x0, m.y0], [m.x1, m.y0], [m.x1, m.y1], [m.x0, m.y1]], hAt = (y) => kr + pr * Math.min(y - REAR.y0, REAR.y1 - y);
  const L = { ...LV.f2, floor: F2, extBottom: 0, extTop: kr, intTop: 8, ceiling: 8, sill: 2.4, head: 6.4, grille: 'dh', _foot: [], _holes: [] };
  const room = roleRoom(L, { name: 'Walk-in Closet (new)', dims: "8'6\" x 19' · above the mudroom", floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', poly: rect }, 0, 'wic');
  const wall = (w) => { CTX.rooms = [room]; CTX.foot = [rect]; buildWall(L, w); CTX.rooms = null; CTX.foot = null; };
  wall([m.x0, m.y0, m.x1, m.y0, 'e', [], { top: kr, rs }]);
  wall([m.x0, 24, m.x0, m.y0, 'e', [[17.9, 20.5, 'w', { g: 'dh', red: true }]], { slope: [F2 + hAt(24), F2 + kr], rs }]);
  wall([m.x0, m.y1, m.x0, 24, 'e', [], { slope: [F2 + hAt(m.y1), F2 + hAt(24)], rs }]);
  wall([m.x1, m.y1, m.x0, m.y1, 'e', [[67.2, 69.8, 'w', { g: 'dh', red: true }]], { top: hAt(m.y1), rs }]);
  b.prism({ top: 'subfloor', bottom: 'ceiling', side: 'white' }, rect, F2 - 0.5, F2); b.poly(room.floorKey, rect, F2 + 0.012); addFloorPoly(rect, [], F2, rs);
  // the band of wall between the mudroom's plate and this floor
  for (const [x0, z0, x1, z1] of [[m.x0 - 0.25, m.y0 - 0.25, m.x0 + 0.25, m.y1 + 0.25], [m.x0, m.y0 - 0.25, m.x1 - 0.25, m.y0 + 0.25], [m.x0, m.y1 - 0.25, m.x1 - 0.25, m.y1 + 0.25]]) renoBat(rs, 'f1').aabox('siding', x0, m.plate, z0, x1, F2, z1);
  for (const [x, z] of [[m.x0, m.y0], [m.x0, m.y1]]) b.aabox('extTrim', x - 0.3, F2, z - 0.3, x + 0.3, F2 + hAt(z), z + 0.3);
  // ceiling: flat at 8 ft, sloping down to the north eave
  const yf = REAR.y0 + (8 - kr) / pr;
  br.face('ceiling', [V(m.x0, F2 + kr - 0.06, m.y0), V(m.x1, F2 + kr - 0.06, m.y0), V(m.x1, F2 + 8, yf), V(m.x0, F2 + 8, yf)], V(0, -1, 0));
  br.face('ceiling', [V(m.x0, F2 + 8, yf), V(m.x1, F2 + 8, yf), V(m.x1, F2 + 8, m.y1), V(m.x0, F2 + 8, m.y1)], V(0, -1, 0));
  const E = F2 + kr + ROOFT;
  roofMass(br, [[m.x0 - 1, m.y0 - 1], [m.x1, m.y0 - 1], [m.x1, m.y1 + 1], [m.x0 - 1, m.y1 + 1]], [{ o: [0, REAR.y0], up: [0, 1], h0: E, p: pr }, { o: [0, REAR.y1], up: [0, -1], h0: E, p: pr }], { skip: [1] });
  for (const z of [m.y0 + 5, 19, m.y1 - 4]) recessed(new Kit(b, rs).at(68.5, z, 0, 0), F2 + 8);
  const ft = rs + '&furn', K2 = (x, z, r) => new Kit(renoBat(ft, 'f2'), ft).at(x, z, F2, r);
  item(K2(m.x1 - 0.3, m.y0 + 0.7, -90), (k) => closetRun(k, 12.0, 3), null, 'hanging'); item(K2(m.x1 - 0.3, 26.6, -90), (k) => closetRun(k, 2.0, 5), null, 'hanging');
  item(K2(m.x0 + 0.3, 17.4, 90), (k) => closetRun(k, 7.2, 11), null, 'hanging'); item(K2(m.x0 + 0.3, 28.6, 90), (k) => closetRun(k, 7.4, 17), null, 'hanging');
  item(K2(68.5, 16.5, 90), (k) => dresser(k, 5, { color: '#efece6', front: '#f4f2ec', h: 3.2 }), null, 'island dresser');
  item(K2(68.6, 24.6, 90), (k) => bench(k, 4, 1.5, '#cbb9a2'), null, 'bench');
  RENO_ROOMS.push({ rs, level: 'f2', room });
  RENO_LABELS.push(...buildLabels(L, renoGroup(rs, 'f2'), [room]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f2'), l)));
}
// Rear addition (mudv X): the whole back of the house carried 9 ft west under the same rear roof, two stories. Below, one
// mudroom the full width of the house (laundry, cubbies, doors to the drive and to the garage / yard). Above, an office
// at the south end and a walk-in closet at the north end, entered where the deck doors were. Garages E and F join
// straight onto its west wall.
const ADD = { x0: 64, x1: 73, y0: REAR.y0, y1: REAR.y1, wy: 20.4 };
function buildAddition() {
  const rs = 'mudX', m = ADD, F2 = H.f2, kr = H.kneeRear, pr = H.pitchRear, b = renoBat(rs, 'f1'), b2 = renoBat(rs, 'f2'), br = renoBat(rs, 'roof');
  const EF = 'mudX&gar:E|mudX&gar:F|mudX&gar:T', FREE = 'mudX&not:gar:E&not:gar:F&not:gar:T';
  const [o0, o1] = MUD_IN, rect = [[m.x0, m.y0], [m.x1, m.y0], [m.x1, m.y1], [m.x0, m.y1]], hAt = (y) => kr + pr * Math.min(y - REAR.y0, REAR.y1 - y);
  // ---- ground floor
  const LM = { ...LV.f1, floor: ENTRY, extBottom: H.grade - ENTRY, extTop: F2 - ENTRY, intTop: F2 - 0.5 - ENTRY, ceiling: F2 - 0.6 - ENTRY, sill: 3.2, head: 6.9, grille: 'dh', _foot: [], _holes: [] };
  const room = roleRoom(LM, { name: 'Mudroom (new)', dims: "8'6\" x 26'6\" · laundry + cubbies · 3 steps up to the pantry", floor: null, wall: 'paint:#eeece6', poly: rect }, 0, 'mudX');
  const wall = (L, w, rooms = [room]) => { CTX.rooms = rooms; CTX.foot = [rect]; buildWall(L, w); CTX.rooms = null; CTX.foot = null; };
  const win = { g: 'dh', red: true, apron: true }, door = (o) => ({ style: 'half', color: RED, ...o });
  wall(LM, [m.x0, m.y0, m.x1, m.y0, 'e', [[67.2, 69.8, 'w', win]], { rs }]);
  // west wall: free-standing it has a door to the yard and two windows; with an attached garage, the garage's own wall
  // (and its door) closes the stretch north of y = 30
  wall(LM, [m.x0, m.y1, m.x0, m.y0, 'e', [[HALL.door - 1.4, HALL.door + 1.4, 'x', door({ hinge: 'lo', into: '+x' })], [19.4, 22.0, 'w', win], [32.2, 34.8, 'w', win]], { rs: FREE }]);
  wall(LM, [m.x0, m.y1, m.x0, 30, 'e', [[32.2, 34.8, 'w', win]], { rs: EF }]);
  wall(LM, [m.x1, m.y1, m.x0, m.y1, 'e', [[65.6, 68.4, 'x', door({ hinge: 'hi', into: '-y' })], [69.8, 72.2, 'w', win]], { rs }]);
  wall(LV.f1, [73, SHAFT.y0, 73, BATH_Y, 'e', [[o0, o1, 'o', { head: 7.0, cased: true }]], { rs, bottom: ENTRY }], [...LV.f1._rooms, room]);
  b.prism({ top: 'slate', side: 'foundation' }, rect, H.grade - 0.3, ENTRY); addFloorPoly(rect, [], ENTRY, rs);
  for (let i = 0; i < 2; i++) { const xb = 72.83 - i * 0.95, xa = xb - 0.95, top = -(i + 1) * 0.6; b.aabox({ def: 'trim', pv: wood('#7a4f2e') }, xa, ENTRY, o0, xb, top, o1); addFloorRect(xa, o0, xb, o1, top, rs); }
  for (const z of [o0 - 0.1, o1 + 0.1]) railing(b, [70.9, z], [72.8, z], ENTRY + 0.4, 0, wood('#5c3b26'), rs, 'hand');
  b.poly('ceiling', rect, F2 - 0.6, [], true);
  for (const z of [m.y0 + 3.5, 19, 28, m.y1 - 3.5]) recessed(new Kit(b, rs).at(m.x0 + 4.2, z, 0, 0), F2 - 0.6);
  lockers(new Kit(b, rs).at(m.x0 + 0.6, m.y0 + 0.28, ENTRY, 0), 6.8, 4);
  item(new Kit(b, rs).at(m.x1 - 0.28, 13.1, ENTRY, -90), (k) => stackedLaundry(k), null, 'stacked washer + dryer');
  item(new Kit(b, rs).at(m.x1 - 0.28, 15.5, ENTRY, -90), (k) => laundrySink(k), null, 'laundry sink');
  lockers(new Kit(b, rs).at(m.x1 - 0.28, 29.6, ENTRY, -90), 6.8, 4);
  const ft = rs + '&furn', K1 = (x, z, r) => new Kit(renoBat(ft, 'f1'), ft).at(x, z, ENTRY, r);
  item(K1(m.x0 + 3.9, 19.5, 90), (k) => rug(k, 9, 2.8, '#7c6a58', '#4b4038'));
  item(K1(m.x0 + 2.0, 31.2, 90), (k) => bench(k, 4.5, 1.4, '#8a6a4c'), null, 'bench');
  exteriorLantern(new Kit(b, rs).at(69.0, m.y1 + 0.27, ENTRY, 0), 6.2);
  { const bw = renoBat(FREE, 'f1'); bw.aabox('floor:paving', m.x0 - 3.2, H.grade - 0.2, HALL.door - 1.8, m.x0 - 0.25, ENTRY - 0.28, HALL.door + 1.8); addFloorRect(m.x0 - 3.2, HALL.door - 1.8, m.x0 - 0.25, HALL.door + 1.8, ENTRY - 0.28, FREE); }
  for (const [x, z] of [[m.x0, m.y0], [m.x0, m.y1]]) b.aabox('extTrim', x - 0.3, H.grade, z - 0.3, x + 0.3, F2 + kr, z + 0.3);
  RENO_ROOMS.push({ rs, level: 'f1', room });
  RENO_LABELS.push(...buildLabels(LM, renoGroup(rs, 'f1'), [room]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f1'), l)));
  // ---- second floor
  const L = { ...LV.f2, floor: F2, extBottom: 0, extTop: kr, intTop: 8, ceiling: 8, sill: 2.4, head: 6.4, grille: 'dh', _foot: [], _holes: [] };
  const rc = [[m.x0, m.y0], [m.x1, m.y0], [m.x1, m.wy], [m.x0, m.wy]], ro = [[m.x0, m.wy], [m.x1, m.wy], [m.x1, m.y1], [m.x0, m.y1]];
  const closet = roleRoom(L, { name: 'Walk-in Closet (new)', dims: "8'6\" x 10' · above the mudroom", floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', poly: rc }, 0, 'wicX');
  const office = roleRoom(L, { name: 'Office (new)', dims: "8'6\" x 17' · above the mudroom", floor: 'oak', wall: 'paint:#eef0ec', poly: ro }, 1, 'ofcX');
  const w2 = (w, rooms) => { CTX.rooms = rooms; CTX.foot = [rect]; buildWall(L, w); CTX.rooms = null; CTX.foot = null; };
  const w2w = { g: 'dh', red: true };
  w2([m.x0, m.y0, m.x1, m.y0, 'e', [[67.2, 69.8, 'w', w2w]], { top: kr, rs }], [closet]);
  w2([m.x0, m.wy, m.x0, m.y0, 'e', [], { slope: [F2 + hAt(m.wy), F2 + kr], rs }], [closet]);
  w2([m.x0, 24, m.x0, m.wy, 'e', [], { slope: [F2 + hAt(24), F2 + hAt(m.wy)], rs }], [office]);
  w2([m.x0, m.y1, m.x0, 24, 'e', [[31.2, 33.8, 'w', w2w], [34.4, 37.0, 'w', w2w]], { slope: [F2 + kr, F2 + hAt(24)], rs }], [office]);
  w2([m.x1, m.y1, m.x0, m.y1, 'e', [[65.6, 68.2, 'w', w2w], [69.0, 71.6, 'w', w2w]], { top: kr, rs }], [office]);
  w2([m.x0, m.wy, m.x1, m.wy, 'i', [[69.6, 72.2, 'd', { hinge: 'hi', into: '-y', style: 'panel2' }]], { rs }], [closet, office]);
  b2.prism({ top: 'subfloor', bottom: 'ceiling', side: 'white' }, rect, F2 - 0.5, F2);
  b2.poly(closet.floorKey, rc, F2 + 0.012); b2.poly(office.floorKey, ro, F2 + 0.012); addFloorPoly(rect, [], F2, rs);
  for (const [x, z] of [[m.x0, m.y0], [m.x0, m.y1]]) b2.aabox('extTrim', x - 0.3, F2, z - 0.3, x + 0.3, F2 + kr, z + 0.3);
  const yf = REAR.y0 + (8 - kr) / pr, yg = REAR.y1 - (8 - kr) / pr, C = (pts) => br.face('ceiling', pts, V(0, -1, 0));
  C([V(m.x0, F2 + kr - 0.06, m.y0), V(m.x1, F2 + kr - 0.06, m.y0), V(m.x1, F2 + 8, yf), V(m.x0, F2 + 8, yf)]);
  C([V(m.x0, F2 + 8, yf), V(m.x1, F2 + 8, yf), V(m.x1, F2 + 8, yg), V(m.x0, F2 + 8, yg)]);
  C([V(m.x0, F2 + 8, yg), V(m.x1, F2 + 8, yg), V(m.x1, F2 + kr - 0.06, m.y1), V(m.x0, F2 + kr - 0.06, m.y1)]);
  const E = F2 + kr + ROOFT;
  roofMass(br, [[m.x0 - 1, m.y0 - 1], [m.x1, m.y0 - 1], [m.x1, m.y1 + 1], [m.x0 - 1, m.y1 + 1]], [{ o: [0, REAR.y0], up: [0, 1], h0: E, p: pr }, { o: [0, REAR.y1], up: [0, -1], h0: E, p: pr }], { skip: [1] });
  for (const z of [m.y0 + 4, 24, 29, m.y1 - 4]) recessed(new Kit(b2, rs).at(68.5, z, 0, 0), F2 + 8);
  const K2 = (x, z, r) => new Kit(renoBat(ft, 'f2'), ft).at(x, z, F2, r);
  item(K2(m.x1 - 0.3, m.y0 + 0.7, -90), (k) => closetRun(k, 8.4, 3), null, 'hanging');
  item(K2(m.x0 + 0.3, m.wy - 0.6, 90), (k) => closetRun(k, 8.8, 11), null, 'hanging');
  item(K2(68.5, 15.2, 90), (k) => dresser(k, 4, { color: '#efece6', front: '#f4f2ec', h: 3.2 }), null, 'island dresser');
  item(K2(68.6, m.y1 - 0.35, 180), (k) => officeDesk(k, 5.5), null, 'desk');
  item(K2(68.6, m.y1 - 3.6, 0), (k) => officeChair(k), null, 'chair');
  item(K2(m.x0 + 0.3, 29.5, 90), (k) => bookcase(k, 5.6, 5.4, 7, '#efece6'), null, 'bookcase');
  item(K2(m.x1 - 2.0, 29.0, -90), (k) => armchair(k, { color: '#9a9a96', pillow: '#e9e5dc' }), null, 'armchair');
  item(K2(68.5, 31.2, 0), (k) => rug(k, 6, 8, '#b9a595', '#7a5d52'));
  for (const [r, name] of [[closet, 'wicX'], [office, 'ofcX']]) RENO_ROOMS.push({ rs, level: 'f2', room: r });
  RENO_LABELS.push(...buildLabels(L, renoGroup(rs, 'f2'), [closet, office]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f2'), l)));
}
// Scullery pantry (state.scul A | B): once the mudroom is the back door, the old back entry is floored over at the
// kitchen's level and joined to the pantry: one walk-through room behind the kitchen. A coffee bar in the north-east
// corner, floor-to-ceiling pantry cabinets, no plumbing.
//   A: the basement stair stays; it gains three steps and a landing in the entry's west strip, behind a door.
//   B: the old stair comes out and its well is floored over. A new stair runs west to east along the back entry's south
//      wall, entered from outside by a door where the entry's west window is. The pantry is 8'6" x 12'6".
// Walls: data.js (on:scul, sculA, sculB).
function shallowTall(k, len, d = 1.2, top = H.ceil1 - 0.02) { // back at z = 0: floor-to-ceiling pantry cabinets, 14" deep
  k.box('rcab', 0, 0.3, 0, len, top, d); k.box('blackMatte', 0, 0, 0, len, 0.3, d - 0.15);
  const n = Math.max(1, Math.round(len / 1.3)), w = len / n;
  for (let i = 0; i < n; i++) { const a = i * w + 0.02, c = (i + 1) * w - 0.02; shaker(k, a, c, 3.55, top - 0.03, d); shaker(k, a, c, 0.35, 3.5, d); pull(k, i % 2 ? a + 0.15 : c - 0.15, 3.1, d, true); pull(k, i % 2 ? a + 0.15 : c - 0.15, 4.0, d, true); }
  k.solid(0, 0, len, d, 0, top);
}
function buildScullery() {
  const X1 = REAR.x1, S1 = REAR.y1, sx = SHAFT.x1, LM = { ...LV.f1, _foot: [], _holes: [] };
  const at = (rs, x, z, rot, fn, label) => item(new Kit(renoBat(rs, 'f1'), rs).at(x, z, 0, rot), fn, null, label);
  // ---- both layouts: the coffee bar (north wall + a return down the kitchen wall)
  at('on:scul', 77.0, BATH_Y + 0.2, 0, (k) => {
    const len = X1 - 0.2 - 77.0; baseRun(k, 0, len, { drawers: true }); counterTop(k, 0, len); shelf(k, 0.2, len - 0.2, 4.9); shelf(k, 0.2, len - 0.2, 6.2);
    k.box('steel', 1.2, 3.08, 0.35, 2.3, 4.25, 1.55); k.box('col:#1f2124', 1.3, 3.5, 1.55, 2.2, 4.1, 1.6); k.cyl('steel', 1.75, 1.7, 0.05, 0.05, 3.6, 3.9, 8); // espresso machine
    k.box('col:#2a2c2f', 2.7, 3.08, 0.5, 3.3, 4.0, 1.2);                                                                                                  // grinder
    for (const [x, c] of [[0.5, '#e9e5dc'], [0.9, '#c9b08a'], [1.3, '#8f9a8a'], [2.6, '#e9e5dc'], [3.0, '#6f7f8c'], [3.4, '#b9783f']]) k.cyl('col:' + c, x, 0.45, 0.14, 0.16, 5.05, 5.4, 10);
    for (const x of [0.6, 1.2, 1.8, 3.2]) k.cyl('col:#f4f2ec', x, 0.45, 0.17, 0.19, 6.35, 6.9, 10);
    k.solid(0, 0, len, 2.1, 0, 3.08);
  }, 'coffee bar');
  at('on:scul', X1 - 0.2, BATH_Y + 2.3, -90, (k) => { const len = 2.1; baseRun(k, 0, len); counterTop(k, 0, len); upperRun(k, 0, len); k.solid(0, 0, len, 2.1, 0, 3.08); }, 'counter');
  item(new Kit(renoBat('on:scul&furn', 'f1'), 'on:scul&furn').at(79.9, 31.6, 0, 90), (k) => rug(k, 6.5, 2.2, '#b99a86', '#7c4a3c'));
  recessed(new Kit(renoBat('on:scul', 'f1'), 'on:scul').at(79.8, 34.6, 0, 0), H.ceil1 - 0.02);
  const label = (rs, dims, poly, id, name = 'Scullery Pantry (new)', o = {}) => { const room = roleRoom(LM, { name, dims, floor: 'oak', wall: 'paint:#f1efe9', poly, ...o }, 0, id); RENO_ROOMS.push({ rs, level: 'f1', room }); RENO_LABELS.push(...buildLabels(LM, renoGroup(rs, 'f1'), [room]).map((l) => ((l.userData.rs = rs), (l.userData.level = 'f1'), l))); return room; };
  // ---- A: the basement door stays where it is; the stair is rebuilt from the kitchen's level, running further north
  { const rs = 'sculA', b = renoBat(rs, 'f1'), bb = renoBat(rs, 'b'), B = STAIRS.basement;
    const room = label(rs, "8'6\" x 15'6\" · coffee bar + pantry cabinets · door to the basement", [[73, BATH_Y], [X1, BATH_Y], [X1, S1], [73, S1], [73, ENTRY_Y], [sx, ENTRY_Y], [sx, WELL_N], [73, WELL_N]], 'sculA');
    const over = [[73, ENTRY_Y], [X1, ENTRY_Y], [X1, S1], [73, S1]];
    b.prism({ top: room.floorKey || 'floor:oak', bottom: 'joist', side: 'white' }, over, -0.6, 0); addFloorPoly(over, [], 0, rs);
    // twelve risers, turning back on itself so the whole descent is inside the open well (full headroom): five treads
    // north along the west wall, three winders across the north end, three treads back south, then the basement floor
    const n = 12, r = -H.basement / n, tw = 8 / 12, yT = ENTRY_Y - 0.17, xa = 73.3, xm = 75.3, xb = sx - 0.25, yW = yT - 5 * tw, yN = WELL_N + 0.17, yM = (yW + yN) / 2;
    const tread = (j, x0, z0, x1, z1) => { const top = -j * r; bb.aabox({ def: 'col:#8d8980', pv: 'col:#9d9990' }, x0, top - 0.5, z0, x1, top, z1); addFloorRect(x0, z0, x1, z1, top, rs); };
    for (let j = 1; j <= 5; j++) tread(j, xa, yT - j * tw, xm, yT - (j - 1) * tw);
    tread(6, xa, yM, xm, yW); tread(7, xa, yN, xb, yM); tread(8, xm, yM, xb, yW);
    for (let j = 9; j <= 11; j++) tread(j, xm, yW + (j - 9) * tw, xb, yW + (j - 8) * tw);
    bb.aabox('white', xm - 0.06, -5 * r - 0.5, yW, xm + 0.06, 3.0, yT); addSolid(V(xm - 0.06, 0, yW), V(0.12, 0, 0), V(0, 0, yT - yW), H.basement, 3.0, rs); // the wall between the two flights
    railing(bb, [xa + 0.12, yT - 0.3], [xa + 0.12, yW], -r, -5 * r, wood('#5c3b26'), rs, 'hand');
    at(rs, sx + 0.17, ENTRY_Y - 0.2, 90, (k) => shallowTall(k, ENTRY_Y - 0.2 - 28.6), 'pantry cabinets'); // along the stairwell's wall
    at(rs, X1 - 0.2, S1 - 0.2, 180, (k) => shallowTall(k, 2.1), 'pantry cabinets');
  }
  // ---- C (with the two-story connector, whose own stair goes down): the old stair comes out and is not replaced. Its
  // well and the back entry are floored over at the kitchen's level: one room, pantry cabinets down the west wall, a bench
  // under the south window
  { const rs = 'sculC', b = renoBat(rs, 'f1');
    const room = label(rs, "8'6\" x 15'6\" · coffee bar, 9 ft of pantry cabinets, bench · no stair", [[73, BATH_Y], [X1, BATH_Y], [X1, S1], [73, S1]], 'sculC', 'Pantry + Entry (new)');
    const over = [[73, SHAFT.y0], [sx, SHAFT.y0], [sx, ENTRY_Y], [X1, ENTRY_Y], [X1, S1], [73, S1]];
    b.prism({ top: room.floorKey || 'floor:oak', bottom: 'joist', side: 'white' }, over, -0.6, 0); addFloorPoly(over, [], 0, rs);
    b.poly(room.floorKey || 'floor:oak', [[73.17, BATH_Y + 0.17], [X1 - 0.17, BATH_Y + 0.17], [X1 - 0.17, S1 - 0.17], [73.17, S1 - 0.17]], 0.006, []); // (under the walls that came out)
    at(rs, 73.17, 35.4, 90, (k) => shallowTall(k, 9.2), 'pantry cabinets');
    at(rs, 77.0, S1 - 1.0, 180, (k) => bench(k, 4.4, 1.4, '#8a6a4c'), 'bench');
    recessed(new Kit(b, rs).at(77.4, 29.5, 0, 0), H.ceil1 - 0.02);
  }
  // ---- B: the old stair comes out; a new one runs west to east along the south wall, entered by an outside door
  { const rs = 'sculB', b = renoBat(rs, 'f1'), bb = renoBat(rs, 'b'), T = BSTAIR;
    const room = label(rs, "8'6\" x 12'6\" · coffee bar, 7 ft counter, pantry cabinets", [[73, BATH_Y], [X1, BATH_Y], [X1, T.y0], [73, T.y0]], 'sculB');
    label(rs, 'outside door · down to the basement', [[73, T.y0], [X1, T.y0], [X1, S1], [73, S1]], 'sculBs', 'Basement Stair (new)', { floor: 'concrete', y: ENTRY });
    const over = [[73, SHAFT.y0], [sx, SHAFT.y0], [sx, ENTRY_Y], [X1, ENTRY_Y], [X1, T.y0], [73, T.y0]];
    b.prism({ top: room.floorKey || 'floor:oak', bottom: 'joist', side: 'white' }, over, -0.6, 0); addFloorPoly(over, [], 0, rs);
    at(rs, 73.17, 33.1, 90, (k) => { const len = 33.1 - 26.0; baseRun(k, 0, len); counterTop(k, 0, len); upperRun(k, 0, len); k.solid(0, 0, len, 2.1, 0, 3.08); }, 'counter');
    at(rs, X1 - 0.2, T.y0 - 0.17, 180, (k) => shallowTall(k, 6.3), 'pantry cabinets');
    // the stair: a landing inside the door, nine risers down to the basement floor under the kitchen wall
    const n = 9, r = (ENTRY - H.basement) / n, tw = (T.foot - T.land) / (n - 1), z0 = T.y0 + 0.17, z1 = S1 - 0.17;
    b.aabox({ def: 'trim', pv: wood('#7a4f2e') }, 73.17, ENTRY - 0.6, z0, T.land, ENTRY, z1); addFloorRect(73, z0, T.land, z1, ENTRY, rs);
    for (let i = 1; i < n; i++) { const xa = T.land + (i - 1) * tw, top = ENTRY - i * r; bb.aabox({ def: 'trim', pv: wood('#7a4f2e') }, xa, top - 0.6, z0, xa + tw, top, z1); addFloorRect(xa, z0, xa + tw, z1, top, rs); }
    bb.box('white', V(T.land, ENTRY - 0.6, z0 - 0.3), V(T.foot - T.land, H.basement + 0.9 - (ENTRY - 0.6), 0), V(0, -0.9, 0), V(0, 0, 0.13)); // the stringer wall's edge under the pantry
    railing(bb, [T.land, z1 - 0.12], [T.foot, z1 - 0.12], ENTRY, H.basement + r, wood('#5c3b26'), rs, 'hand');
    b.aabox('floor:paving', 71.0, H.grade - 0.2, 34.6, 73, H.grade + 0.25, 37.5); addFloorRect(71.0, 34.6, 73, 37.5, H.grade + 0.25, rs); // a step outside the door
  }
}
// Office option 5: a wall across the room 8 ft from its south end, with a door at the east side: a walk-in closet behind
// it, the office (and the way to the primary bath) in front.
function buildOfficeWall() {
  const rs = 'ofc:5';
  CTX.rooms = null; CTX.foot = null;
  buildWall(LV.f2, [73, 30.2, REAR.x1, 30.2, 'i', [[78.8, 81.4, 'd', { hinge: 'hi', into: '+y', style: 'panel2' }]], { rs }]);
}
// The privacy fence carried on around the back yard: across the rear jog, along the whole north line, and back to the house
// with a gate. Inside it, a mulched border: evergreens for screening, hydrangeas and boxwood between them.
function buildBackFence() {
  const rs = 'on:fence', b = renoBat(rs, 'site'), key = 'col:#6f5a48', h = 5.6;
  const run = (a, c, gate) => {
    const l = Math.hypot(c[0] - a[0], c[1] - a[1]), ux = (c[0] - a[0]) / l, uz = (c[1] - a[1]) / l, n = Math.max(1, Math.round(l / 8)), st = l / n;
    for (let i = 0; i <= n; i++) { const x = a[0] + ux * st * i, z = a[1] + uz * st * i; b.aabox(key, x - 0.2, G, z - 0.2, x + 0.2, G + h + 0.3, z + 0.2); }
    for (let i = 0; i < n; i++) { // one panel per bay, so each follows the ground at its own posts
      if (gate === i) { const x = a[0] + ux * st * (i + 0.5), z = a[1] + uz * st * (i + 0.5); b.box('col:#7d6753', V(a[0] + ux * st * i - uz * 0.04, G + 0.3, a[1] + uz * st * i + ux * 0.04), V(ux * st, 0, uz * st), V(0, h - 0.6, 0), V(uz * 0.08, 0, -ux * 0.08)); b.aabox('black', x - 0.1, G + 3.2, z - 0.15, x + 0.1, G + 3.5, z + 0.15); continue; }
      b.box(key, V(a[0] + ux * st * i - uz * 0.05, G, a[1] + uz * st * i + ux * 0.05), V(ux * st, 0, uz * st), V(0, h, 0), V(uz * 0.1, 0, -ux * 0.1));
    }
    addSolid(V(a[0] - uz * 0.1, 0, a[1] + ux * 0.1), V(ux * l, 0, uz * l), V(uz * 0.2, 0, -ux * 0.2), G, G + h, rs);
  };
  run([-0.4, 21.5], [-7.4, 21.5]); run([-7.4, 21.5], [-7.4, -0.4]); run([-7.4, -0.4], [75.6, -0.4]); run([75.6, -0.4], [75.6, 9.3], 0);
  // the border inside it
  for (const bed of [[[-6.9, 0.2], [74.8, 0.2], [74.8, 3.3, 1.5], [-3.4, 3.3, 1.5], [-3.4, 21.0], [-6.9, 21.0]], [[0.1, 22.0], [3.1, 22.0], [3.1, 29.2, 1.2], [0.1, 29.2]]]) b.poly('mulch', rounded(bed), G + 0.05);
  const P = new Plants();
  let i = 0;
  for (let x = 1.5; x < 72; x += 3.3, i++) {
    if (i % 6 === 2 || i % 6 === 3) arborvitae(P, x, 1.7, 8 + (i % 2), 900 + i);
    else shrub(P, x, 1.9, i % 2 ? 3.2 : 2.5, i % 2 ? 2.9 : 2.1, i % 2 ? 'hydrangea' : 'box', 930 + i * 3);
  }
  for (let z = 2.5, j = 0; z < 20.5; z += 3.4, j++) arborvitae(P, -5.2, z, 9, 960 + j);
  for (let z = 23.5, j = 0; z < 29; z += 2.9, j++) shrub(P, 1.6, z, 2.8, 2.6, 'hydrangea', 980 + j);
  P.build(renoGroup(rs, 'site'));
}
function buildGarageLandscape() {
  for (const id of ['G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'O', 'P', 'Q', 'R']) {
    const g = GAR[id], tag = `gar:${id}`, b = renoBat(tag, 'site'), P = new Plants(), nw = g.y1 < 38 && !g.tandem;
    // the yard-facing long wall: north for the south-west garages and the tandem, south for the north-west ones
    const yw = nw ? g.y1 : g.y0, s = nw ? 1 : -1, xa = g.x0 + 0.6, xb = g.tandem ? g.x1 - 1 : g.x1 - 7.5; // (stops short of the side door)
    b.poly('mulch', rounded([[xa, yw + s * 0.3], [xb, yw + s * 0.3], [xb, yw + s * 3.6, 1.5], [xa, yw + s * 3.6, 1.5]]), G + 0.05);
    for (let x = xa + 1.8, i = 0; x < xb - 1; x += 3.3, i++) shrub(P, x, yw + s * 2.0, i % 3 === 2 ? 2.4 : 3.2, i % 3 === 2 ? 2.0 : 2.9, i % 3 === 2 ? 'box' : 'hydrangea', 820 + i * 5 + id.charCodeAt(0));
    if (!g.tandem && !g.spot) for (const y of [yw + s * 1.6, yw + s * 4.2]) shrub(P, g.x1 + 1.4, y, 2.2, 2.2, 'box', Math.round(y * 7));
    // behind it, along the rear fence: three arborvitae to screen the neighbors' view of the wall
    for (let i = 0; i < 3; i++) arborvitae(P, g.x0 - 1.9, (nw ? g.y1 + 3 : g.y0 - 3) + s * i * 3.4, 9, 400 + i);
    P.build(renoGroup(tag, 'site'));
  }
}
function buildPadWalks() { // north-west garages: no breezeway (it would cross the pad); pavers from the pad's edge to the mudroom's west door
  for (const id of ['G', 'H', 'I', 'R']) { const t = `gar:${id}&on:mud&drv:full`, xe = GAR[id].x1 + 26, w = [[xe - 0.2, 22.4], [MUDW.x0 - 0.3, 22.4], [MUDW.x0 - 0.3, 26.4], [xe - 0.2, 26.4]]; renoBat(t, 'site').poly('pavers', w, G + 0.058); addFloorPoly(w, [], G + 0.058, t); }
}
export function buildRenovations() {
  for (const id of Object.keys(GAR)) buildGarage(id);
  buildMudroom('A'); buildMudroom('A', true); buildMudroom('N');
  for (const id of ['B', 'C', 'D', 'E', 'F', 'T']) buildHall(id);
  buildLinks(); buildPadWalks(); buildGarageLandscape(); buildNiche(); buildGymAdd(); buildClosetAbove(); buildAddition(); buildConnector('K'); buildConnector('L'); buildScullery(); buildOfficeWall(); buildBackFence();
  buildYards();
  buildYardsMore();
  buildFront();
}
export { shaker, pendant, orb, linearPendant };
