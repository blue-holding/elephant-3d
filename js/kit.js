// Small modelling kit shared by the worlds and the product shelf.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const PAL = { blue: '#30b7ee', deep: '#1583bd', pink: '#fad0df', rose: '#f39cbc', sky: '#cbe6fb', leaf: '#78c61c', ink: '#0d1c29', white: '#ffffff', sun: '#ffcf3f', coral: '#ff7d5c' };
export const FONT = '"Baloo Bhaijaan 2", "Segoe UI", Tahoma, sans-serif';
export function rng(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const mats = new Map(), geos = new Map();
export function mat(color, o = {}) {
  const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color, roughness: .62, ...o })); return mats.get(k);
}
export const glowMat = (color, day = 1, night = day) => { const m = new THREE.MeshStandardMaterial({ color: '#111', emissive: color, emissiveIntensity: day, roughness: .5 }); m.userData.glow = [day, night]; return m; };
const geo = (k, f) => { if (!geos.has(k)) geos.set(k, f()); return geos.get(k); };

export function put(p, g, m, x = 0, y = 0, z = 0, o = {}) {
  const e = new THREE.Mesh(g, m); e.position.set(x, y, z); if (o.r) e.rotation.set(...o.r); if (o.s) Array.isArray(o.s) ? e.scale.set(...o.s) : e.scale.setScalar(o.s);
  e.castShadow = o.cast ?? true; e.receiveShadow = o.recv ?? true; p.add(e); return e;
}
export const box = (p, w, h, d, m, x, y, z, o) => put(p, geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m, x, y, z, o);
export const rbox = (p, w, h, d, r, m, x, y, z, o) => put(p, geo(`r${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), m, x, y, z, o);
export const cyl = (p, a, b, h, m, x, y, z, o) => put(p, geo(`c${a},${b},${h}`, () => new THREE.CylinderGeometry(a, b, h, 40)), m, x, y, z, o);
export const sph = (p, r, m, x, y, z, o) => put(p, geo('s' + r, () => new THREE.SphereGeometry(r, 32, 22)), m, x, y, z, o);
export const tor = (p, r, t, m, x, y, z, o) => put(p, geo(`t${r},${t},${o?.arc || 0}`, () => new THREE.TorusGeometry(r, t, 14, 48, o?.arc || Math.PI * 2)), m, x, y, z, o);
export const plane = (p, w, h, m, x, y, z, o) => put(p, geo(`p${w},${h}`, () => new THREE.PlaneGeometry(w, h)), m, x, y, z, { cast: false, ...o });

export function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
}
export const rr = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } };
export function text(g, s, x, y, size, color, o = {}) {
  g.font = `${o.w || 800} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = o.a || 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
  if (o.max) { let z = size; while (g.measureText(s).width > o.max && z > 8) { z -= 1; g.font = `${o.w || 800} ${z}px ${FONT}`; } } g.fillText(s, x, y);
}
export function plus(g, x, y, s, color) { const t = s * .34; g.fillStyle = color; rr(g, x - t / 2, y - s / 2, t, s, t * .18, color); rr(g, x - s / 2, y - t / 2, s, t, t * .18, color); }

// the elephant's face as a flat emblem, for signs
export function emblem(g, x, y, s) {
  const e = (dx, dy, a, b, c, r = 0) => { g.beginPath(); g.ellipse(x + dx * s, y + dy * s, a * s, b * s, r, 0, 7); g.fillStyle = c; g.fill(); };
  for (const k of [-1, 1]) { e(k * .62, .02, .4, .52, PAL.ink); e(k * .62, .02, .36, .48, PAL.blue); e(k * .62, .03, .27, .38, PAL.pink); }
  e(0, -.02, .5, .54, PAL.ink); e(0, -.02, .465, .505, PAL.blue);
  for (const k of [-1, 1]) e(k * .3, .26, .2, .24, PAL.sky);
  for (const k of [-1, 1]) { e(k * .155, -.13, .165, .2, PAL.ink); e(k * .155, -.13, .145, .18, '#fff'); e(k * .1, -.08, .1, .125, PAL.leaf); e(k * .08, -.05, .075, .095, PAL.ink); }
  g.fillStyle = PAL.ink; rr(g, x - .235 * s, y + .02 * s, .47 * s, .82 * s, .23 * s, PAL.ink); rr(g, x - .2 * s, y + .055 * s, .4 * s, .75 * s, .2 * s, PAL.blue);
  g.strokeStyle = PAL.ink; g.lineWidth = .03 * s; g.lineCap = 'round'; for (const v of [.36, .48]) { g.beginPath(); g.moveTo(x + .2 * s, y + v * s); g.lineTo(x + .08 * s, y + (v - .015) * s); g.moveTo(x - .2 * s, y + v * s); g.lineTo(x - .08 * s, y + (v - .015) * s); g.stroke(); }
}

let blobT;
export function contact(p, w, d, x, y, z, a = .5) { // soft grounding shadow
  blobT ||= tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, 'rgba(0,0,0,1)'); r.addColorStop(.45, 'rgba(0,0,0,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const m = new THREE.MeshBasicMaterial({ map: blobT, color: '#04101a', transparent: true, opacity: a, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const e = plane(p, 1, 1, m, x, y, z, { r: [-Math.PI / 2, 0, 0], s: [w, d, 1], recv: false }); e.renderOrder = 1; return e;
}
let haloT;
export function halo(p, color, s, x, y, z, a = .6) {
  haloT ||= tex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const e = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloT, color, transparent: true, opacity: a, depthWrite: false, blending: THREE.AdditiveBlending })); e.position.set(x, y, z); e.scale.setScalar(s); p.add(e); return e;
}

/* ---------- packaged goods: generic names only, no real brands ---------- */
const B = (name, sub, a, b, icon, w = .1, h = .17, d = .05) => ({ kind: 'box', name, sub, a, b, icon, w, h, d });
const L = (name, sub, a, b, cap, w = .085, h = .2) => ({ kind: 'bottle', name, sub, a, b, cap, w, h, d: w });
export const GOODS = [
  B('فيتامين سي', '٢٠ قرص فوّار', '#ff9a2e', '#fff3d6', 'sun'), B('لاصق جروح', '٤٠ قطعة', '#f2645a', '#ffe9e4', 'plaster', .12, .1, .05), B('كالسيوم', 'أقراص مضغ', '#30b7ee', '#e8f7ff', 'bone'),
  B('زنك', '٣٠ كبسولة', '#6b58c9', '#efeaff', 'capsule', .085, .15), B('خافض حرارة', 'للأطفال', '#e4487c', '#ffe6ef', 'thermo', .11, .15), B('أعشاب مهدّئة', '٢٠ فتلة', '#5a9e3a', '#f0f8e2', 'leaf', .13, .12, .06),
  B('محلول ملح', 'للأنف', '#1fa7a0', '#e2f7f5', 'drop', .075, .19), B('حديد', 'نقط للأطفال', '#b8452f', '#ffeae2', 'drop', .08, .14), B('أوميجا ٣', '٦٠ كبسولة', '#1c5fa8', '#e4f0fc', 'capsule', .11, .18),
  B('مناديل مبللة', '٧٢ منديل', '#7ccbe8', '#ffffff', 'drop', .17, .09, .08), B('قطن طبي', '١٠٠ جم', '#bcd3e2', '#ffffff', 'cloud', .13, .16, .07), B('أقراص للزور', 'بطعم العسل', '#e6a91c', '#fff6d8', 'sun', .1, .1, .04),
  L('شراب كحة', 'بطعم الفراولة', '#d93f6c', '#fff', '#fff'), L('شامبو أطفال', 'من غير دموع', '#ffd04a', '#fff', '#f2645a', .1, .22), L('كريم مرطب', 'بشرة حساسة', '#cbe6fb', '#fff', '#30b7ee', .09, .19), L('معقّم إيدين', '٢٥٠ مل', '#a9e0dc', '#fff', '#1fa7a0', .08, .2), L('فيتامينات جيلي', 'شكل فيل', '#78c61c', '#fff', '#fad0df', .12, .16),
];
function icon(g, k, x, y, s, c) {
  g.fillStyle = c; g.strokeStyle = c; g.lineWidth = s * .13; g.lineCap = 'round';
  const o = (a, b, r1, r2 = r1) => { g.beginPath(); g.ellipse(a, b, r1, r2, 0, 0, 7); g.fill(); };
  if (k === 'sun') { o(x, y, s * .28); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(x + Math.cos(a) * s * .4, y + Math.sin(a) * s * .4); g.lineTo(x + Math.cos(a) * s * .5, y + Math.sin(a) * s * .5); g.stroke(); } }
  else if (k === 'capsule') { g.save(); g.translate(x, y); g.rotate(-.7); rr(g, -s * .5, -s * .2, s, s * .4, s * .2, c); g.globalAlpha = .55; rr(g, 0, -s * .2, s * .5, s * .4, [0, s * .2, s * .2, 0], '#fff'); g.restore(); }
  else if (k === 'drop') { g.beginPath(); g.moveTo(x, y - s * .5); g.bezierCurveTo(x + s * .5, y + s * .1, x + s * .3, y + s * .48, x, y + s * .48); g.bezierCurveTo(x - s * .3, y + s * .48, x - s * .5, y + s * .1, x, y - s * .5); g.fill(); }
  else if (k === 'leaf') { g.beginPath(); g.moveTo(x - s * .4, y + s * .4); g.quadraticCurveTo(x - s * .5, y - s * .4, x + s * .45, y - s * .45); g.quadraticCurveTo(x + s * .4, y + s * .4, x - s * .4, y + s * .4); g.fill(); }
  else if (k === 'plaster') { g.save(); g.translate(x, y); g.rotate(-.5); rr(g, -s * .55, -s * .18, s * 1.1, s * .36, s * .18, c); g.globalAlpha = .5; rr(g, -s * .17, -s * .18, s * .34, s * .36, 0, '#fff'); g.restore(); }
  else if (k === 'thermo') { rr(g, x - s * .1, y - s * .5, s * .2, s * .75, s * .1, c); o(x, y + s * .3, s * .2); }
  else if (k === 'bone') { rr(g, x - s * .32, y - s * .1, s * .64, s * .2, 0, c); for (const i of [-1, 1]) for (const j of [-1, 1]) o(x + i * s * .36, y + j * s * .13, s * .15); }
  else if (k === 'cloud') { o(x - s * .22, y + s * .08, s * .22); o(x + s * .22, y + s * .08, s * .2); o(x, y - s * .08, s * .28); }
}
function label(d) {
  if (d.kind === 'box') return tex(256, Math.round(256 * d.h / d.w), (g, W, H) => {
    const wide = H < 220; g.fillStyle = d.b; g.fillRect(0, 0, W, H); g.fillStyle = d.a; g.fillRect(0, 0, W, H * (wide ? .56 : .4));
    if (wide) { icon(g, d.icon, 46, H * .28, Math.min(54, H * .4), d.b); text(g, d.name, 152, H * .3, 42, '#fff', { max: 184 }); text(g, d.sub, W / 2, H * .78, 27, d.a, { max: 220, w: 700 }); }
    else { icon(g, d.icon, W / 2, H * .2, Math.min(96, H * .26), d.b); text(g, d.name, W / 2, H * .54, 54, d.a, { max: 236 }); text(g, d.sub, W / 2, H * .7, 31, '#4a5a66', { max: 220, w: 600 }); g.fillStyle = d.a; g.fillRect(0, H * .9, W, H * .1); }
  });
  return tex(512, 1024, (g, W, H) => { // lathe strips: v .25–.375 is the label, above .62 the cap
    g.fillStyle = d.a; g.fillRect(0, 0, W, H); g.fillStyle = d.cap; g.fillRect(0, 0, W, H * .375); g.fillStyle = d.b; g.fillRect(0, H * .632, W, H * .108);
    for (const c of [W * .25, W * .75]) { text(g, d.name, c, H * .672, 50, d.a === '#ffd04a' ? '#b06a00' : d.a === '#cbe6fb' ? PAL.deep : d.a === '#a9e0dc' ? '#127b75' : d.a, { max: 142 }); text(g, d.sub, c, H * .712, 27, '#4a5a66', { max: 132, w: 600 }); }
  });
}
function goodGeo(d) {
  if (d.kind === 'box') return new RoundedBoxGeometry(d.w, d.h, d.d, 2, .004).translate(0, d.h / 2, 0);
  const r = d.w / 2, h = d.h; return new THREE.LatheGeometry([[0, 0], [r * .95, 0], [r, .006], [r, h * .7], [r * .55, h * .79], [r * .55, h * .81], [r * .62, h * .81], [r * .6, h], [0, h]].map(p => new THREE.Vector2(...p)), 28).rotateY(-Math.PI / 2);
}
const gm = i => (GOODS[i].mat ||= new THREE.MeshStandardMaterial({ map: label(GOODS[i]), roughness: GOODS[i].kind === 'box' ? .55 : .28 }));
const gg = i => (GOODS[i].geo ||= goodGeo(GOODS[i]));
export function good(i) { const e = new THREE.Mesh(gg(i), gm(i)); e.castShadow = e.receiveShadow = true; return e; }

// hundreds of shelf products as one instanced draw per design
export class Stock {
  constructor() { this.m = GOODS.map(() => []); this.o = new THREE.Object3D(); }
  add(i, x, y, z, ry, parent) { const o = this.o; o.position.set(x, y, z); o.rotation.set(0, ry, 0); o.updateMatrix(); this.m[i].push(parent.matrixWorld.clone().multiply(o.matrix)); }
  finish(p, local) { const inv = local && local.matrixWorld.clone().invert(); this.m.forEach((l, i) => { if (!l.length) return; const d = GOODS[i], e = new THREE.InstancedMesh(d.kind === 'box' ? (d.flat ||= new THREE.BoxGeometry(d.w, d.h, d.d).translate(0, d.h / 2, 0)) : gg(i), gm(i), l.length); l.forEach((m, k) => e.setMatrixAt(k, inv ? m.premultiply(inv) : m)); e.receiveShadow = true; e.computeBoundingSphere(); p.add(e); }); }
}
