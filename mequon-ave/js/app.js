import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { Look } from './render.js';
import { buildHouse, roomAtPoint, DOORS } from './build.js';
import { CONTROLS, PRESETS as STYLE_PRESETS, DEFAULT_PRESET, applyStyle } from './themes.js';
import { EXT_CONTROLS, EXT_PRESETS, applyExterior } from './exterior.js';
import { RENO_LABELS, RENO_ROOMS, YARD_SETS, LAZY } from './reno.js';
import { buildSite } from './site.js';
import { drape, elev } from './terrain.js';
import { PHYS, pip, V, addSolid, addFloorPoly, applyFinish, ORIGIN, setModels } from './geom.js';
import { LOT, LATITUDE, X_AZ, toFt, LEVELS, H } from './data.js';
import { initEditor } from './edit.js';

// ------------------------------------------------------------------ renderer & scene
const app = document.getElementById('app');
// tone mapping, exposure, shadows and the post pipeline are set up by Look (render.js)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
app.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
labelRenderer.domElement.className = 'labels';
app.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene(); // sky dome, fog and environment maps come from Look

const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.2, 2000);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.maxPolarAngle = Math.PI * 0.495;
orbit.minDistance = 4;
orbit.maxDistance = 500;

const hemi = new THREE.HemisphereLight('#dbe9f6', '#b3a68e', 0.55);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff4e0', 2.4);
sun.castShadow = true; // shadow camera bounds, bias and map size: Look.fitShadow / setQuality
const sunTarget = new THREE.Object3D();
sunTarget.position.set(30, 0, 25);
scene.add(sunTarget);
sun.target = sunTarget;
scene.add(sun);
const fill = new THREE.AmbientLight('#fff8ee', 0.2); // a little extra interior bounce light
scene.add(fill);

// ------------------------------------------------------------------ model
const { house, groups, furn, labels, renos } = buildHouse();
scene.add(house);
const site = buildSite();
scene.add(site);
// the ground is not level: drape the site (lawn, drive, trees, yard pieces) over the lidar heights
drape(site); for (const g of renos) if (g.userData.level === 'site') drape(g);
const trees = site.getObjectByName('trees');
const MULCH = []; site.traverse((o) => { if (o.isMesh && o.name === 'mulch') MULCH.push(o); });
// floor views: trees between the camera and the house get a see-through tunnel cut in them (a cone along the
// line of sight, wider at the house), so you can look at the house from any side
const treeCut = { cam: { value: new THREE.Vector3() }, tgt: { value: new THREE.Vector3() }, on: { value: 0 } };
trees.traverse((m) => {
  if (!m.isMesh || m.material.userData.treeCut) return;
  const mat = m.material, prev = mat.onBeforeCompile, prevKey = mat.customProgramCacheKey && mat.customProgramCacheKey.bind(mat);
  mat.userData.treeCut = true;
  mat.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(mat, sh, r);
    Object.assign(sh.uniforms, { tcCam: treeCut.cam, tcTgt: treeCut.tgt, tcOn: treeCut.on });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTcW;').replace('#include <project_vertex>', '#include <project_vertex>\nvTcW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTcW; uniform vec3 tcCam; uniform vec3 tcTgt; uniform float tcOn;')
      .replace('void main() {', 'void main() {\n  if (tcOn > 0.5) { vec3 dd = tcTgt - tcCam; float L = length(dd); vec3 u = dd / L; float t = dot(vTcW - tcCam, u); if (t > 0.0 && t < L + 20.0) { float rr = length(vTcW - tcCam - u * t); if (rr < mix(6.0, 34.0, clamp(t / L, 0.0, 1.0))) discard; } }');
  };
  mat.customProgramCacheKey = () => (prevKey ? prevKey() : '') + '|treecut';
  mat.needsUpdate = true;
});
// the shadow camera covers the lot (house + yard), not the neighbours
const lotBox = new THREE.Box3().setFromObject(house);
// (shadows reach well past the lot lines: the big trees' evening shadows fall across the neighbors' lawns and the street)
lotBox.expandByPoint(V(LOT.xSouth - 55, -12, LOT.zBack - 50)).expandByPoint(V(LOT.xNorth + 45, lotBox.max.y + 4, LOT.zFront + 50));
const gfx = new Look({ renderer, scene, camera, sun, hemi, fill, house, bounds: lotBox });
const lotLines = site.getObjectByName('lotLines');

// ------------------------------------------------------------------ state & UI wiring
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const state = {
  view: 'ext', labels: true, furniture: true, mode: 'orbit', layout: 'T2', garage: 'Q', link: '0', yard: 'D', drive: 'far', lane: 'solid', surf: 'concrete', mudv: 'N', scul: 'A', mwide: '1', mlaundry: 'T', gdoors: 'W', groof: 'H', upuse: 'R', ubath: '1', office: '0',
  reno: { mud: true, front: true, niche: true, gymx: false, fence: true, xst: false, rdeck: false, scul: true }, // the page opens on the suggested plan
  style: { ...STYLE_PRESETS[DEFAULT_PRESET].values },
  ext: { ...EXT_PRESETS.listed.values, garageDoor: '#3a3835' },
};
const STORE = 'mequon-options';
// renovations always start off so the house opens as it is today; the interior style is remembered
try { const saved = JSON.parse(localStorage.getItem(STORE) || 'null'); if (saved && saved.style) for (const k of Object.keys(state.style)) if (saved.style[k] !== undefined) state.style[k] = saved.style[k]; if (saved && saved.ext) for (const k of Object.keys(state.ext)) if (saved.ext[k] !== undefined) state.ext[k] = saved.ext[k]; } catch {}
const saveOptions = () => { try { localStorage.setItem(STORE, JSON.stringify({ reno: state.reno, layout: state.layout, style: state.style, ext: state.ext })); } catch {} };

function isVisible(o) {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

const PRESETS = {
  ext: { pos: [168, 26, 50], tgt: [98, 7, 26] },
  f2: { pos: [93, 78, 66], tgt: [93, 10, 25] },
  f1: { pos: [93, 70, 64], tgt: [93, 0, 25] },
  b: { pos: [93, 58, 60], tgt: [93, -8, 25] },
  yard: { pos: [46, 86, 104], tgt: [52, 0, 30] },
  drive: { pos: [162, 22, 60], tgt: [95, 0, 45] },
  living: { pos: [106.3, 27, 43], tgt: [106.3, 1, 22.5] },
  mudroom: { pos: [62, 26, 33], tgt: [64, -1, 15] },
};
let tween = null;
function flyTo(p) {
  tween = { t: 0, fromP: camera.position.clone(), fromT: orbit.target.clone(), toP: V(...p.pos), toT: V(...p.tgt) };
}

function applyView() {
  const v = state.view;
  groups.roof.visible = v === 'ext';
  groups.f2.visible = v === 'ext' || v === 'f2';
  groups.f1.visible = v !== 'b';
  groups.b.visible = true;
  const showLabels = (lv) => state.labels && state.mode === 'orbit' && v === lv;
  for (const id of ['b', 'f1', 'f2']) {
    furn[id].visible = state.furniture;
    for (const l of labels[id]) l.visible = showLabels(id) && !HIDE_LABELS.some(([r, n]) => state.reno[r] && n.test(l.userData.name)) && !(id === 'b' && state.layout === 'D' && /^(Hall|Recreation Room)$/.test(l.userData.name)) && !(id === 'b' && state.layout !== '0' && /roughed in/.test(l.userData.name));
  }
  for (const l of RENO_LABELS) l.visible = showLabels(l.userData.level) && activeTag(l.userData.rs);
  $$('.views button').forEach((b) => b.classList.toggle('on', b.dataset.view === v));
  for (const m of MULCH) m.visible = v !== 'b'; // the front beds would sit like a lid over the basement cutaway
  editor && editor.applyLevels();
  gfx.dirty();
}
function setView(v, fly = false) { // (the view buttons and number keys only change what is shown: the camera stays put)
  state.view = v;
  applyView();
  if (fly) flyTo(PRESETS[v]);
}
$$('.views button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));
$('#tgl-furn').addEventListener('change', (e) => { state.furniture = e.target.checked; applyReno(); });
async function applyModels() {
  const st = $('#models-status'), on = $('#tgl-models').checked;
  try {
    await setModels(on, (n, of) => { st.textContent = `(loading ${n}/${of})`; gfx.dirty(); });
    st.textContent = '';
    editor && editor.refresh();
  } catch (err) { st.textContent = '(could not load)'; console.error(err); }
  gfx.dirty();
}
$('#tgl-models').addEventListener('change', applyModels);
setTimeout(applyModels, 0);
$('#tgl-labels').addEventListener('change', (e) => { state.labels = e.target.checked; applyView(); });
$('#tgl-trees').addEventListener('change', (e) => { trees.visible = e.target.checked; gfx.dirty(); });
$('#tgl-lot').addEventListener('change', (e) => { lotLines.visible = e.target.checked; });
$('#panel-toggle').addEventListener('click', () => document.body.classList.toggle('collapsed'));

// ------------------------------------------------------------------ renovations
const renoSets = [...renos, ...(site.userData.renos || [])];
// labels of as-built rooms a renovation relabels
const HIDE_LABELS = [['scul', /^(Back Entry|Pantry & Laundry)$/]];
// exterior finishes come from the exterior style (exterior.js); the facade renovations pick their matching preset
function applyReno() {
  state.reno.mud = state.mudv !== '0';
  if (state.mudv === '0' || !state.scul) state.scul = '0'; // the scullery pantry takes the back door, so it needs a mudroom
  state.reno.scul = state.scul !== '0';
  if (state.scul !== '0') state.reno.niche = false; // (both scullery layouts rebuild the stairwell the shelf sits over)
  applyFinish('drive', { concrete: 'paving', asphalt: 'asphalt', cobble: 'cobble' }[state.surf]);
  for (const l of LAZY) if (!l.done && activeTag(l.tag)) { l.done = true; l.fn(); }
  for (const g of renoSets) g.visible = activeTag(g.userData.rs);
  document.querySelectorAll('[data-reno]').forEach((el) => { el.checked = !!state.reno[el.dataset.reno]; });
  document.querySelectorAll('[data-sel]').forEach((r) => { r.checked = r.value === state[r.dataset.sel]; });
  { const pn = planNow(); document.querySelectorAll('input[name="plan"]').forEach((el) => { el.checked = el.value === pn; }); }
  editor && editor.setPlan(false);
  applyView();
  saveOptions();
}
document.querySelectorAll('[data-reno]').forEach((el) => el.addEventListener('change', () => {
  state.reno[el.dataset.reno] = el.checked;
  if (el.dataset.reno === 'rdeck' && el.checked) { if ('KL'.includes(state.mudv)) state.mudv = 'H'; if (state.mudv === '0' || state.mudv === 'X') state.mudv = 'N'; if (state.office === '4') state.office = '0'; if (state.mudv === 'H' && !'EFT'.includes(state.garage)) state.mudv = 'N'; } // the roof patio sits on the mudroom block
  if (el.dataset.reno === 'gymx' && el.checked) { state.mudv = 'N'; state.link = '0'; } // the gym addition hangs off the north mudroom
  if (el.dataset.reno === 'xst' && el.checked) { if (!'HR'.includes(state.garage)) state.garage = 'H'; state.groof = 'H'; state.link = '0'; if (state.mudv === 'H') state.mudv = 'N'; } // the stair bump needs the north-west corner and the rear gable
  // the two exterior looks are alternatives
  if (el.checked && el.dataset.reno === 'facade') state.reno.classic = false;
  if (el.checked && el.dataset.reno === 'classic') state.reno.facade = false;
  // so are the two front-room uses
  if (el.checked && el.dataset.reno === 'frontOffice') state.reno.frontDining = false;
  if (el.checked && el.dataset.reno === 'frontDining') state.reno.frontOffice = false;
  if (el.dataset.reno === 'facade' || el.dataset.reno === 'classic') syncExtToFacade();
  applyReno();
}));
// Two recommended plans, each a whole checklist of options, plus "as listed". A = garage Q in the south-west corner at the end
// of the drive; B = garage H in the north-west corner (where the old garage is) with the drive curving over to it.
const PLAN_BASE = { reno: ['mud', 'front', 'niche', 'fence', 'scul'], scul: 'A', link: '0', yard: 'D', mudv: 'N', mlaundry: 'T', layout: 'T2', drive: 'far', gdoors: 'W', groof: 'H' };
// C and D are the ambitious ones: the three-car garage E joined onto the house through the mudroom (C), or through a
// two-story rear addition with an office and closet above the mudroom (D)
const PLANS = { A: { ...PLAN_BASE, garage: 'Q' }, B: { ...PLAN_BASE, garage: 'H', drive: 'old' }, C: { ...PLAN_BASE, reno: [...PLAN_BASE.reno, 'rdeck'], garage: 'E', mudv: 'H' }, D: { ...PLAN_BASE, garage: 'E', mudv: 'X' },
  C2: { ...PLAN_BASE, reno: [...PLAN_BASE.reno, 'rdeck'], garage: 'T', mudv: 'H' },
  // E1 / E2: plan C with a two-story connector in place of the mudroom and roof patio (stairs up and down inside it, a basement under it)
  E1: { ...PLAN_BASE, garage: 'E', mudv: 'L' }, E2: { ...PLAN_BASE, garage: 'E', mudv: 'K' } }; // C2: plan C with the garage flipped (cars next to the house)
const SUGG_OFF = { scul: '0', garage: '0', link: '0', yard: '0', mudv: '0', mlaundry: '0', layout: '0', drive: 'far', gdoors: 'W', groof: 'H' };
const planNow = () => Object.keys(PLANS).find((p) => Object.keys(state.reno).every((k) => !!state.reno[k] === PLANS[p].reno.includes(k)) && Object.keys(SUGG_OFF).every((k) => state[k] === PLANS[p][k])) || (Object.keys(state.reno).every((k) => !state.reno[k]) && Object.keys(SUGG_OFF).every((k) => state[k] === SUGG_OFF[k]) ? '0' : null);
document.querySelectorAll('input[name="plan"]').forEach((el) => el.addEventListener('change', () => {
  const P = PLANS[el.value];
  for (const k of Object.keys(state.reno)) state.reno[k] = !!P && P.reno.includes(k);
  for (const k of Object.keys(SUGG_OFF)) state[k] = P ? P[k] : SUGG_OFF[k];
  // the plans' garage doors are dark (they recede, so the gable reads first); "as listed" puts the listed white back
  state.ext.garageDoor = P ? '#3a3835' : EXT_PRESETS.listed.values.garageDoor; applyExterior(state.ext); renderExt();
  applyReno();
}));
// garage / breezeway / yard plan pickers
document.querySelectorAll('[data-sel]').forEach((r) => r.addEventListener('change', () => {
  state[r.dataset.sel] = r.value;
  // pieces that only work together: the hallway is the connection (and needs garage B, C or D); the north walkway
  // lands on the north mudroom, the middle one on the centered mudroom or the north one's south door
  if (r.dataset.sel === 'scul' && r.value !== '0') { if (state.mudv === '0') state.mudv = 'N'; if (state.mlaundry === '0') state.mlaundry = 'T'; } // the scullery needs the mudroom as the back door, and the laundry out of the pantry
  if (r.dataset.sel === 'mudv') {
    if (r.value === 'H') { if (!'BCDEFT'.includes(state.garage)) state.garage = 'D'; state.link = '0'; }
    else if ('KL'.includes(r.value)) { if (!'EFT'.includes(state.garage)) state.garage = 'E'; state.link = '0'; state.reno.gymx = false; state.reno.rdeck = false; state.groof = 'H'; if (state.scul !== 'A') state.scul = 'A'; if (state.office === '4') state.office = '0'; } // the two-story connector only exists between an attached garage and the house
    else if (r.value !== 'X' && 'EFT'.includes(state.garage)) state.garage = 'D'; // garage E only exists joined onto the mudroom (or the rear addition)
    if (r.value === 'X') { state.link = '0'; state.reno.gymx = false; }
    if (r.value === 'A' && state.link === 'north') state.link = 'walk';
    if (r.value === 'N' && state.link === 'walk' && 'BCD'.includes(state.garage)) state.link = 'north';
  }
  if (r.dataset.sel === 'link' && r.value !== '0') {
    if ('EFT'.includes(state.garage)) state.garage = 'D';
    if (state.mudv === 'H' || state.mudv === 'X') state.mudv = 'N';
    if (r.value === 'north' && state.mudv === 'A') state.mudv = 'N';
  }
  if (r.dataset.sel === 'mlaundry' && r.value !== '0' && (state.mudv === '0' || state.mudv === 'A')) state.mudv = 'N';
  if (r.dataset.sel === 'garage' && 'EFT'.includes(r.value)) { if (!'XKL'.includes(state.mudv)) state.mudv = 'H'; state.link = '0'; }
  if (r.dataset.sel === 'garage' && 'KL'.includes(state.mudv) && !'EFT'.includes(r.value)) state.mudv = 'N';
  if ('KL'.includes(state.mudv)) { if (state.scul === 'B') state.scul = 'A'; if (state.office === '4') state.office = '0'; if ('PF'.includes(state.groof)) state.groof = 'H'; }
  if (r.dataset.sel === 'garage' && state.mudv === 'H' && !'BCDEFT'.includes(r.value)) state.mudv = 'N';
  // the east-facing corner garages: no gable-and-wing roof on the compact ones, no hallway, a breezeway only from the south-west ones
  if ('GIJLNOPQRT'.includes(state.garage) && 'PF'.includes(state.groof)) state.groof = 'H';
  if ('QR'.includes(state.garage)) state.groof = 'H'; // its stair gets its headroom from the rear gable
  if (state.reno.xst && 'HR'.includes(state.garage)) state.groof = 'H'; // so does the stair bump
  if (state.drive === 'old' && !'GHIR'.includes(state.garage)) state.drive = 'far'; // only the north-west garages can reuse the old rear drive
  if ('GHINR'.includes(state.garage)) state.link = '0'; // a breezeway would cross their backing pad
  if ('JKLMOPQ'.includes(state.garage) && state.link !== '0') state.link = 'walk';
  if ('GHIJKLMNOPQR'.includes(state.garage) && state.mudv === 'H') state.mudv = 'A';
  if (r.dataset.sel === 'office' && r.value === '4') { state.mudv = 'N'; if (state.link === 'bridge') state.link = '0'; } // the closet sits on the north mudroom
  if (state.mudv !== 'N') { state.reno.gymx = false; if (state.office === '4') state.office = '0'; }
  if (!state.office) state.office = '0';
  if (!state.upuse) state.upuse = 'R'; if (!state.ubath) state.ubath = '1'; if (!state.mwide) state.mwide = '1';
  applyReno();
  // (same here: the view stays where it is)
}));
function syncExtToFacade() {}

// ------------------------------------------------------------------ interior style
function renderStyle() {
  const pre = $('#style-presets');
  pre.innerHTML = '';
  for (const [id, p] of Object.entries(STYLE_PRESETS)) {
    const b = document.createElement('button');
    b.textContent = p.label;
    const match = Object.entries(p.values).every(([k, v]) => state.style[k] === v);
    b.className = match ? 'on' : '';
    b.addEventListener('click', () => { state.style = { ...p.values }; applyStyle(state.style); editor && editor.reapplyPaint(); renderStyle(); saveOptions(); });
    pre.appendChild(b);
  }
  const box = $('#style-controls');
  box.innerHTML = '';
  for (const c of CONTROLS) {
    const lab = document.createElement('label');
    lab.textContent = c.label;
    const sel = document.createElement('select');
    for (const [val, name] of c.options) { const o = document.createElement('option'); o.value = val; o.textContent = name; sel.appendChild(o); }
    sel.value = state.style[c.id];
    sel.addEventListener('change', () => { state.style[c.id] = sel.value; applyStyle(state.style); editor && editor.reapplyPaint(); renderStyle(); saveOptions(); });
    lab.appendChild(sel);
    box.appendChild(lab);
  }
}
applyStyle(state.style);
renderStyle();

// ------------------------------------------------------------------ exterior style
function renderExt() {
  const pre = $('#ext-presets');
  pre.innerHTML = '';
  for (const [id, p] of Object.entries(EXT_PRESETS)) {
    const b = document.createElement('button');
    b.textContent = p.label;
    b.className = Object.entries(p.values).every(([k, v]) => state.ext[k] === v) ? 'on' : '';
    b.addEventListener('click', () => { state.ext = { ...p.values }; applyExterior(state.ext); renderExt(); saveOptions(); gfx.dirty(); });
    pre.appendChild(b);
  }
  const box = $('#ext-controls');
  box.innerHTML = '';
  for (const c of EXT_CONTROLS) {
    const lab = document.createElement('label');
    lab.textContent = c.label;
    const sel = document.createElement('select');
    for (const [val, name] of c.options) { const o = document.createElement('option'); o.value = val; o.textContent = name; sel.appendChild(o); }
    sel.value = state.ext[c.id];
    sel.addEventListener('change', () => { state.ext[c.id] = sel.value; applyExterior(state.ext); renderExt(); saveOptions(); gfx.dirty(); });
    lab.appendChild(sel);
    box.appendChild(lab);
  }
}
applyExterior(state.ext);
renderExt();
function setLayout(l) {
  state.layout = l;
  applyReno();
}


// ------------------------------------------------------------------ sun
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function updateSun() {
  const month = +$('#sun-month').value, hour = +$('#sun-hour').value;
  const doy = [15, 46, 74, 105, 135, 166, 196, 227, 258, 288, 319, 349][month];
  const d2r = Math.PI / 180;
  const dec = 23.44 * Math.sin((2 * Math.PI * (284 + doy)) / 365) * d2r;
  const lat = LATITUDE * d2r, ha = (hour - 12) * 15 * d2r;
  const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(ha));
  const az = Math.atan2(Math.sin(ha), Math.cos(ha) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat)) + Math.PI;
  // local frame: +x points X_AZ (southwest), +z points X_AZ + 90 (northwest, the front)
  const la = az - X_AZ * d2r;
  const dir = V(Math.cos(el) * Math.cos(la), Math.sin(el), Math.cos(el) * Math.sin(la));
  gfx.setSun(dir, el);
  const h12 = ((Math.floor(hour) + 11) % 12) + 1, mm = String(Math.round((hour % 1) * 60)).padStart(2, '0');
  $('#sun-label').textContent = `${MONTHS[month]} 15 · ${h12}:${mm} ${hour < 12 ? 'am' : 'pm'} · sun ${Math.max(0, Math.round(el / d2r))}° up, from the ${compass(az / d2r)}`;
}
function compass(deg) {
  return ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'][Math.round(((deg % 360) + 360) % 360 / 45) % 8];
}
$('#sun-month').addEventListener('input', updateSun);
$('#sun-hour').addEventListener('input', updateSun);

// ------------------------------------------------------------------ walk mode
const plc = new PointerLockControls(camera, renderer.domElement);
// request pointer lock directly so a refusal (embedded previews, some browsers) is caught instead of
// surfacing as an unhandled promise rejection; PointerLockControls still tracks the lock state
// relock: true when re-locking after the edit menu closes. A refusal then just pauses (click to resume)
// instead of switching the whole walk-through to drag-to-look.
let relockTry = false;
function lockFailed() {
  if (relockTry) { relockTry = false; if (state.mode === 'walk') { walk.resumeOnClick = true; editor && editor.toast('Click anywhere to look around again', 2500); } return; }
  document.body.classList.add('draglook');
}
function lockPointer(relock = false) {
  relockTry = relock;
  try {
    const p = renderer.domElement.requestPointerLock();
    if (p && p.catch) p.catch(lockFailed);
  } catch { lockFailed(); }
}
const keys = {};
let editor = null;
addEventListener('keydown', (e) => { keys[e.code] = true; onKey(e); });
addEventListener('keyup', (e) => { keys[e.code] = false; });
const walk = { feet: -1, vy: 0, camY: 4.4, saved: null };
const EYE = 5.4, RADIUS = 0.8, STEP = 1.35;

function activeTag(tag) {
  if (tag.includes('|')) return tag.split('|').some(activeTag);
  if (tag.includes('&')) return tag.split('&').every(activeTag);
  if (tag.startsWith('on:') || tag.startsWith('off:')) { const [st, name] = tag.split(':'); return st === 'on' ? !!state.reno[name] : !state.reno[name]; }
  if (tag.startsWith('not:')) return !activeTag(tag.slice(4));
  if (tag.startsWith('lay:')) return state.layout === tag.slice(4);
  if (tag.startsWith('ys:')) { const set = YARD_SETS.find((q) => q[0] === state.garage && activeTag(q[1])); return !!set && set[2] === tag.slice(3); } // which yard arrangement goes with this garage
  if (/^(gar|link|yard|drv|lane|surf|ml|gd|gr|up|ub|mw|ofc):/.test(tag)) { const [k, v] = tag.split(':'); return state[{ gar: 'garage', link: 'link', yard: 'yard', drv: 'drive', lane: 'lane', surf: 'surf', ml: 'mlaundry', gd: 'gdoors', gr: 'groof', up: 'upuse', ub: 'ubath', mw: 'mwide', ofc: 'office' }[k]] === v; }
  { // derived: mudroom shape, walkway route (see reno.js)
    const north = 'BCDEFT'.includes(state.garage), mud = !!state.reno.mud, hall = mud && state.mudv === 'H' && north, X = mud && state.mudv === 'X'; // X: the two-story rear addition
    const LK = mud && 'KL'.includes(state.mudv) && 'EFT'.includes(state.garage); // the two-story connector between an attached garage and the house (K: to the mudroom's south wall, L: the house's full depth)
    if (tag === 'mlink') return LK;
    if (tag === 'mudK') return LK && state.mudv === 'K';
    if (tag === 'mudL') return LK && state.mudv === 'L';
    const rd = !!state.reno.rdeck && mud && !X && !LK && state.office !== '4' && (!hall || 'EFT'.includes(state.garage)), brg = state.link === 'bridge' && north && !hall;
    if (tag === 'mdeck') return brg || rd; // a flat roof deck on the mudroom: for the footbridge, or as a patio (on:rdeck)
    if (tag === 'rdk') return (rd && hall && !brg) || LK; // ... reached from an attached garage's rec room as well
    const sB = state.scul === 'B' && mud; // the outside basement stair (the rear addition would sit on it, so there it falls back to A)
    if (tag === 'sculC') return !!state.reno.scul && LK; // (the two-story connector has the basement stair: none in the pantry)
    if (tag === 'sculB') return sB && !LK;
    if (tag === 'sculA') return !!state.reno.scul && !sB && !LK;
    if (tag === 'mudX') return X;
    if (tag === 'up2') return X || LK || state.office === '4';
    if (tag === 'grPFB') return 'PF'.includes(state.groof);
    if (tag === 'mlout') return X || LK || (mud && state.mudv !== 'A' && state.mlaundry !== '0');
    if (tag === 'mlin') return !(X || LK || (mud && state.mudv !== 'A' && state.mlaundry !== '0'));
    if (tag === 'mudA') return mud && state.mudv === 'A';
    if (tag === 'mudAW') return mud && state.mudv === 'A' && state.mwide === '1';
    if (tag === 'mudN') return mud && state.mudv !== 'A' && !X && !LK;
    if (tag === 'mudH') return hall;
    if (tag === 'mudW') return mud && state.mudv !== 'A' && !hall && !X && !LK;
    if (tag === 'rtN') return north && !hall && state.link === 'north';
    if (tag === 'rtM') return state.garage !== '0' && !hall && (state.link === 'walk' || state.link === 'bridge' || (state.link === 'north' && state.garage === 'A'));
    if (tag === 'ndoor' || tag === 'ncourt') return north && (hall || LK || state.link === 'north' || (X && 'EFT'.includes(state.garage)));
    if (tag === 'brg') return state.link === 'bridge' && north && !hall; // the upper bridge needs a garage on the north side
  }
  if (tag === 'anygar') return state.garage !== '0';
  if (tag === 'furn' || tag.endsWith('F')) return state.furniture;
  return true;
}
// the room the (orbit) camera is standing in, if it is down inside the house: interior lighting applies there too
let camRoomAt = null, camRoomVal = null;
function roomAtCam() {
  const p = camera.position, key = `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)},${state.view}`;
  if (key === camRoomAt) return camRoomVal;
  camRoomAt = key; camRoomVal = null;
  const f = floorAt(p.x, p.z, p.y);
  if (f === -Infinity || p.y - f > 8.5) return null;
  const lvl = f < -4.5 ? 'b' : f < 5.5 ? 'f1' : 'f2';
  if (!groups[lvl].visible) return null;
  const r = roomAtPoint(lvl, p.x, p.z);
  if (r && r.pts && !r.void) camRoomVal = { r, f };
  return camRoomVal;
}
const GY = H.grade;
function floorAt(x, z, maxY) {
  let best = -Infinity;
  for (const f of PHYS.floors) {
    // ground-level floors (lawn, street, drive, pavers) follow the terrain; a garage's own slab (tag 'gar:X') does not
    const y = f.fn ? f.y + f.fn(x, z) : f.y > GY - 0.35 && f.y < GY + 0.1 && !/^gar:[A-Z]$/.test(f.tag) ? f.y + elev(x, z) : f.y;
    if (y > maxY || y <= best || !activeTag(f.tag)) continue;
    if (pip(f.pts, x, z) && !f.holes.some((h) => pip(h, x, z))) best = y;
  }
  return best;
}
function resolve(p, feet) {
  for (let it = 0; it < 4; it++) {
    let moved = false;
    for (const s of PHYS.solids) {
      if (s.y1 < feet + STEP || s.y0 > feet + 5.8 || !activeTag(s.tag)) continue;
      const dx = p.x - s.cx, dz = p.z - s.cz;
      if (Math.abs(dx) > s.hl + s.ht + RADIUS + 1 && Math.abs(dz) > s.hl + s.ht + RADIUS + 1) continue;
      const lu = dx * s.ux + dz * s.uz, lv = -dx * s.uz + dz * s.ux;
      const cu = Math.max(-s.hl, Math.min(s.hl, lu)), cv = Math.max(-s.ht, Math.min(s.ht, lv));
      let du = lu - cu, dv = lv - cv, d = Math.hypot(du, dv);
      if (d >= RADIUS) continue;
      if (d < 1e-6) { // center inside the box: push out along the shallow axis
        const ou = s.hl - Math.abs(lu), ov = s.ht - Math.abs(lv);
        if (ou < ov) { du = Math.sign(lu) || 1; dv = 0; d = -ou; } else { dv = Math.sign(lv) || 1; du = 0; d = -ov; }
        const k = RADIUS - d;
        p.x += (du * s.ux - dv * s.uz) * k; p.z += (du * s.uz + dv * s.ux) * k;
      } else {
        const k = (RADIUS - d) / d;
        p.x += (du * s.ux - dv * s.uz) * k; p.z += (du * s.uz + dv * s.ux) * k;
      }
      moved = true;
    }
    if (!moved) break;
  }
}
function enterWalk() {
  if (state.mode === 'walk') return;
  walk.saved = { pos: camera.position.clone(), tgt: orbit.target.clone(), view: state.view };
  state.mode = 'walk';
  stopMeasure();
  select(null);
  setView('ext', false);
  camera.position.set(128, H.grade + EYE, 36.8);
  walk.feet = H.grade; walk.vy = 0; walk.camY = H.grade + EYE;
  camera.lookAt(108, 2.5, 34.6);
  orbit.enabled = false;
  walk.paused = false;
  document.body.classList.add('walking');
  lockPointer();
}
function exitWalk() {
  if (state.mode !== 'walk') return;
  state.mode = 'orbit';
  walk.room = null;
  if (plc.isLocked) plc.unlock();
  document.body.classList.remove('walking', 'draglook', 'walk-panel');
  orbit.enabled = true;
  camera.position.copy(walk.saved.pos);
  orbit.target.copy(walk.saved.tgt);
  setView(walk.saved.view, false);
  applyView();
}
plc.addEventListener('unlock', () => { if (state.mode === 'walk' && !document.body.classList.contains('walk-panel') && !document.body.classList.contains('editing')) { walk.paused = true; $('#walk-paused').hidden = false; } });
function toggleWalkPanel(force) {
  const on = force ?? !document.body.classList.contains('walk-panel');
  document.body.classList.toggle('walk-panel', on);
  if (on && plc.isLocked) plc.unlock();
  if (!on && state.mode === 'walk' && !document.body.classList.contains('draglook')) lockPointer();
}
$('#hud-options').addEventListener('click', () => toggleWalkPanel());
plc.addEventListener('lock', () => { relockTry = false; walk.resumeOnClick = false; walk.paused = false; $('#walk-paused').hidden = true; document.body.classList.remove('draglook'); });
// Pointer lock isn't available everywhere (embedded previews, some browsers): fall back to drag-to-look.
document.addEventListener('pointerlockerror', () => { if (relockTry) return lockFailed(); walk.paused = false; document.body.classList.add('draglook'); });
$('#btn-walk').addEventListener('click', enterWalk);
$('#walk-resume').addEventListener('click', () => { walk.paused = false; $('#walk-paused').hidden = true; lockPointer(); });
$('#walk-exit').addEventListener('click', () => { $('#walk-paused').hidden = true; exitWalk(); });
$('#hud-exit').addEventListener('click', exitWalk);

const look = new THREE.Euler(0, 0, 0, 'YXZ');
let dragLook = null;
renderer.domElement.addEventListener('mousedown', () => {
  if (state.mode === 'walk' && plc.isLocked) { const i = doorAhead(7); if (i >= 0 && !editor.isPending()) toggleDoor(i); else editor.openAhead(); }
});
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (state.mode !== 'walk' || plc.isLocked) return;
  // mouse-look was released (edit menu closed with Esc): this click just takes the mouse back
  if (walk.resumeOnClick && !document.body.classList.contains('draglook') && !editor.isOpen()) { walk.resumeOnClick = false; walk.swallowUp = true; lockPointer(true); return; }
  dragLook = [e.clientX, e.clientY];
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!dragLook) return;
  look.setFromQuaternion(camera.quaternion);
  look.y -= (e.clientX - dragLook[0]) * 0.004;
  look.x = Math.max(-1.45, Math.min(1.45, look.x - (e.clientY - dragLook[1]) * 0.004));
  camera.quaternion.setFromEuler(look);
  dragLook = [e.clientX, e.clientY];
});
addEventListener('pointerup', () => { dragLook = null; });

function updateWalk(dt) {
  if (walk.paused && !walk.force) { $('#hud-edit').hidden = true; return; }
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const right = V(-fwd.z, 0, fwd.x);
  const mv = V(0, 0, 0);
  if (keys.KeyW || keys.ArrowUp) mv.add(fwd);
  if (keys.KeyS || keys.ArrowDown) mv.sub(fwd);
  if (keys.KeyD || keys.ArrowRight) mv.add(right);
  if (keys.KeyA || keys.ArrowLeft) mv.sub(right);
  const speed = keys.ShiftLeft || keys.ShiftRight ? 11 : 5;
  if (mv.lengthSq()) mv.normalize().multiplyScalar(speed * dt);
  const p = V(camera.position.x + mv.x, 0, camera.position.z + mv.z);
  resolve(p, walk.feet);
  const g = floorAt(p.x, p.z, walk.feet + STEP);
  if (g === -Infinity) { p.x = camera.position.x; p.z = camera.position.z; } // never walk off the world
  else if (g >= walk.feet - 0.05) { walk.feet = g; walk.vy = 0; }
  else { walk.vy -= 32 * dt; walk.feet = Math.max(g, walk.feet + walk.vy * dt); if (walk.feet === g) walk.vy = 0; }
  walk.camY += (walk.feet + EYE - walk.camY) * (1 - Math.exp(-dt * 14));
  camera.position.set(p.x, walk.camY, p.z);
  // HUD
  const lvl = walk.feet < -4.5 ? 'b' : walk.feet < 5.5 ? 'f1' : 'f2';
  const rr = RENO_ROOMS.find((q) => q.level === lvl && activeTag(q.rs) && pip(q.room.pts, p.x, p.z));
  const r = rr ? rr.room : roomAtPoint(lvl, p.x, p.z);
  const lvlName = { b: 'Basement', f1: '1st floor', f2: '2nd floor' }[lvl];
  walk.room = r && !r.void && r.pts ? r : null;
  $('#hud-room').textContent = r && !r.void ? `${r.name} · ${lvlName}` : walk.feet < 4 && walk.feet > -2 && !r ? 'Outside' : lvlName;
  const di = doorAhead(7);
  $('#hud-door').hidden = di < 0;
  // a piece being moved follows the crosshair
  walk.moveT = (walk.moveT || 0) - dt;
  if (walk.moveT <= 0) { walk.moveT = 0.05; editor.tick(); }
  // what's under the crosshair and close enough to edit (checked a few times a second)
  walk.aimT = (walk.aimT || 0) - dt;
  if (walk.aimT <= 0) {
    walk.aimT = 0.12;
    const t = di < 0 && !editor.isOpen() && !editor.isPending() ? editor.aim() : null;
    $('#hud-edit').hidden = !t;
    if (t) $('#hud-edit').textContent = `${plc.isLocked ? 'F or click' : 'F or tap'}: ${t.label}`;
  }
  if (di >= 0) $('#hud-door').textContent = `${DOORS[di].target > 0.5 ? 'Close' : 'Open'} ${DOORS[di].kind === 'garage' ? 'garage door' : 'door'}: press E${plc.isLocked ? ' or click' : ''}`;
}

// ------------------------------------------------------------------ measuring
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const measureGroup = new THREE.Group();
scene.add(measureGroup);
let measuring = false, mStart = null, mStartDot = null;
const dotGeo = new THREE.SphereGeometry(0.25, 12, 8);
const dotMat = new THREE.MeshBasicMaterial({ color: '#e0412b', depthTest: false });
const lineMat = new THREE.LineBasicMaterial({ color: '#e0412b', depthTest: false });

function ftIn(d) {
  const inches = Math.round(d * 12);
  return `${Math.floor(inches / 12)}' ${inches % 12}"`;
}
function pick(e, objects) {
  const r = renderer.domElement.getBoundingClientRect();
  pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObjects(objects, true).filter((h) => isVisible(h.object) && h.object.isMesh && (h.object.userData.measurable || h.object.userData.addition !== undefined));
}
function startMeasure() {
  measuring = true; mStart = null;
  document.body.classList.add('measuring');
  $('#btn-measure').classList.add('on');
  $('#measure-hint').textContent = 'Click the first point.';
}
function stopMeasure() {
  measuring = false; mStart = null;
  if (mStartDot) { measureGroup.remove(mStartDot); mStartDot = null; }
  document.body.classList.remove('measuring');
  $('#btn-measure').classList.remove('on');
  $('#measure-hint').textContent = '';
}
function measureClick(e) {
  const hit = pick(e, [house, site, additionsGroup])[0];
  if (!hit) return;
  const p = hit.point.clone();
  const dot = new THREE.Mesh(dotGeo, dotMat); dot.position.copy(p); dot.renderOrder = 10;
  measureGroup.add(dot);
  if (!mStart) { mStart = p; mStartDot = dot; $('#measure-hint').textContent = 'Click the second point.'; return; }
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([mStart, p]), lineMat); line.renderOrder = 10;
  measureGroup.add(line);
  const d = mStart.distanceTo(p), dh = Math.hypot(p.x - mStart.x, p.z - mStart.z);
  const div = document.createElement('div');
  div.className = 'measure-label';
  div.textContent = Math.abs(p.y - mStart.y) > 0.5 ? `${ftIn(d)} (level ${ftIn(dh)})` : ftIn(d);
  const lbl = new CSS2DObject(div); lbl.position.copy(mStart).add(p).multiplyScalar(0.5);
  measureGroup.add(lbl);
  mStart = null; mStartDot = null;
  $('#measure-hint').textContent = `${div.textContent}. Click to measure again.`;
}
$('#btn-measure').addEventListener('click', () => (measuring ? stopMeasure() : startMeasure()));
$('#btn-measure-clear').addEventListener('click', () => {
  for (const c of [...measureGroup.children]) { measureGroup.remove(c); if (c.element) c.element.remove(); }
  mStart = null; mStartDot = null;
});

// ------------------------------------------------------------------ additions sandbox
const additionsGroup = new THREE.Group();
scene.add(additionsGroup);
const tc = new TransformControls(camera, renderer.domElement);
tc.showY = false;
tc.setTranslationSnap(0.5);
tc.addEventListener('dragging-changed', (e) => { orbit.enabled = !e.value && state.mode === 'orbit'; });
scene.add(tc);

const PRESET_ADDS = {
  room: { name: 'Bump-out room', w: 12, d: 10, h: 9, y: 0, x: 67, z: 24, color: '#e3a33b' },
  deck: { name: 'Deck', w: 14, d: 16, h: 2, y: -2.4, x: 62, z: 16, color: '#a0703f' },
  screen: { name: 'Screen porch', w: 14, d: 12, h: 10, y: -2.4, x: 64, z: 16, color: '#7a9cc6' },
  overGarage: { name: 'Garage (3-car)', w: 26, d: 36, h: 10, y: -2.4, x: 26, z: 17, color: '#c46a9b' },
  shed: { name: 'Shed', w: 10, d: 12, h: 9, y: -2.4, x: 10, z: 56, color: '#8fae6a' },
  box: { name: 'Box', w: 12, d: 12, h: 9, y: -2.4, x: 40, z: 56, color: '#9b8bd4' },
};
let additions = [];
let selected = null;
try { additions = JSON.parse(localStorage.getItem('mequon-additions') || '[]'); } catch { additions = []; }

function save() { try { localStorage.setItem('mequon-additions', JSON.stringify(additions)); } catch {} }

function makeAdditionMesh(a) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: a.color, transparent: true, opacity: 0.6, roughness: 0.7 }));
  m.castShadow = true; m.receiveShadow = true;
  m.userData.addition = a.id;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial({ color: '#222' }));
  g.add(m, edges);
  g.userData.addition = a.id;
  return g;
}
function syncAddition(a) {
  let g = additionsGroup.children.find((c) => c.userData.addition === a.id);
  if (!g) { g = makeAdditionMesh(a); additionsGroup.add(g); }
  g.position.set(a.x, a.y + a.h / 2, a.z);
  g.rotation.y = (a.rot * Math.PI) / 180;
  g.children.forEach((c) => c.scale.set(a.d, a.h, a.w)); // x = north-south depth, z = east-west width
  g.children[0].material.color.set(a.color);
}
function rebuildAdditionPhysics() {
  gfx.dirty();
  PHYS.solids = PHYS.solids.filter((s) => s.tag !== 'add');
  PHYS.floors = PHYS.floors.filter((f) => f.tag !== 'add');
  for (const a of additions) {
    const r = (a.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
    // box local x (size d) and z (size w), rotated about y
    const ax = V(c, 0, -s).multiplyScalar(a.d), az = V(s, 0, c).multiplyScalar(a.w);
    const o = V(a.x, 0, a.z).addScaledVector(ax, -0.5).addScaledVector(az, -0.5);
    if (a.h <= 3) {
      const pts = [o, o.clone().add(ax), o.clone().add(ax).add(az), o.clone().add(az)].map((p) => [p.x, p.z]);
      addFloorPoly(pts, [], a.y + a.h, 'add');
    } else addSolid(o, ax, az, a.y, a.y + a.h, 'add');
  }
}
function lotDistances(a) {
  const r = (a.rot * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [a.x + (c * a.d * i + s * a.w * j) / 2, a.z + (-s * a.d * i + c * a.w * j) / 2]);
  const xs = corners.map((p) => p[0]), zs = corners.map((p) => p[1]);
  return {
    'east, street': LOT.xNorth - Math.max(...xs), 'west, rear': Math.min(...xs) - LOT.xSouth,
    'south, driveway side': LOT.zFront - Math.max(...zs), 'north side': Math.min(...zs) - LOT.zBack,
  };
}
function renderAdditions() {
  const list = $('#add-list');
  list.innerHTML = '';
  if (!additions.length) list.innerHTML = '<p class="muted">Nothing added yet. Pick a starting shape above, then drag it around or type exact sizes.</p>';
  for (const a of additions) {
    const row = document.createElement('button');
    row.className = 'add-row' + (selected === a.id ? ' on' : '');
    row.innerHTML = `<i style="background:${a.color}"></i><span>${a.name}</span><small>${Math.round(a.w * a.d)} sq ft</small>`;
    row.addEventListener('click', () => select(a.id));
    list.appendChild(row);
  }
  const ed = $('#add-editor');
  const a = additions.find((x) => x.id === selected);
  ed.hidden = !a;
  if (!a) return;
  for (const k of ['name', 'w', 'd', 'h', 'y', 'rot', 'color']) {
    const el = ed.querySelector(`[name=${k}]`);
    if (document.activeElement !== el) el.value = a[k];
  }
  const dist = lotDistances(a);
  const near = Object.entries(dist).sort((p, q) => p[1] - q[1])[0];
  ed.querySelector('.add-stats').innerHTML =
    `<b>${Math.round(a.w * a.d).toLocaleString()} sq ft</b> footprint · top at ${ftIn(a.y + a.h + 1)} above grade<br>` +
    `Closest lot line: <b>${near[1] < 0 ? 'over the line by ' + ftIn(-near[1]) : ftIn(near[1])}</b> (${near[0]})`;
}
function select(id) {
  selected = id;
  const g = additionsGroup.children.find((c) => c.userData.addition === id);
  if (g) tc.attach(g); else tc.detach();
  renderAdditions();
}
function addPreset(key) {
  const a = { ...PRESET_ADDS[key], id: 'a' + Date.now().toString(36), rot: 0 };
  additions.push(a);
  syncAddition(a); rebuildAdditionPhysics(); save(); select(a.id);
}
$$('[data-add]').forEach((b) => b.addEventListener('click', () => addPreset(b.dataset.add)));
$('#add-editor').addEventListener('input', (e) => {
  const a = additions.find((x) => x.id === selected);
  if (!a || !e.target.name) return;
  const k = e.target.name;
  a[k] = k === 'name' || k === 'color' ? e.target.value : parseFloat(e.target.value) || 0;
  if (['w', 'd', 'h'].includes(k)) a[k] = Math.max(0.5, a[k]);
  syncAddition(a); rebuildAdditionPhysics(); save(); renderAdditions();
});
$('#add-delete').addEventListener('click', () => {
  const g = additionsGroup.children.find((c) => c.userData.addition === selected);
  if (g) additionsGroup.remove(g);
  additions = additions.filter((x) => x.id !== selected);
  tc.detach(); selected = null; rebuildAdditionPhysics(); save(); renderAdditions();
});
$('#add-dup').addEventListener('click', () => {
  const a = additions.find((x) => x.id === selected);
  if (!a) return;
  const b = { ...a, id: 'a' + Date.now().toString(36), name: a.name + ' copy', x: a.x + 4, z: a.z + 4 };
  additions.push(b); syncAddition(b); rebuildAdditionPhysics(); save(); select(b.id);
});
tc.addEventListener('objectChange', () => {
  const a = additions.find((x) => x.id === selected);
  if (!a) return;
  a.x = tc.object.position.x; a.z = tc.object.position.z;
  rebuildAdditionPhysics(); save(); renderAdditions();
});
additions.forEach(syncAddition);
rebuildAdditionPhysics();
renderAdditions();

// ------------------------------------------------------------------ doors
function toggleDoor(i) {
  const d = DOORS[i];
  const target = d.target > 0.5 ? 0 : 1;
  for (const o of DOORS) if (o === d || (d.pair && o.pair === d.pair)) o.target = target;
}
function setAllDoors(target) { for (const d of DOORS) d.target = target; }
function doorAhead(maxDist = 9) { // the door under the crosshair / screen center
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hit = raycaster.intersectObjects([house], true).find((h) => isVisible(h.object) && h.object.isMesh && !h.object.material.transparent);
  return hit && hit.distance < maxDist && hit.object.userData.door !== undefined ? hit.object.userData.door : -1;
}
$('#doors-open').addEventListener('click', () => setAllDoors(1));
$('#doors-close').addEventListener('click', () => setAllDoors(0));

// ------------------------------------------------------------------ pointer handling
let downAt = null, downLocked = false;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; downLocked = plc.isLocked; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || tc.dragging) return;
  if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return; // it was a drag
  // walk: the press that opened the menu (mouse captured) must not close it again on release
  if (state.mode === 'walk') { if (walk.swallowUp) { walk.swallowUp = false; return; } if (!plc.isLocked && !downLocked) editor.clickAt(e.clientX, e.clientY); return; }
  if (state.mode !== 'orbit') return;
  if (measuring) return measureClick(e);
  const hit = pick(e, [additionsGroup])[0];
  if (hit) return select(hit.object.userData.addition);
  const h2 = pick(e, [house])[0];
  if (h2 && h2.object.userData.door !== undefined && !editor.isOpen() && !editor.isPending()) return toggleDoor(h2.object.userData.door);
  if (selected) select(null);
  editor.clickAt(e.clientX, e.clientY);
});

function onKey(e) {
  if (e.target.matches && e.target.matches('input, select, textarea')) return;
  if (editor.isOpen() || editor.isPending()) return; // Esc closes the edit menu first
  if (state.mode === 'walk') {
    if (e.code === 'Escape' && !plc.isLocked) exitWalk();
    if (e.code === 'KeyE') { const i = doorAhead(); if (i >= 0) toggleDoor(i); }
    if (e.code === 'KeyF') editor.openAhead();
    if (e.code === 'KeyO') toggleWalkPanel();
    return;
  }
  if (e.code === 'Digit1') setView('ext');
  if (e.code === 'Digit2') setView('f2');
  if (e.code === 'Digit3') setView('f1');
  if (e.code === 'Digit4') setView('b');
  if (e.code === 'KeyM') measuring ? stopMeasure() : startMeasure();
  if (e.code === 'Escape') { stopMeasure(); select(null); }
  if ((e.code === 'Delete' || e.code === 'Backspace') && selected) $('#add-delete').click();
}

// ------------------------------------------------------------------ loop
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  gfx.resize();
  labelRenderer.setSize(innerWidth, innerHeight);
});

camera.position.set(...PRESETS.ext.pos);
orbit.target.set(...PRESETS.ext.tgt);
const now = new Date();
// the page opens late on a June afternoon: warm sun from the west, which lights the back yard and the back of the house
// (in the morning the house shades its own yard); the garage doors are then in open shade (the sliders still go anywhere)
void now; $('#sun-month').value = 5;
$('#sun-hour').value = 16.75;
updateSun();
applyView();

// ------------------------------------------------------------------ point-and-click editing
function roomName(point, normal) {
  const p = point.clone().addScaledVector(normal, 0.6);
  const f = floorAt(p.x, p.z, p.y + 0.5);
  if (f === -Infinity) return '';
  const lvl = f < -4.5 ? 'b' : f < 5.5 ? 'f1' : 'f2';
  const rr = RENO_ROOMS.find((q) => q.level === lvl && activeTag(q.rs) && pip(q.room.pts, p.x, p.z));
  const r = rr ? rr.room : roomAtPoint(lvl, p.x, p.z);
  return r && !r.void && r.name ? r.name : f < 0.5 && f > -2 ? 'Outside' : '';
}
editor = initEditor({
  scene, camera, renderer, house, site, gfx, isVisible, roomName, floorAt, orbit, walking: () => state.mode === 'walk',
  // fly the overhead camera to a piece (on its floor)
  focus: (p) => { if (state.mode === 'walk') return; const lvl = p.y < -4.5 ? 'b' : p.y < 6.5 ? 'f1' : 'f2'; if (state.view !== 'ext' || lvl !== 'f1') setView(lvl, false); flyTo({ pos: [p.x + 12, p.y + 18, p.z + 12], tgt: [p.x, p.y, p.z] }); },
  wallRoom: (key) => { const m = /^W:.*?(b|f1|f2)-(\d+)$/.exec(key); if (!m) return ''; const L = LEVELS.find((l) => l.id === m[1]); const r = L && (L._rooms || L.rooms)[+m[2]]; return r && r.name ? r.name : ''; },
  levelShown: (lvl) => groups[lvl].visible && state.furniture,
  ceilingShown: (lvl) => (lvl === 'b' ? groups.f1.visible : lvl === 'f1' ? groups.f2.visible : groups.roof.visible),
  reapplyStyle: () => applyStyle(state.style),
  // our plan's furniture (plan.js) is part of the renovations: on whenever any renovation or a finished basement is
  planOn: () => false,
  onOpen: () => { document.body.classList.add('editing'); if (state.mode === 'walk') { walk.paused = true; if (plc.isLocked) plc.unlock(); } },
  onClose: (relock) => {
    document.body.classList.remove('editing');
    if (state.mode !== 'walk') return;
    walk.paused = false;
    if (document.body.classList.contains('draglook')) return;
    if (relock) lockPointer(true); else { walk.resumeOnClick = true; editor.toast('Click anywhere to look around again', 2500); }
  },
});
gfx.mountUI($('#tgl-lot').closest('.toggles'));
const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (tween) {
    tween.t = Math.min(1, tween.t + dt / 0.9);
    const k = 1 - Math.pow(1 - tween.t, 3);
    camera.position.lerpVectors(tween.fromP, tween.toP, k);
    orbit.target.lerpVectors(tween.fromT, tween.toT, k);
    if (tween.t >= 1) tween = null;
  }
  for (const d of DOORS) {
    if (d.t === d.target) continue;
    d.t = d.target > d.t ? Math.min(d.target, d.t + dt / (d.dur || 0.7)) : Math.max(d.target, d.t - dt / (d.dur || 0.7));
    d.apply();
    gfx.dirty();
  }
  if (state.mode === 'walk') updateWalk(dt);
  else orbit.update();
  // depth precision: a nearer near-plane only while walking (rugs and wall art stop flickering from afar)
  const near = state.mode === 'walk' ? 0.2 : 1.0;
  if (camera.near !== near) { camera.near = near; camera.updateProjectionMatrix(); }
  treeCut.on.value = state.mode === 'orbit' && state.view !== 'ext' && trees.visible ? 1 : 0;
  treeCut.cam.value.copy(camera.position); treeCut.tgt.value.copy(orbit.target);
  const cr = state.mode === 'walk' ? (walk.room ? { r: walk.room, f: walk.feet } : null) : roomAtCam();
  gfx.setContext({ walking: state.mode === 'walk' || !!cr, inside: !!cr, room: cr && cr.r, floorY: cr ? cr.f : 0, view: state.view });
  gfx.update(dt, pip);
  gfx.render();
  labelRenderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
document.body.classList.add('ready');
// Debug/test hook: walk a scripted path without pointer lock, e.g.
// __house.simWalk([[x, z], ...]) returns the feet height reached at each waypoint.
function simWalk(path, start) {
  walk.force = true;
  state.mode = 'walk';
  setView('ext', false);
  const out = [];
  camera.position.set(start[0], 0, start[1]);
  walk.feet = floorAt(start[0], start[1], start[2] ?? 20);
  walk.camY = walk.feet + EYE;
  for (const [x, z] of path) {
    for (let i = 0; i < 400; i++) {
      const dx = x - camera.position.x, dz = z - camera.position.z;
      if (Math.hypot(dx, dz) < 0.3) break;
      camera.lookAt(camera.position.x + dx, camera.position.y, camera.position.z + dz);
      keys.KeyW = true; updateWalk(1 / 60); keys.KeyW = false;
    }
    out.push({ want: [x, z], at: [+camera.position.x.toFixed(1), +camera.position.z.toFixed(1)], feet: +walk.feet.toFixed(2), room: $('#hud-room').textContent });
  }
  walk.force = false;
  state.mode = 'orbit';
  return out;
}
window.__house = { gfx, renderer, scene, camera, orbit, PHYS, setView, state, simWalk, floorAt, DOORS, setAllDoors, setLayout, applyReno, applyStyle, applyExterior, activeTag, groups, renos, editor, enterWalk, exitWalk, plc };
applyReno();
