// The sculpture itself: one continuous signed-distance form, measured from the
// original drawing (100 px of the drawing = 1 unit), meshed with surface nets.
// Self-contained on purpose: the whole function is also run inside a Web Worker.
export function sculptor() {
  const { min, max, abs, sqrt, exp, hypot, floor, ceil, sin, cos, PI } = Math;
  const X = x => (x - 706) / 100, Y = y => (1592 - y) / 100;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sst = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
  const smax = (a, b, k) => -smin(-a, -b, k);
  const ell = (x, y, z, a, b, c) => {
    const k0 = sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2);
    if (k0 < 0.02) return -min(a, b, c);
    const k1 = sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2);
    return k0 * (k0 - 1) / k1;
  };
  const ell2 = (x, y, a, b) => {
    const k0 = hypot(x / a, y / b);
    if (k0 < 0.02) return -min(a, b);
    return k0 * (k0 - 1) / hypot(x / a / a, y / b / b);
  };
  let segT = 0;
  const seg = (x, y, z, ax, ay, az, ar, bx, by, bz, br) => {
    const dx = bx - ax, dy = by - ay, dz = bz - az, px = x - ax, py = y - ay, pz = z - az;
    const t = clamp((px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz), 0, 1);
    segT = t;
    return sqrt((px - dx * t) ** 2 + (py - dy * t) ** 2 + (pz - dz * t) ** 2) - (ar + (br - ar) * t);
  };
  const bb = (x, y, z, x0, x1, y0, y1, z0, z1) => {
    const a = max(x0 - x, x - x1, 0), b = max(y0 - y, y - y1, 0), c = max(z0 - z, z - z1, 0);
    return sqrt(a * a + b * b + c * c);
  };
  const cat = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

  /* ---------- ink strokes, in the drawing's own pixels ---------- */
  // k: t = trunk wrinkle, c = smile, e = ear fold, h = hand, g = trunk gloss
  const STROKES = [
    { k: 't', p: [594, 720, 584, 732, 548, 752], w: [1.4, 4.4] },
    { k: 't', p: [612, 806, 594, 812, 548, 842], w: [1.2, 4.6] },
    { k: 't', p: [628, 857, 610, 862, 566, 896], w: [1.2, 4.6] },
    { k: 't', p: [658, 901, 632, 908, 584, 942], w: [1.2, 4.6] },
    { k: 't', p: [801, 731, 810, 744, 846, 760], w: [1.4, 4.4] },
    { k: 't', p: [755, 830, 782, 826, 834, 862], w: [1.2, 4.6] },
    { k: 't', p: [747, 883, 778, 882, 828, 902], w: [1.2, 4.6] },
    { k: 't', p: [750, 918, 776, 914, 826, 940], w: [1.2, 4.6] },
    { k: 'c', p: [506, 712, 498, 729, 485, 747], w: [3.4, 3.4] },
    { k: 'c', p: [496, 731, 520, 778, 572, 808], w: [3.6, 3.6] },
    { k: 'c', p: [874, 715, 886, 728, 898, 746], w: [3.4, 3.4] },
    { k: 'c', p: [887, 733, 866, 778, 812, 802], w: [3.6, 3.6] },
    { k: 'e', p: [374, 580, 424, 545, 510, 548], w: [0.6, 7] },
    { k: 'e', p: [357, 678, 398, 598, 500, 560], w: [0.6, 8] },
    { k: 'e', p: [400, 770, 408, 672, 486, 602], w: [0.6, 9] },
    { k: 'e', p: [975, 476, 924, 500, 896, 548], w: [0.6, 8] },
    { k: 'e', p: [1042, 618, 988, 566, 902, 556], w: [0.6, 8] },
    { k: 'e', p: [955, 638, 926, 606, 908, 556], w: [0.6, 7] },
    { k: 'h', p: [1008, 716, 1026, 730, 1037, 756], w: [1.2, 3.6] },
    { k: 'h', p: [1060, 648, 1066, 662, 1079, 674], w: [3.4, 1.4] },
    { k: 'h', p: [1090, 836, 1106, 848, 1130, 852], w: [1.2, 3.8] },
    { k: 'g', p: [601, 703, 640, 655, 738, 666], w: [3, 7] },
  ];
  const strokePts = s => {
    const [a, b, c, d, e, f] = s.p, out = [];
    for (let i = 0; i <= 48; i++) {
      const t = i / 48, u = 1 - t;
      out.push([X(u * u * a + 2 * u * t * c + t * t * e), Y(u * u * b + 2 * u * t * d + t * t * f), (s.w[0] + (s.w[1] - s.w[0]) * t) / 100]);
    }
    return out;
  };

  /* ---------- engraving height grids (front projection) ---------- */
  const EG = { x: -5, y: 5, h: 0.04, n: 275, m: 190 };
  const engr = {};
  for (const [k, grow, pad] of [['t', 1.5, 0.12], ['c', 1.1, 0.05], ['e', 1.4, 0.1], ['h', 1.1, 0.06]]) {
    const g = engr[k] = new Float32Array(EG.n * EG.m);
    for (const s of STROKES) if (s.k === k) for (const [sx, sy, sw] of strokePts(s)) {
      const r = sw * grow + pad * min(1, sw / 0.03);
      const i0 = floor((sx - r - EG.x) / EG.h), i1 = ceil((sx + r - EG.x) / EG.h), j0 = floor((sy - r - EG.y) / EG.h), j1 = ceil((sy + r - EG.y) / EG.h);
      for (let j = max(0, j0); j <= min(EG.m - 1, j1); j++) for (let i = max(0, i0); i <= min(EG.n - 1, i1); i++) {
        const d = hypot(EG.x + i * EG.h - sx, EG.y + j * EG.h - sy), v = sst(r, 0, d) * min(1, sw / 0.035);
        if (v > g[j * EG.n + i]) g[j * EG.n + i] = v;
      }
    }
    for (let pass = 0; pass < 3; pass++) { // soften, so the cut lines catch light cleanly
      const c = g.slice(); for (let j = 1; j < EG.m - 1; j++) for (let i = 1; i < EG.n - 1; i++) { const q = j * EG.n + i; g[q] = c[q] * .25 + (c[q - 1] + c[q + 1] + c[q - EG.n] + c[q + EG.n]) * .125 + (c[q - 1 - EG.n] + c[q + 1 - EG.n] + c[q - 1 + EG.n] + c[q + 1 + EG.n]) * .0625; }
    }
  }
  const bil = (g, n, m, fx, fy) => {
    if (fx < 0 || fy < 0 || fx >= n - 1 || fy >= m - 1) return 0;
    const i = floor(fx), j = floor(fy), a = fx - i, b = fy - j, q = j * n + i;
    return (g[q] * (1 - a) + g[q + 1] * a) * (1 - b) + (g[q + n] * (1 - a) + g[q + n + 1] * a) * b;
  };
  const eng = (k, x, y) => bil(engr[k], EG.n, EG.m, (x - EG.x) / EG.h, (y - EG.y) / EG.h);

  /* ---------- ear outline as a 2D distance grid ---------- */
  const EAR = [[640, 520], [600, 482], [566, 458], [522, 432], [470, 421], [410, 432], [352, 474], [313, 540], [289, 610], [275, 680], [271, 742], [258, 805], [243, 868], [239, 930], [251, 980], [284, 1021], [330, 1043], [385, 1050], [440, 1034], [490, 985], [532, 915], [575, 840], [625, 740], [648, 620]].map(p => [X(p[0]), Y(p[1])]);
  const poly = [];
  for (let i = 0; i < EAR.length; i++) for (let t = 0; t < 1; t += 0.2) {
    const n = EAR.length, a = EAR[(i + n - 1) % n], b = EAR[i], c = EAR[(i + 1) % n], d = EAR[(i + 2) % n];
    poly.push([cat(a[0], b[0], c[0], d[0], t), cat(a[1], b[1], c[1], d[1], t)]);
  }
  const ER = { x: -5.2, y: 4.8, h: 0.05, n: 100, m: 150 };
  const earG = new Float32Array(ER.n * ER.m);
  for (let j = 0; j < ER.m; j++) for (let i = 0; i < ER.n; i++) {
    const px = ER.x + i * ER.h, py = ER.y + j * ER.h;
    let d = 1e9, s = 1;
    for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [ax, ay] = poly[a], [bx, by] = poly[b], ex = bx - ax, ey = by - ay, wx = px - ax, wy = py - ay;
      const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
      d = min(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2);
      if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) s = -s;
    }
    earG[j * ER.n + i] = s * sqrt(d);
  }

  /* ---------- trunk spine: x, y, z, radius ---------- */
  const SP = [[-.14, 8.12, 2.25, 1.33], [-.15, 7.44, 2.62, 1.15], [-.10, 6.94, 2.88, 1.04], [-.01, 6.47, 3.10, .95], [.20, 5.95, 3.24, .77], [.33, 5.42, 3.32, .67], [.38, 4.92, 3.33, .61], [.39, 4.42, 3.40, .555], [.32, 3.92, 3.50, .54], [.28, 3.52, 3.62, .56], [.27, 3.24, 3.84, .53], [.28, 3.18, 4.02, .50]];
  const SUB = 9, TN = (SP.length - 1) * SUB + 1, tx = [], ty = [], tz = [], tr = [], ts = [];
  for (let i = 0; i < TN; i++) {
    const k = min(floor(i / SUB), SP.length - 2), t = i / SUB - k, g = j => SP[clamp(j, 0, SP.length - 1)];
    const v = [0, 1, 2, 3].map(q => cat(q === 3 && !k ? g(1)[3] : g(k - 1)[q], g(k)[q], g(k + 1)[q], g(k + 2)[q], t)); // radius starts level, so the bulb has no seam
    tx.push(v[0]); ty.push(v[1]); tz.push(v[2]); tr.push(v[3]);
    ts.push(i ? ts[i - 1] + hypot(v[0] - tx[i - 1], v[1] - ty[i - 1], v[2] - tz[i - 1]) : 0);
  }
  const TL = ts[TN - 1];
  const tip = { x: .285, y: 3.18, z: 4.02, ny: .22, nz: .9755 }; // snout face looks forward and a little up

  /* ---------- the form ---------- */
  let dT, dL, dAL, dAR, dH, dE, dK, dC, dN, dQ, dEy, trunkS = 0, armT = 0, earD2 = 1, earZ = 0, earU = 0, noTrunk = false, fcU = 9, fcV = 9, fcN = 0, dHole = 1;
  const TAIL = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const t = i / 7, u = 1 - t, q = (a, b, c) => u * u * a + 2 * u * t * b + t * t * c; return [q(.1, .2, .92), q(2.8, 1.45, 2.4), q(-2.0, -3.3, -3.58), .23 - .1 * t]; });
  const NAILS = [-4, 32, 63].map(a => [sin(a * PI / 180), cos(a * PI / 180)]);
  const EYES = [[-.82, 9.84, .785], [.69, 9.86, .715]].map(([ex, ey, a]) => {
    const hx = ex + .1, hy = ey - 9.52, hz = 2.15 * sqrt(1 - (hx / 2.2) ** 2 - (hy / 2.28) ** 2), g = [hx / 4.84, hy / 5.2, hz / 4.62], l = hypot(...g), n = g.map(q => q / l);
    return [ex - n[0] * .06, ey - n[1] * .06, hz - n[2] * .06, ...n, a];
  });
  const ct = cos(22 * PI / 180), st = sin(22 * PI / 180);

  function map(x, y, z) {
    // torso with a slightly raised belly panel
    dT = smin(ell(x - .06, y - 4.2, z, 2.87, 3, 2.55), ell(x, y - 7, z + .1, 1.7, 1.1, 1.5), .9);
    if (z > .3) { const e = ell2(x - .15, y - 3.9, 2.23, 2.35); dT -= .06 * sst(.05, -.12, e) - .035 * exp(-(((e - .02) / .06) ** 2)); }
    // legs, feet, nails
    dL = 9; dN = 9;
    if (y < 4) for (let s = -1; s < 2; s += 2) {
      const m = (x - .06) * s; if (m < -.9) continue;
      const tX = s < 0 ? 2.74 : 2.5, tZ = 1.2;
      const leg = seg(m, y, z, 1.25, 2.4, -.35, 1.02, 1.58, .85, -.05, 1.07);
      let foot = smin(ell(m - tX, y - .3, z - tZ, 1.2, .9, 1.22), ell(m - 1.75, y - .3, z - .3, 1.15, .84, 1.1), .35);
      foot = smin(foot, ell(m - .95, y - .14, z + .45, .8, .54, .85), .16);
      dL = min(dL, smax(smin(leg, foot, .4), -y, .1));
      if (y < 1.9 && m > .9 && z > .2) for (const [sa, ca] of NAILS) {
        const cx = m - tX - sa * 1.12, cz = z - tZ - ca * 1.14;
        const lean = 1.15 * (1 - sqrt(max(0, 1 - ((y - .3) / .92) ** 2)));
        const n = ell(cx * ca - cz * sa, y - .33, cx * sa + cz * ca + lean, .285, .53, .2);
        dN = min(dN, smax(n, .06 - y, .05));
      }
    }
    // raised arm + mitten hand
    let b = bb(x, y, z, .8, 5.5, 5.1, 10.5, -1.1, 1.9);
    if (b > .9) dAR = b; else {
      dAR = seg(x, y, z, 1.95, 6.3, .05, 1.08, 3.72, 7.92, .78, .75); armT = segT;
      const c = eng('h', x, y) * .05 * sst(.3, 1, z);
      let hand = ell(x - 4.52, y - 8.92, z - 1.05, .94, 1.54, .62);
      if (z > 1) hand -= .05 * sst(.04, -.1, ell2(x - 4.56, y - 9.08, .585, 1.04));
      dAR = smin(smin(dAR, hand, .3), seg(x, y, z, 2.98, 9.17, 1.2, .385, 3.95, 8.55, 1.02, .5), .14) + c;
      armT = (( x - 1.95) * 1.77 + (y - 6.3) * 1.62 + (z - .05) * .73) / (1.77 ** 2 + 1.62 ** 2 + .73 ** 2);
    }
    // relaxed arm, hand tucked behind the back
    b = bb(x, y, z, -3.5, -.3, 3, 7.3, -3, .9);
    if (b > .9) dAL = b; else {
      dAL = smin(seg(x, y, z, -1.82, 6.28, -.05, .86, -2.5, 5.36, -.4, .83), seg(x, y, z, -2.5, 5.36, -.4, .83, -2.28, 4.2, -1.4, .68), .35);
      dAL = smin(dAL, ell(x + 1.4, y - 3.72, z + 2.25, .98, .62, .52), .35);
    }
    // tail
    b = bb(x, y, z, -.5, 1.6, 1.4, 3.2, -4.3, -1.8);
    if (b > .9) dQ = b; else {
      dQ = 9;
      for (let i = 0; i < 7; i++) dQ = min(dQ, seg(x, y, z, ...TAIL[i], ...TAIL[i + 1]));
      dQ = smin(dQ, ell((x - 1.02) * .86 - (y - 2.62) * .5, (x - 1.02) * .5 + (y - 2.62) * .86, z + 3.62, .25, .42, .25), .12);
    }
    // head, onion-shaped at the crown
    dH = ell(x + .1, y - 9.52, z, 2.2, 2.28, 2.15);
    if (y > 10) dH = smin(dH, seg(x, y, z, -.02, 11.3, -.02, .72, .06, 11.94, -.02, .1), .5);
    // eyes
    dEy = 9;
    if (z > .6 && y > 8.3 && y < 11.4) for (const [cx, cy, cz, nx, ny, nz, a] of EYES) {
      const px = x - cx, py = y - cy, pz = z - cz, l = hypot(nx, nz), ux = nz / l, uz = -nx / l;
      const w = px * nx + py * ny + pz * nz, u = px * ux + pz * uz, v = px * (ny * uz) + py * (nz * ux - nx * uz) - pz * (ny * ux);
      dEy = min(dEy, ell(u, v, w, a, .925, .46));
    } else dEy = max(.6, bb(x, y, z, -1.7, 1.5, 8.9, 10.8, 1.3, 2.5));
    // cheeks + chin
    b = bb(x, y, z, -2.6, 2.42, 6.8, 9.6, .1, 2.4);
    if (b > .9) dC = b; else {
      let ax = x + 1.66, ay = y - 8.15;
      dC = ell(ax * ct + ay * st, -ax * st + ay * ct, z - 1.25, .85, 1.3, 1.02);
      ax = -(x - 1.47); ay = y - 8.25;
      dC = min(dC, ell(ax * ct + ay * st, -ax * st + ay * ct, z - 1.25, .85, 1.3, 1.02));
      dC = smin(dC, ell(x + .12, y - 7.72, z - 1.15, 1.35, .82, 1.02), .25);
      if (z > 1) dC += eng('c', x, y) * .05;
    }
    // ears: thin cupped slabs with a raised rim
    dE = 9;
    for (let s = -1; s < 2; s += 2) {
      const ex = s < 0 ? x : -x / .955, ey = s < 0 ? y : y - .09;
      b = bb(ex, ey, z, -4.75, -.55, 5.3, 11.8, -2.1, -.15);
      if (b > .9) { if (b < dE) dE = b; continue; }
      const gx = clamp((ex - ER.x) / ER.h, 0, ER.n - 1.01), gy = clamp((ey - ER.y) / ER.h, 0, ER.m - 1.01);
      const d2 = bil(earG, ER.n, ER.m, gx, gy);
      const u = -1.5 - ex, v = ey - 8.8;
      const zc = -.52 - .3 * u + .06 * u * u + .07 * v - .13 * sqrt(v * v + .9);
      let dz = z - zc;
      if (dz > 0) dz += .11 * sst(-.17, -.34, d2) + eng('e', x, y) * .07;
      const wx = d2 + .17, wy = abs(dz) * .92 - .05;
      const d = min(max(wx, wy), 0) + hypot(max(wx, 0), max(wy, 0)) - .17;
      if (d < dE) { dE = d; earD2 = d2; earZ = z - zc; earU = u; }
    }
    // trunk
    b = bb(x, y, z, -1.5, 1.25, 2.5, 9.5, .9, 4.9);
    dHole = 1; fcU = fcV = 9; fcN = -9;
    if (b > .9) dK = b; else {
      dK = 1e9;
      for (let i = 0; i < TN - 1; i++) {
        if (abs(y - ty[i]) - tr[i] - .35 > dK) continue;
        const d = seg(x, y, z, tx[i], ty[i], tz[i], tr[i], tx[i + 1], ty[i + 1], tz[i + 1], tr[i + 1]);
        if (d < dK) { dK = d; trunkS = (ts[i] + (ts[i + 1] - ts[i]) * segT) / TL; }
      }
      dK += eng('t', x, y) * .12;
      if (y < 4.6) {
        const px = x - tip.x, py = y - tip.y, pz = z - tip.z;
        fcU = px; fcN = py * tip.ny + pz * tip.nz; fcV = py * tip.nz - pz * tip.ny;
        const rad = hypot(fcU / 1.45, fcV);
        dK = smin(dK, ell(fcU, fcV, fcN + .02, .71, .50, .56), .22);
        dK = smax(dK, -max(.33 - .07 * sst(.42, .28, rad) - fcN, rad - .62), .13);
        dHole = min(ell(fcU + .28, fcV - .04, fcN - .28, .095, .13, .3), ell(fcU - .28, fcV + .07, fcN - .28, .095, .13, .3));
        dK = smax(dK, -dHole, .05);
      }
    }
    const body = smin(smin(smin(smin(smin(dT, dL, .3), dAR, .26), dAL, .2), dQ, .12), dN, .03);
    const face = smin(smin(smin(dH, dC, .15), dEy, .09), dE, .18);
    if (noTrunk) return smin(face, body, .16);
    return min(smin(face, body, .16), smin(face, dK, .15)); // the trunk hangs free of the belly
  }

  /* ---------- meshing ---------- */
  function build(h, prog = () => {}) {
    const B = 8, lo = [-5.05, -.2, -4.3], hi = [5.8, 12.4, 5.2];
    const bn = [0, 1, 2].map(a => ceil((hi[a] - lo[a]) / h / B));
    const nx = bn[0] * B + 1, ny = bn[1] * B + 1, nz = bn[2] * B + 1, nxy = nx * ny;
    const G = new Float32Array(nxy * nz).fill(NaN), V = new Int32Array(nxy * nz).fill(-1), act = [];
    const half = B * h * .5, R = half * 1.7321 * 1.35 + .1;
    for (let k = 0; k < bn[2]; k++) for (let j = 0; j < bn[1]; j++) for (let i = 0; i < bn[0]; i++)
      if (abs(map(lo[0] + (i * 2 + 1) * half, lo[1] + (j * 2 + 1) * half, lo[2] + (k * 2 + 1) * half)) < R) act.push([i * B, j * B, k * B]);
    const pos = [], cells = [];
    const off = [0, 1, nx, nx + 1, nxy, nxy + 1, nxy + nx, nxy + nx + 1];
    const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    act.forEach(([bi, bj, bk], bnum) => {
      if (bnum % 60 === 0) prog(.05 + .45 * bnum / act.length);
      for (let k = bk; k <= bk + B; k++) for (let j = bj; j <= bj + B; j++) for (let i = bi; i <= bi + B; i++) {
        const q = i + j * nx + k * nxy;
        if (G[q] !== G[q]) G[q] = map(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
      }
      for (let k = bk; k < bk + B; k++) for (let j = bj; j < bj + B; j++) for (let i = bi; i < bi + B; i++) {
        const q = i + j * nx + k * nxy;
        let m = 0; for (let c = 0; c < 8; c++) if (G[q + off[c]] < 0) m |= 1 << c;
        if (m === 0 || m === 255) continue;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (const [a, b] of E) if (((m >> a) & 1) !== ((m >> b) & 1)) {
          const va = G[q + off[a]], t = va / (va - G[q + off[b]]);
          const mix = s => ((a >> s) & 1) * (1 - t) + ((b >> s) & 1) * t;
          sx += mix(0); sy += mix(1); sz += mix(2); n++;
        }
        V[q] = cells.length; cells.push(i, j, k);
        V[q] = pos.length / 3;
        pos.push(lo[0] + (i + sx / n) * h, lo[1] + (j + sy / n) * h, lo[2] + (k + sz / n) * h);
      }
    });
    const idx = [];
    const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
    for (let c = 0; c < cells.length; c += 3) {
      const i = cells[c], j = cells[c + 1], k = cells[c + 2], q = i + j * nx + k * nxy, s = G[q] < 0;
      if (j && k && s !== (G[q + 1] < 0)) quad(V[q], V[q - nx], V[q - nx - nxy], V[q - nxy], !s);
      if (i && k && s !== (G[q + nx] < 0)) quad(V[q], V[q - nxy], V[q - 1 - nxy], V[q - 1], !s);
      if (i && j && s !== (G[q + nxy] < 0)) quad(V[q], V[q - 1], V[q - 1 - nx], V[q - nx], !s);
    }

    const n = pos.length / 3;
    const P = new Float32Array(pos), N = new Float32Array(n * 3), F0 = new Float32Array(n * 4), F1 = new Float32Array(n * 4), CR = new Float32Array(n * 4), AO = new Float32Array(n), SI = new Uint16Array(n * 4), SW = new Float32Array(n * 4);
    let gx, gy, gz, gl; const e = .022;
    const grad = (x, y, z) => {
      const a = map(x + e, y - e, z - e), b = map(x - e, y - e, z + e), c = map(x - e, y + e, z - e), d = map(x + e, y + e, z + e);
      gx = a - b - c + d; gy = -a - b + c + d; gz = -a + b - c + d; gl = hypot(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; gl /= 4 * e;
    };
    // part codes: every pair of touching parts differs in at least one bit, so each
    // seam is the smooth zero of one of four fields (drawn as an ink line)
    const code = [1, 2, 4, 4, 8, 3, 5, 6, 9, 12], big = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], W = new Float64Array(13);
    for (let v = 0; v < n; v++) {
      if (v % 4000 === 0) prog(.5 + .5 * v / n);
      const o = v * 3; let x = P[o], y = P[o + 1], z = P[o + 2];
      for (let it = 0; it < 2; it++) { grad(x, y, z); const d = clamp(map(x, y, z) / max(gl, .35), -h * .7, h * .7); x -= gx * d; y -= gy * d; z -= gz * d; }
      y = max(y, 0);
      grad(x, y, z); const nX = gx, nY = gy, nZ = gz;
      P[o] = x; P[o + 1] = y; P[o + 2] = z; N[o] = nX; N[o + 1] = nY; N[o + 2] = nZ;
      map(x, y, z); noTrunk = dT < .05 && dK > .1; // the live shadow covers the belly, so don't bake the trunk into it
      let occ = 0;
      for (const [s, w] of [[.12, .3], [.3, .28], [.7, .26], [1.4, .22]]) occ += w * clamp(1 - map(x + nX * s, y + nY * s, z + nZ * s) / s, 0, 1);
      AO[v] = clamp(1 - occ, 0, 1) * (.72 + .28 * sst(0, 1.6, y + max(nY, 0) * 2));

      noTrunk = false; map(x, y, z);
      const D = big; D[0] = dT; D[1] = dL; D[2] = dAL; D[3] = dAR; D[4] = min(dH, dEy); D[5] = dE; D[6] = dK; D[7] = dC; D[8] = dN; D[9] = dQ;
      const but = k => { let m = 9; for (let i = 0; i < 10; i++) if (i !== k && D[i] < m) m = D[i]; return m; };
      // kept continuous front to back: a jump here would draw a stray ink line
      const belly = max(ell2(x - .15, y - 3.9, 2.23, 2.35), dT - but(0), .3 - z);
      const palm = max(ell2(x - 4.56, y - 9.08, .585, 1.04), dAR - but(3), 1.08 - z);
      const oE = dE - but(5), earIn = max(earD2 + .25, oE, .02 - earZ);
      const bean = smax(ell2(fcU, fcV + .02, .585, .345), .26 - hypot(fcU - .02, fcV - .47), .1);
      const f0 = [
        min(belly, palm, earIn), dC - but(7),
        dEy - min(dH, but(4)),
        dN - but(8)];
      const f1 = [max(bean, dK - but(6), .1 - fcN), dHole - .012, dK - but(6), max(oE, -earZ)];
      const q = v * 4;
      for (let i = 0; i < 4; i++) {
        F0[q + i] = clamp(f0[i], -1, 1); F1[q + i] = clamp(f1[i], -1, 1);
        let a = 9, b = 9; for (let p = 0; p < 10; p++) if ((code[p] >> i) & 1) a = min(a, D[p]); else b = min(b, D[p]);
        CR[q + i] = clamp(a - b, -1, 1);
      }

      // skin weights: 0 feet 1 body 2 head 3 earL 4 earR 5-9 trunk 10 arm 11 hand 12 tail
      W.fill(0); let dm = 9; for (let i = 0; i < 10; i++) dm = min(dm, D[i]);
      const bo = sst(.6, 2.7, y);
      for (let i = 0; i < 10; i++) {
        const w = exp(-(D[i] - dm) / .055) - .05; if (w <= 0) continue; // only true neighbours share a joint
        if (i === 4 || i === 7) W[2] += w;
        else if (i === 5) { const r = sst(-.1, 1.3, earU); W[2] += w * (1 - r); W[x < 0 ? 3 : 4] += w * r; }
        else if (i === 6) {
          const t = clamp((trunkS - .06) / .94 * 5.2, 0, 5), j = floor(t), f = t - j; // 0..5 → head,5..9
          const f2 = f * f * (3 - 2 * f);
          W[j ? 4 + j : 2] += w * (1 - f2); if (j < 5) W[5 + j] += w * f2;
        } else if (i === 3) { const a = sst(.12, .62, armT), k = sst(.92, 1.25, armT); W[1] += w * (1 - a); W[10] += w * a * (1 - k); W[11] += w * a * k; }
        else if (i === 9) { const r = sst(-2.3, -3, z); W[1] += w * (1 - r); W[12] += w * r; }
        else { W[0] += w * (1 - bo); W[1] += w * bo; }
      }
      let sum = 0;
      for (let s = 0; s < 4; s++) { let m = 0; for (let i = 1; i < 13; i++) if (W[i] > W[m]) m = i; SI[q + s] = m; SW[q + s] = W[m]; sum += W[m]; W[m] = 0; }
      for (let s = 0; s < 4; s++) SW[q + s] /= sum;
    }
    const joint = s => { let i = 0; while (i < TN - 2 && ts[i + 1] / TL < s) i++; return [tx[i], ty[i], tz[i]]; };
    return { P, N, F0, F1, CR, AO, SI, SW, I: new Uint32Array(idx), joints: [0, 1, 2, 3, 4].map(j => joint(.06 + (j + .5) / 5.2 * .94)) };
  }
  return { build, STROKES, strokePts, map };
}
