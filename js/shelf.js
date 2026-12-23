// The product stand beside the statue. It can be lifted away, brought back,
// moved to the other side, and restocks itself to suit each place.
import * as THREE from 'three';
import { PAL, rng, mat, put, box, rbox, cyl, sph, tor, plane, tex, rr, text, emblem, contact, good, GOODS } from './kit.js';
import { makeMini } from './character.js';

const PI = Math.PI, W = .74, D = .36, ROWS = [.2, .53, .86, 1.17];
const grp = (...f) => { const g = new THREE.Group(); f.forEach(k => k(g)); return g; };

/* ---------- little props for the other places ---------- */
const toy = {
  cube: (c, l) => grp(g => { const t = tex(128, 128, k => { k.fillStyle = '#fff8ea'; k.fillRect(0, 0, 128, 128); k.strokeStyle = c; k.lineWidth = 14; k.strokeRect(7, 7, 114, 114); text(k, l, 64, 69, 80, c); }); rbox(g, .12, .12, .12, .012, new THREE.MeshStandardMaterial({ map: t, roughness: .5 }), 0, .06, 0); }),
  ball: c => grp(g => { sph(g, .085, mat(c, { roughness: .3 }), 0, .085, 0); tor(g, .0855, .006, mat('#fff', { roughness: .4 }), 0, .085, 0, { r: [.5, .4, 0] }); }),
  duck: () => grp(g => { const y = mat('#ffd22e', { roughness: .28 }); sph(g, .08, y, 0, .066, 0, { s: [1, .82, 1.2] }); sph(g, .055, y, 0, .165, .045); sph(g, .03, mat('#ff8a2e', { roughness: .4 }), 0, .155, .1, { s: [1.1, .5, 1.1] }); sph(g, .035, y, 0, .1, -.095, { s: [.8, 1, 1] }); for (const s of [-1, 1]) sph(g, .009, mat(PAL.ink, { roughness: .2 }), s * .028, .182, .09); }),
  car: c => grp(g => { rbox(g, .2, .055, .1, .025, mat(c, { roughness: .25 }), 0, .055, 0); rbox(g, .11, .055, .085, .024, mat('#dff3ff', { roughness: .1 }), -.01, .1, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(g, .026, .026, .02, mat(PAL.ink, { roughness: .6 }), a * .062, .027, b * .048, { r: [PI / 2, 0, 0] }); }),
  rings: () => grp(g => { [PAL.coral, PAL.sun, PAL.leaf, PAL.blue].forEach((c, i) => tor(g, .062 - i * .01, .02, mat(c, { roughness: .3 }), 0, .022 + i * .036, 0, { r: [PI / 2, 0, 0] })); sph(g, .024, mat(PAL.rose, { roughness: .3 }), 0, .175, 0); }),
  robot: () => grp(g => { const a = mat(PAL.sky, { roughness: .3 }), b = mat(PAL.deep, { roughness: .35 }); rbox(g, .1, .1, .075, .016, a, 0, .095, 0); rbox(g, .085, .068, .068, .016, b, 0, .19, 0); for (const s of [-1, 1]) { sph(g, .012, mat('#fff', { roughness: .2 }), s * .02, .195, .034); rbox(g, .03, .045, .045, .01, b, s * .028, .024, 0); rbox(g, .024, .075, .03, .01, b, s * .066, .1, 0); } cyl(g, .004, .004, .03, b, 0, .238, 0); sph(g, .011, mat(PAL.coral, { roughness: .3 }), 0, .256, 0); }),
  bear: () => grp(g => { const b = mat('#c98f54', { roughness: 1 }), l = mat('#f0d2a8', { roughness: 1 }), k = mat(PAL.ink, { roughness: .3 }); sph(g, .07, b, 0, .075, 0, { s: [1, 1.08, .9] }); sph(g, .045, l, 0, .075, .034, { s: [1, 1.05, .8] }); sph(g, .056, b, 0, .18, .008); sph(g, .026, l, 0, .168, .052); sph(g, .009, k, 0, .176, .078); for (const s of [-1, 1]) { sph(g, .022, b, s * .042, .224, 0); sph(g, .007, k, s * .022, .194, .058); sph(g, .028, b, s * .068, .1, .026, { s: [1, 1.3, 1] }); sph(g, .032, b, s * .044, .026, .056); sph(g, .018, l, s * .044, .028, .08); } }),
  books: () => grp(g => { [PAL.coral, PAL.blue, PAL.sun, PAL.leaf].forEach((c, i) => { rbox(g, .17 - i * .012, .027, .125, .005, mat(c, { roughness: .6 }), (i % 2) * .008, .014 + i * .028, 0, { r: [0, (i % 3 - 1) * .1, 0] }); }); }),
  pot: (c, kind) => grp(g => { cyl(g, .062, .045, .095, mat(c, { roughness: .6 }), 0, .048, 0); cyl(g, .068, .066, .02, mat(c, { roughness: .6 }), 0, .092, 0); cyl(g, .056, .056, .006, mat('#5b3d28', { roughness: 1 }), 0, .1, 0);
    const gr = mat('#5aa83a', { roughness: .7 }), g2 = mat('#7cc652', { roughness: .7 });
    if (kind === 'cactus') { sph(g, .046, gr, 0, .158, 0, { s: [1, 1.45, 1] }); sph(g, .022, g2, .05, .165, 0, { s: [1, 1.35, 1] }); sph(g, .018, g2, -.046, .185, 0, { s: [1, 1.3, 1] }); sph(g, .014, mat(PAL.rose), 0, .228, 0); }
    else if (kind === 'bush') for (let i = 0; i < 9; i++) sph(g, .034, i % 2 ? gr : g2, Math.cos(i * 2.4) * .036 * (i ? 1 : 0), .13 + (i % 4) * .02, Math.sin(i * 2.4) * .036 * (i ? 1 : 0));
    else for (let i = 0; i < 3; i++) { const x = (i - 1) * .034, h = .1 + (i % 2) * .035, m = mat([PAL.rose, PAL.sun, '#ffffff'][(i + kind) % 3], { roughness: .7 }); cyl(g, .004, .004, h, gr, x, .1 + h / 2, 0); for (let k = 0; k < 6; k++) { const a = k * PI / 3; sph(g, .014, m, x + Math.cos(a) * .018, .1 + h + Math.sin(a) * .018, .004, { s: [1, 1, .5] }); } sph(g, .012, mat('#ffb52e'), x, .1 + h, .01); sph(g, .018, g2, x + .014, .12, .012, { s: [.4, 1.2, .8] }); } }),
  can: () => grp(g => { const m = mat(PAL.blue, { roughness: .3, metalness: .2 }); cyl(g, .056, .066, .12, m, 0, .06, 0); tor(g, .046, .007, m, -.066, .072, 0); cyl(g, .008, .014, .13, m, .094, .098, 0, { r: [0, 0, -.85] }); cyl(g, .024, .01, .02, m, .145, .142, 0, { r: [0, 0, -.85] }); tor(g, .046, .007, m, 0, .12, 0, { arc: PI }); }),
  honey: () => grp(g => { cyl(g, .05, .05, .095, mat('#f2a31c', { roughness: .15 }), 0, .048, 0); cyl(g, .052, .052, .026, mat('#fff8ea', { roughness: .7 }), 0, .108, 0); const t = tex(256, 100, (c, w, h) => { c.fillStyle = '#fff8ea'; c.fillRect(0, 0, w, h); for (const x of [64, 192]) text(c, 'عسل', x, 54, 62, '#b06a00'); }); put(g, new THREE.CylinderGeometry(.0506, .0506, .05, 28, 1, true), new THREE.MeshStandardMaterial({ map: t }), 0, .046, 0, { r: [0, -PI / 2, 0] }); }),
  vase: c => grp(g => { put(g, new THREE.LatheGeometry([[0, 0], [.035, 0], [.062, .05], [.058, .1], [.026, .145], [.024, .165], [.034, .185], [.028, .185], [.018, .16]].map(p => new THREE.Vector2(...p)), 32), mat(c, { roughness: .2, side: THREE.DoubleSide }), 0, 0, 0); }),
};
const HEAD = { pharmacy: 'ركن الأطفال', kids: 'لعب وحكايات', garden: 'زرع وعسل', gallery: 'نسخ صغيرة', studio: 'اختار هديتك' };

function stock(kind, mini) {
  const P = i => good(i), T = toy, out = [];
  const rowOf = (r, list) => { const g = (W - .13) / list.length; list.forEach((o, i) => out.push([o, -W / 2 + .065 + g * (i + .5), ROWS[r] + .014, .02])); };
  if (kind === 'pharmacy') {
    rowOf(0, [9, 9, 10, 10].map(P)); rowOf(1, [4, 4, 0, 0, 2].map(P)); rowOf(2, [12, 12, 16, 16, 15].map(P)); rowOf(3, [P(13), P(13), mini(0, .235), P(14), P(14)]);
  } else if (kind === 'kids') {
    rowOf(0, [T.books(), T.ball(PAL.coral), T.car(PAL.blue)]); rowOf(1, [T.cube(PAL.coral, 'أ'), T.cube(PAL.deep, 'ب'), T.cube('#5a9e2a', 'ت'), T.rings()]); rowOf(2, [T.robot(), T.duck(), T.car(PAL.rose)]); rowOf(3, [T.bear(), mini(0, .25), T.ball(PAL.sun)]);
  } else if (kind === 'garden') {
    rowOf(0, [T.can(), T.pot('#d9774a', 'bush'), T.pot('#d9774a', 'bush')]); rowOf(1, [0, 1, 2, 3].map(() => T.honey())); rowOf(2, [T.pot(PAL.blue, 'cactus'), T.pot(PAL.rose, 'cactus'), T.pot(PAL.sun, 'cactus')]); rowOf(3, [T.pot('#d9774a', 0), T.pot('#fff8ea', 1), T.pot('#d9774a', 2), T.pot('#fff8ea', 0)]);
  } else if (kind === 'gallery') {
    rowOf(0, [T.vase(PAL.blue), T.books(), T.vase(PAL.coral)]); rowOf(1, [mini(2, .27), T.vase('#fffdf9'), mini(3, .27)]); rowOf(2, [mini(1, .26), mini(4, .26)]); rowOf(3, [mini(3, .25), mini(0, .25), mini(4, .25)]);
  } else {
    rowOf(0, [T.ball(PAL.blue), T.ball(PAL.rose), T.ball(PAL.sun), T.ball(PAL.leaf)]); rowOf(1, [T.duck(), T.bear(), T.duck()]); rowOf(2, [mini(0, .26), mini(3, .26), mini(2, .26)]); rowOf(3, [T.vase(PAL.rose), P(16), P(16), T.vase(PAL.blue)]);
  }
  return out;
}

const back = x => { const c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export class Shelf {
  constructor(miniData) {
    this.data = miniData; this.root = new THREE.Group(); const g = this.unit = new THREE.Group(); this.root.add(g);
    const blue = mat(PAL.blue, { roughness: .32 }), deep = mat(PAL.deep, { roughness: .4 }), pink = mat(PAL.pink, { roughness: .6 }), wh = mat('#ffffff', { roughness: .35 }), sky = mat(PAL.sky, { roughness: .4 });
    rbox(g, W + .06, .13, D + .06, .03, deep, 0, .065, 0); rbox(g, W, 1.38, .03, .012, pink, 0, .8, -D / 2 + .02);
    // side cheeks with a soft stepped profile
    const s = new THREE.Shape(); s.moveTo(-D / 2, 0); s.lineTo(D / 2 - .02, 0); s.quadraticCurveTo(D / 2, 0, D / 2, .02); s.lineTo(D / 2, .82); s.bezierCurveTo(D / 2, 1.12, .06, 1.12, .05, 1.34); s.quadraticCurveTo(.03, 1.43, -.05, 1.43); s.lineTo(-D / 2, 1.43); s.closePath();
    const sg = new THREE.ExtrudeGeometry(s, { depth: .026, bevelEnabled: true, bevelSize: .006, bevelThickness: .006, bevelSegments: 3, curveSegments: 20 }).rotateY(-PI / 2);
    for (const k of [-1, 1]) put(g, sg, blue, k * W / 2 + .013, .1, 0);
    ROWS.forEach((y, i) => { const d = i === 3 ? D - .1 : D - .03; rbox(g, W - .03, .024, d, .008, wh, 0, y, (d - D) / 2 + .015); rbox(g, W - .04, .045, .012, .005, sky, 0, y + .006, (d - D) / 2 + .015 + d / 2, { cast: false }); });
    // header: a sign between two elephant ears
    this.signT = tex(1024, 420, () => {}); const hd = this.head = new THREE.Group(); hd.position.set(0, 1.66, -.06); g.add(hd);
    for (const k of [-1, 1]) { cyl(hd, .2, .2, .034, blue, k * .37, .03, -.012, { r: [PI / 2, 0, 0], s: [.86, 1, 1.12] }); cyl(hd, .15, .15, .04, pink, k * .375, .03, -.008, { r: [PI / 2, 0, 0], s: [.84, 1, 1.12] }); }
    rbox(hd, .78, .33, .05, .05, deep, 0, 0, .014); rbox(hd, .74, .29, .05, .045, wh, 0, 0, .022); plane(hd, .7, .287, new THREE.MeshStandardMaterial({ map: this.signT, roughness: .5, transparent: true }), 0, 0, .0485);
    const bt = tex(640, 1180, (c, w, h) => { c.clearRect(0, 0, w, h); emblem(c, w / 2, 430, 285); text(c, 'أهلًا بيك', w / 2, 830, 150, PAL.ink); c.fillStyle = PAL.rose; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w / 2 + (i - 2) * 74, 990, 17, 0, 7); c.fill(); } });
    plane(g, .66, 1.217, new THREE.MeshStandardMaterial({ map: bt, roughness: .6, transparent: true }), 0, .82, -D / 2 + .003, { r: [0, PI, 0] });
    this.items = []; this.on = true; this.k = 1; this.side = -1; this.x = -1.36; this.sets = {}; this.shadow = contact(this.root, 1.35, .95, 0, .012, 0, .55);
    this.root.position.set(this.x, 0, -.02); this.root.rotation.y = .2;
  }
  setKind(kind) {
    this.items.forEach(i => this.unit.remove(i.o));
    this.items = this.sets[kind] ||= stock(kind, (s, h) => makeMini(this.data, s, h)).map(([m, x, y, z], i) => { const o = new THREE.Group(); o.add(m); o.position.set(x, y, z); o.userData.item = true; return { o, m, y, t: 9, i, d: .28 + i * .035 }; });
    this.items.forEach(i => { this.unit.add(i.o); i.t = 9; });
    const c = this.signT.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); emblem(g, 846, 190, 162); text(g, HEAD[kind], 350, 218, 150, PAL.ink, { max: 590 }); this.signT.needsUpdate = true;
  }
  toggle() { this.on = !this.on; return this.on; }
  flip() { this.side *= -1; this.hop = 0; }
  poke(o) { while (o && !o.userData.item) o = o.parent; const i = this.items.find(q => q.o === o); if (i) i.t = 0; return !!i; }
  update(dt, y) {
    this.k = this.on ? Math.min(1, this.k + dt / 1.05) : Math.max(0, this.k - dt / .95);
    const k = this.k, r = this.root, u = this.unit, inn = this.on;
    // leaving: products shrink one by one, then the stand lifts and turns away; arriving is a drop with a bounce
    const body = THREE.MathUtils.clamp(k / .62, 0, 1), e = inn ? back(body) : 1 - (1 - body) ** 2 * (1 + (1 - body));
    r.visible = k > .001; u.scale.setScalar(Math.max(.001, THREE.MathUtils.clamp(e, 0, 1.08)));
    u.position.y = (1 - Math.min(1, e)) * 1.1; u.rotation.y = (1 - body) * (inn ? -1.6 : 2.4);
    const tx = this.side < 0 ? -1.36 : 1.42; if (this.hop !== undefined) { this.hop += dt / .8; const q = Math.min(1, this.hop), s = q * q * (3 - 2 * q); r.position.x = -tx + 2 * tx * s; r.position.x = THREE.MathUtils.lerp(this.side < 0 ? 1.42 : -1.36, tx, s); r.position.z = -.02 - Math.sin(q * PI) * 1.35; u.position.y += Math.abs(Math.sin(q * PI * 3)) * .13; r.rotation.y = .2 * (this.side < 0 ? 1 : -1) * (2 * s - 1); if (q >= 1) this.hop = undefined; }
    else { r.position.x = tx; r.position.z = -.02; r.rotation.y = this.side < 0 ? .2 : -.2; }
    r.position.y = y; this.shadow.material.opacity = .55 * body;
    this.items.forEach((i, n) => {
      const a = THREE.MathUtils.clamp((k - .55 - n / this.items.length * .3) / .15, 0, 1); i.o.scale.setScalar(Math.max(.001, inn ? back(a) : a));
      i.t += dt; const q = i.t / .9; if (q < 1) { i.o.position.y = i.y + Math.abs(Math.sin(q * PI * 2)) * (1 - q) * .12; i.o.position.z = .02 + Math.sin(q * PI) * .16; i.m.rotation.y = q * q * (3 - 2 * q) * PI * 2; } else { i.o.position.y = i.y; i.o.position.z = .02; i.m.rotation.y = 0; }
    });
  }
}
