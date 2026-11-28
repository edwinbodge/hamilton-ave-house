// Ground heights for the Mequon Ave lot, from the USGS 3DEP 1 m lidar (sampled every 3 ft on the model's own grid,
// 2026-11-28). Values are tenths of a foot relative to the grade at the front of the house. The ground is level around
// the house and falls toward the south-west corner; the steep bank is just past the rear lot line.
import * as THREE from 'three';
export const TERRAIN = { x0: -24, y0: -9, step: 3, nx: 59, ny: 29, z: [
  -66,-64,-60,-52,-46,-32,-20,-16,-14,-12,-12,-10,-8,-5,-1,4,5,8,9,9,9,10,10,11,10,10,10,11,12,13,13,14,14,14,13,13,13,13,14,14,15,15,13,12,11,10,9,8,7,6,4,2,-2,-4,-3,-3,-6,-7,-7,
  -68,-65,-60,-51,-45,-32,-20,-15,-13,-13,-12,-11,-8,-5,-1,3,5,6,7,7,7,8,8,9,10,9,9,10,10,11,11,12,12,12,12,12,12,12,13,14,15,15,13,12,11,10,9,8,6,5,3,1,-3,-4,-4,-5,-7,-7,-8,
  -69,-65,-60,-51,-45,-32,-20,-14,-13,-13,-12,-11,-8,-5,-1,2,3,4,5,5,6,6,6,8,9,8,8,9,9,10,10,11,12,12,11,11,11,11,13,13,15,15,13,11,9,9,7,7,5,4,1,0,-4,-5,-5,-6,-8,-9,-9,
  -71,-65,-60,-52,-46,-32,-19,-14,-13,-12,-12,-10,-7,-4,-1,1,1,2,3,4,5,5,6,7,8,7,7,7,8,9,9,10,10,10,10,9,10,11,12,13,14,14,12,10,8,7,6,5,4,2,0,-1,-5,-7,-7,-7,-9,-10,-9,
  -77,-70,-63,-53,-47,-34,-21,-15,-13,-11,-11,-10,-7,-4,-1,0,0,1,2,2,3,3,4,6,6,6,5,6,7,8,8,9,9,8,8,8,9,10,11,11,12,12,11,8,6,5,5,3,2,1,-1,-2,-5,-7,-7,-8,-10,-11,-11,
  -84,-79,-66,-56,-43,-36,-24,-16,-13,-11,-10,-9,-7,-4,-2,-2,-1,-1,0,1,1,2,3,4,5,3,3,4,4,6,6,7,7,6,6,7,7,8,8,8,8,9,8,6,5,4,3,2,1,0,-1,-2,-5,-7,-7,-8,-11,-11,-11,
  -86,-82,-76,-64,-49,-42,-29,-19,-13,-10,-10,-8,-7,-5,-4,-3,-3,-3,-2,-2,-1,0,1,2,3,3,1,1,2,3,4,5,5,4,4,4,4,5,5,5,5,6,7,6,4,4,3,1,0,-1,-2,-3,-5,-7,-7,-8,-11,-12,-11,
  -90,-87,-83,-72,-56,-48,-35,-24,-15,-10,-9,-9,-8,-7,-5,-4,-4,-4,-4,-4,-3,-2,-1,0,1,2,1,0,0,1,2,3,2,1,3,3,3,3,3,3,4,5,5,4,4,3,2,0,-1,-1,-3,-4,-6,-8,-8,-9,-11,-12,-12,
  -92,-89,-85,-78,-62,-53,-39,-27,-17,-10,-9,-8,-8,-7,-6,-5,-5,-4,-5,-5,-5,-4,-4,-3,-2,0,0,-1,-1,0,1,1,0,0,0,0,0,1,1,2,2,3,4,3,2,1,1,-1,-2,-3,-4,-5,-7,-9,-9,-10,-12,-12,-12,
  -93,-90,-87,-80,-65,-57,-42,-30,-19,-11,-8,-8,-8,-7,-7,-6,-6,-5,-6,-6,-6,-5,-5,-4,-3,-1,-1,-2,-2,-2,-2,-2,-3,-3,-3,-3,-2,-1,-1,0,1,2,3,3,2,0,-1,-3,-4,-4,-5,-6,-7,-9,-10,-11,-13,-13,-13,
  -94,-91,-89,-82,-68,-59,-44,-31,-20,-12,-8,-8,-8,-7,-7,-6,-5,-5,-6,-6,-7,-7,-6,-6,-4,-3,-3,-3,-3,-4,-4,-5,-5,-5,-5,-4,-4,-3,-2,-2,-1,1,2,2,1,-1,-1,-4,-5,-6,-7,-7,-8,-10,-11,-12,-14,-15,-14,
  -95,-92,-90,-84,-69,-60,-44,-32,-21,-12,-8,-8,-7,-7,-7,-6,-5,-5,-6,-6,-7,-7,-7,-6,-5,-5,-4,-4,-4,-5,-5,-6,-7,-7,-6,-6,-5,-4,-4,-3,-2,-1,0,0,-1,-2,-3,-5,-6,-6,-7,-8,-9,-10,-11,-12,-14,-15,-15,
  -96,-93,-91,-87,-71,-61,-43,-30,-19,-12,-9,-9,-8,-7,-7,-6,-5,-5,-5,-5,-6,-6,-6,-6,-6,-6,-5,-5,-5,-5,-6,-7,-8,-8,-8,-7,-6,-6,-5,-4,-4,-1,-1,-1,-2,-3,-3,-5,-7,-7,-8,-9,-10,-11,-12,-13,-15,-16,-16,
  -97,-95,-92,-87,-72,-63,-44,-29,-18,-13,-11,-11,-10,-8,-7,-5,-4,-4,-4,-4,-5,-6,-6,-7,-7,-6,-6,-5,-5,-5,-6,-7,-8,-8,-8,-8,-7,-6,-6,-5,-4,-3,-2,-3,-4,-5,-5,-7,-8,-8,-9,-10,-10,-12,-12,-14,-16,-17,-17,
  -98,-96,-93,-88,-75,-65,-46,-32,-22,-17,-15,-15,-13,-11,-9,-6,-5,-4,-3,-4,-5,-6,-6,-6,-7,-6,-6,-5,-5,-6,-6,-7,-7,-8,-8,-8,-8,-8,-7,-6,-6,-5,-4,-5,-6,-7,-7,-8,-9,-9,-10,-11,-11,-12,-13,-15,-18,-18,-18,
  -100,-98,-94,-89,-76,-67,-49,-37,-27,-23,-21,-21,-19,-16,-13,-10,-6,-6,-4,-5,-6,-6,-6,-7,-7,-7,-7,-6,-6,-6,-6,-6,-7,-8,-9,-9,-9,-9,-8,-7,-7,-6,-7,-7,-8,-9,-9,-10,-11,-11,-11,-12,-13,-13,-14,-16,-18,-19,-19,
  -100,-98,-96,-90,-76,-68,-52,-39,-29,-25,-24,-24,-22,-19,-15,-13,-11,-10,-9,-9,-9,-8,-8,-8,-8,-7,-7,-7,-7,-7,-7,-7,-7,-8,-9,-9,-9,-9,-9,-8,-8,-8,-8,-9,-9,-10,-10,-11,-13,-13,-13,-14,-14,-14,-15,-17,-19,-19,-19,
  -101,-99,-96,-91,-78,-70,-54,-40,-32,-29,-28,-29,-28,-25,-21,-18,-16,-15,-14,-13,-12,-11,-10,-9,-9,-8,-7,-7,-8,-8,-8,-8,-8,-8,-9,-9,-9,-9,-10,-10,-10,-10,-10,-10,-10,-11,-11,-12,-13,-13,-14,-14,-14,-14,-15,-17,-20,-20,-20,
  -102,-100,-98,-93,-84,-77,-58,-42,-33,-32,-32,-32,-31,-29,-26,-23,-20,-19,-17,-16,-15,-13,-12,-11,-11,-10,-8,-8,-8,-8,-8,-8,-8,-9,-9,-9,-10,-10,-10,-10,-10,-10,-10,-10,-11,-11,-12,-12,-13,-14,-15,-15,-15,-16,-17,-20,-21,-21,-21,
  -103,-101,-99,-95,-85,-67,-58,-43,-35,-34,-35,-35,-34,-32,-29,-26,-23,-22,-20,-19,-18,-16,-15,-14,-13,-12,-10,-10,-9,-9,-9,-9,-9,-9,-9,-9,-10,-11,-11,-11,-11,-11,-11,-12,-12,-12,-12,-13,-13,-14,-15,-16,-16,-17,-19,-21,-23,-22,-21,
  -104,-102,-100,-96,-84,-66,-58,-44,-39,-38,-38,-38,-36,-34,-31,-27,-25,-24,-22,-21,-20,-19,-17,-15,-14,-13,-12,-11,-11,-10,-10,-10,-10,-9,-10,-10,-10,-11,-12,-11,-11,-11,-12,-12,-13,-13,-13,-13,-13,-14,-15,-16,-17,-17,-19,-22,-23,-23,-22,
  -104,-102,-100,-96,-84,-66,-58,-46,-41,-41,-41,-39,-38,-35,-31,-29,-26,-25,-23,-22,-21,-20,-18,-18,-17,-16,-15,-14,-13,-13,-13,-12,-11,-11,-11,-11,-11,-12,-12,-12,-12,-12,-13,-13,-13,-13,-14,-13,-13,-13,-14,-16,-17,-18,-19,-21,-23,-23,-23,
  -104,-102,-99,-94,-82,-66,-58,-46,-42,-41,-41,-40,-39,-37,-34,-32,-28,-27,-24,-23,-22,-22,-20,-20,-19,-19,-18,-17,-15,-15,-15,-14,-13,-13,-12,-13,-13,-13,-13,-12,-13,-13,-14,-14,-14,-14,-14,-14,-13,-13,-14,-16,-17,-18,-18,-21,-23,-24,-23,
  -103,-100,-99,-94,-82,-66,-59,-48,-44,-42,-42,-41,-40,-38,-36,-33,-28,-26,-24,-23,-23,-22,-22,-21,-20,-20,-19,-18,-17,-17,-16,-15,-14,-14,-13,-13,-13,-14,-14,-13,-13,-13,-14,-14,-14,-14,-14,-13,-13,-13,-14,-15,-16,-18,-18,-21,-23,-24,-24,
  -101,-98,-96,-92,-81,-67,-61,-50,-45,-43,-42,-41,-41,-39,-36,-31,-27,-23,-23,-22,-22,-22,-22,-21,-21,-20,-19,-18,-18,-18,-17,-16,-15,-14,-14,-14,-14,-15,-14,-14,-14,-14,-14,-14,-14,-14,-13,-13,-12,-12,-13,-16,-17,-19,-19,-21,-23,-25,-25,
  -99,-96,-94,-91,-80,-67,-61,-50,-45,-44,-43,-42,-41,-39,-34,-29,-25,-23,-23,-23,-23,-23,-22,-21,-20,-20,-19,-18,-18,-18,-18,-17,-15,-14,-15,-14,-15,-16,-16,-15,-14,-15,-15,-15,-15,-14,-14,-13,-13,-13,-14,-16,-20,-20,-20,-21,-24,-26,-26,
  -102,-98,-95,-90,-79,-68,-63,-54,-49,-45,-43,-42,-41,-37,-33,-28,-26,-24,-24,-24,-24,-23,-22,-20,-20,-20,-19,-18,-18,-18,-18,-17,-16,-15,-16,-16,-16,-17,-17,-16,-16,-16,-16,-16,-16,-15,-15,-14,-14,-15,-16,-18,-20,-20,-21,-23,-26,-28,-28,
  -108,-103,-98,-92,-83,-72,-68,-59,-54,-49,-45,-42,-40,-36,-32,-28,-26,-25,-25,-25,-25,-24,-22,-21,-20,-20,-19,-19,-18,-18,-18,-18,-17,-17,-18,-18,-18,-18,-18,-17,-16,-17,-17,-17,-17,-16,-16,-16,-16,-17,-18,-20,-21,-22,-23,-25,-28,-29,-28,
  -115,-109,-102,-94,-86,-75,-70,-62,-56,-51,-46,-42,-40,-34,-30,-29,-28,-27,-27,-26,-26,-25,-23,-22,-22,-22,-21,-20,-20,-20,-20,-19,-19,-19,-20,-20,-20,-20,-18,-18,-17,-18,-18,-18,-18,-18,-18,-18,-19,-20,-21,-22,-23,-22,-24,-26,-29,-30,-28,
] };
const T = TERRAIN, X1 = T.x0 + (T.nx - 1) * T.step, Y1 = T.y0 + (T.ny - 1) * T.step;
// level pad around the house and the mudroom addition (the model's porch, steps and stoops assume it), easing out over 10 ft
const FLAT = { x0: 61, x1: 116, y0: 7, y1: 41, ease: 10 };
function raw(x, y) {
  const fx = Math.max(0, Math.min(T.nx - 1.0001, (x - T.x0) / T.step)), fy = Math.max(0, Math.min(T.ny - 1.0001, (y - T.y0) / T.step));
  const i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j, z = T.z, n = T.nx;
  return ((z[j * n + i] * (1 - a) + z[j * n + i + 1] * a) * (1 - b) + (z[(j + 1) * n + i] * (1 - a) + z[(j + 1) * n + i + 1] * a) * b) / 10;
}
export function elev(x, y) {
  const dx = Math.max(FLAT.x0 - x, 0, x - FLAT.x1), dy = Math.max(FLAT.y0 - y, 0, y - FLAT.y1), d = Math.hypot(dx, dy);
  if (d <= 0) return 0;
  const w = Math.min(1, d / FLAT.ease);
  return raw(x, y) * w * w * (3 - 2 * w);
}
export const TERRAIN_BOX = { x0: T.x0, x1: X1, y0: T.y0, y1: Y1 };

// ---- draping: move everything on the site with the ground. Flat pieces (lawn, drive, pavers) are cut finer first so
// they follow it; upright things (trees, fences, posts) simply ride up or down with the ground under each point.
const seen = new WeakSet();
const ident = (m) => { const e = m.elements; for (let i = 0; i < 16; i++) if (Math.abs(e[i] - (i % 5 === 0 ? 1 : 0)) > 1e-6) return false; return true; };
function refine(geo, elev) { // split big, flat, upward triangles where the ground bends under them
  const P = geo.getAttribute('position'), N = geo.getAttribute('normal');
  if (!P || !N || P.count > 400000) return geo;
  let need = false;
  const idx = geo.index, tri = idx ? idx.count / 3 : P.count / 3, vi = (t, k) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
  const bend = (ax, az, bx, bz) => Math.abs(elev((ax + bx) / 2, (az + bz) / 2) - (elev(ax, az) + elev(bx, bz)) / 2);
  const big = (ax, az, bx, bz, cx, cz) => {
    const L = Math.max(Math.hypot(ax - bx, az - bz), Math.hypot(bx - cx, bz - cz), Math.hypot(cx - ax, cz - az));
    if (L < 2) return false;
    if (bend(ax, az, bx, bz) > 0.012 || bend(bx, bz, cx, cz) > 0.012 || bend(cx, cz, ax, az) > 0.012) return true;
    const inBox = Math.max(ax, bx, cx) > T.x0 - 12 && Math.min(ax, bx, cx) < X1 + 12 && Math.max(az, bz, cz) > T.y0 - 12 && Math.min(az, bz, cz) < Y1 + 12;
    return inBox && L > 6;
  };
  for (let t = 0; t < tri && !need; t++) {
    const a = vi(t, 0), b = vi(t, 1), c = vi(t, 2);
    if (N.getY(a) < 0.9 || N.getY(b) < 0.9 || N.getY(c) < 0.9) continue;
    if (Math.abs(P.getY(a) - P.getY(b)) > 0.01 || Math.abs(P.getY(a) - P.getY(c)) > 0.01) continue;
    need = big(P.getX(a), P.getZ(a), P.getX(b), P.getZ(b), P.getX(c), P.getZ(c));
  }
  if (!need) return geo;
  const g = idx ? geo.toNonIndexed() : geo, names = Object.keys(g.attributes), attrs = names.map((n) => g.getAttribute(n)), out = names.map(() => []);
  const pi = names.indexOf('position'), ni = names.indexOf('normal');
  const get = (v) => attrs.map((a) => { const r = []; for (let k = 0; k < a.itemSize; k++) r.push(a.array[v * a.itemSize + k]); return r; });
  const mid = (A, B) => A.map((a, i) => a.map((x, k) => (x + B[i][k]) / 2));
  const emit = (A, B, C) => { for (const V of [A, B, C]) V.forEach((a, i) => out[i].push(...a)); };
  const rec = (A, B, C, depth) => {
    const a = A[pi], b = B[pi], c = C[pi];
    const flat = A[ni][1] > 0.9 && B[ni][1] > 0.9 && C[ni][1] > 0.9 && Math.abs(a[1] - b[1]) < 0.01 && Math.abs(a[1] - c[1]) < 0.01;
    if (depth > 9 || !flat || !big(a[0], a[2], b[0], b[2], c[0], c[2])) return emit(A, B, C);
    const ab = mid(A, B), bc = mid(B, C), ca = mid(C, A);
    rec(A, ab, ca, depth + 1); rec(ab, B, bc, depth + 1); rec(ca, bc, C, depth + 1); rec(ab, bc, ca, depth + 1);
  };
  const n = g.getAttribute('position').count / 3;
  for (let t = 0; t < n; t++) rec(get(t * 3), get(t * 3 + 1), get(t * 3 + 2), 0);
  const ng = new THREE.BufferGeometry();
  names.forEach((nm, i) => ng.setAttribute(nm, new THREE.BufferAttribute(new attrs[i].array.constructor(out[i]), attrs[i].itemSize, attrs[i].normalized)));
  ng.userData = geo.userData;
  return ng;
}
function line(o) { // lot lines: resample so they follow the ground
  const P = o.geometry.getAttribute('position'), pts = [];
  for (let i = 0; i < P.count - 1; i++) {
    const a = new THREE.Vector3().fromBufferAttribute(P, i), b = new THREE.Vector3().fromBufferAttribute(P, i + 1), n = Math.max(1, Math.ceil(a.distanceTo(b) / 3));
    for (let k = 0; k < n; k++) pts.push(a.clone().lerp(b, k / n));
    if (i === P.count - 2) pts.push(b);
  }
  o.geometry = new THREE.BufferGeometry().setFromPoints(pts);
}
export function drape(root) {
  root.updateWorldMatrix(true, true);
  const walk = (o, fn) => {
    if (seen.has(o)) return; seen.add(o);
    const elev = o.userData.elevFn || fn; // a group may bring its own heights (a filled, level pad)
    if (!ident(o.matrixWorld)) { // placed objects (labels, instanced props): ride with the ground at their own spot
      if (o.isInstancedMesh && ident(o.matrix)) {
        const m = new THREE.Matrix4();
        for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.elements[13] += elev(m.elements[12], m.elements[14]); o.setMatrixAt(i, m); }
        o.instanceMatrix.needsUpdate = true; return;
      }
      const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); o.position.y += elev(p.x, p.z); return;
    }
    if (o.isInstancedMesh) {
      const m = new THREE.Matrix4();
      for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); m.elements[13] += elev(m.elements[12], m.elements[14]); o.setMatrixAt(i, m); }
      o.instanceMatrix.needsUpdate = true;
    } else if (o.geometry && !seen.has(o.geometry)) {
      if (o.isLine && !o.isLineSegments) line(o); else if (o.isMesh) o.geometry = refine(o.geometry, elev);
      const g = o.geometry, P = g.getAttribute('position'); seen.add(g);
      for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + elev(P.getX(i), P.getZ(i)));
      P.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox();
      if (o.isLine && o.computeLineDistances) o.computeLineDistances();
    }
    for (const c of [...o.children]) walk(c, elev);
  };
  walk(root, elev);
}
