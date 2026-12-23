// The five places. Each builder returns { group, light:{day,night}, block, y, tick }.
import * as THREE from 'three';
import { PAL, FONT, rng, mat, glowMat, put, box, rbox, cyl, sph, tor, plane, tex, rr, text, plus, emblem, contact, halo, Stock, GOODS } from './kit.js';

const PI = Math.PI, V = (...a) => new THREE.Vector3(...a);
const basic = (o, day = 1, night = 1) => { const m = new THREE.MeshBasicMaterial(o); m.userData.dim = [day, night]; return m; };

/* a room whose walls only show from inside, so nothing blocks an orbiting camera */
function room(g, w, d, h, floor, wall, ceil, z0 = 0) {
  plane(g, w, d, floor, 0, 0, z0, { r: [-PI / 2, 0, 0] });
  plane(g, w, d, ceil, 0, h, z0, { r: [PI / 2, 0, 0] });
  const W = Array.isArray(wall) ? wall : [wall, wall, wall, wall];
  plane(g, w, h, W[0], 0, h / 2, z0 - d / 2); plane(g, w, h, W[1], 0, h / 2, z0 + d / 2, { r: [0, PI, 0] });
  plane(g, d, h, W[2], -w / 2, h / 2, z0, { r: [0, PI / 2, 0] }); plane(g, d, h, W[3], w / 2, h / 2, z0, { r: [0, -PI / 2, 0] });
}
const sub = (g, x = 0, y = 0, z = 0, ry = 0) => { const e = new THREE.Group(); e.position.set(x, y, z); e.rotation.y = ry; g.add(e); e.updateWorldMatrix(true, false); return e; };
const planks = (a, b, rep) => tex(1024, 1024, (g, W, H) => {
  const r = rng(5); g.fillStyle = a; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 8; i++) { let y = -r() * 500; while (y < H) { const l = 380 + r() * 300, x = i * 128; g.fillStyle = `rgba(${b},${.05 + r() * .2})`; g.fillRect(x, y, 128, l); g.strokeStyle = `rgba(${b},.12)`; g.lineWidth = 1.5; for (let k = 0; k < 7; k++) { const q = x + 8 + r() * 112; g.beginPath(); g.moveTo(q, y); g.bezierCurveTo(q + r() * 14 - 7, y + l * .3, q + r() * 14 - 7, y + l * .6, q, y + l); g.stroke(); } g.fillStyle = `rgba(${b},.6)`; g.fillRect(x, y, 128, 2); y += l; } g.fillStyle = `rgba(${b},.6)`; g.fillRect(i * 128, 0, 2, H); }
}, rep);

/* ================= pharmacy ================= */
function pharmacy() {
  const g = new THREE.Group(), block = [], r = rng(11), stockB = new Stock();
  const green = '#0c9a63', oak = mat('#d9b384', { roughness: .55 }), white = mat('#e9f0f1', { roughness: .42 }), steel = mat('#c9d2d8', { roughness: .3, metalness: .8 });
  const tiles = tex(1024, 1024, (c, W) => {
    const q = rng(3); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const s = W / 4, l = 196 + q() * 12 | 0; c.fillStyle = `rgb(${l},${l + 9},${l + 12})`; c.fillRect(i * s, j * s, s, s); c.save(); c.beginPath(); c.rect(i * s, j * s, s, s); c.clip();
      for (let k = 0; k < 5; k++) { c.strokeStyle = `rgba(110,140,156,${.07 + q() * .13})`; c.lineWidth = 1 + q() * 5; c.beginPath(); let x = i * s + q() * s, y = j * s; c.moveTo(x, y); for (let e = 0; e < 5; e++) { x += (q() - .5) * 110; y += s / 5; c.lineTo(x, y); } c.stroke(); } c.restore();
      c.strokeStyle = '#8ea3ad'; c.lineWidth = 4; c.strokeRect(i * s, j * s, s, s);
    }
  }, [4.4, 4.4]);
  const wall = mat('#cfe3e0', { roughness: .9 });
  room(g, 11, 11, 3.35, mat('#ffffff', { map: tiles, roughness: .16, metalness: .04 }), wall, mat('#ffffff', { roughness: 1 }));

  // ceiling light panels
  const lamp = glowMat('#ffffff', 1.5, .5);
  for (const x of [-3, 0, 3]) for (const z of [-3, .2, 3.4]) { box(g, 1.5, .04, .62, lamp, x, 3.335, z, { cast: false }); box(g, 1.62, .06, .74, white, x, 3.35, z, { cast: false }); }

  // a shelving bay packed with stock
  const led = glowMat('#fff4dc', 2.2, 2.6), backM = mat('#f7fbfa', { roughness: .8 }), rail = mat(green, { roughness: .4 });
  const bk = sub(g), lf = sub(g), rt = sub(g), ft = sub(g), stockL = new Stock(), stockR = new Stock();
  const bay = (x, z, ry, title, mix, G = bk, stock = stockB, w = 1.86) => {
    const b = sub(G, x, 0, z, ry), h = 2.02, d = .4, rows = 5, y0 = .47, rh = (h - y0 - .05) / rows;
    box(b, w, h, .03, backM, 0, h / 2, -d / 2 + .015, { cast: false });
    for (const s of [-1, 1]) box(b, .05, h + .36, d, oak, s * w / 2, (h + .36) / 2, 0);
    box(b, w, y0 - .1, d + .05, white, 0, y0 / 2 + .04, .03); box(b, w, .1, d, mat('#33434d'), 0, .05, 0);
    for (const s of [-1, 1]) { box(b, w / 2 - .05, y0 - .15, .012, mat('#f1f6f6', { roughness: .35 }), s * w / 4, y0 / 2 + .045, d / 2 + .062, { cast: false }); box(b, .02, .14, .02, steel, s * .06, y0 * .62, d / 2 + .078, { cast: false }); }
    for (let i = 0; i <= rows; i++) { const y = y0 + i * rh; box(b, w - .05, .028, d, white, 0, y, 0, { cast: false }); if (i < rows) box(b, w - .06, .036, .008, rail, 0, y + .002, d / 2 + .004, { cast: false }); if (i) box(b, w - .14, .008, .02, led, 0, y - .02, d / 2 - .04, { cast: false }); }
    for (let i = 0; i < rows; i++) {
      let px = -w / 2 + .08; while (px < w / 2 - .12) {
        const k = mix[r() * mix.length | 0], q = GOODS[k], n = 2 + (r() * 3 | 0);
        for (let a = 0; a < n && px + q.w < w / 2 - .05; a++) {
          const y = y0 + i * rh + .014; stock.add(k, px + q.w / 2, y, d / 2 - .06 - q.d / 2, (r() - .5) * .07, b);
          if (q.h < .13) stock.add(k, px + q.w / 2, y + q.h, d / 2 - .062 - q.d / 2, (r() - .5) * .09, b);
          px += q.w + .008;
        } px += .03 + r() * .02;
      }
    }
    const sign = tex(1024, 180, (c, W, H) => { c.fillStyle = green; c.fillRect(0, 0, W, H); text(c, title, W / 2, H * .54, 108, '#fff'); });
    const sm = new THREE.MeshStandardMaterial({ map: sign, emissiveMap: sign, emissive: '#ffffff', emissiveIntensity: .45, roughness: .4 }); sm.userData.glow = [.35, .9];
    box(b, w - .05, .33, .3, white, 0, h + .2, -.02); plane(b, w - .1, .3, sm, 0, h + .2, .135);
    box(b, w + .05, .05, d + .04, oak, 0, h + .38, 0);
    return b;
  };
  const all = GOODS.map((_, i) => i);
  [['فيتامينات', [0, 2, 3, 8, 16]], ['برد وكحة', [4, 6, 11, 12, 7]], ['ركن الأطفال', [13, 9, 16, 7, 4, 14]], ['إسعافات', [1, 10, 15, 6]], ['عناية', [13, 14, 15, 9, 5]]].forEach(([t, m], i) => bay((i - 2) * 1.94, -5.24, 0, t, m));
  for (const [i, t] of [[0, 'أعشاب'], [1, 'مكمّلات'], [2, 'أم وطفل']]) bay(-5.27, -2.6 + i * 1.94, PI / 2, t, all, lf, stockL);

  // illuminated name over the back wall
  const nm = tex(2048, 300, (c, W, H) => { c.fillStyle = '#fbfffd'; c.fillRect(0, 0, W, H); text(c, 'صيدلية', W / 2, H * .55, 220, green); plus(c, W / 2 + 470, H / 2, 190, green); plus(c, W / 2 - 470, H / 2, 190, green); });
  const nmM = new THREE.MeshStandardMaterial({ map: nm, emissiveMap: nm, emissive: '#fff', roughness: .5 }); nmM.userData.glow = [.35, 1];
  rbox(bk, 4.0, .6, .14, .04, white, 0, 2.74, -5.12, { cast: false }); plane(bk, 3.92, .55, nmM, 0, 2.74, -5.045);

  // dispensing counter
  const ct = sub(g, 2.95, 0, -3.72), stockC = new Stock();
  rbox(ct, 3.1, 1.0, .72, .05, white, 0, .5, 0); rbox(ct, 3.24, .06, .84, .025, oak, 0, 1.03, 0); box(ct, 3.04, .1, .66, mat('#33434d'), 0, .05, .04);
  for (let i = 0; i < 17; i++) rbox(ct, .07, .78, .035, .015, oak, -1.38 + i * .1725, .52, .365, { cast: false });
  const cx = tex(256, 256, c => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); plus(c, 128, 128, 190, green); }); rbox(ct, .5, .5, .05, .1, new THREE.MeshStandardMaterial({ map: cx, roughness: .4 }), 0, .55, .4);
  rbox(ct, .5, .32, .03, .015, mat('#1b262d', { roughness: .35 }), .95, 1.36, -.05, { r: [0, .5, 0] }); cyl(ct, .02, .02, .16, steel, .97, 1.13, -.08); cyl(ct, .11, .12, .015, steel, .97, 1.066, -.08);
  const scr = tex(256, 160, (c, W, H) => { c.fillStyle = '#0d3b4a'; c.fillRect(0, 0, W, H); c.fillStyle = '#1fa77a'; rr(c, 12, 12, W - 24, 30, 6, '#1fa77a'); for (let i = 0; i < 4; i++) { rr(c, 12, 54 + i * 24, 150 - i * 18, 14, 5, '#5fb7c8'); rr(c, 190, 54 + i * 24, 54, 14, 5, '#cdeef2'); } });
  plane(ct, .47, .29, basic({ map: scr }), .942, 1.36, -.033, { r: [0, .5, 0] });
  rbox(ct, .13, .035, .2, .015, mat('#25343d'), .42, 1.08, .14, { r: [.25, -.2, 0] }); cyl(ct, .13, .09, .16, mat('#f3f0ea', { roughness: .25 }), -.75, 1.14, .02); cyl(ct, .115, .09, .1, mat('#e4ded3'), -.75, 1.18, .02, { cast: false }); cyl(ct, .02, .032, .28, mat('#f3f0ea', { roughness: .25 }), -.69, 1.28, .02, { r: [0, 0, -.5] });
  for (let i = 0; i < 5; i++) stockC.add([12, 14, 15, 16, 13][i], -1.4 + i * .115, 1.06, .1, 0, ct);
  stockC.finish(ct, ct); block.push(ct);

  // right wall: glass fridge, health poster, waiting seats
  const fr = sub(rt, 5.05, 0, -1.9, -PI / 2);
  rbox(fr, 1.3, 2.25, .66, .05, mat('#22323b', { roughness: .35 }), 0, 1.13, 0); box(fr, 1.14, 1.72, .02, glowMat('#dff6ff', 1.05, 1.2), 0, 1.2, .3, { cast: false });
  for (let i = 0; i < 4; i++) { box(fr, 1.12, .02, .05, steel, 0, .42 + i * .42, .335, { cast: false }); let px = -.5; while (px < .46) { const k = [12, 14, 15, 6, 13, 7][r() * 6 | 0]; stockR.add(k, px + GOODS[k].w / 2, .43 + i * .42, .34, 0, fr); px += GOODS[k].w + .012; } }
  box(fr, 1.2, 1.8, .012, new THREE.MeshPhysicalMaterial({ color: '#d8f3ff', transparent: true, opacity: .13, roughness: .04 }), 0, 1.2, .41, { cast: false }); cyl(fr, .014, .014, .6, steel, .5, 1.2, .44);
  const poster = tex(768, 1024, (c, W, H) => { c.fillStyle = PAL.sky; c.fillRect(0, 0, W, H); c.fillStyle = PAL.sun; c.beginPath(); c.arc(W / 2, 470, 285, 0, 7); c.fill(); emblem(c, W / 2, 440, 400); text(c, 'اغسل إيدك', W / 2, 850, 116, PAL.ink); text(c, 'قبل الأكل وبعد اللعب', W / 2, 945, 54, PAL.deep, { w: 700 }); });
  rbox(rt, 1.18, 1.54, .04, .02, oak, 5.46, 1.95, .35, { r: [0, -PI / 2, 0] }); plane(rt, 1.08, 1.44, new THREE.MeshStandardMaterial({ map: poster, roughness: .6 }), 5.435, 1.95, .35, { r: [0, -PI / 2, 0] });
  for (let i = 0; i < 3; i++) { const s = sub(rt, 4.85, 0, -.35 + i * .72, -PI / 2), c = mat([PAL.blue, PAL.rose, PAL.blue][i], { roughness: .4 }); rbox(s, .56, .09, .52, .04, c, 0, .46, 0); rbox(s, .56, .52, .08, .04, c, 0, .76, -.27, { r: [-.14, 0, 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(s, .016, .016, .44, steel, a * .22, .22, b * .2); }
  const plant = sub(rt, 4.75, 0, 2.6); cyl(plant, .24, .18, .46, mat('#fbfdfd', { roughness: .3 }), 0, .23, 0); foliage(plant, 0, .5, 0, 1);

  // shop front: glass, door, street beyond
  const street = tex(2048, 700, (c, W, H) => {
    const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#8fd0f2'); s.addColorStop(.7, '#e7f6fb'); c.fillStyle = s; c.fillRect(0, 0, W, H); const q = rng(8);
    c.filter = 'blur(5px)'; for (let i = 0; i < 15; i++) { const x = i * 145 - 30, h = 240 + q() * 260, k = ['#f1d9bd', '#e6c3a5', '#f6e6d2', '#d9b79b', '#cfdde4'][q() * 5 | 0]; c.fillStyle = k; c.fillRect(x, H - 110 - h, 138, h); c.fillStyle = 'rgba(70,105,125,.45)'; for (let a = 0; a < 3; a++) for (let b = 0; b < h / 66 - 1; b++) c.fillRect(x + 16 + a * 40, H - 90 - h + b * 62, 24, 34); }
    c.fillStyle = '#aeb9bf'; c.fillRect(0, H - 112, W, 112); c.fillStyle = '#8b979e'; c.fillRect(0, H - 60, W, 60); for (let i = 0; i < 9; i++) { const x = 90 + i * 235; c.fillStyle = '#7a5a40'; c.fillRect(x - 6, H - 240, 12, 140); c.fillStyle = i % 2 ? '#5fae4a' : '#79c25a'; c.beginPath(); c.arc(x, H - 270, 62, 0, 7); c.arc(x + 40, H - 235, 44, 0, 7); c.arc(x - 40, H - 235, 44, 0, 7); c.fill(); }
  });
  plane(ft, 10.9, 3.1, basic({ map: street }, 1, .16), 0, 1.62, 5.46, { r: [0, PI, 0] });
  const fm = mat('#22323b', { roughness: .4 }); for (const x of [-5.4, -3.2, -1.05, 1.05, 3.2, 5.4]) box(ft, .09, 3.1, .12, fm, x, 1.55, 5.38, { cast: false }); for (const y of [.08, 2.35, 3.1]) box(ft, 10.9, .1, .13, fm, 0, y, 5.38, { cast: false });
  for (const s of [-1, 1]) cyl(ft, .022, .022, .8, steel, s * .13, 1.15, 5.28, { cast: false }); box(ft, .04, 2.3, .1, fm, 0, 1.2, 5.38, { cast: false });
  box(ft, 10.9, .26, .16, mat(green, { roughness: .5 }), 0, 3.24, 5.38, { cast: false });
  // glowing cross
  const cr = glowMat('#13e08a', 1.5, 3.2), cg = sub(ft, -3.9, 2.62, 4.9); for (const s of [[.22, .66], [.66, .22]]) rbox(cg, s[0], s[1], .12, .03, cr, 0, 0, 0, { cast: false }); const cH = halo(cg, '#1fe594', 1.9, 0, 0, -.12, .35);
  const mt = tex(1024, 640, (c, W, H) => { rr(c, 0, 0, W, H, 60, green); rr(c, 24, 24, W - 48, H - 48, 44, '#0a8153'); text(c, 'أهلًا وسهلًا', W / 2, H * .53, 170, '#d8f7e8'); }); mt.anisotropy = 16;
  plane(ft, 2, 1.25, new THREE.MeshStandardMaterial({ map: mt, roughness: .95, transparent: true }), 0, .006, 4.35, { r: [-PI / 2, 0, PI] });
  stockB.finish(bk); stockL.finish(lf); stockR.finish(rt);
  return { group: g, block, walls: [[bk, 0, -1], [ft, 0, 1], [lf, -1, 0], [rt, 1, 0]], reach: 4.85, shelf: 'pharmacy', tick: t => { cH.material.opacity = .3 + .12 * Math.sin(t * 2.2); },
    light: { day: { bg: '#e6f1f2', key: ['#fffaf0', 2.5], hemi: ['#ffffff', '#c9d8dc', .75], env: .62, ex: 1 }, night: { bg: '#0c1c25', key: ['#d8ecff', 1.0], hemi: ['#7fa6c4', '#1b2b35', .34], env: .22, ex: 1 } }, key: [-2.4, 4.4, 3.8], box: { top: 4.2, wall: 1.5, floor: 1.1, tint: '#eef8f8' } };
}

function foliage(p, x, y, z, s, c = '#4f9a35', c2 = '#6dbb44') {
  const r = rng(x * 91 + z * 37 + 4 | 0), g = new THREE.PlaneGeometry(.16, .62, 4, 8), a = g.attributes.position;
  for (let i = 0; i < a.count; i++) { const v = a.getY(i) / .62 + .5; a.setXYZ(i, a.getX(i) * Math.sin(Math.min(1, v * 1.05) * PI * .93 + .12) * (1.2 - v * .3), v * .62, -v * v * .24 - Math.abs(a.getX(i)) * .5); } g.computeVertexNormals();
  for (let i = 0; i < 15; i++) put(p, g, mat(i % 2 ? c : c2, { side: THREE.DoubleSide, roughness: .5 }), x, y - .06, z, { r: [0, i * 2.4, 0], s: s * (.8 + r() * .5) }).rotateX(.05 + (i / 15) * .75);
}

/* ================= kids' room ================= */
function kids() {
  const g = new THREE.Group(), block = [], walls = [], w = mat('#fffaf2', { roughness: .5 }), r = rng(4);
  const wallT = tex(1024, 512, (c, W, H) => {
    c.fillStyle = '#ffd98c'; c.fillRect(0, 0, W, H); const q = rng(21);
    for (let i = 0; i < 34; i++) { const x = (i % 9) * 116 + (i / 9 | 0) % 2 * 58 + 20, y = 40 + (i / 9 | 0) * 92, s = 13 + q() * 5; c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); for (let k = 0; k < 10; k++) { const a = k * PI / 5 - PI / 2 + q() * .02, l = k % 2 ? s * .5 : s; c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } c.closePath(); c.fill(); }
  }, [2, 1]);
  room(g, 9.6, 9.6, 3.5, mat('#ffffff', { map: planks('#e9c597', '140,88,46', [3.2, 3.2]), roughness: .5 }), mat('#ffffff', { map: wallT, roughness: .95 }), mat('#fffdf8', { roughness: 1 }));
  for (const [x, z, ry] of [[0, -4.78, 0], [0, 4.78, PI], [-4.78, 0, PI / 2], [4.78, 0, -PI / 2]]) { const s = sub(g, x, 0, z, ry); walls.push([s, Math.sign(x), Math.sign(z)]); box(s, 9.6, .92, .03, w, 0, .46, 0, { cast: false }); box(s, 9.6, .06, .07, w, 0, .95, .01, { cast: false }); box(s, 9.6, .13, .06, w, 0, .065, .015, { cast: false }); for (let i = 0; i < 24; i++) box(s, .012, .76, .008, mat('#efe3d2'), -4.6 + i * .4, .53, .018, { cast: false }); }
  // rainbow rug
  const rug = tex(1024, 1024, c => { c.fillStyle = PAL.coral; c.fillRect(0, 0, 1024, 1024); [PAL.coral, '#ffb04a', '#ffe08a', '#a8dba0', PAL.blue, PAL.rose, '#fff6ea'].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.arc(512, 512, 508 - i * 62, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 5; c.setLineDash([9, 11]); c.beginPath(); c.arc(512, 512, 482 - i * 62, 0, 7); c.stroke(); }); });
  put(g, new THREE.CylinderGeometry(2.05, 2.07, .022, 80), [mat('#f0785a', { emissive: '#f0785a', emissiveIntensity: .55 }), new THREE.MeshStandardMaterial({ map: rug, roughness: 1 }), mat('#f0785a')], 0, .011, 0, { cast: false });

  // window with sky and curtains
  const sky = tex(1024, 900, (c, W, H) => { const s = c.createLinearGradient(0, 0, 0, H); s.addColorStop(0, '#5fc4f3'); s.addColorStop(1, '#d9f3fd'); c.fillStyle = s; c.fillRect(0, 0, W, H); c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(780, 200, 92, 0, 7); c.fill(); c.fillStyle = '#fff'; for (const [x, y, k] of [[270, 300, 1], [640, 480, .8], [140, 560, .6]]) { c.beginPath(); c.arc(x, y, 70 * k, 0, 7); c.arc(x + 80 * k, y - 30 * k, 84 * k, 0, 7); c.arc(x + 170 * k, y, 66 * k, 0, 7); c.rect(x, y, 170 * k, 68 * k); c.fill(); } c.fillStyle = '#8fce6a'; c.beginPath(); c.ellipse(250, H + 90, 560, 260, 0, 0, 7); c.fill(); c.fillStyle = '#74bb52'; c.beginPath(); c.ellipse(840, H + 130, 560, 280, 0, 0, 7); c.fill(); });
  const win = sub(g, 1.55, 0, -4.76); walls.push([win, 0, -1]); plane(win, 2.3, 1.75, basic({ map: sky }, 1, .22), 0, 2.02, .012); for (const [a, b, x, y] of [[2.5, .12, 0, 2.93], [2.5, .12, 0, 1.11], [.12, 1.9, -1.19, 2.02], [.12, 1.9, 1.19, 2.02], [.06, 1.8, 0, 2.02], [2.3, .06, 0, 2.1]]) box(win, a, b, .1, w, x, y, .03, { cast: false }); box(win, 2.7, .06, .26, w, 0, 1.03, .1);
  cyl(win, .022, .022, 3.4, mat('#c98f54'), 0, 3.1, .16, { r: [0, 0, PI / 2] });
  for (const s of [-1, 1]) { const c = new THREE.PlaneGeometry(.62, 2.15, 50, 1), a = c.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, Math.sin(a.getX(i) * 52) * .045); c.computeVertexNormals(); put(win, c, mat(PAL.rose, { side: THREE.DoubleSide, roughness: .95 }), s * 1.42, 2.02, .15); }

  // bed
  const bed = sub(g, -3.55, 0, -2.5); rbox(bed, 1.5, .3, 2.7, .06, w, 0, .36, 0); rbox(bed, 1.42, .24, 2.6, .1, mat('#ffffff', { roughness: .9 }), 0, .58, 0); rbox(bed, 1.52, .16, 1.75, .07, mat(PAL.blue, { roughness: .95 }), 0, .67, .46); rbox(bed, 1.53, .165, .34, .07, mat(PAL.sky, { roughness: .95 }), 0, .678, -.42); rbox(bed, .92, .2, .46, .1, mat(PAL.pink, { roughness: .95 }), 0, .78, -.98);
  rbox(bed, 1.6, 1.2, .1, .05, w, 0, .75, -1.36); rbox(bed, 1.6, .72, .1, .05, w, 0, .5, 1.38); for (const s of [-1, 1]) { sph(bed, .085, mat(PAL.sun, { roughness: .4 }), s * .72, 1.4, -1.36); sph(bed, .085, mat(PAL.sun, { roughness: .4 }), s * .72, .92, 1.38); }
  block.push(bed);
  // cube shelving with toys
  const cu = sub(g, 4.5, 0, -1.6, -PI / 2); walls.push([cu, 1, 0]); const cols = [PAL.coral, PAL.blue, PAL.sun, PAL.leaf, PAL.rose, '#8f7be0'];
  rbox(cu, 2.6, 1.72, .04, .015, w, 0, .87, -.2); for (let i = 0; i <= 3; i++) rbox(cu, .045, 1.72, .42, .015, w, -1.28 + i * .853, .87, 0); for (let i = 0; i <= 2; i++) rbox(cu, 2.6, .045, .42, .015, w, 0, .03 + i * .84, 0);
  for (let i = 0; i < 6; i++) { const x = -.853 + (i % 3) * .853, y = .055 + (i / 3 | 0) * .84; if (i % 2) { rbox(cu, .66, .46, .36, .05, mat(cols[i], { roughness: .9 }), x, y + .24, .02); rbox(cu, .2, .05, .02, .02, w, x, y + .34, .205, { cast: false }); } else { let px = x - .32; while (px < x + .3) { const bw = .04 + r() * .04, bh = .36 + r() * .2; rbox(cu, bw, bh, .27, .008, mat(cols[r() * 6 | 0], { roughness: .7 }), px + bw / 2, y + bh / 2, .02, { r: [0, 0, 0] }); px += bw + .004; } } }
  sph(cu, .17, mat(PAL.coral, { roughness: .4 }), -.95, 1.92, 0); for (let i = 0; i < 4; i++) tor(cu, .15 - i * .025, .045, mat(cols[i], { roughness: .4 }), .1, 1.8 + i * .08, 0, { r: [PI / 2, 0, 0] }); cyl(cu, .02, .02, .42, w, .1, 1.95, 0);
  const globe = sub(cu, .95, 1.76, 0); sph(globe, .2, mat('#3f9fe0', { roughness: .35 }), 0, .32, 0); for (const [a, b, c, s] of [[.1, .4, .15, .09], [-.1, .3, .16, .08], [.05, .22, .17, .06]]) sph(globe, s, mat(PAL.leaf), a, b, c, { s: [1, 1, .4], cast: false }); cyl(globe, .1, .12, .04, w, 0, .02, 0); cyl(globe, .02, .02, .12, w, 0, .08, 0);

  // teepee
  const tp = sub(g, 3.1, 0, 2.9); const cone = new THREE.ConeGeometry(1.12, 2.15, 6, 1, true, .55, PI * 2 - 1.1); put(tp, cone, mat('#fff3df', { side: THREE.DoubleSide, roughness: .95 }), 0, 1.08, 0, { r: [0, PI * 1.2, 0] });
  for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .45; const p = cyl(tp, .022, .022, 2.75, mat('#c98f54'), Math.cos(a) * .5, 1.25, Math.sin(a) * .5); p.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a) * .47, 1.0, -Math.sin(a) * .47).normalize()); } cyl(tp, 1.0, 1.0, .08, mat(PAL.rose, { roughness: 1 }), 0, .04, 0);
  block.push(tp);
  // letter blocks, ball, toy train
  const blk = (x, z, y, s, l, c, ry) => { const t = tex(256, 256, k => { k.fillStyle = '#fff8ea'; k.fillRect(0, 0, 256, 256); k.strokeStyle = c; k.lineWidth = 26; k.strokeRect(13, 13, 230, 230); text(k, l, 128, 138, 160, c); }); rbox(g, s, s, s, .03, new THREE.MeshStandardMaterial({ map: t, roughness: .55 }), x, y + s / 2, z, { r: [0, ry, 0] }); };
  blk(1.95, -2.95, 0, .36, 'أ', PAL.coral, .4); blk(2.4, -3.1, 0, .36, 'ب', PAL.deep, -.25); blk(2.17, -3.02, .36, .36, 'ت', '#5a9e2a', .1); contact(g, 1.5, 1.0, 2.18, .006, -3.0, .4);
  const ball = tex(512, 256, (c, W, H) => { [PAL.coral, '#fff', PAL.blue, '#fff', PAL.sun, '#fff'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * W / 6, 0, W / 6 + 1, H); }); }); sph(g, .23, new THREE.MeshStandardMaterial({ map: ball, roughness: .35 }), -.75, .23, -3.1, { r: [.4, .3, .5] }); contact(g, .7, .7, -.75, .006, -3.1, .5);
  const tr = new THREE.Group(); g.add(tr); [PAL.coral, PAL.sun, PAL.blue].forEach((c, i) => { const k = sub(tr); k.userData.o = i * .19; rbox(k, .34, .1, .2, .03, mat(c, { roughness: .4 }), 0, .12, 0); if (!i) { rbox(k, .14, .16, .18, .03, mat(PAL.blue, { roughness: .4 }), -.08, .24, 0); cyl(k, .07, .07, .17, mat(PAL.coral, { roughness: .4 }), .07, .19, 0, { r: [0, 0, PI / 2] }); cyl(k, .035, .022, .1, mat(PAL.ink), .11, .29, 0); } else sph(k, .08, mat(i > 1 ? PAL.leaf : PAL.rose, { roughness: .4 }), 0, .2, 0); for (const a of [-1, 1]) for (const b of [-1, 1]) cyl(k, .05, .05, .03, mat(PAL.ink), a * .1, .055, b * .11, { r: [PI / 2, 0, 0] }); });
  tor(g, 2.42, .012, mat('#b98a5a'), 0, .012, 0, { r: [PI / 2, 0, 0], cast: false }); tor(g, 2.54, .012, mat('#b98a5a'), 0, .012, 0, { r: [PI / 2, 0, 0], cast: false });
  // bunting and hanging clouds
  const flag = new THREE.Shape([new THREE.Vector2(-.13, 0), new THREE.Vector2(.13, 0), new THREE.Vector2(0, -.3)]), fg = new THREE.ShapeGeometry(flag);
  for (const [a, b, nx, nz] of [[V(-4.7, 3.2, -4.6), V(4.7, 3.2, -4.6), 0, -1], [V(-4.65, 3.2, -4.6), V(-4.65, 3.2, 4.6), -1, 0], [V(4.65, 3.2, -4.6), V(4.65, 3.2, 4.6), 1, 0]]) { const bg = sub(g); walls.push([bg, nx, nz]); for (let i = 0; i < 25; i++) { const t = (i + .5) / 25, p = a.clone().lerp(b, t); p.y -= Math.sin(((t * 3) % 1) * PI) * .28; put(bg, fg, mat(cols[i % 6], { side: THREE.DoubleSide, roughness: .9 }), p.x, p.y, p.z, { r: [0, a.x === b.x ? PI / 2 : 0, 0], cast: false }); } }
  const mob = [[-1.9, 2.75, -2.3], [2.1, 2.85, -2.5], [-2.6, 2.8, 2.4], [2.4, 2.9, .4]].map(([x, y, z], i) => { const c = sub(g, x, y, z); for (const [a, b, s] of [[0, 0, .2], [.22, -.03, .15], [-.22, -.03, .16], [.09, .1, .15]]) sph(c, s, mat('#ffffff', { roughness: 1 }), a, b, 0, { s: [1, .85, .7], cast: false }); cyl(c, .004, .004, 3.5 - y, w, 0, (3.5 - y) / 2, 0, { cast: false }); return c; });
  const lampS = sph(g, .22, glowMat('#fff0c8', .9, 2.4), 0, 3.12, -2.8, { cast: false }); cyl(g, .006, .006, .2, w, 0, 3.42, -2.8, { cast: false }); const lh = halo(g, '#ffdf9a', 1.6, 0, 3.12, -2.8, .2);
  return { group: g, block, walls, reach: 4.5, shelf: 'kids', y: .022, tick: (t, n) => { tr.children.forEach(k => { const a = -t * .28 + k.userData.o; k.position.set(Math.cos(a) * 2.48, .015, Math.sin(a) * 2.48); k.rotation.y = -a - PI / 2 + PI; }); mob.forEach((c, i) => { c.rotation.y = Math.sin(t * .4 + i) * .5; }); lh.material.opacity = .15 + n * .45; },
    light: { day: { bg: '#ffe9bf', key: ['#fff7ea', 2.7], hemi: ['#fff6e2', '#e0b98a', .8], env: .55, ex: 1 }, night: { bg: '#1a1b33', key: ['#ffd9a0', 1.15], hemi: ['#7d84c9', '#5a3f35', .45], env: .22, ex: 1 } }, key: [-2.6, 4.4, 3.4], box: { top: 3.6, wall: 1.4, floor: 1, tint: '#fff5e4' } };
}

/* ================= garden ================= */
function garden() {
  const g = new THREE.Group(), block = [], r = rng(9);
  const sky = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { n: { value: 0 } }, vertexShader: 'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 p; uniform float n; float h(vec3 q){ return fract(sin(dot(q,vec3(12.99,78.23,37.7)))*43758.5); }
    void main(){ vec3 d=normalize(p); float y=max(d.y,0.); vec3 a=mix(vec3(.80,.93,.98),vec3(.17,.60,.90),pow(y,.55)); vec3 b=mix(vec3(.16,.20,.42),vec3(.015,.03,.11),pow(y,.5));
    vec3 s=normalize(vec3(-.45,.52,-.72)); float k=dot(d,s); a+=vec3(1.,.9,.55)*(smoothstep(.9965,.9975,k)+.28*pow(max(k,0.),40.)); vec3 m=normalize(vec3(.4,.5,-.77)); float q=dot(d,m); b+=vec3(1.,.97,.85)*(smoothstep(.9975,.998,q)*(1.-smoothstep(.9972,.998,dot(d,normalize(m+vec3(.035,.02,0.)))))+.12*pow(max(q,0.),60.));
    vec3 c=floor(d*90.); b+=step(.9965,h(c))*smoothstep(.45,.0,length(fract(d*90.)-.5))*y*1.6; gl_FragColor=vec4(mix(a,b,n),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` });
  put(g, new THREE.SphereGeometry(60, 40, 24), sky, 0, 0, 0, { cast: false, recv: false });
  const gt = tex(1024, 1024, (c, W) => { c.fillStyle = '#7cc04f'; c.fillRect(0, 0, W, W); const q = rng(2); for (let i = 0; i < 15000; i++) { c.strokeStyle = ['rgba(70,140,45,.35)', 'rgba(160,215,95,.35)', 'rgba(95,170,60,.4)'][i % 3]; c.lineWidth = 1.5; const x = q() * W, y = q() * W; c.beginPath(); c.moveTo(x, y); c.lineTo(x + q() * 6 - 3, y - 6 - q() * 9); c.stroke(); } }, [14, 14]);
  put(g, new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ map: gt, roughness: 1 }), 0, 0, 0, { r: [-PI / 2, 0, 0], cast: false });
  for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2 + .2, d = 23 + r() * 6, s = 6 + r() * 5; sph(g, 1, mat(['#86c95b', '#74b94c', '#9ad66c'][i % 3], { roughness: 1 }), Math.cos(a) * d, -1.5, Math.sin(a) * d, { s: [s * 1.5, s * .62, s], cast: false }); }
  // stone path and round paving
  const stone = mat('#e6ddcb', { roughness: .95 }), stone2 = mat('#d6cab4', { roughness: .95 }); cyl(g, 2.0, 2.04, .05, stone, 0, .02, 0); tor(g, 1.0, .012, stone2, 0, .044, 0, { r: [PI / 2, 0, 0], cast: false }); tor(g, 1.5, .012, stone2, 0, .044, 0, { r: [PI / 2, 0, 0], cast: false }); for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; rbox(g, .44, .08, .27, .03, i % 2 ? stone2 : stone, Math.cos(a) * 2.14, .025, Math.sin(a) * 2.14, { r: [0, -a + PI / 2, 0] }); }
  for (let i = 0; i < 9; i++) cyl(g, .32 + r() * .08, .36, .05, i % 2 ? stone : stone2, Math.sin(i * .5) * .5 + (r() - .5) * .16, .012, 2.6 + i * .74, { s: [1.15, 1, .82], r: [0, r() * 3, 0] });
  // trees
  const trunkM = mat('#9a6a42', { roughness: 1 }), leafs = ['#5fae3f', '#79c352', '#94d566'].map(c => mat(c, { roughness: .95 })), crowns = [];
  const tree = (x, z, s, fruit) => { const t = sub(g, x, 0, z); const k = new THREE.CatmullRomCurve3([V(0, 0, 0), V(.06, .7, .03), V(-.04, 1.4, 0), V(.05, 2, 0)]); put(t, new THREE.TubeGeometry(k, 16, .15, 12), trunkM); cyl(t, .16, .3, .3, trunkM, 0, .12, 0); const c = sub(t, 0, 2.2, 0); for (let i = 0; i < 11; i++) { const a = i * 2.4, h = i / 10; sph(c, .62, leafs[i % 3], Math.cos(a) * .72 * (1 - h * .55), h * 1.35, Math.sin(a) * .72 * (1 - h * .55), { s: .85 + r() * .4 }); } if (fruit) for (let i = 0; i < 9; i++) { const a = i * 2.1; sph(c, .085, mat(PAL.coral, { roughness: .4 }), Math.cos(a) * 1.22, .1 + (i % 4) * .28, Math.sin(a) * 1.22, { cast: false }); } t.scale.setScalar(s); crowns.push(c); return t; };
  block.push(tree(-4.2, -4.6, 1.15, 1), tree(4.6, -3.9, 1.3), tree(5.9, 2.8, 1.1, 1), tree(-6, 1.6, 1.25), tree(-3.8, 6.2, 1.05), tree(2.6, -7.4, 1.4), tree(-9, -7, 1.6), tree(9.5, -7, 1.5), tree(7.8, 7.6, 1.4, 1), tree(-9.5, 7, 1.5));
  // fence
  const pk = new THREE.Shape(); pk.moveTo(-.07, 0); pk.lineTo(.07, 0); pk.lineTo(.07, .72); pk.lineTo(0, .84); pk.lineTo(-.07, .72); const pg = new THREE.ExtrudeGeometry(pk, { depth: .03, bevelEnabled: false }), fw = mat('#fffdf7', { roughness: .7 }), n = 96, R = 7.4, im = new THREE.InstancedMesh(pg, fw, n), o = new THREE.Object3D(); let q = 0;
  for (let i = 0; i < n; i++) { const a = i / n * PI * 2; if (Math.abs(a - PI / 2) < .16) continue; o.position.set(Math.cos(a) * R, .04, Math.sin(a) * R); o.rotation.y = -a - PI / 2; o.updateMatrix(); im.setMatrixAt(q++, o.matrix); } im.count = q; im.castShadow = im.receiveShadow = true; g.add(im);
  for (const y of [.26, .58]) tor(g, R + .02, .025, fw, 0, y, 0, { r: [PI / 2, 0, PI / 2 + .17], arc: PI * 2 - .34, cast: false });
  // grass tufts and flowers
  const blade = new THREE.BufferGeometry(); { const p = [], c = []; for (let i = 0; i < 7; i++) { const a = i * 2.4, x = Math.cos(a) * .035, z = Math.sin(a) * .035, h = .1 + (i % 3) * .035, dx = Math.cos(a) * .05, dz = Math.sin(a) * .05, s = -Math.sin(a) * .011, t = Math.cos(a) * .011; p.push(x - s, 0, z - t, x + s, 0, z + t, x + dx, h, z + dz); c.push(.24, .5, .12, .24, .5, .12, .56, .88, .3); } blade.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); blade.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); }
  const free = (x, z) => Math.hypot(x, z) > 2.32 && !(Math.abs(x - Math.sin((z - 2.6) / .74 * .5) * .5) < .52 && z > 1.4);
  const tufts = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, emissive: '#3f8f22', emissiveIntensity: .12 }), 5200); q = 0; while (q < 5200) { const a = r() * PI * 2, d = 2 + Math.sqrt(r()) * 7.6, x = Math.cos(a) * d, z = Math.sin(a) * d; if (!free(x, z)) { if (r() < .5) continue; o.position.set(0, -1, 0); } else o.position.set(x, 0, z); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(.7 + r() * .9); o.updateMatrix(); tufts.setMatrixAt(q++, o.matrix); } tufts.receiveShadow = true; tufts.frustumCulled = false; g.add(tufts);
  const petals = []; for (let i = 0; i < 6; i++) petals.push([Math.cos(i * PI / 3) * .034, Math.sin(i * PI / 3) * .034]); const pet = new THREE.SphereGeometry(.026, 8, 6), stem = new THREE.CylinderGeometry(.006, .007, .22, 5).translate(0, .11, 0), N = 260, fc = ['#ffffff', PAL.rose, PAL.sun, PAL.coral, '#a18bf0'];
  const pI = new THREE.InstancedMesh(pet, new THREE.MeshStandardMaterial({ roughness: .8 }), N * 6), cI = new THREE.InstancedMesh(pet, mat('#ffc22e'), N), sI = new THREE.InstancedMesh(stem, mat('#4f9a35'), N), col = new THREE.Color();
  for (let i = 0; i < N; i++) { let x, z; do { const c = i % 17, ca = c * 1.37 + .4, cd = 2.9 + (c * 1.7) % 3.6; x = Math.cos(ca) * cd + (r() - .5) * 1.1; z = Math.sin(ca) * cd + (r() - .5) * 1.1; } while (!free(x, z)); const h = 1 + r() * .6, s = 1.25 + r() * .7; o.rotation.set(0, 0, 0); o.scale.set(1, h, 1); o.position.set(x, 0, z); o.updateMatrix(); sI.setMatrixAt(i, o.matrix); const ta = r() * 6.3, tl = .75; o.rotation.set(Math.cos(ta) * tl, 0, Math.sin(ta) * tl); o.scale.setScalar(s); o.position.set(x, .22 * h, z); o.updateMatrix(); cI.setMatrixAt(i, o.matrix); petals.forEach(([a, b], k) => { o.scale.set(s, s * .4, s); o.position.set(a * s, -.004, b * s).applyEuler(o.rotation).add(V(x, .22 * h, z)); o.updateMatrix(); pI.setMatrixAt(i * 6 + k, o.matrix); pI.setColorAt(i * 6 + k, col.set(fc[(i % 17) % 5])); }); } g.add(pI, cI, sI);
  // bench, clouds, butterflies
  const bn = sub(g, 4.0, 0, 1.3, -1.2), wd = mat('#d08e4f', { roughness: .7 }), ir = mat('#33434d', { roughness: .5 }); for (let i = 0; i < 4; i++) rbox(bn, 1.6, .04, .1, .015, wd, 0, .46, -.17 + i * .12); for (let i = 0; i < 3; i++) rbox(bn, 1.6, .1, .035, .015, wd, 0, .64 + i * .135, -.27 - i * .03); for (const s of [-1, 1]) { rbox(bn, .05, .46, .44, .02, ir, s * .66, .22, 0); rbox(bn, .05, .5, .05, .02, ir, s * .66, .68, -.28, { r: [-.2, 0, 0] }); } block.push(bn);
  const clouds = []; for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, c = sub(g, Math.cos(a) * 26, 6.6 + r() * 3.4, Math.sin(a) * 26); for (let k = 0; k < 6; k++) sph(c, 1, mat('#ffffff', { roughness: 1, emissive: '#b9dcee', emissiveIntensity: .25 }), (k - 2.5) * 1.15, Math.sin(k * 1.9) * .4, r() - .5, { s: 1.1 + Math.sin((k + .7) / 6 * PI) * .9, cast: false, recv: false }); clouds.push(c); }
  const wg = new THREE.Shape(); wg.moveTo(0, 0); wg.bezierCurveTo(.05, .1, .13, .1, .12, .03); wg.bezierCurveTo(.12, 0, .06, -.01, .05, -.01); wg.bezierCurveTo(.1, -.03, .09, -.09, .05, -.08); wg.bezierCurveTo(.02, -.07, .01, -.03, 0, 0); const wG = new THREE.ShapeGeometry(wg, 10);
  const bm = new THREE.Matrix4(), bx = V(), by = V(), bz = V();
  const flies = [PAL.rose, PAL.sun, '#a18bf0', '#ffffff'].map((c, i) => { const b = sub(g), m = mat(c, { side: THREE.DoubleSide, roughness: .7, emissive: c, emissiveIntensity: .35 }), L = put(b, wG, m, 0, 0, 0, { cast: false }), Rr = put(b, wG, m, 0, 0, 0, { cast: false }); cyl(b, .006, .006, .1, ir, 0, 0, 0, { cast: false }); b.userData = { L, Rr, i }; return b; });
  return { group: g, block, shelf: 'garden', y: .045, tick: (t, n) => { sky.uniforms.n.value = n; crowns.forEach((c, i) => { c.rotation.z = Math.sin(t * .8 + i) * .02; c.rotation.x = Math.cos(t * .7 + i) * .015; }); clouds.forEach((c, i) => { const a = i / 9 * PI * 2 + t * .006; c.position.x = Math.cos(a) * 26; c.position.z = Math.sin(a) * 26; c.lookAt(0, c.position.y, 0); });
      for (const b of flies) { const { L, Rr, i } = b.userData, s = t * (.42 + i * .05) + i * 1.9; b.position.set(Math.cos(s) * (1.7 + i * .22), 1.2 + Math.sin(s * 2.3) * .3 + i * .12, Math.sin(s) * (1.55 + i * .2)); bm.makeBasis(bx.set(Math.cos(s), 0, Math.sin(s)).negate(), by.set(-Math.sin(s), .25 * Math.cos(s * 2.3), Math.cos(s)).normalize(), bz.crossVectors(bx, by)); b.quaternion.setFromRotationMatrix(bm); const f = .25 + Math.abs(Math.sin(t * 13 + i)) * 1.1; L.rotation.y = -f; Rr.rotation.y = PI + f; } },
    light: { day: { bg: '#cdeaf7', key: ['#fff0cf', 3.4], hemi: ['#d8f0ff', '#8fbf63', 1.0], env: .5, ex: 1, fog: [14, 62] }, night: { bg: '#1e2850', key: ['#a9c0ff', 1.35], hemi: ['#5568b5', '#25402a', .7], env: .2, ex: 1, fog: [8, 48] } }, key: [-3, 4.6, 3], box: { top: 3.2, wall: 1.7, floor: .7, tint: '#cfeefc', ground: '#8fc860' } };
}

/* ================= gallery ================= */
function gallery(ctx) {
  const g = new THREE.Group(), block = [], walls = [], wallM = mat('#f4efe8', { roughness: .95 }), gold = mat('#d9a441', { metalness: .9, roughness: .3 });
  room(g, 11.5, 11.5, 4.4, mat('#ffffff', { map: planks('#a8713f', '60,28,10', [3.6, 3.6]), roughness: .28 }), [mat('#c9344d', { roughness: .95 }), wallM, wallM, wallM], mat('#2a2f35', { roughness: 1 }));
  for (const [x, z, ry] of [[0, -5.73, 0], [0, 5.73, PI], [-5.73, 0, PI / 2], [5.73, 0, -PI / 2]]) { const s = sub(g, x, 0, z, ry); walls.push([s, Math.sign(x), Math.sign(z)]); box(s, 11.5, .2, .04, mat('#fffaf3'), 0, .1, 0, { cast: false }); }
  // plinth
  const pl = mat('#fffdf9', { roughness: .5 }); rbox(g, 1.62, .3, 1.42, .02, pl, 0, .15, 0); rbox(g, 1.7, .05, 1.5, .02, pl, 0, .025, 0);
  const tag = tex(768, 384, (c, W, H) => { c.fillStyle = '#fffdf9'; c.fillRect(0, 0, W, H); text(c, 'الفيل المُرحِّب', W - 40, 112, 92, PAL.ink, { a: 'right' }); text(c, 'كتلة منحوتة واحدة، ارتفاع ١٦٠ سم', W - 40, 214, 44, '#46525c', { a: 'right', w: 600 }); text(c, 'المسه من فضلك', W - 40, 296, 48, '#c9344d', { a: 'right', w: 700 }); });
  rbox(g, .5, .25, .016, .006, gold, 0, .165, .712, { cast: false }); plane(g, .47, .235, new THREE.MeshStandardMaterial({ map: tag, roughness: .7 }), 0, .165, .7215);
  // framed pop-art prints of the statue itself
  const prints = ctx.portraits();
  const frame = (x, y, z, ry, w, h, m, dark) => { const f = sub(g, x, y, z, ry); walls.push([f, -Math.sign(Math.round(Math.sin(ry))), ry ? 0 : -1]); rbox(f, w + .16, h + .16, .06, .012, dark ? mat('#23282d', { roughness: .4 }) : gold, 0, 0, .03); box(f, w + .06, h + .06, .012, mat('#fffdf9'), 0, 0, .062, { cast: false }); plane(f, w, h, m, 0, 0, .071); box(f, .5, .05, .09, mat('#23282d'), 0, h / 2 + .3, .13, { cast: false }); return f; };
  const pm = prints.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: .6 }));
  for (let i = 0; i < 4; i++) frame((i - 1.5) * 2.05, 2.15, -5.74, 0, 1.55, 1.95, pm[i], 0);
  frame(-5.74, 2.1, -2.5, PI / 2, 1.5, 1.9, pm[4], 1); frame(-5.74, 2.1, 0, PI / 2, 1.5, 1.9, pm[5], 1); frame(-5.74, 2.1, 2.5, PI / 2, 1.5, 1.9, pm[6], 1);
  const abs = (seed, pal) => tex(700, 900, (c, W, H) => { const q = rng(seed); c.fillStyle = pal[0]; c.fillRect(0, 0, W, H); for (let i = 0; i < 9; i++) { c.fillStyle = pal[1 + i % (pal.length - 1)]; c.beginPath(); const x = q() * W, y = q() * H, s = 80 + q() * 190; if (i % 3 === 0) c.arc(x, y, s, 0, 7); else if (i % 3 === 1) c.arc(x, y, s, PI, PI * 2); else c.roundRect(x - s, y - s * .35, s * 2, s * .7, s * .35); c.fill(); } });
  [[-2.4, 1, [PAL.sky, PAL.blue, PAL.rose, '#fff', PAL.sun]], [.4, 5, [PAL.pink, PAL.coral, PAL.deep, '#fff']], [3, 8, ['#fff3d6', PAL.leaf, PAL.blue, PAL.sun, PAL.coral]]].forEach(([z, s, p]) => frame(5.74, 2.1, z, -PI / 2, 1.5, 1.9, new THREE.MeshStandardMaterial({ map: abs(s, p), roughness: .7 }), 1));
  // track lights
  const dk = mat('#15181b', { roughness: .5 }), sp = glowMat('#fff3d9', 3, 4); for (const z of [-3.6, 3.2]) { box(g, 9, .05, .06, dk, 0, 4.32, z, { cast: false }); for (let i = 0; i < 6; i++) { const s = sub(g, -3.75 + i * 1.5, 4.15, z); const c = cyl(s, .06, .08, .2, dk, 0, 0, 0, { r: [z < 0 ? -.7 : .7, 0, 0], cast: false }); put(s, new THREE.CircleGeometry(.068, 24), sp, 0, -.078, z < 0 ? .066 : -.066, { r: [PI / 2 + (z < 0 ? -.7 : .7) * 1, 0, 0], cast: false }); } }
  const cone = basic({ color: '#fff0cf', transparent: true, opacity: .05, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }), beam = put(g, new THREE.ConeGeometry(1.5, 4.2, 48, 1, true), cone, 0, 2.25, 0, { cast: false, recv: false });
  // rope barrier behind, bench
  const rp = sub(g), pts = [[-2.55, -1.5], [-.9, -1.95], [.9, -1.95], [2.55, -1.5]]; for (const [x, z] of pts) { cyl(rp, .02, .02, .92, gold, x, .47, z); sph(rp, .042, gold, x, .95, z); cyl(rp, .14, .15, .03, gold, x, .015, z); }
  for (let i = 0; i < 3; i++) { const a = V(pts[i][0], .87, pts[i][1]), b = V(pts[i + 1][0], .87, pts[i + 1][1]), m = a.clone().lerp(b, .5); m.y = .5; put(rp, new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 24, .02, 10), mat('#a3152f', { roughness: .8 })); }
  block.push(rp); const bc = sub(g, 0, 0, 4.4); rbox(bc, 2.2, .14, .56, .05, mat('#c9344d', { roughness: .8 }), 0, .47, 0); for (const s of [-1, 1]) rbox(bc, .06, .4, .46, .02, dk, s * .9, .2, 0); block.push(bc);
  return { group: g, block, walls, reach: 5.45, shelf: 'gallery', y: .3, sy: 0, tick: (t, n) => { beam.material.opacity = n * .06; },
    light: { day: { bg: '#efe8df', key: ['#fff4e2', 2.9], hemi: ['#fff8ee', '#a9744a', .6], env: .5, ex: 1 }, night: { bg: '#14110f', key: ['#ffe6bd', 2.6], hemi: ['#46506b', '#2b1a10', .18], env: .14, ex: 1 } }, key: [-1.9, 5, 3.2], box: { top: 3.4, wall: 1.1, floor: .6, tint: '#fff0dd' } };
}

/* ================= studio ================= */
const PAPER = [PAL.pink, PAL.sky, '#ffd257', '#ff8a6b', '#bfe58f'];
function studio() {
  const g = new THREE.Group(), pm = new THREE.MeshStandardMaterial({ color: PAPER[0], roughness: .95 }), dk = mat('#1d252b', { roughness: .5 });
  // seamless paper: floor curving up into a round wall
  const R = 6.4, pf = [new THREE.Vector2(.001, 0)]; for (let i = 0; i <= 18; i++) { const a = i / 18 * PI / 2; pf.push(new THREE.Vector2(R - 2 + Math.sin(a) * 2, 2 - Math.cos(a) * 2)); } pf.push(new THREE.Vector2(R, 7));
  pm.side = THREE.DoubleSide; const paper = put(g, new THREE.LatheGeometry(pf, 96), pm, 0, 0, 0, { cast: false });
  const wh = mat('#ffffff', { roughness: .4 }); put(g, new THREE.CylinderGeometry(.93, .93, .12, 96), wh, 0, .06, 0); tor(g, .93, .018, mat(PAL.blue, { roughness: .35 }), 0, .1, 0, { r: [PI / 2, 0, 0] });
  const shapes = [[-2.9, 1.9, -2.7, 'sph', PAL.blue, .42], [2.6, 2.5, -2.9, 'tor', PAL.sun, .4], [3.3, .55, -1.6, 'sph', PAL.rose, .55], [-3.4, .4, .6, 'cyl', '#ffffff', .4], [-2.3, 3.1, 2.7, 'tor', PAL.coral, .3], [2.9, 1.7, 2.6, 'sph', PAL.leaf, .3], [.2, 3.5, -3.6, 'cap', PAL.rose, .3], [3.6, 2.9, .4, 'cap', PAL.blue, .24]].map(([x, y, z, k, c, s], i) => { const m = mat(c, { roughness: .35 }), e = k === 'sph' ? sph(g, s, m, x, y, z) : k === 'tor' ? tor(g, s, s * .34, m, x, y, z) : k === 'cyl' ? cyl(g, s, s, s * 1.4, m, x, y - .12, z) : put(g, new THREE.CapsuleGeometry(s * .55, s * 1.4, 10, 24), m, x, y, z); e.userData = { y: e.position.y, i, still: y < .8 }; return e; });
  const soft = glowMat('#ffffff', 2.4, 3.2), block = []; for (const s of [-1, 1]) { const t = sub(g, s * 3.5, 0, 2.9, s < 0 ? 2.3 : -2.3); rbox(t, 1.15, 1.6, .22, .05, dk, 0, 2.25, 0); box(t, 1.05, 1.5, .02, soft, 0, 2.25, .115, { cast: false }); cyl(t, .02, .02, 1.7, dk, 0, .85, -.12); for (let i = 0; i < 3; i++) { const a = i * PI * 2 / 3; const l = cyl(t, .014, .014, .8, dk, Math.cos(a) * .24, .26, -.12 + Math.sin(a) * .24); l.quaternion.setFromUnitVectors(V(0, 1, 0), V(-Math.cos(a) * .7, .75, -Math.sin(a) * .7).normalize()); } block.push(t); }
  let k = 0; const to = new THREE.Color(PAPER[0]), nt = new THREE.Color();
  return { group: g, block, shelf: 'studio', y: .12, sy: 0, paper, next: () => { k = (k + 1) % PAPER.length; to.set(PAPER[k]); }, tick: (t, n) => { pm.color.lerp(to, .07); shapes.forEach(e => { const u = e.userData; if (!u.still) { e.position.y = u.y + Math.sin(t * .8 + u.i * 1.3) * .12; e.rotation.set(Math.sin(t * .4 + u.i) * .4 + u.i, t * .25 + u.i, 0); } }); },
    light: { day: { bg: '#fad0df', key: ['#fffaf4', 2.8], hemi: ['#ffffff', '#f0b9cc', 1.05], env: .6, ex: 1 }, night: { bg: '#1a1420', key: ['#ffe9f4', 1.6], hemi: ['#6b5fa8', '#3a1f33', .32], env: .22, ex: 1 } }, key: [-2.4, 4.6, 3.6], box: { top: 4, wall: 1.5, floor: 1.1, tint: '#ffe6ef' } };
}

export const WORLDS = { pharmacy: ['صيدلية', pharmacy], kids: ['أوضة أطفال', kids], garden: ['جنينة', garden], gallery: ['معرض فني', gallery], studio: ['استوديو', studio] };
