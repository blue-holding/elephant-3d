import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sculptor } from './sculpt.js';
import { Character, makeDecal } from './character.js';
import { studio, contact } from './studio.js';
import { Elastic } from './elastic.js';
import { Keychain } from './keychain.js';
import { sfx, setSound } from './sound.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get() { try { return JSON.parse(localStorage.getItem('elephant-silicone') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('elephant-silicone', JSON.stringify(v)); } catch { /* private mode */ } } };
const options = store.get() || {};
const S = { attached: false, softness: Number.isFinite(options.softness) ? THREE.MathUtils.clamp(options.softness,0,1) : .62, finish: 0, night: options.night === true, sound: options.sound !== false, metal: options.metal === 'gold' ? 'gold' : 'silver', alive: false, spin: false };
const save = () => store.set({ softness:S.softness, night: S.night, sound: S.sound, metal: S.metal });

/* ---------- sculpt in the background, with real progress ---------- */
const kit = sculptor();
function carve(h, onP) {
  return new Promise((ok, no) => {
    try {
      const url = URL.createObjectURL(new Blob([`${sculptor.toString()};onmessage=e=>{const m=sculptor().build(e.data,p=>postMessage({p}));postMessage({m},[m.P.buffer,m.N.buffer,m.F0.buffer,m.F1.buffer,m.CR.buffer,m.AO.buffer,m.SI.buffer,m.SW.buffer,m.I.buffer])}`], { type: 'text/javascript' }));
      const w = new Worker(url);
      w.onmessage = e => { if (e.data.m) { w.terminate(); URL.revokeObjectURL(url); ok(e.data.m); } else onP(e.data.p); };
      w.onerror = no; w.postMessage(h);
    } catch (e) { no(e); }
  }).catch(() => new Promise(r => setTimeout(() => r(sculptor().build(h, onP)), 60)));
}
const bar = $('#bar i'), pct = $('#pct');
const showP = p => { const v = Math.round(p * 100); bar.style.width = v + '%'; pct.textContent = v.toLocaleString('ar-EG') + '٪'; };

/* ---------- renderer ---------- */
const view = $('#view');
const renderer = new THREE.WebGLRenderer({ canvas: view, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
let ratio = Math.min(devicePixelRatio || 1, 2);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(32, 1, .05, 120);
const controls = new OrbitControls(camera, view);
Object.assign(controls, { enableDamping: true, dampingFactor: .07, enablePan: false, minPolarAngle: .45, maxPolarAngle: 1.62, minDistance: 1.1, rotateSpeed: .75, zoomSpeed: .8, autoRotateSpeed: 1.6 });
const key = new THREE.DirectionalLight('#fff', 2.5), rim = new THREE.DirectionalLight('#fff', .7), hemi = new THREE.HemisphereLight('#fff', '#999', .7);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = .018; key.shadow.bias = -.0002; key.shadow.radius = 6; key.shadow.blurSamples = 16;
Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.2, bottom: -2.6, near: .5, far: 14 }); rim.position.set(2.6, 3.2, -3.6);
scene.add(key, key.target, rim, hemi);

/* Lighting panels are visible only in the material reflections. */
function reflections(b) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const s = new THREE.Scene(), t = new THREE.Color(b.tint), gr = new THREE.Color(b.ground || b.tint), M = (c, k) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k), side: THREE.DoubleSide });
  const add = (w, h, m, p, look) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); e.position.set(...p); e.lookAt(...look); s.add(e); };
  const wl = M(t, .55 * b.wall / 1.5); s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 7, 12), [wl, wl, M(t, .85), M(gr, .42 * b.floor), wl, wl].map(m => { m.side = THREE.BackSide; return m; })));
  const w = new THREE.Color('#fff'); for (const x of [-3, 0, 3]) add(1.5, 6, M(w, b.top * 1.5), [x, 3.3, 0], [x, 0, .01]);
  add(2.4, 3.6, M(w, b.top * 1.3), [-5.4, 1.2, 3], [0, 0, 0]); add(1.1, 3.4, M(w, b.top), [5.4, .8, 1.4], [0, 0, 0]); add(1.6, 2.6, M(w, b.top * .9), [3.2, 1.4, -5.4], [0, 0, 0]);
  const texture = pmrem.fromScene(s, .02).texture;
  pmrem.dispose();
  s.traverse(obj => {
    obj.geometry?.dispose();
    if (obj.material) for (const material of [obj.material].flat()) material.dispose();
  });
  return texture;
}

const room = studio();
scene.add(room.group);
key.position.set(...room.key);
scene.environment = reflections(room.box);
const stand = new THREE.Group();
scene.add(stand);
const shadow = contact(stand);
let ch, elastic, keychain, night = S.night ? 1 : 0;
const cA = new THREE.Color(), cB = new THREE.Color(), mix = (t, a, b) => t.copy(cA.set(a)).lerp(cB.set(b), night);
function lights() {
  const { day: d, night: k } = room.light, l = (a, b) => a + (b - a) * night;
  scene.background ||= new THREE.Color(); mix(scene.background, d.bg, k.bg); mix(key.color, d.key[0], k.key[0]); key.intensity = l(d.key[1], k.key[1]);
  mix(hemi.color, d.hemi[0], k.hemi[0]); mix(hemi.groundColor, d.hemi[1], k.hemi[1]); hemi.intensity = l(d.hemi[2], k.hemi[2]); scene.environmentIntensity = l(d.env, k.env); renderer.toneMappingExposure = l(d.ex, k.ex);
  rim.intensity = l(.75, 1.15); mix(rim.color, '#ffffff', '#9fc4ff');
  room.paper.color.setScalar(l(.72, .068));
}

/* ---------- camera ---------- */
const goal = { on: false, t: 0, d: 1, p0: new THREE.Vector3(), p1: new THREE.Vector3(), t0: new THREE.Vector3(), t1: new THREE.Vector3() };
const wide = () => innerWidth >= 980 && innerHeight > 550, base = { r: 4, tgt: new THREE.Vector3() };
function frameCam(reset) {
  const w = innerWidth, h = innerHeight, aspect = w / h;
  const clear = document.body.classList.contains('clear');
  const compact = h < 480;
  const top = clear ? 26 : wide() || compact ? 22 : 62;
  const bottom = clear ? 44 : wide() ? 100 : compact ? 116 : 141;
  camera.fov = aspect < .8 ? 42 : 34;
  const t = Math.tan(camera.fov * Math.PI / 360);
  const height = Math.max(.34, 1 - (top + bottom) / h);
  const halfHeight = S.attached ? 1.55 : .99;
  base.r = Math.max(halfHeight / t / height, .88 / t / aspect / (wide() && !clear ? .57 : .95));
  base.tgt.set(0, S.attached ? 1.61 : .8, 0);
  controls.maxDistance = base.r * 1.25;
  controls.minPolarAngle = .5;
  camera.setViewOffset(w, h, 0, (bottom - top) / 2, w, h);
  if (reset) {
    goal.on = false;
    const theta = controls.getAzimuthalAngle();
    controls.target.copy(base.tgt);
    camera.position.setFromSpherical(new THREE.Spherical(base.r, Math.PI / 2 - .055, theta)).add(controls.target);
  }
}
function fly(az, el, r, tgt, d = 1.1) { goal.p0.copy(camera.position); goal.t0.copy(controls.target); goal.s0 = new THREE.Spherical().setFromVector3(goal.p0.clone().sub(goal.t0)); let da = (az - goal.s0.theta) % (Math.PI * 2); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; goal.s1 = new THREE.Spherical(r, Math.PI / 2 - el, goal.s0.theta + da); goal.t1.copy(tgt); goal.t = 0; goal.d = calm ? .01 : d; goal.on = true; }
const VIEWS = {
  front: () => fly(0, .055, base.r, base.tgt),
  side: () => fly(Math.PI / 2, .05, base.r, base.tgt),
  back: () => fly(Math.PI, .07, base.r, base.tgt),
  ring: () => fly(.1, .06, base.r * .45, new THREE.Vector3(.002, 2.5, -.036))
};
function resize() {
  renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight, false);
  frameCam(true);
}

/* ---------- touch and mouse ---------- */
function act(n) {
  if (n === 'swing') { keychain.swing(); return; }
  ch.play(n);
  if (n === 'trumpet') sfx('trumpet');
  if (n === 'wave') sfx('hello');
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tag = $('#tag');
const reactions = { trunk: 'trumpet', ear: 'flap', hand: 'five', belly: 'giggle', back: 'giggle', hair: 'boing', eyes: 'shy', cheek: 'shy', head: 'nod', tail: 'wag' };

function aim(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2);
  ray.setFromCamera(ndc, camera);
}
function partUnderRay() {
  return ray.intersectObjects(ch.targets, false)[0]?.object.userData.part;
}
function onRing() {
  return S.attached && ray.intersectObjects(keychain.targets, false).length > 0;
}

const grips = new Map(), orbiting = new Set();
let backgroundTap = null, activeSource = null;
const squeeze = $('#squeeze');
function compress(source) {
  if (!ch || !S.softness || activeSource !== null) return;
  activeSource = source;
  ch.setPressed(true);
  squeeze.setAttribute('aria-pressed', 'true');
  tag.hidden = true;
}
function release(source) {
  if (source !== activeSource || activeSource === null) return;
  activeSource = null;
  ch.setPressed(false);
  squeeze.setAttribute('aria-pressed', 'false');
}
function cancelPress() {
  for (const g of grips.values()) clearTimeout(g.timer);
  grips.clear();
  orbiting.clear();
  backgroundTap = null;
  release(activeSource);
  elastic?.reset();
  view.style.cursor = 'grab';
}
addEventListener('blur', cancelPress);
document.addEventListener('visibilitychange', () => { if (document.hidden) cancelPress(); });
function ownPointer(e) {
  e.stopImmediatePropagation();
  if (e.cancelable) e.preventDefault();
}

// Claim only gestures starting on the actual surface. Gestures starting on
// the background pass to OrbitControls, including two-finger camera zoom.
view.addEventListener('pointerdown', e => {
  goal.on = false;
  tag.hidden = true;
  $('header').classList.add('seen');
  if (!elastic) return;
  const id = e.pointerId;
  aim(e);
  const ring = onRing();
  const hit = !orbiting.size && e.button === 0 && !ring && elastic.hit(ray);
  if (!hit) {
    if (grips.size) { ownPointer(e); return; }
    orbiting.add(id);
    backgroundTap = orbiting.size === 1 ? { id, ring, x:e.clientX, y:e.clientY, time:performance.now() } : null;
    return;
  }
  ownPointer(e);
  // In rigid mode a drag on the model must not turn into a camera gesture.
  if (!S.softness) return;
  view.setPointerCapture(id);
  const g = { id, hit, part:partUnderRay(), x:e.clientX, y:e.clientY, moved:false };
  grips.set(id, g);
  if (grips.size === 1) {
    g.timer = setTimeout(() => compress(id), 170);
  } else {
    for (const other of grips.values()) { clearTimeout(other.timer); release(other.id); }
  }
  view.style.cursor = 'grabbing';
}, true);

function beginPull(g) {
  if (g.moved) return;
  clearTimeout(g.timer);
  release(g.id);
  g.moved = true;
  elastic.start(g.id, g.hit, camera, S.attached);
}
view.addEventListener('pointermove', e => {
  const g = grips.get(e.pointerId);
  if (g) {
    ownPointer(e);
    if (g.moved || Math.hypot(e.clientX - g.x,e.clientY - g.y) > 4) {
      beginPull(g);
      aim(e);
      elastic.move(g.id,ray.ray);
    }
    return;
  }
  if (backgroundTap && Math.hypot(e.clientX - backgroundTap.x,e.clientY - backgroundTap.y)>7) backgroundTap=null;
  if (!ch || grips.size || e.buttons || e.pointerType !== 'mouse') return;
  ch.lookTo.set(THREE.MathUtils.clamp((e.clientX / innerWidth * 2 - 1) * 1.5, -1, 1), THREE.MathUtils.clamp(.45 - e.clientY / innerHeight * 1.5, -1, 1));
  lookIdle = 0;
  aim(e);
  const metal = onRing(), over = metal || !!partUnderRay();
  view.style.cursor = metal ? 'pointer' : over ? (S.softness ? 'move' : 'default') : 'grab';
  tag.hidden = !over;
  if (over) {
    tag.textContent = metal ? 'حرّك الميدالية' : S.softness ? 'اسحب للشدّ أو اضغط للعصر' : 'زوّد المرونة عشان تشدّ الفيل';
    tag.style.transform = 'translate(' + Math.min(e.clientX+14, innerWidth-tag.offsetWidth-8) + 'px,' + Math.min(e.clientY+18, innerHeight-42) + 'px)';
  }
}, true);
view.addEventListener('wheel', e => {
  tag.hidden = true;
  goal.on = false;
  const grip = grips.values().next().value;
  if (!grip) return;
  ownPointer(e);
  beginPull(grip);
  aim(e);
  const scale = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1;
  elastic.move(grip.id,ray.ray,THREE.MathUtils.clamp(e.deltaY * scale * .00085,-.12,.12));
}, { capture:true, passive:false });
view.addEventListener('pointerleave', () => { tag.hidden = true; ch?.lookTo.set(0, 0); });
view.addEventListener('contextmenu', e => e.preventDefault());

function endPointer(e) {
  const id = e.pointerId, g = grips.get(id), completed = e.type === 'pointerup';
  if (!g) {
    orbiting.delete(id);
    const tap = backgroundTap;
    backgroundTap = null;
    if (!completed || !tap || tap.id !== id || performance.now() - tap.time > 500) return;
    if (tap.ring) keychain.swing(Math.cos(controls.getAzimuthalAngle())*(tap.x-innerWidth/2)>0 ? -1 : 1);
    else if (document.body.classList.contains('clear')) clearView(false);
    return;
  }
  ownPointer(e);
  clearTimeout(g.timer);
  grips.delete(id);
  if (g.moved) elastic.release(id);
  else if (completed && !grips.size) {
    compress(id);
    if (S.alive && reactions[g.part]) act(reactions[g.part]);
  }
  release(id);
  if (!grips.size) view.style.cursor = 'grab';
}
for (const event of ['pointerup','pointercancel','lostpointercapture']) view.addEventListener(event, endPointer, true);
squeeze.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  squeeze.setPointerCapture(e.pointerId);
  compress(e.pointerId);
});
for (const name of ['pointerup','pointercancel','lostpointercapture']) {
  squeeze.addEventListener(name, e => release(e.pointerId));
}
for (const el of [squeeze,view]) {
  el.addEventListener('keydown', e => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) compress('keyboard'); }
  });
  el.addEventListener('keyup', e => {
    if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); release('keyboard'); }
  });
  el.addEventListener('blur', () => release('keyboard'));
}
squeeze.addEventListener('click', e => {
  if (!e.detail && !e.pointerType) { compress('assistive'); release('assistive'); }
});
let lookIdle = 0;

/* ---------- controls ---------- */
const softness = $('#softness');
function updateHint() {
  const hint = S.softness ? 'اسحب أي جزء من الفيل عشان تشدّه، وسيبه يرجع لشكله.' : 'المرونة ٠٪. زوّدها من «الخامة» عشان تشدّ الفيل أو تعصره.';
  $('#flex-tip').textContent = hint;
  view.setAttribute('aria-label', (S.attached ? 'ميدالية فيل. ' : 'فيل. ') + hint + ' اسحب الخلفية لتدوير الفيل.');
}
function setSoftness(value) {
  S.softness = value / 100;
  softness.value = value;
  const rigid = value === 0;
  if (rigid) {
    cancelPress();
    ch?.resetCompression();
  }
  tag.hidden = true;
  squeeze.disabled = rigid;
  document.body.classList.toggle('rigid', rigid);
  updateHint();
  $('#softness-value').textContent = value.toLocaleString('ar-EG') + '٪';
}
setSoftness(Math.round(S.softness*100));
softness.addEventListener('input', () => setSoftness(softness.valueAsNumber));
softness.addEventListener('change', save);
const press = (s, on) => $$(s).forEach(b => b.setAttribute('aria-pressed', on(b)));
function mark() {
  press('[data-finish]', b => +b.dataset.finish === S.finish);
  press('[data-metal]', b => b.dataset.metal === S.metal);
  for (const [id, v] of [['night', S.night], ['sound', S.sound], ['spin', S.spin], ['alive', S.alive]]) $('#' + id).setAttribute('aria-pressed', v);
}
$$('[data-finish]').forEach(b => b.onclick = () => { S.finish = +b.dataset.finish; ch.setFinish(S.finish); sfx('sweep'); mark(); save(); });
$$('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act));
$$('[data-view]').forEach(b => b.onclick = () => { S.spin = false; mark(); sfx('tick'); VIEWS[b.dataset.view](); });
$$('[data-metal]').forEach(b => b.onclick = () => {
  S.metal = b.dataset.metal; keychain.setMetal(S.metal); mark(); save();
});
function setAttached(attached) {
  cancelPress();
  tag.hidden = true;
  S.attached = attached;
  keychain.setAttached(attached);
  document.body.classList.toggle('detached', !attached);
  document.title = $('h1').textContent = attached ? 'ميدالية الفيل' : 'الفيل';
  $('#toggle-chain span').textContent = attached ? 'شيل الميدالية' : 'ركّب الميدالية';
  $('#ring-tip').hidden = !attached;
  $('[data-act="swing"]').hidden = !attached;
  $('[data-view="ring"]').hidden = !attached;
  for (const button of $$('[data-metal]')) button.disabled = !attached;
  updateHint();
  frameCam(true);
}
$('#toggle-chain').onclick = () => {
  setAttached(!S.attached);
  save();
};
function clearView(on) {
  document.body.classList.toggle('clear', on);
  tag.hidden = true;
  $('#clear').setAttribute('aria-pressed', on);
  $('#clear').title = on ? 'إظهار أدوات التحكم' : 'إخفاء أدوات التحكم';
  $('#clear').setAttribute('aria-label',$('#clear').title);
  frameCam(true);
}
$('#clear').onclick = () => clearView(!document.body.classList.contains('clear'));
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('clear')) clearView(false); });
$('#night').onclick = () => { S.night = !S.night; sfx('tick'); mark(); save(); };
$('#sound').onclick = () => { S.sound = !S.sound; setSound(S.sound); sfx('tick'); mark(); save(); };
$('#spin').onclick = () => { S.spin = !S.spin; sfx('tick'); mark(); save(); };
$('#alive').onclick = () => { S.alive = !S.alive; ch.aliveTo = S.alive ? 1 : 0; sfx('tick'); mark(); save(); };
$$('[data-tab]').forEach(b => b.onclick = () => { document.body.dataset.panel = b.dataset.tab; press('[data-tab]', x => x === b); });
addEventListener('keydown', e => { if (e.target === softness || grips.size) return; const k = { ArrowLeft: [-.35, 0], ArrowRight: [.35, 0], ArrowUp: [0, .14], ArrowDown: [0, -.14] }[e.key]; if (!k || !ch) return; const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); fly(s.theta + k[0], THREE.MathUtils.clamp(Math.PI / 2 - s.phi + k[1], -.04, 1.05), s.radius, controls.target.clone(), .35); e.preventDefault(); });

/* ---------- frame ---------- */
const clock = new THREE.Clock();
let slow = 0, frames = 0;
function step(dt) {
  if (goal.on) { goal.t += dt / goal.d; const q = Math.min(1, goal.t), e = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2, s = goal.s0, f = goal.s1; controls.target.lerpVectors(goal.t0, goal.t1, e); camera.position.setFromSpherical(new THREE.Spherical(s.radius + (f.radius - s.radius) * e, s.phi + (f.phi - s.phi) * e, s.theta + (f.theta - s.theta) * e)).add(controls.target); if (q >= 1) goal.on = false; }
  controls.autoRotate = S.spin && !goal.on && !grips.size && !orbiting.size && !ch.pressed; controls.update(dt); if (camera.position.y < .12) camera.position.y = .12;
  const n1 = S.night ? 1 : 0; if (Math.abs(night - n1) > .001) { night += (n1 - night) * Math.min(1, dt * 4.5); if (Math.abs(night - n1) < .004) night = n1; lights(); }
  lookIdle += dt; if (lookIdle > 3.5) ch.lookTo.multiplyScalar(1 - Math.min(1, dt * 2));
  ch.update(dt, S.softness);
  keychain.update(dt);
  elastic.update(dt, S.softness);
  shadow.position.x = 2.1 * Math.sin(keychain.angle);
  shadow.position.z = .04 + .50 * Math.sin(keychain.angle);
  const compression = ch.compression * S.softness;
  shadow.material.opacity = S.attached ? .26 - .085 * compression : .46;
  shadow.scale.setScalar(S.attached ? 1 + compression * .085 : .88);
}
function loop() {
  const raw = clock.getDelta(), dt = Math.min(raw, .05); step(dt); renderer.render(scene, camera);
  if (++frames > 40 && raw < .2) { slow = slow * .95 + raw * .05; if (slow > .034 && ratio > .9 && frames > 120) { ratio = Math.max(.85, ratio * .82); frames = 0; slow = .016; renderer.setPixelRatio(ratio); } }
}

/* ---------- start ---------- */
(async () => {
  const small = innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  const fonts = Promise.race([Promise.all(['800 40px', '700 40px', '600 40px'].map(f => document.fonts.load(f + ' "Baloo Bhaijaan 2"', 'سيليكون'))), new Promise(r => setTimeout(r, 3500))]).catch(() => {});
  const [hi] = await Promise.all([carve(small ? .08 : .062, p => showP(p * .94)), fonts]);
  makeDecal(kit);
  ch = new Character(hi);
  ch.setFinish(S.finish, true);
  ch.alive = ch.aliveTo = 0;
  elastic = new Elastic(ch);
  keychain = new Keychain(ch);
  keychain.setMetal(S.metal);
  stand.add(keychain.group);
  setSound(S.sound); showP(.97); await new Promise(r => setTimeout(r, 30));
  lights(); setAttached(S.attached); resize();
  camera.position.setFromSpherical(new THREE.Spherical(base.r, Math.PI / 2 - .055, .075)).add(controls.target);
  addEventListener('resize', resize); mark(); showP(1);
  step(.001); renderer.compile(scene, camera); renderer.render(scene, camera);
  document.body.classList.add('ready'); clock.getDelta(); renderer.setAnimationLoop(loop);
})().catch(e => { console.error(e); $('#msg').textContent = 'المتصفح ده مش قادر يشغّل المجسم. جرّب متصفح أحدث أو جهاز تاني.'; });
