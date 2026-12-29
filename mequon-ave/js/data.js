// W61N669 Mequon Ave (Cedarburg, WI; built 1890, remodeled) geometry.
// Sources: the builder's floor plans (Houseworks, 2026-06-02: both floors, outside dimensions, room partitions, doors,
// windows, kitchen / bath / laundry fixtures), the county parcel + listing aerial (site spec: lot 132 x 66 ft), the
// listing's photos, exterior photos taken on site, and the owners' measurements. Where the plan is silent (family room
// window, back entry, basement stair, roof heights) the photos decide.
//
// Frame (feet, the site spec's): x runs EAST toward Mequon Ave, y (three.js z) runs SOUTH, origin at the lot's
// NW (rear) corner. 1st floor = 0, 2nd floor = 9.5, basement = -8.2, grade = -2.4 (four risers up to the porch).
//
// The house is 40 ft 6 in deep and 27 ft 4 in wide, in three masses:
//   front wing   x 98-113.5,  y 16-32          steep gable facing the street (living room / bedroom 1)
//   core         x 81.8-98,   y 10.35-37.65    steep cross gable, ridge north-south (family + stair + kitchen / bedroom 2, primary)
//   rear part    x 73-81.8,   y 10.35-37.65    later 2-story addition, low gable facing the back yard (bath, laundry, entry / bath, walk-in closet)
// plus the porch along the wing's south wall, whose west end is enclosed as the breakfast nook (5 ft deep, 10 in
// short of the core's south wall). Upstairs the steep roofs come down to ~4.8 ft knee walls, the rear roof to ~6.3 ft.
export const PX = 1;
export const toFt = ([x, y]) => [x / PX, y / PX];
export const F1 = (x, y) => [x, y];
export const F2 = F1, BS = F1;
export const F2inv = F1;

export const H = {
  f2: 9.5, ceil1: 8.5, ceil2: 17.5, basement: -8.2, grade: -2.4, garage: -2.3,
  knee: 4.8, kneeRear: 6.3, pitch: 13 / 12, pitchRear: 5.8 / 12, pitchPorch: 7 / 12, porchEave: 9.2,
};
export const ROOFT = 0.5;
export const RY = H.f2 + H.knee + ROOFT;
export const RR = 0, vaultTop = () => 0, vaultUnder = () => 0;

// masses (N/S: the core's and rear part's north and south walls; XR: rear | core line; XW: core | wing line)
export const N = 10.35, S = 37.65, XR = 81.8, XW = 98;
export const WING = { x0: XW, x1: 113.5, y0: 16, y1: 32, ridge: 24 };
export const CORE = { x0: XR, x1: XW, y0: N, y1: S, ridge: (XR + XW) / 2 };
export const REAR = { x0: 73, x1: XR, y0: N, y1: S, ridge: 24 };
export const PORCH = { x0: XW, x1: 110.5, y0: 32, y1: 38.7, nookX: 104, nookY: 36.9 };
export const DECK = { x0: 67, x1: 73, y0: 19.4, y1: 29.4 };
export const GAB = 6;                     // the core's gable ends: the wall pieces with the windows start this far in from each eave
const GX0 = XR + GAB, GX1 = XW - GAB;     // 87.8, 92
const RG = S - 28;                        // the rear gable's middle piece (y 20-28) starts this far in from each eave

// 2nd-floor ceiling height above the 2nd floor (flat 8 ft, lower under the roof slopes)
const wingH = (y) => H.knee + H.pitch * Math.min(y - WING.y0, WING.y1 - y);
const coreH = (x) => H.knee + H.pitch * Math.min(x - CORE.x0, CORE.x1 - x);
const rearH = (y) => H.kneeRear + H.pitchRear * Math.min(y - REAR.y0, REAR.y1 - y);
// the rear roof's ridge runs into the core roof (valleys): headroom in the band around it, where the vestibule is
const rearBand = (y) => 8 + (2.4 - Math.abs(y - REAR.ridge)) * 1.5;
export function ceilAt(x, y) {
  let h;
  if (x >= CORE.x1) h = wingH(y);
  else if (x >= CORE.x0) {
    h = coreH(x);
    if (y > WING.y0 && y < WING.y1 && x > CORE.ridge) h = Math.max(h, wingH(y));
    if (x < CORE.ridge) h = Math.max(h, rearBand(y));
  } else h = rearH(y);
  return Math.max(0.5, Math.min(8, h));
}

// Wall entry: [x0, y0, x1, y1, kind ('e' exterior | 'i' interior), openings?, opts?]
// Opening: [a, b, type, opts?]  a,b = plan coordinate along the wall's main axis
export const ENTRY = -1.8; // the back entry's floor: a landing just above the driveway
const DH = { g: 'dh', apron: true };
const RED = '#6e2a2a';

// 2nd-floor interior walls are cut to the ceiling: split where the ceiling line bends, each piece gets a sloped top
function clip(w) {
  const [x0, y0, x1, y1, kind, openings = [], opts = {}] = w;
  const len = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / len, ny = (x1 - x0) / len, N = Math.max(2, Math.round(len / 0.25));
  const hAt = (t) => { const x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t; return Math.max(ceilAt(x + nx * 0.3, y + ny * 0.3), ceilAt(x - nx * 0.3, y - ny * 0.3)); };
  const hs = []; for (let i = 0; i <= N; i++) hs.push(hAt(i / N));
  const cuts = [0];
  for (let i = 1; i < N; i++) if (Math.abs(hs[i + 1] - 2 * hs[i] + hs[i - 1]) > 0.02) { if (cuts[cuts.length - 1] !== i - 1 || true) cuts.push(i); }
  cuts.push(N);
  // merge runs of bends (curved bits) into single cut points
  const cc = cuts.filter((c, i) => i === 0 || c - cuts[i - 1] > 2 || i === cuts.length - 1);
  if (cc[cc.length - 1] !== N) cc.push(N);
  const horiz = Math.abs(x1 - x0) >= Math.abs(y1 - y0), out = [];
  for (let i = 0; i < cc.length - 1; i++) {
    const ta = cc[i] / N, tb = cc[i + 1] / N; if (tb - ta < 1e-6) continue;
    const ax = x0 + (x1 - x0) * ta, ay = y0 + (y1 - y0) * ta, bx = x0 + (x1 - x0) * tb, by = y0 + (y1 - y0) * tb;
    const lo = Math.min(horiz ? ax : ay, horiz ? bx : by), hi = Math.max(horiz ? ax : ay, horiz ? bx : by);
    const ops = openings.filter((o) => (o[0] + o[1]) / 2 >= lo && (o[0] + o[1]) / 2 < hi);
    const ha = hs[cc[i]], hb = hs[cc[i + 1]], o2 = { ...opts };
    if (ha < 7.99 || hb < 7.99) o2.slope = [H.f2 + ha, H.f2 + hb];
    out.push([ax, ay, bx, by, kind, ops, o2]);
  }
  return out;
}
const K = H.f2 + H.knee, KR = H.f2 + H.kneeRear;
const gy = (d) => K + H.pitch * d;          // steep gable wall top, d ft in from the eave
const gr = (d) => KR + H.pitchRear * d;     // rear gable wall top

// Main stair: one straight run in the middle of the house, up from the family room toward the street (14 risers), boxed
// in between the family room (north) and the kitchen's range wall (south). The builder's plan puts its foot 2 ft 9 in
// from the bath / laundry wall and a closet off the living room at its east end; measured on site (2026-11-28) that
// closet is 37" wide and 66" deep, running back under the stair's upper half to a wall about 2 ft high.
// Upstairs the stair comes up in the hall between bedroom 2 and the primary bedroom.
// The basement stair is not under it: it goes down from the back entry, north along the west wall.
export const YA = 20.7, YB = 24.6;        // the stair's two side walls (north, south)
export const STAIRS = {
  main: { x0: 84.6, x1: 96.4, y0: YA + 0.17, y1: YB - 0.17, risers: 14 },
  basement: { yTop: 31.6, yBottom: 25.6, x0: 73.4, x1: 76.9, risers: 9 }, // (its lower half runs under the laundry floor)
};
export const CLOSET = { x0: 91.3, x1: 96.63, front: 96.8, back: 2.2 };
export const WELL = 87.2;                 // 2nd floor: the stair opening starts here (the wall between the hall and the vestibule)
export const HALL2 = 102;                 // 2nd floor: bedroom 1's west wall (the cross hall is x XW-102)
export const BSTAIR = { y0: 34.5, land: 75.4, foot: 81.63 }; // scullery layout B: the basement stair rebuilt along the back entry's south wall, entered from outside
export const WELL_N = 26.0; // scullery layout A: the basement stairwell's opening is lengthened north to here, for headroom
export const SCUL_Y = 34.7; // scullery pantry (on:scul): the basement stair's new top landing starts here
export const BATH_Y = 21.9, ENTRY_Y = 31.9; // bath | laundry wall, laundry | back entry wall
export const BATH2_Y = 20.4;              // 2nd floor: primary bath | walk-in closet
export const CHASE = { x1: 75.15, y1: 14.0 }; // 1st-floor bath, north-west corner: a closet whose door faces east (owner, 2026-12)
export const STORE = { x0: 79.0, y1: 13.15 }; // (about 2'8" square inside) // ... and in its north-east corner an open storage recess of about the same size, facing south
export const SHAFT = { x1: 77.45, y0: 28.1, yN: 29.6 }; // basement stair's well; yN: its north end up to here can be decked over at counter height (on:niche)
export const NICHE_H = 3.05;

const FOOT = [[73, N], [XW, N], [XW, 16], [113.5, 16], [113.5, 32], [XW, 32], [XW, S], [73, S]];
// the basement: nothing is dug out under the family room (x XR-XW, north of the stair wall) (owner, 2026-12)
export const BFOOT = [[73, N], [XR, N], [XR, YB], [XW, YB], [XW, 16], [113.5, 16], [113.5, 32], [XW, 32], [XW, S], [73, S]];
export const LEVELS = [
  {
    id: 'b', name: 'Basement', map: BS, floor: H.basement, extBottom: 0, extTop: 7.3, intTop: 7.3,
    sill: 5.3, head: 6.7, ceiling: 7.3, grille: 'cs',
    walls: [
      [73, N, XR, N, 'e'], [XR, N, XR, YB, 'e'], [XR, YB, XW, YB, 'e'], [XW, YB, XW, 16, 'e'], [XW, 16, 113.5, 16, 'e'],
      [113.5, 16, 113.5, 32, 'e', [[22.6, 25.4, 'w', { g: 'cs', block: true }]]],
      [113.5, 32, XW, 32, 'e'], [XW, 32, XW, S, 'e'],
      [XW, S, 73, S, 'e', [[85.4, 88.6, 'w', { g: 'cs', block: true }], [74.7, 77.5, 'v', { sill: 6.4, head: 7.3 }]]],
      [73, S, 73, N, 'e', [[26.8, 29.8, 'w', { g: 'cs', block: true }], [15.8, 18.2, 'w', { g: 'cs', block: true }]], { rs: 'not:mlink' }],
      [73, S, 73, N, 'e', [[22.9, 25.7, 'o', { head: 6.7 }]], { rs: 'mudK' }], // (the connector's basement: an opening cut through the old foundation wall)
      [73, S, 73, N, 'e', [[22.9, 25.7, 'o', { head: 6.7 }]], { rs: 'mudL' }],
      // two part-length walls running north-south: under the pantry | kitchen wall, and a stub at the wing's corner
      [XR, 28, XR, S, 'i'], [XW, 29, XW, 32, 'i'],
    ],
    footprint: [BFOOT],
    rooms: [
      { name: 'Basement', dims: 'unfinished · stubbed for a bath', floor: 'concrete', wall: 'block', bare: true, poly: BFOOT },
    ],
  },
  {
    id: 'f1', name: '1st Floor', map: F1, floor: 0, extBottom: -0.9, extTop: H.f2, intTop: H.ceil1,
    sill: 2.2, head: 7.3, ceiling: H.ceil1, grille: 'dh',
    walls: [
      // ---- exterior, clockwise from the NW corner (window sizes and places from the builder's plan, 2026-06-02)
      [73, N, XW, N, 'e', [[88.7, 91.3, 'w', DH]]],                                        // north: family room window (not on the builder's plan; from the listing photos)
      [XW, N, XW, 16, 'e'],
      [XW, 16, 113.5, 16, 'e'],
      [113.5, 16, 113.5, 32, 'e', [[20.2, 22.9, 'w', { g: 'dh', red: true, apron: true }], [25.1, 27.8, 'w', { g: 'dh', red: true, apron: true }]]], // street gable: two 2840 double-hungs
      [113.5, 32, PORCH.nookX, 32, 'e', [[105.3, 108.13, 'x', { hinge: 'hi', into: '-y', style: 'victorian', color: '#b9783f', keep: true }]]], // front door (34", hinged on the street side), onto the porch
      [PORCH.nookX, 32, PORCH.nookX, PORCH.nookY, 'e', [[33.2, 35.9, 'w', { g: 'dh', red: true }]]], // nook, looking down the porch
      [PORCH.nookX, PORCH.nookY, XW, PORCH.nookY, 'e', [[98.55, 103.45, 'w', { g: 'cs', sill: 2.7, head: 7.3 }]]], // nook's 5 ft window (south)
      [XW, PORCH.nookY, XW, S, 'e'],                                                       // the core's south wall stands 10 in proud of the nook's
      [XW, S, XR, S, 'e', [[88.3, 91.0, 'w', DH]]],                                        // kitchen window (2852)
      [XR, S, 73, S, 'e', [[74.7, 77.5, 'x', { hinge: 'hi', into: '-y', style: 'half', color: '#f2f0ea', drop: ENTRY }]], { rs: 'off:scul' }], // back entry door, at grade (driveway side)
      [XR, S, 73, S, 'e', [[74.8, 77.4, 'w', DH]], { rs: 'on:scul' }],                      // (scullery pantry: the back door becomes a window over the stair's landing)
      [73, S, 73, ENTRY_Y, 'e', [[33.7, 36.1, 'w', { g: 'dh', red: true }]], { rs: 'not:sculB&not:mudL' }],
      [73, S, 73, ENTRY_Y, 'e', [], { rs: 'mudL' }],                                        // (the full-depth connector covers this wall: no window)
      [73, S, 73, ENTRY_Y, 'e', [[34.75, 37.35, 'x', { hinge: 'lo', into: '-x', style: 'half', color: '#f2f0ea', drop: ENTRY }]], { rs: 'sculB' }], // (scullery layout B: that window becomes the outside door to the basement stair)
      [73, BSTAIR.y0, XR, BSTAIR.y0, 'i', [], { rs: 'sculB', bottom: ENTRY }],                                     // (... and the stair is walled off from the pantry)               // window at the end of the back entry
      [73, ENTRY_Y, 73, SHAFT.y0, 'e'],                                                    // beside the basement stair
      [73, SHAFT.y0, 73, BATH_Y, 'e', [[23.4, 25.1, 'w', { g: 'dh', sill: 3.9 }]], { rs: 'off:mud' }], // laundry window (1834) over the machines: the only free stretch of this wall (the mudroom addition comes in here)
      [73, BATH_Y, 73, N, 'e', [[16.0, 18.0, 'w', { g: 'dh', sill: 3.2, frost: true }]], { rs: 'not:mlink' }],   // bath window (2040)
      [73, BATH_Y, 73, N, 'e', [], { rs: 'mlink' }],                                       // (the connector's stair runs up this wall: the window is closed up)
      // ---- interior
      [XR, N, XR, BATH_Y, 'i', [[16.1, 18.6, 'd', { hinge: 'lo', into: '-x', style: 'panel2' }]]],               // bath | family room
      [XR, BATH_Y, XR, ENTRY_Y, 'i', [[26.5, 29.0, 'd', { hinge: 'hi', into: '-x', style: 'panel2' }]], { rs: 'off:scul' }],         // pantry + laundry | stair foot, kitchen
      [XR, BATH_Y, XR, S, 'i', [[26.5, 29.0, 'o', { head: 7.0, cased: true }], [32.3, 35.3, 'o', { head: 7.0, cased: true }]], { rs: 'sculA' }], // (scullery pantry: two cased openings, in one and out the other)
      [XR, BATH_Y, XR, S, 'i', [[26.5, 29.0, 'o', { head: 7.0, cased: true }], [30.4, 33.0, 'o', { head: 7.0, cased: true }]], { rs: 'sculB' }], // (scullery pantry: two cased openings, in one and out the other)
      [XR, BATH_Y, XR, S, 'i', [[26.5, 29.0, 'o', { head: 7.0, cased: true }], [31.6, 35.0, 'o', { head: 7.0, cased: true }]], { rs: 'sculC' }], // (sculC, with the two-story connector: the basement stair is gone from the house)
      [73, ENTRY_Y, SHAFT.x1, ENTRY_Y, 'i', [[73.5, 75.3, 'd', { hinge: 'lo', into: '+y', style: 'panel2', closed: true }]], { rs: 'sculA' }], // the basement door, on the wall it has always been on
      [SHAFT.x1, WELL_N, SHAFT.x1, SHAFT.y0, 'i', [], { rs: 'sculA' }], [73, WELL_N, SHAFT.x1, WELL_N, 'i', [], { rs: 'sculA' }],              // the lengthened stairwell
      [XR, ENTRY_Y, XR, S, 'i', [[33.3, 36.2, 'd', { hinge: 'hi', into: '+x', style: 'half', color: '#5a3826', closed: true }]], { bottom: ENTRY, rs: 'off:scul' }], // back entry | kitchen (old glazed door, three steps down)
      [73, BATH_Y, XR, BATH_Y, 'i'],
      [73, CHASE.y1, CHASE.x1, CHASE.y1, 'i'], [CHASE.x1, N, CHASE.x1, CHASE.y1, 'i', [[10.9, 13.3, 'd', { hinge: 'lo', into: '+x', style: 'panel2', closed: true }]]], // the bath's closet
      [STORE.x0, N, STORE.x0, STORE.y1, 'i'],                                                                   // side of the open storage recess
      [73, ENTRY_Y, XR, ENTRY_Y, 'i', [[74.3, 76.5, 'd', { hinge: 'lo', into: '-y', style: 'panel2', closed: true }]], { bottom: ENTRY, rs: 'off:scul' }], // laundry + basement stair | back entry (the basement door faces the back door)
      [SHAFT.x1, SHAFT.yN, SHAFT.x1, ENTRY_Y, 'i', [], { rs: 'not:sculB&not:sculC' }],                                                             // around the basement stair ...
      [SHAFT.x1, SHAFT.y0, SHAFT.x1, SHAFT.yN, 'i', [], { rs: 'off:niche&not:sculB&not:sculC' }], [73, SHAFT.y0, SHAFT.x1, SHAFT.y0, 'i', [], { rs: 'off:niche&off:scul' }],
      [SHAFT.x1, SHAFT.y0, SHAFT.x1, SHAFT.yN, 'i', [], { rs: 'on:niche', top: NICHE_H - 0.15 }], [73, SHAFT.y0, SHAFT.x1, SHAFT.y0, 'i', [], { rs: 'on:niche', top: NICHE_H - 0.15 }], // ... cut down to counter height at its north end
      [STAIRS.main.x0, YB, CLOSET.front, YB, 'i'],                                                             // stair | kitchen (range wall); west of the stair's foot it is open to the family room
      [CLOSET.front, YB, CLOSET.front, YB + 2.6, 'i'],                                                         // the short wall the fridge stands against, at the east end of the range wall
      [WELL + 0.3, YA, CLOSET.front, YA, 'i'],                                                                 // stair + closet | family room
      [CLOSET.x0, YA + 0.17, CLOSET.x0, YB - 0.17, 'i', [], { top: CLOSET.back }],                             // the closet's low back wall, under the stair
      [CLOSET.front, YA, CLOSET.front, YB, 'i', [[21.4, 23.9, 'd', { hinge: 'lo', into: '+x', style: 'panel2', closed: true }]]], // closet under the stair
      // (the living room is open to the family room and the kitchen: no headers or posts on the x = XW line)
      [XW, 32, PORCH.nookX, 32, 'i', [[XW, PORCH.nookX - 0.25, 'o', { head: 7.3 }]]],                          // living room | nook (header under the wing wall)
    ],
    footprint: [[[73, N], [XW, N], [XW, 16], [113.5, 16], [113.5, 32], [PORCH.nookX, 32], [PORCH.nookX, PORCH.nookY], [XW, PORCH.nookY], [XW, S], [73, S]]],
    slab: [[73, N], [XW, N], [XW, 16], [113.5, 16], [113.5, 32], [PORCH.nookX, 32], [PORCH.nookX, PORCH.nookY], [XW, PORCH.nookY], [XW, S], [XR, S], [XR, ENTRY_Y], [73, ENTRY_Y]],
    entry: [[73, ENTRY_Y], [XR, ENTRY_Y], [XR, S], [73, S]],
    slabHoles: [[[73.17, WELL_N + 0.17], [SHAFT.x1 - 0.17, WELL_N + 0.17], [SHAFT.x1 - 0.17, ENTRY_Y - 0.17], [73.17, ENTRY_Y - 0.17]]], // the basement stairwell (patched back to its real length unless scullery layout A is on: build.js)
    finishHoles: [[[73.17, WELL_N + 0.17], [SHAFT.x1 - 0.17, WELL_N + 0.17], [SHAFT.x1 - 0.17, SHAFT.y0 - 0.02], [73.17, SHAFT.y0 - 0.02]]],
    slabHoles: [[[73.3, SHAFT.y0 + 0.2], [SHAFT.x1 - 0.2, SHAFT.y0 + 0.2], [SHAFT.x1 - 0.2, ENTRY_Y - 0.1], [73.3, ENTRY_Y - 0.1]]],
    porch: [[PORCH.nookX, 32], [PORCH.x1, 32], [PORCH.x1, PORCH.y1], [PORCH.nookX, PORCH.y1]],
    rooms: [
      { name: 'Living Room', dims: "15' x 15'6\"", floor: 'oak', wall: 'paint:#f1efe9', poly: [[XW, 16], [113.5, 16], [113.5, 32], [XW, 32]] },
      { name: 'Breakfast Nook', dims: "6' x 4'6\" · built-in bench", floor: 'oak', wall: 'paint:#f1efe9', poly: [[XW, 32], [PORCH.nookX, 32], [PORCH.nookX, PORCH.nookY], [XW, PORCH.nookY]] },
      { name: 'Kitchen', dims: "15'6\" x 12'6\" · island", floor: 'oak', wall: 'paint:#f1efe9', poly: [[XR, YB], [XW, YB], [XW, S], [XR, S]] },
      { name: 'Family Room', dims: "15'6\" x 10'", floor: 'oak', wall: 'paint:#f1efe9', poly: [[XR, N], [XW, N], [XW, YB], [CLOSET.front, YB], [CLOSET.front, YA], [STAIRS.main.x0, YA], [STAIRS.main.x0, YB], [XR, YB]] },
      { name: 'Stair', floor: null, wall: 'paint:#f1efe9', noLabel: true, poly: [[STAIRS.main.x0, YA], [CLOSET.x0, YA], [CLOSET.x0, YB], [STAIRS.main.x0, YB]] },
      { name: 'Closet', dims: "3'1\" x 5'6\" · under the stair", floor: 'oak', wall: 'paint:#f1efe9', poly: [[CLOSET.x0, YA], [CLOSET.front, YA], [CLOSET.front, YB], [CLOSET.x0, YB]] },
      { name: 'Bath Closet', floor: 'tile:#b8b9b6', wall: 'paint:#f1efe9', noLabel: true, poly: [[73, N], [CHASE.x1, N], [CHASE.x1, CHASE.y1], [73, CHASE.y1]] },
      { name: 'Bath', dims: "8'6\" x 11' · tub · closet", floor: 'tile:#b8b9b6', wall: 'paint:#f1efe9', poly: [[CHASE.x1, N], [XR, N], [XR, BATH_Y], [73, BATH_Y], [73, CHASE.y1], [CHASE.x1, CHASE.y1]] },
      { name: 'Pantry & Laundry', dims: "8'6\" x 6' + a 4' x 3'6\" pantry alcove", floor: 'oak', wall: 'paint:#f1efe9', poly: [[73, BATH_Y], [XR, BATH_Y], [XR, ENTRY_Y], [SHAFT.x1, ENTRY_Y], [SHAFT.x1, SHAFT.y0], [73, SHAFT.y0]] },
      { name: 'Basement Stair', floor: null, wall: 'paint:#f1efe9', noLabel: true, poly: [[73, SHAFT.y0], [SHAFT.x1, SHAFT.y0], [SHAFT.x1, ENTRY_Y], [73, ENTRY_Y]] },
      { rs: 'not:sculB&not:sculC', name: 'Back Entry', dims: "8'6\" x 5'6\" · at grade, 3 steps up", floor: 'tile:#77736b', y: ENTRY, wall: 'paint:#f1efe9', poly: [[73, ENTRY_Y], [XR, ENTRY_Y], [XR, S], [73, S]] },
      { name: 'Front Porch', dims: "6' x 6'6\"", floor: null, wall: 'paint:#f1efe9', porch: true, noLabel: true, poly: [[PORCH.nookX + 0.25, 32.25], [PORCH.x1, 32.25], [PORCH.x1, PORCH.y1], [PORCH.nookX + 0.25, PORCH.y1]] },
    ],
  },
  {
    id: 'f2', name: '2nd Floor', map: F2, floor: H.f2, extBottom: 0, extTop: H.knee, intTop: 8,
    sill: 2.0, head: 6.6, ceiling: 8, grille: 'dh',
    walls: [
      // ---- exterior: knee walls under the eaves, gable ends up to the roof
      [XW, 16, 113.5, 16, 'e'],
      [113.5, 16, 113.5, 24, 'e', [[20.2, 22.9, 'w', { g: 'dh', red: true, apron: true }]], { slope: [gy(0), gy(8)] }],
      [113.5, 24, 113.5, 32, 'e', [[25.1, 27.8, 'w', { g: 'dh', red: true, apron: true }]], { slope: [gy(8), gy(0)] }],
      [113.5, 32, XW, 32, 'e'],
      [XW, 32, XW, S, 'e'],
      [XW, S, GX1, S, 'e', [], { slope: [gy(0), gy(GAB)] }],
      [GX1, S, GX0, S, 'e', [[88.6, 91.3, 'w', { g: 'dh', red: true, apron: true }]], { top: H.knee + H.pitch * GAB }],
      [GX0, S, XR, S, 'e', [], { slope: [gy(GAB), gy(0)] }],
      [XR, S, 73, S, 'e', [], { top: H.kneeRear }],
      [73, S, 73, 28, 'e', [[31.3, 33.9, 'w', { g: 'dh', red: true }]], { slope: [gr(0), gr(RG)] }],
      [73, 28, 73, 20, 'e', [[21.4, 27.4, 's']], { top: H.kneeRear + H.pitchRear * RG, rs: 'off:mud|mdeck' }],   // pair of 3 ft doors onto the deck
      [73, 28, 73, 20, 'e', [[23.4, 26, 'w', { g: 'dh', red: true }]], { top: H.kneeRear + H.pitchRear * RG, rs: 'on:mud&not:mdeck&not:up2' }], // (deck removed: a window)
      [73, 28, 73, 20, 'e', [[23.4, 26, 'd', { hinge: 'lo', into: '-x', style: 'panel2' }]], { top: H.kneeRear + H.pitchRear * RG, rs: 'on:mud&not:mdeck&up2&not:mudK' }], // (or the door to a walk-in closet above the mudroom)
      [73, 28, 73, 20, 'e', [[21.6, 24.2, 'd', { hinge: 'lo', into: '+x', style: 'panel2' }]], { top: H.kneeRear + H.pitchRear * RG, rs: 'mudK' }], // (shorter connector: the door sits further north, under the high part of the garage's roof)
      [73, 20, 73, N, 'e', [[13.7, 16.3, 'w', { g: 'dh', red: true }]], { slope: [gr(RG), gr(0)], rs: 'not:mlink' }],
      [73, 20, 73, N, 'e', [], { slope: [gr(RG), gr(0)], rs: 'mlink' }], // (the connector's stair is behind this wall: no window)
      [73, N, XR, N, 'e', [], { top: H.kneeRear }],
      [XR, N, GX0, N, 'e', [], { slope: [gy(0), gy(GAB)] }],
      [GX0, N, GX1, N, 'e', [[88.6, 91.3, 'w', { g: 'dh', red: true, apron: true }]], { top: H.knee + H.pitch * GAB }],
      [GX1, N, XW, N, 'e', [], { slope: [gy(GAB), gy(0)] }],
      [XW, N, XW, 16, 'e'],
      // ---- interior (cut to the sloped ceilings), from the builder's plan
      ...[
        [HALL2, 16, HALL2, 32, 'i', [[25.1, 27.8, 'd', { hinge: 'hi', into: '+x', style: 'panel2' }]]],            // cross hall | bedroom 1
        [HALL2, 28.9, 113.5, 28.9, 'i', [[105.2, 107.65, 'd', { hinge: 'lo', into: '-y', style: 'panel2', closed: true }], [107.65, 110.1, 'd', { hinge: 'hi', into: '-y', style: 'panel2', closed: true }]]], // bedroom 1's closet along the south knee wall (5 ft pair of doors)
        [XW, 16, XW, YA, 'i', [[17.2, 19.8, 'd', { hinge: 'lo', into: '-x', style: 'panel2' }]]],                  // cross hall | bedroom 2
        [XW, YB, XW, 32, 'i', [[27.0, 29.7, 'd', { hinge: 'lo', into: '-x', style: 'panel2' }]]],                  // cross hall | primary bedroom
        [94.9, N, 94.9, 15.9, 'i', [[12.3, 14.8, 'd', { hinge: 'lo', into: '-x', style: 'panel2', closed: true }]]], [94.9, 15.9, XW, 15.9, 'i'], // bedroom 2's closet
        [XR, YA, XW, YA, 'i'],                                                                                     // bedroom 2 | vestibule + stair hall
        [XR, YB, XW, YB, 'i', [[82.8, 86.2, 'o', { head: 6.8, cased: true }]]],                                    // primary bedroom | vestibule (3'4" opening) + stair hall
        [WELL, YA, WELL, YB, 'i'],                                                                                 // vestibule | stair hall
        [XR, N, XR, YA, 'i'],                                                                                      // primary bath | bedroom 2
        [XR, YA, XR, YB, 'i', [[YA + 0.3, YB - 0.3, 'o', { head: 6.8, cased: true }]]],                            // vestibule | walk-in closet (open)
        [XR, YB, XR, S, 'i'],                                                                                      // behind the headboard: the walk-in closet
        [73, BATH2_Y, XR, BATH2_Y, 'i', [[74.1, 76.8, 'd', { hinge: 'hi', into: '-y', style: 'panel2' }]]],        // primary bath | walk-in closet
      ].flatMap(clip),
    ],
    footprint: [FOOT],
    slabHoles: [[[WELL + 0.17, YA + 0.15], [STAIRS.main.x1, YA + 0.15], [STAIRS.main.x1, YB - 0.15], [WELL + 0.17, YB - 0.15]]],
    rooms: [
      { name: 'Stair (open to below)', floor: null, wall: 'paint:#f1efe9', void: 'Stair', noLabel: true, poly: [[WELL, YA], [STAIRS.main.x1, YA], [STAIRS.main.x1, YB], [WELL, YB]] },
      { name: 'Bedroom 1', dims: "11'6\" x 12'6\" + closet", floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', poly: [[HALL2, 16], [113.5, 16], [113.5, 28.9], [HALL2, 28.9]] },
      { name: 'Closet', floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', noLabel: true, poly: [[HALL2, 28.9], [113.5, 28.9], [113.5, 32], [HALL2, 32]] },
      { name: 'Hall', floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', noLabel: true, poly: [[XW, 16], [HALL2, 16], [HALL2, 32], [XW, 32], [XW, YB], [STAIRS.main.x1, YB], [STAIRS.main.x1, YA], [XW, YA]] },
      { name: 'Bedroom 2', dims: "15'6\" x 10'", floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', poly: [[XR, N], [94.9, N], [94.9, 15.9], [XW, 15.9], [XW, YA], [XR, YA]] },
      { name: 'Closet', floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', noLabel: true, poly: [[94.9, N], [XW, N], [XW, 15.9], [94.9, 15.9]] },
      { name: 'Primary Bedroom', dims: "15'6\" x 12'6\"", floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', poly: [[XR, YB], [XW, YB], [XW, S], [XR, S]] },
      { name: 'Vestibule', floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', noLabel: true, poly: [[XR, YA], [WELL, YA], [WELL, YB], [XR, YB]] },
      { name: 'Walk-In Closet', dims: "8'6\" x 17' · staged as an office · deck doors", floor: 'carpet:#cfc8bd', wall: 'paint:#f1efe9', poly: [[73, BATH2_Y], [XR, BATH2_Y], [XR, S], [73, S]] },
      { name: 'Primary Bath', dims: "8'6\" x 10' · walk-in shower", floor: 'tile:#e6e3dd', wall: 'paint:#f1efe9', poly: [[73, N], [XR, N], [XR, BATH2_Y], [73, BATH2_Y]] },
    ],
  },
];

// ---------------------------------------------------------------- sketch -> plan
// The fixtures and furniture (furnish.js) were laid out on the first model of the house, which was fitted to photos
// before the builder's plans arrived: same rooms, slightly different sizes (29 ft wide instead of 27 ft 4 in, the stair
// walls at y 22 / 25.8, the rear part 10 ft deep). fit() carries a point of that sketch onto the plan, wall line to
// wall line, so those pieces keep their place against the walls. Everything else in the model is in plan feet.
const pw = (v, a, b) => { // piecewise linear through the knots a -> b, slope 1 outside them
  if (v <= a[0]) return b[0] + (v - a[0]);
  for (let i = 1; i < a.length; i++) if (v <= a[i]) return b[i - 1] + ((v - a[i - 1]) * (b[i] - b[i - 1])) / (a[i] - a[i - 1]);
  return b[b.length - 1] + (v - a[a.length - 1]);
};
export function fit(lv, x, y) {
  if (x < 73 || x > 113.5 || y < 9.5 || y > 38.7) return [x, y];
  if (x >= 99) { // wing, nook and porch
    const nook = lv === 'f1' && x < 104.5 && y > 32;
    return [pw(x, [99, 102, 104.5, 113.5], [XW, HALL2, PORCH.nookX, 113.5]), nook ? pw(y, [32, 38.5], [32, PORCH.nookY]) : y];
  }
  if (x >= 83) { // core
    const kitchen = lv === 'f1' && y > 25.8;
    return [kitchen ? pw(x, [83, 85, 97, 99], [XR, 84.8, 96.7, XW]) : pw(x, [83, 99], [XR, XW]), pw(y, [9.5, 22, 25.8, 38.5], [N, YA, YB, S])];
  }
  const fx = pw(x, [73, 79, 83], [73, 79, XR]); // rear part
  if (lv === 'f1') return [fx, pw(y, [9.5, 21.5, 31.7, 38.5], [N, BATH_Y, ENTRY_Y, S])];
  if (lv === 'f2') return [fx, pw(y, [9.5, 19.15, 38.5], [N, BATH2_Y, S])];
  return [fx, pw(y, [9.5, 38.5], [N, S])];
}

// ---------------------------------------------------------------- lot, street, neighbors, trees
// Lot: 132 ft (east-west) x 66 ft, from the county parcel. Mequon Ave runs along the east line.
export const LOT = { xSouth: 0, xNorth: 132, zBack: 0, zFront: 66, jog: [[-7, 0], [0, 0], [0, 21.5], [-7, 21.5]] };
export const X_AZ = 90; // +x points east (the lot is ~1.3 deg off true east-west)
export const STREET = { walk0: 133.5, walk1: 138.5, curb: 146, width: 32 };
export const STREETS = {};
export const CH = (p, q) => [p, q];
// the garage that is there now: 1.5-story gable, door in the east gable end (to be taken down)
export const OLD_GARAGE = { x0: -3.2, x1: 17.6, y0: 6.2, y1: 18.4, eave: 9.5, pitch: 12 / 12 };
const nb = (name, [x, z], rot, wall, parts, o = {}) => ({ name, x, z, rot, wall, parts, roof: 'shingle:n', ...o });
export const NEIGHBORS = [
  // south: gray stucco house close to the drive, with an asphalt drive of its own and a block garage behind
  nb('South neighbor', [104, 88], 0, '#a9a39a', [[-16, -14, 16, 14, 17, 'gx', 0.8]], { dist: 'south side' }),
  nb('', [52, 82], 0, '#8f8b84', [[-12, -9, 12, 9, 9, 'gx', 0.9]], { assumed: true }),
  // north: 2-story with a porch, a few feet past the lot line
  nb('North neighbor', [100, -22], 0, '#d9d2a8', [[-17, -13, 17, 13, 17, 'gz', 0.8], [17, -6, 24, 8, 9, 'hip']], { dist: 'north side' }),
  nb('', [46, -24], 0, '#cfd0cc', [[-10, -9, 10, 9, 9, 'gx', 0.7]], { assumed: true }),
  // behind (west): houses on the next street, past the fence
  nb('', [-52, 40], 0, '#d8cf8f', [[-16, -13, 16, 13, 10, 'gx', 0.6]], { assumed: true }),
  nb('', [-56, -8], 0, '#b9b3a6', [[-15, -12, 15, 12, 17, 'gz', 0.7]], { assumed: true }),
  nb('', [-48, 92], 0, '#c9c4b8', [[-15, -12, 15, 12, 10, 'hip']], { assumed: true }),
  // across Mequon Ave
  nb('', [208, 30], 0, '#e2ddd0', [[-16, -14, 16, 14, 17, 'gx', 0.9]], { assumed: true }),
  nb('', [208, -40], 0, '#c5ccd0', [[-15, -13, 15, 13, 17, 'gz', 0.8]], { assumed: true }),
  nb('', [210, 98], 0, '#d6cdb6', [[-16, -13, 16, 13, 17, 'hip']], { assumed: true }),
  nb('', [104, 156], 0, '#dcd7cc', [[-16, -13, 16, 13, 17, 'gx', 0.8]], { assumed: true }),
  nb('', [100, -92], 0, '#cfc9bb', [[-16, -13, 16, 13, 17, 'gx', 0.8]], { assumed: true }),
];
// Trees: [kind, x, z, height, canopy radius, tag?]. From the aerial notes and the on-site photos: canopy along the
// north line, big spruces at the back, an ornamental red maple behind the house, a big street tree out front.
// Trees tagged with a garage option's letters are taken out when that garage is built.
export const TREES = [
  ['maple', 30, -6, 46, 15], ['linden', 62, -8, 44, 14], ['maple', 92, -34, 48, 16],
  ['spruce', -14, 34, 52], ['spruce', -18, 52, 48], ['spruce', 4, 60, 46, null, 'not:gar:A&not:gar:J&not:gar:K&not:gar:L&not:gar:M&not:gar:N&not:gar:O&not:gar:P&not:gar:Q'], ['spruce', -10, 8, 44],
  ['purple', 31, 27, 17, 8, 'gar:0|gar:J|gar:K|gar:M|gar:N|gar:Q'], // the red maple behind the house: it can stay with the south-west garages
  ['purple', 35, 45.5, 17, 8, 'gar:H&not:drv:full|gar:R&not:drv:full|gar:T&not:drv:full'], // ... and with garage H or R (or the flipped attached garage T) it is moved 19 ft south, into the lawn the drive no longer crosses
  ['locust', 46, 62.5, 30, 8], ['linden', 20, 78, 44, 14], ['maple', 78, 84, 44, 13],
  ['shrubTree', 112, 57, 13, 6.5], ['shrubTree', 122, 60, 11, 5],
  ['oak', 141, 73, 56, 20], ['maple', 142, -12, 44, 14], ['maple', 143, 118, 42, 14],
  ['maple', -40, 70, 44, 15], ['linden', -30, -30, 46, 15],
];
export const ARBORVITAE = { x: 0, z0: 0, z1: -1, step: 4 };
export const GROUND = { duff: [], redBed: [] };
export const TRAY = { px: [0, 0, 1, 1], c: 0, depth: 0 };
export const trayOct = () => [];
export const LATITUDE = 43.3;
