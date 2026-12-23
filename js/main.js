import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sculptor } from './sculpt.js';
import { Character, makeDecal, makeMaterial, makeOutline, FINISHES, SCALE } from './character.js';
import { WORLDS } from './worlds.js';
import { Shelf } from './shelf.js';
import { PAL, contact } from './kit.js';
import { sfx, setSound } from './sound.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const store = { get() { try { return JSON.parse(localStorage.getItem('elephant-statue') || '{}'); } catch { return {}; } }, set(v) { try { localStorage.setItem('elephant-statue', JSON.stringify(v)); } catch { /* private mode */ } } };
const hash = () => { const h = location.hash.slice(1); return WORLDS[h] ? h : null; };
const S = { world: 'pharmacy', finish: 0, night: false, alive: !calm, spin: false, sound: true, shelf: true, side: -1, ...store.get() };
S.world = hash() || (WORLDS[S.world] ? S.world : 'pharmacy');
const save = () => store.set(S);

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

/* reflections: a little light-box tuned to each place */
const pmrem = new THREE.PMREMGenerator(renderer), envs = {};
function envFor(b, n) {
  if (envs[n]) return envs[n];
  const s = new THREE.Scene(), t = new THREE.Color(b.tint), gr = new THREE.Color(b.ground || b.tint), M = (c, k) => new THREE.MeshBasicMaterial({ color: c.clone().multiplyScalar(k), side: THREE.DoubleSide });
  const add = (w, h, m, p, look) => { const e = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); e.position.set(...p); e.lookAt(...look); s.add(e); };
  const wl = M(t, .55 * b.wall / 1.5); s.add(new THREE.Mesh(new THREE.BoxGeometry(12, 7, 12), [wl, wl, M(t, .85), M(gr, .42 * b.floor), wl, wl].map(m => { m.side = THREE.BackSide; return m; })));
  const w = new THREE.Color('#fff'); for (const x of [-3, 0, 3]) add(1.5, 6, M(w, b.top * 1.5), [x, 3.3, 0], [x, 0, .01]);
  add(2.4, 3.6, M(w, b.top * 1.3), [-5.4, 1.2, 3], [0, 0, 0]); add(1.1, 3.4, M(w, b.top), [5.4, .8, 1.4], [0, 0, 0]); add(1.6, 2.6, M(w, b.top * .9), [3.2, 1.4, -5.4], [0, 0, 0]);
  return envs[n] = pmrem.fromScene(s, .02).texture;
}

/* ---------- pop-art prints for the gallery, rendered from the statue ---------- */
let ch, shelf;
function portraits() {
  const geo = ch.mesh.geometry, hg = ch.hair.children[0].geometry, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, .795, .1, 90);
  const m = makeMaterial(1), o = makeOutline(); o.userData.u.uW.value = .07; o.userData.u.uSweep.value = 99; sc.add(new THREE.Mesh(geo, m), new THREE.Mesh(geo, o), new THREE.Mesh(hg, m), new THREE.Mesh(hg, o));
  const V = [['#f39cbc', 0, 8.6, 21, .18], ['#ffcf3f', 0, 8.6, 21, .18, '#ff7d5c', '#fff3d6', '#ffd9b0'], ['#8fd6a0', 0, 8.6, 21, .18, '#8f6be0', '#ffe08a', '#e6d8ff'], ['#30b7ee', 0, 8.6, 21, .18, '#f7a3c4', '#fff0b8', '#ffe3ee'], ['#fff3d6', 0, 6.1, 34, .05], ['#cbe6fb', -52, 6.1, 34, .1], ['#fad0df', 180, 6.1, 34, .1]];
  const u = m.userData.u, keep = ['cBlue', 'cPink', 'cCheek'].map(k => u[k].value.clone());
  const out = V.map(([bg, a, y, d, up, c1, c2, c3]) => {
    const rt = new THREE.WebGLRenderTarget(512, 644, { samples: 4, type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); rt.texture.anisotropy = 8;
    [c1, c2, c3].forEach((c, i) => { const n = ['cBlue', 'cPink', 'cCheek'][i]; c ? u[n].value.set(c) : u[n].value.copy(keep[i]); });
    u.uToonDir.value.set(-.45, .72, .55).applyAxisAngle(new THREE.Vector3(0, 1, 0), a * Math.PI / 180).normalize();
    sc.background = new THREE.Color(bg); const r = a * Math.PI / 180; cam.position.set(Math.sin(r) * d + .2, y + d * up * .3, Math.cos(r) * d); cam.lookAt(.2, y, 0); renderer.setRenderTarget(rt); renderer.render(sc, cam); return rt.texture;
  });
  renderer.setRenderTarget(null); m.dispose(); o.dispose(); return out;
}

/* ---------- places ---------- */
const built = {}; let W, night = S.night ? 1 : 0;
const get = n => (built[n] ||= (() => { const w = WORLDS[n][1]({ portraits }); w.group.visible = false; scene.add(w.group); w.glow = new Set(); w.dim = new Set(); w.group.traverse(o => { for (const m of [o.material].flat()) if (m?.userData.glow) w.glow.add(m); else if (m?.userData.dim) w.dim.add(m); }); w.block = (w.block || []).map(o => { o.updateWorldMatrix(true, true); return { o, b: new THREE.Box3().setFromObject(o) }; }); return w; })());
const stand = new THREE.Group(); scene.add(stand); let footShadow;
function setWorld(n) {
  if (W) W.group.visible = false; W = get(n); W.group.visible = true; S.world = n;
  stand.position.y = W.y || 0; key.position.set(...W.key); scene.environment = envFor(W.box, n); shelf.setKind(W.shelf); mark();
  scene.fog = W.light.day.fog ? new THREE.Fog('#fff', 10, 60) : null; lights(); frameCam(true);
}
const cA = new THREE.Color(), cB = new THREE.Color(), mix = (t, a, b) => t.copy(cA.set(a)).lerp(cB.set(b), night);
function lights() {
  const { day: d, night: k } = W.light, l = (a, b) => a + (b - a) * night;
  scene.background ||= new THREE.Color(); mix(scene.background, d.bg, k.bg); mix(key.color, d.key[0], k.key[0]); key.intensity = l(d.key[1], k.key[1]);
  mix(hemi.color, d.hemi[0], k.hemi[0]); mix(hemi.groundColor, d.hemi[1], k.hemi[1]); hemi.intensity = l(d.hemi[2], k.hemi[2]); scene.environmentIntensity = l(d.env, k.env); renderer.toneMappingExposure = l(d.ex, k.ex);
  rim.intensity = l(.75, 1.15); mix(rim.color, '#ffffff', '#9fc4ff');
  if (scene.fog) { scene.fog.color.copy(scene.background); scene.fog.near = l(d.fog[0], k.fog[0]); scene.fog.far = l(d.fog[1], k.fog[1]); }
  for (const m of W.glow) m.emissiveIntensity = l(...m.userData.glow); for (const m of W.dim) m.color.setScalar(l(...m.userData.dim));
}
const wipe = $('#wipe'); let busy = false;
async function go(n) {
  if (n === S.world || busy) return; busy = true; sfx('whoosh'); const w = t => new Promise(r => setTimeout(r, t));
  wipe.className = 'in'; await w(calm ? 60 : 430); setWorld(n); save(); if (location.hash.slice(1) !== n) try { history.replaceState(null, '', '#' + n); } catch { /* sandboxed */ }
  renderer.compile(scene, camera); await w(80); wipe.className = 'out'; busy = false; await w(480); if (wipe.className === 'out') wipe.className = ''; if (S.alive) ch.play('wave');
}
addEventListener('hashchange', () => { const h = hash(); if (h) go(h); });

/* ---------- camera ---------- */
const goal = { on: false, t: 0, d: 1, p0: new THREE.Vector3(), p1: new THREE.Vector3(), t0: new THREE.Vector3(), t1: new THREE.Vector3() };
const wide = () => innerWidth >= 980, base = { r: 4, tgt: new THREE.Vector3() };
function frameCam(jump) {
  const a = innerWidth / innerHeight, y = W ? (W.y || 0) : 0, has = shelf?.on; camera.fov = a < .8 ? 42 : 32; const t = Math.tan(camera.fov * Math.PI / 360);
  const slim = a < .8, half = has ? (slim ? 1.46 : 1.36) : .92, cx = has ? (slim ? .46 : .33) * S.side : 0, room = wide() ? .84 : .72; // leave air for the panels
  base.r = Math.min(Math.max(1.02 / t / room, half / t / a / (wide() ? .62 : .95)), 8.7); base.tgt.set(cx, y + .86, 0);
  controls.maxDistance = base.r * 1.22; controls.minPolarAngle = .5;
  if (jump) { const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); s.radius = THREE.MathUtils.clamp(s.radius || base.r, 1.2, base.r); controls.target.copy(base.tgt); camera.position.setFromSpherical(s).add(controls.target); }
}
function fly(az, el, r, tgt, d = 1.1) { goal.p0.copy(camera.position); goal.t0.copy(controls.target); goal.s0 = new THREE.Spherical().setFromVector3(goal.p0.clone().sub(goal.t0)); let da = (az - goal.s0.theta) % (Math.PI * 2); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2; goal.s1 = new THREE.Spherical(r, Math.PI / 2 - el, goal.s0.theta + da); goal.t1.copy(tgt); goal.t = 0; goal.d = calm ? .01 : d; goal.on = true; }
const VIEWS = { front: () => fly(0, .05, base.r, base.tgt), side: () => fly(-Math.PI / 2 * S.side * .96, .06, base.r, base.tgt.clone().setX(0)), back: () => fly(Math.PI, .12, base.r, base.tgt), face: () => fly(.16, .03, wide() ? 1.75 : 2.1, new THREE.Vector3(.02, (W.y || 0) + 1.2, .12)) };
function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; if (W) frameCam(true);
  const up = wide() ? 34 : Math.min(74, h * .09); camera.setViewOffset(w, h, 0, up, w, h); camera.updateProjectionMatrix();
}

/* ---------- confetti, hearts and bubbles ---------- */
const N = 140, bits = []; let bitMesh;
function initBits() {
  const s = new THREE.Shape(); s.moveTo(0, -.5); s.bezierCurveTo(-.9, .1, -.45, .7, 0, .28); s.bezierCurveTo(.45, .7, .9, .1, 0, -.5);
  const heart = new THREE.ExtrudeGeometry(s, { depth: .22, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 2 }).translate(0, 0, -.11), geos = [new THREE.SphereGeometry(.5, 12, 8), heart, new THREE.BoxGeometry(.8, .8, .12)];
  bitMesh = geos.map(g => { const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: .35 }), N); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, cA.set('#fff')); m.count = 0; m.frustumCulled = false; m.castShadow = true; scene.add(m); return m; });
}
const COLS = [PAL.blue, PAL.rose, PAL.sun, PAL.leaf, '#ffffff', PAL.coral];
function burst(p, kind, n, dir = [0, 1, 0], sp = 1.6) { if (calm) n = Math.min(n, 6); for (let i = 0; i < n && bits.length < N; i++) bits.push({ k: kind, p: p.clone(), v: new THREE.Vector3(dir[0] + (Math.random() - .5) * 1.1, dir[1] + (Math.random() - .3) * .9, dir[2] + (Math.random() - .5) * 1.1).multiplyScalar(sp * (.55 + Math.random() * .7)), r: new THREE.Euler(Math.random() * 6, Math.random() * 6, Math.random() * 6), w: Math.random() * 8 - 4, s: .03 + Math.random() * .035, t: 0, l: 1.3 + Math.random() * .7, c: kind === 1 ? [PAL.rose, PAL.coral][i % 2] : COLS[i % 6] }); }
const dum = new THREE.Object3D();
function stepBits(dt) {
  const n = [0, 0, 0];
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.t += dt; if (b.t > b.l) { bits.splice(i, 1); continue; } b.v.y -= (b.k === 1 ? .4 : 3.4) * dt; b.v.multiplyScalar(1 - dt * (b.k === 1 ? 1.8 : 1.1)); b.p.addScaledVector(b.v, dt); const fl = (W.y || 0) * .2 + .02; if (b.p.y < fl) { b.p.y = fl; b.v.y *= -.45; } b.r.x += b.w * dt; b.r.y += b.w * .7 * dt; }
  for (const b of bits) { const m = bitMesh[b.k], j = n[b.k]++; dum.position.copy(b.p); b.k === 1 ? dum.rotation.set(0, Math.sin(b.t * 4) * .5 + controls.getAzimuthalAngle(), 0) : dum.rotation.copy(b.r); dum.scale.setScalar(b.s * Math.min(1, b.t * 9) * Math.min(1, (b.l - b.t) * 3)); dum.updateMatrix(); m.setMatrixAt(j, dum.matrix); m.setColorAt(j, cA.set(b.c)); }
  bitMesh.forEach((m, i) => { m.count = n[i]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
}

/* ---------- touching things ---------- */
const PART = {
  trunk: ['خرطومه', () => act('trumpet')], ear: ['ودنه', () => { ch.play('flap'); sfx('flap'); }], hand: ['هات خمسة', () => { ch.play('five'); sfx('clap'); setTimeout(() => burst(at('hand', 0, 1, 1.2), 2, 12, [0, .5, .9], 1.5), 170); }],
  belly: ['بطنه', () => { ch.play('giggle'); sfx('giggle'); }], back: ['ضهره', () => { ch.play('giggle'); sfx('giggle'); }], hair: ['شعره', () => { ch.play('boing'); sfx('boing'); }], eyes: ['عينيه', () => { ch.play('shy'); sfx('pop'); }],
  cheek: ['خدّه', () => { ch.play('shy'); sfx('kiss'); burst(at('head', 0, 1.6, 2.6), 1, 8, [0, .8, .7], .9); }], head: ['راسه', () => { ch.play('nod'); sfx('pop'); }], feet: ['رجله', () => act('jump')], tail: ['ديله', () => { ch.play('wag'); sfx('boing'); }],
};
const at = (b, x, y, z) => ch.b[b].localToWorld(new THREE.Vector3(x, y, z));
function act(n) {
  ch.play(n); if (!S.alive) { ch.alive = Math.max(ch.alive, .01); }
  if (n === 'trumpet') { sfx('trumpet'); [420, 700, 980].forEach(t => setTimeout(() => { const p = at('t4', 0, -.9, .9), d = p.clone().sub(at('t2', 0, 0, 0)).normalize(); burst(p, 2, 14, d.toArray(), 2.7); burst(p, 0, 6, d.toArray(), 2.2); }, t)); }
  if (n === 'jump') { sfx('boing'); setTimeout(() => { sfx('thud'); burst(new THREE.Vector3(0, (W.y || 0) + .05, .3), 0, 12, [0, .35, .3], 1.2); }, 900); }
  if (n === 'dance') sfx('tune'); if (n === 'wave') sfx('hello');
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), tag = $('#tag');
function pick(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); ray.setFromCamera(ndc, camera);
  const a = ray.intersectObjects(ch.targets, false)[0], b = shelf.root.visible && shelf.unit.visible ? ray.intersectObject(shelf.unit, true)[0] : null;
  if (b && (!a || b.distance < a.distance)) { let o = b.object; while (o && !o.userData.item) o = o.parent; return o ? { item: o } : { shelf: true }; }
  if (a) return { part: a.object.userData.part }; if (W.paper && ray.intersectObject(W.paper)[0]) return { paper: true }; return null;
}
let down = null;
view.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now(), m: 0 }; goal.on = false; tag.hidden = true; });
view.addEventListener('pointermove', e => {
  if (down) down.m = Math.max(down.m, Math.hypot(e.clientX - down.x, e.clientY - down.y));
  ch?.lookTo.set(THREE.MathUtils.clamp((e.clientX / innerWidth * 2 - 1) * 1.5, -1, 1), THREE.MathUtils.clamp(.45 - e.clientY / innerHeight * 1.5, -1, 1)); lookIdle = 0;
  if (e.pointerType !== 'mouse' || e.buttons || !ch) return; const h = pick(e);
  view.style.cursor = h ? 'pointer' : 'grab'; tag.hidden = !h; if (h) { tag.textContent = h.part ? PART[h.part][0] : h.item ? 'لفّ المنتج' : h.shelf ? 'شيل الشيلف' : 'غيّر لون الخلفية'; tag.style.transform = `translate(${Math.min(e.clientX + 14, innerWidth - 150)}px,${e.clientY + 18}px)`; }
});
view.addEventListener('wheel', () => { tag.hidden = true; goal.on = false; }, { passive: true });
view.addEventListener('pointerleave', () => { tag.hidden = true; ch?.lookTo.set(0, 0); });
addEventListener('pointerup', e => {
  const d = down; down = null; if (!d || d.m > 7 || performance.now() - d.t > 500 || !ch || e.target !== view) return; const h = pick(e); if (!h) return; tag.hidden = true; if (h.part) $('header').classList.add('seen');
  if (h.part) PART[h.part][1](); else if (h.item) { shelf.poke(h.item); sfx('pop'); } else if (h.shelf) toggleShelf(); else if (h.paper) { W.next(); sfx('pop'); }
});
let lookIdle = 0;

function toggleShelf() { S.shelf = shelf.toggle(); sfx(S.shelf ? 'pop' : 'whoosh'); ch.lookTo.set(S.side * .9, S.shelf ? -.2 : .5); lookIdle = -1; setTimeout(() => ch.play(S.shelf ? 'nod' : 'wave'), 500); after(); }
function after() { mark(); save(); frameCam(); const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); if (s.radius > base.r * .6) fly(s.theta, Math.PI / 2 - s.phi, base.r, base.tgt, .9); }

/* ---------- controls ---------- */
const press = (s, on) => $$(s).forEach(b => b.setAttribute('aria-pressed', on(b)));
function mark() {
  if (S.side > 0) $('header').classList.add('seen'); // the shelf's sign sits right under the hint
  press('[data-world]', b => b.dataset.world === S.world); press('[data-finish]', b => +b.dataset.finish === S.finish); $('#shelf-toggle span').textContent = S.shelf ? 'شيل الشيلف' : 'رجّع الشيلف'; $('#shelf-toggle').classList.toggle('off', !S.shelf); $('#shelf-side').disabled = !S.shelf;
  for (const [id, v] of [['night', S.night], ['sound', S.sound], ['spin', S.spin], ['alive', S.alive]]) $('#' + id).setAttribute('aria-pressed', v);
}
$$('[data-world]').forEach(b => b.onclick = () => go(b.dataset.world));
$$('[data-finish]').forEach(b => b.onclick = () => { S.finish = +b.dataset.finish; ch.setFinish(S.finish); sfx('sweep'); mark(); save(); });
$$('[data-act]').forEach(b => b.onclick = () => act(b.dataset.act));
$$('[data-view]').forEach(b => b.onclick = () => { S.spin = false; mark(); sfx('tick'); VIEWS[b.dataset.view](); });
$('#shelf-toggle').onclick = toggleShelf;
$('#shelf-side').onclick = () => { if (shelf.hop !== undefined) return; shelf.flip(); S.side = shelf.side; sfx('boing'); after(); };
$('#night').onclick = () => { S.night = !S.night; sfx('tick'); mark(); save(); };
$('#sound').onclick = () => { S.sound = !S.sound; setSound(S.sound); sfx('tick'); mark(); save(); };
$('#spin').onclick = () => { S.spin = !S.spin; sfx('tick'); mark(); save(); };
$('#alive').onclick = () => { S.alive = !S.alive; ch.aliveTo = S.alive ? 1 : 0; sfx('tick'); mark(); save(); };
$$('[data-tab]').forEach(b => b.onclick = () => { document.body.dataset.panel = b.dataset.tab; press('[data-tab]', x => x === b); });
addEventListener('keydown', e => { const k = { ArrowLeft: [-.35, 0], ArrowRight: [.35, 0], ArrowUp: [0, .14], ArrowDown: [0, -.14] }[e.key]; if (!k || !ch) return; const s = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target)); fly(s.theta + k[0], THREE.MathUtils.clamp(Math.PI / 2 - s.phi + k[1], -.04, 1.05), s.radius, controls.target.clone(), .35); e.preventDefault(); });

/* ---------- frame ---------- */
const clock = new THREE.Clock(), seg = new THREE.Ray(), v3 = new THREE.Vector3(), hitP = new THREE.Vector3(); let slow = 0, frames = 0;
function step(dt) {
  if (goal.on) { goal.t += dt / goal.d; const q = Math.min(1, goal.t), e = q < .5 ? 4 * q ** 3 : 1 - (-2 * q + 2) ** 3 / 2, s = goal.s0, f = goal.s1; controls.target.lerpVectors(goal.t0, goal.t1, e); camera.position.setFromSpherical(new THREE.Spherical(s.radius + (f.radius - s.radius) * e, s.phi + (f.phi - s.phi) * e, s.theta + (f.theta - s.theta) * e)).add(controls.target); if (q >= 1) goal.on = false; }
  controls.autoRotate = S.spin && !goal.on && !down; controls.update(dt); if (camera.position.y < .12) camera.position.y = .12;
  const n1 = S.night ? 1 : 0; if (Math.abs(night - n1) > .001) { night += (n1 - night) * Math.min(1, dt * 4.5); if (Math.abs(night - n1) < .004) night = n1; lights(); }
  lookIdle += dt; if (lookIdle > 3.5) ch.lookTo.multiplyScalar(1 - Math.min(1, dt * 2));
  ch.update(dt); shelf.update(dt, W.sy ?? (W.y || 0)); W.tick?.(S.alive || !calm ? clock.elapsedTime : 0, night); stepBits(dt);
  const c = camera.position; if (W.walls) for (const [g, x, z] of W.walls) g.visible = c.x * x + c.z * z < W.reach;
  seg.origin.copy(c); seg.direction.copy(controls.target).sub(c); const L = seg.direction.length(); seg.direction.normalize();
  for (const { o, b } of W.block) { v3.set(.16, .16, .16); const e = b.clone().expandByVector(v3), h = seg.intersectBox(e, hitP); o.visible = !(e.containsPoint(c) || (h && h.distanceTo(c) < L - .9)); }
  if (shelf.k > 0) { v3.copy(c).sub(shelf.root.position); shelf.unit.visible = !(Math.abs(v3.x) < .78 && Math.abs(v3.z) < .62 && v3.y < 2.1); }
  const lift = ch.b.root.position.y * SCALE; footShadow.material.opacity = .62 * (1 - Math.min(.75, lift * 1.9)); footShadow.scale.setScalar(1).multiply(v3.set(1.5 + lift, 1.25 + lift, 1));
}
function loop() {
  const raw = clock.getDelta(), dt = Math.min(raw, .05); step(dt); renderer.render(scene, camera);
  if (++frames > 40 && raw < .2) { slow = slow * .95 + raw * .05; if (slow > .034 && ratio > .9 && frames > 120) { ratio = Math.max(.85, ratio * .82); frames = 0; slow = .016; resize(); } }
}

/* ---------- start ---------- */
(async () => {
  let a = 0, b = 0; const prog = () => showP((a * .9 + b * .1) * .94);
  const small = innerWidth < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  const fonts = Promise.race([Promise.all(['800 40px', '700 40px', '600 40px'].map(f => document.fonts.load(f + ' "Baloo Bhaijaan 2"', 'صيدلية'))), new Promise(r => setTimeout(r, 3500))]).catch(() => {});
  const [hi, lo] = await Promise.all([carve(small ? .08 : .062, p => { a = p; prog(); }), carve(.17, p => { b = p; prog(); }), fonts]);
  makeDecal(kit); ch = new Character(hi); stand.add(ch.group); footShadow = contact(stand, 1.5, 1.25, 0, .008, .04, .62);
  shelf = new Shelf(lo); shelf.on = S.shelf; shelf.k = S.shelf ? 1 : 0; if (S.side > 0) { shelf.side = 1; } scene.add(shelf.root);
  initBits(); setSound(S.sound); ch.alive = ch.aliveTo = S.alive ? 1 : 0; showP(.97); await new Promise(r => setTimeout(r, 30));
  camera.position.set(-1.6, 1.5, 2.6); resize(); setWorld(S.world); ch.setFinish(calm ? S.finish : 2, true); resize();
  addEventListener('resize', resize); mark(); showP(1);
  const s0 = new THREE.Spherical(base.r * (calm ? 1 : .62), Math.PI / 2 - .08, calm ? 0 : -.75); camera.position.setFromSpherical(s0).add(controls.target); step(.001); renderer.compile(scene, camera); renderer.render(scene, camera);
  document.body.classList.add('ready'); clock.getDelta(); renderer.setAnimationLoop(loop);
  if (!calm) { fly(.0, .05, base.r, base.tgt, 2.4); setTimeout(() => { ch.setFinish(S.finish); }, 700); setTimeout(() => S.alive && ch.play('wave'), 2300); }
})().catch(e => { console.error(e); $('#msg').textContent = 'المتصفح ده مش قادر يشغّل المجسم. جرّب متصفح أحدث أو جهاز تاني.'; });
