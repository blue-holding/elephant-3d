import * as THREE from 'three';

export const SCALE = 0.127; // 12.6 drawing units → 1.6 scene units
export const FINISHES = ['silicone', 'toon'];
const col = h => new THREE.Color(h);

/* ---------- ink strokes painted into one front-projected mask ---------- */
let decal;
export function makeDecal(kit) {
  const S = 2048, cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'lighter';
  const k = S / 11, chan = { t: '#f00', h: '#f00', c: '#0f0', g: '#0f0', e: '#00f' };
  for (const s of kit.STROKES) {
    const pts = kit.strokePts(s), L = [], R = [];
    pts.forEach(([x, y, w], i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
      L.push([x - dy / l * w, y + dx / l * w]); R.unshift([x + dy / l * w, y - dx / l * w]);
    });
    g.fillStyle = chan[s.k]; g.beginPath();
    for (const [x, y] of [...L, ...R]) g.lineTo((x + 5) * k, (13 - y) * k);
    g.closePath(); g.fill();
    for (const [x, y, w] of [pts[0], pts[pts.length - 1]]) { g.beginPath(); g.arc((x + 5) * k, (13 - y) * k, w * k * .98, 0, 7); g.fill(); }
  }
  decal = new THREE.CanvasTexture(cv); decal.anisotropy = 8; decal.colorSpace = THREE.NoColorSpace;
  return decal;
}

/* ---------- silicone and cartoon finishes ---------- */
const VERT_HEAD = `
attribute vec3 aRestPoint, aRestNormal;
attribute vec4 aF0; attribute vec4 aF1; attribute vec4 aCr; attribute float aAo;
varying vec4 vF0; varying vec4 vF1; varying vec4 vCr; varying float vAo; varying vec3 vRest; varying vec3 vRN;
`;
const FRAG_HEAD = `
varying vec4 vF0; varying vec4 vF1; varying vec4 vCr; varying float vAo; varying vec3 vRest; varying vec3 vRN;
uniform sampler2D uDecal; uniform float uA, uB, uSweep, uInk, uBlink; uniform vec2 uLook; uniform vec3 uToonDir;
uniform vec3 cBlue, cPink, cCheek, cNail, cSnout, cIris, cInk, cFold;
float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float ins(float f){ float w=min(fwidth(f)*.8,.07)+1e-4; return 1.-smoothstep(-w,w,f); }
float lineAt(float f,float w,float px){ float g=length(vec2(dFdx(f),dFdy(f)))/px; float d=abs(f)/max(g,.12), s=min(px,.05); return (1.-smoothstep(w-s*.6,w+s*.8,d))*(1.-smoothstep(.2,.5,px)); }
float ov(vec2 p,vec2 r){ float k=length(p/r); return k*(k-1.)/max(length(p/(r*r)),1e-4); }
vec3 bumpN(vec3 P,vec3 N,float h){ vec3 sx=dFdx(P), sy=dFdy(P); vec3 r1=cross(sy,N), r2=cross(N,sx); float det=dot(sx,r1);
  vec3 g=sign(det)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(det)*N-g); }
`;
const PAINT = `
  float px = max(length(dFdx(vRest)),length(dFdy(vRest)));
  float sweepEdge = vRest.y + (vn(vRest*1.7)-.5)*1.6;
  float isToon = sweepEdge < uSweep ? uB : uA;
  float mPink=ins(vF0.x), mCheek=ins(vF0.y), mEye=ins(vF0.z), mNail=ins(vF0.w), mSnout=ins(vF1.x), mHole=ins(vF1.y), mTrunk=ins(vF1.z), mEar=ins(vF1.w);
  vec3 dk = texture2D(uDecal, vec2((vRest.x+5.)/11., (vRest.y-2.)/11.)).rgb;
  float front = smoothstep(-.05,.2,vRN.z);
  float armSide = step(2.5,vRest.x)*step(7.,vRest.y)*(1.-mEar);
  float inkW = isToon>.5 ? .058 : .034;
  float ink = max(max(lineAt(vCr.x,inkW,px),lineAt(vCr.y,inkW,px)),max(lineAt(vCr.z,inkW,px),lineAt(vCr.w,inkW,px)));
  ink = max(ink, lineAt(vF0.x,inkW*.8,px));
  ink = max(ink, lineAt(vF1.x,inkW*.7,px)*mTrunk);
  ink = max(ink, dk.r*max(mTrunk*smoothstep(-.9,-.5,vRN.z), armSide*front));
  ink = max(ink, dk.g*mCheek*front);
  float fold = dk.b*mEar*mPink*front;
  float gloss = dk.g*mTrunk*front;

  vec3 base = cBlue;
  base = mix(base,cCheek,mCheek);
  base = mix(base,cPink,mPink);
  base = mix(base,cFold,fold);
  base = mix(base,cSnout,mSnout);
  base = mix(base,cNail,mNail);
  // eyes: whites, green iris, black pupil, slanted highlight, lid
  if(vF0.z < .25){
    vec2 p=vRest.xy; bool L=p.x<-.04;
    vec2 ec=L?vec2(-.82,9.84):vec2(.69,9.86);
    vec2 ic=(L?vec2(-.52,9.60):vec2(.36,9.60))+uLook, pc=(L?vec2(-.425,9.46):vec2(.255,9.46))+uLook*1.12;
    vec2 ir=L?vec2(.53,.61):vec2(.46,.61), pr=L?vec2(.45,.48):vec2(.405,.48);
    float fi=ov(p-ic,ir), fp=ov(p-pc,pr);
    vec2 q=p-(L?vec2(-.47,9.79):vec2(.30,9.84))-uLook*1.05; q=mat2(.985,.17,-.17,.985)*q;
    float hl=length(max(abs(q)-vec2(.12,.03),0.))-.055;
    vec3 eye=vec3(.97);
    eye=mix(eye,cIris,ins(fi)); eye=mix(eye,cInk*.4,ins(abs(fi)-.026)); eye=mix(eye,cInk*.25,ins(fp)); eye=mix(eye,vec3(1.),ins(hl));
    float lid=mix(ec.y+1.25,ec.y-1.15,uBlink)-.22*(1.-pow((p.x-ec.x)/.8,2.))*uBlink;
    float up=ins(lid-p.y);
    eye=mix(eye,cBlue,up);
    float ll=ins(abs(lid-p.y)-.035)*step(.02,uBlink);
    eye=mix(eye,cInk,ll);
    base=mix(base,eye,mEye);
    ink=max(ink,lineAt(vF0.z,inkW*.95,px)); ink=max(ink,ll*mEye);
  } else mEye=0.;
  base = mix(base, cInk*.3, mHole);
  float pRough=.36, pCoat=1., bumpH=0.;
  float ao = vAo;
  vec3 paint = base;
  if(isToon<.5){
    // Fine, moulded silicone grain. Filter it out as the camera pulls away.
    float grain=vn(vRest*23.);
    float detail=(1.-smoothstep(.012,.052,px))*(1.-mEye);
    paint = mix(base,cInk,ink*uInk);
    paint *= mix(vec3(.87,.90,.96),vec3(1.),smoothstep(.15,.75,ao));
    pRough = mix(.68,.41,mEye) + .06*(grain-.5)*detail;
    pCoat = mix(.035,.18,mEye)*(1.-ink*uInk);
    bumpH = .0016*grain*detail;
  } else {
    paint = mix(base,cInk*.35,ink);
    paint = mix(paint,vec3(.50,.80,.97),gloss*(1.-ink));
  }
  float seam = (uA!=uB) ? 1.-smoothstep(0.,.16,abs(sweepEdge-uSweep)) : 0.;
  diffuseColor.rgb = mix(paint,vec3(1.),seam*.8);
`;

const swap = (s, tag, code) => s.replace(`#include <${tag}>`, code);
export function makeMaterial(style = 0) {
  style = style === 1 ? 1 : 0;
  const u = {
    uDecal: { value: decal }, uA: { value: style }, uB: { value: style }, uSweep: { value: 99 }, uInk: { value: 1 }, uBlink: { value: 0 },
    uLook: { value: new THREE.Vector2() }, uToonDir: { value: new THREE.Vector3(-.45, .72, .55).normalize() },
    cBlue: { value: col('#30b7ee') }, cPink: { value: col('#fad0df') }, cCheek: { value: col('#cbe6fb') }, cNail: { value: col('#cbcbcb') },
    cSnout: { value: col('#f39cbc') }, cIris: { value: col('#78c61c') }, cInk: { value: col('#0a1420') }, cFold: { value: col('#d2adbc') },
  };
  const m = new THREE.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: .12, roughness: .68 });
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = VERT_HEAD + swap(s.vertexShader, 'begin_vertex', '#include <begin_vertex>\n vF0=aF0; vF1=aF1; vCr=aCr; vAo=aAo; vRest=aRestPoint; vRN=aRestNormal;');
    let f = FRAG_HEAD + s.fragmentShader;
    f = swap(f, 'color_fragment', PAINT);
    f = swap(f, 'roughnessmap_fragment', 'float roughnessFactor = pRough;');
    f = swap(f, 'normal_fragment_maps', '#include <normal_fragment_maps>\n if(bumpH>0.) normal = bumpN(-vViewPosition/' + SCALE.toFixed(3) + ', normal, bumpH);');
    f = swap(f, 'lights_physical_fragment', `
      #include <lights_physical_fragment>
      material.clearcoat = pCoat;
      if (isToon < .5) material.clearcoatRoughness = mix(.56,.31,mEye);`);
    f = swap(f, 'aomap_fragment', `
      float aoD = mix(.18,1.,ao), aoS = smoothstep(0.,.75,ao);
      reflectedLight.indirectDiffuse *= aoD; reflectedLight.indirectSpecular *= mix(.25,1.,aoS); reflectedLight.directDiffuse *= mix(.62,1.,smoothstep(0.,.6,ao));
      clearcoatSpecularIndirect *= mix(.15,1.,aoS);`);
    f = swap(f, 'opaque_fragment', `
      if(isToon<.5){
        // A broad grazing highlight softens the silhouette of the rubber.
        float rim = 1. - clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        outgoingLight += paint * rim * rim * .13 * ao;
      } else {
        vec3 tl = normalize((viewMatrix*vec4(uToonDir,0.)).xyz);
        float nl = dot(normal,tl) + (ao-.75)*.7;
        float sh = smoothstep(-.21,-.18,nl);
        outgoingLight = mix(paint*vec3(.60,.68,.72),paint,sh);
        outgoingLight = mix(outgoingLight,vec3(1.),seam*.8);
      }
      outgoingLight += vec3(1.,.95,.8)*seam*.35;
      #include <opaque_fragment>`);
    // the cartoon finish skips tone mapping so its flat colours match the drawing exactly
    f = swap(f, 'tonemapping_fragment', 'if(isToon<.5){\n#include <tonemapping_fragment>\n}');
    s.fragmentShader = f;
  };
  return m;
}

export function makeOutline() {
  const u = { uW: { value: 0 }, uSweep: { value: -9 }, uFrom: { value: 0 } };
  const m = new THREE.MeshBasicMaterial({ color: '#060d14', side: THREE.BackSide });
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = 'uniform float uW, uSweep, uFrom;\n' + swap(s.vertexShader, 'skinning_vertex',
      'float on_ = position.y < uSweep ? 1.-uFrom : uFrom;\n transformed += normal*uW*on_*(.75+.35*sin(position.x*1.3+position.y*.9));\n#include <skinning_vertex>');
  };
  return m;
}

/* ---------- hair tuft: three tapering locks ---------- */
function lock(pts, w0, depth) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3((p[0] - 706) / 100, (1592 - p[1]) / 100, p[2] || 0)));
  const n = 28, m = 14, P = [], N = [], I = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPoint(t), d = c.getTangent(t), s = new THREE.Vector3(-d.y, d.x, 0).normalize();
    const w = w0 * Math.pow(1 - t, .8) + .004, z = depth * Math.pow(1 - t, .7) + .004;
    for (let j = 0; j <= m; j++) {
      const a = j / m * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      P.push(p.x + s.x * ca * w, p.y + s.y * ca * w, p.z + sa * z);
      const v = new THREE.Vector3(s.x * ca / w, s.y * ca / w, sa / z).normalize(); N.push(v.x, v.y, v.z);
      if (i < n && j < m) { const q = i * (m + 1) + j; I.push(q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1); }
    }
  }
  return { P, N, I };
}
function hairGeometry() {
  const parts = [
    lock([[708, 432, -.02], [708, 402, -.02], [722, 368, .02], [748, 345, .03], [779, 332, .02]], .27, .2),
    lock([[702, 428, .06], [699, 402, .08], [688, 380, .1], [666, 364, .08]], .17, .15),
    lock([[728, 432, .05], [732, 410, .1], [739, 399, .13], [754, 391, .14]], .14, .13),
  ];
  const P = [], N = [], I = []; let o = 0;
  for (const p of parts) { P.push(...p.P); N.push(...p.N); I.push(...p.I.map(i => i + o)); o += p.P.length / 3; }
  const g = new THREE.BufferGeometry(), n = P.length / 3, fill = (k, v) => new THREE.BufferAttribute(new Float32Array(n * k).fill(v), k);
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aF0', fill(4, 1)); g.setAttribute('aF1', fill(4, 1)); g.setAttribute('aCr', fill(4, 1));
  g.setAttribute('aAo', new THREE.BufferAttribute(new Float32Array(n).map((_, i) => .35 + .65 * Math.min(1, Math.max(0, (P[i * 3 + 1] - 11.75) / .35))), 1));
  g.setIndex(I); return g;
}

export function toGeometry(d) {
  const g = new THREE.BufferGeometry(), a = (n, arr, k) => g.setAttribute(n, new THREE.BufferAttribute(arr, k));
  a('position', d.P, 3); a('normal', d.N, 3); a('aF0', d.F0, 4); a('aF1', d.F1, 4); a('aCr', d.CR, 4); a('aAo', d.AO, 1);
  a('skinIndex', d.SI, 4); a('skinWeight', d.SW, 4); g.setIndex(new THREE.BufferAttribute(d.I, 1)); return g;
}

export class Character {
  constructor(data) {
    const g = this.group = new THREE.Group(), geo = toGeometry(data);
    const inner = this.inner = new THREE.Group(); inner.scale.setScalar(SCALE); g.add(inner);
    const J = data.joints, defs = [
      ['root', -1, [0, 0, 0]], ['body', 0, [.06, 1.3, 0]], ['head', 1, [-.05, 7.2, -.2]], ['earL', 2, [-1.75, 9.2, -.55]], ['earR', 2, [1.65, 9.25, -.55]],
      ['t0', 2, J[0]], ['t1', 5, J[1]], ['t2', 6, J[2]], ['t3', 7, J[3]], ['t4', 8, J[4]],
      ['arm', 1, [1.95, 6.3, .05]], ['hand', 10, [3.72, 7.92, .78]], ['tail', 1, [.1, 2.7, -2.2]]];
    const B = this.b = {}, bones = defs.map(([n]) => (B[n] = new THREE.Bone()));
    defs.forEach(([n, p, w], i) => { const o = p < 0 ? [0, 0, 0] : defs[p][2]; bones[i].position.set(w[0] - o[0], w[1] - o[1], w[2] - o[2]); bones[i].userData.rest = bones[i].position.clone(); if (p >= 0) bones[p].add(bones[i]); });
    this.world = Object.fromEntries(defs.map(d => [d[0], d[2]]));
    this.mat = makeMaterial(0); this.line = makeOutline();
    this.mesh = new THREE.SkinnedMesh(geo, this.mat); this.hull = new THREE.SkinnedMesh(geo, this.line);
    inner.add(this.mesh, this.hull); this.mesh.add(bones[0]); this.mesh.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones); this.mesh.bind(sk); this.hull.bind(sk, this.mesh.bindMatrix);
    for (const m of [this.mesh, this.hull]) m.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    const hg = hairGeometry(); this.hair = new THREE.Group();
    const h1 = new THREE.Mesh(hg, this.mat), h2 = new THREE.Mesh(hg, this.line); h1.castShadow = true;
    // Store immutable paint coordinates. The elastic deformation moves the skin
    // and the outline together without sliding facial details over the surface.
    for (const geometry of [geo, hg]) {
      geometry.setAttribute('aRestPoint', geometry.attributes.position);
      geometry.setAttribute('aRestNormal', geometry.attributes.normal);
    }
    this.hair.add(h1, h2); const hp = [.02, 11.7, 0], hd = this.world.head;
    this.hair.position.set(hp[0] - hd[0], hp[1] - hd[1], hp[2] - hd[2]); this.hair.children.forEach(o => o.position.set(-hp[0], -hp[1], -hp[2]));
    B.head.add(this.hair);

    // touch targets, carried by the bones
    this.targets = [];
    const hit = (name, bone, x, y, z, a, b, c) => {
      const o = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10)), w = this.world[bone]; o.scale.set(a, b, c); o.position.set(x - w[0], y - w[1], z - w[2]); o.visible = false; o.userData.part = name; B[bone].add(o); this.targets.push(o);
    };
    hit('trunk', 'head', -.14, 8.1, 2.3, 1.36, 1.36, 1.36); hit('trunk', 't1', 0, 6.4, 3.0, 1, 1, .95); hit('trunk', 't2', .33, 5.2, 3.3, .75, 1, .75); hit('trunk', 't4', .3, 3.7, 3.8, .75, 1, .9);
    hit('ear', 'earL', -3.2, 8.6, -.95, 1.45, 3.1, .5); hit('ear', 'earR', 3.05, 8.7, -.95, 1.4, 3.1, .5);
    hit('hand', 'hand', 4.5, 8.95, 1.05, 1, 1.6, .75); hit('hand', 'arm', 2.95, 7.2, .5, 1.1, 1.0, 1);
    hit('belly', 'body', .06, 4.2, 0, 2.9, 3, 2.6); hit('hair', 'head', .15, 12.1, 0, .6, .55, .4);
    hit('eyes', 'head', -.05, 9.95, 1.5, 1.5, .85, .85); hit('cheek', 'head', -1.7, 8.15, 1.25, .95, 1.25, 1.05); hit('cheek', 'head', 1.5, 8.25, 1.25, .95, 1.25, 1.05);
    hit('head', 'head', -.1, 9.6, -.1, 2.2, 2.3, 2.1); hit('feet', 'root', -2, .6, .5, 2, .8, 1.9); hit('feet', 'root', 2, .6, .5, 2, .8, 1.9); hit('back', 'body', -2.4, 5.3, -.6, 1, 1.9, 1.3); hit('tail', 'tail', .7, 2.3, -3.2, .8, .6, .8);

    this.t = 0; this.alive = 1; this.aliveTo = 1; this.look = new THREE.Vector2(); this.lookTo = new THREE.Vector2(); this.acts = []; this.blinkAt = 2.4; this.waveAt = 4;
    this.style = 0; this.ink = 1;
    this.resetCompression();
  }
  resetCompression() {
    this.pressed = false;
    this.pressTime = this.compression = this.compressionSpeed = 0;
  }
  setPressed(pressed) {
    // Give even a tap between render frames enough time to deform the toy.
    if (pressed && !this.pressed) this.pressTime = .075;
    this.pressed = !!pressed;
  }
  stepCompression(dt) {
    if (!this.pressed && !this.pressTime && !this.compression && !this.compressionSpeed) return;
    for (let left = Math.min(dt, 1); left > 0; left -= 1/240) {
      const h = Math.min(left, 1/240);
      const held = this.pressed || this.pressTime > 0;
      const target = held ? 1 : 0, damping = held ? 36 : 23;
      this.compressionSpeed += (625 * (target - this.compression) - damping * this.compressionSpeed) * h;
      this.compression += h * this.compressionSpeed;
      this.pressTime = Math.max(0, this.pressTime - h);
      if (Math.abs(target - this.compression) + Math.abs(this.compressionSpeed) < .001) {
        this.compression = target;
        this.compressionSpeed = 0;
        break;
      }
    }
  }
  setFinish(i, instant) {
    i = i === 1 ? 1 : 0;
    const u = this.mat.userData.u, l = this.line.userData.u;
    if (i === this.style && !instant) return;
    u.uA.value = this.style; u.uB.value = i; l.uFrom.value = this.style === 1 ? 1 : 0; this.hullOn = [this.style === 1, i === 1];
    u.uSweep.value = instant ? 99 : -1.5; this.style = i; if (instant) { u.uA.value = i; }
  }
  play(name) { if (!this.acts.some(a => a.n === name && a.t < a.d * .7)) this.acts.push({ n: name, t: 0, d: { wave: 2.6, trumpet: 2.6, jump: 1.25, dance: 5.6, giggle: 1.3, flap: 1.4, boing: 1.1, nod: 1.1, shy: 1.3, five: 1.1, wag: 1.4 }[name] }); }
  poseAt(fn) { this.freeze = fn; }

  update(dt, softness = 1) {
    const { b } = this, S = Math.sin, u = this.mat.userData.u, l = this.line.userData.u;
    if (softness === 0) this.resetCompression();
    else this.stepCompression(dt);
    this.alive += (this.aliveTo - this.alive) * Math.min(1, dt * 5);
    this.t += dt; const t = this.t, A = this.alive;
    // finish sweep
    if (u.uSweep.value < 14.5) { u.uSweep.value += dt * 9.5; if (u.uSweep.value >= 14.5) u.uA.value = u.uB.value; }
    const swept = u.uSweep.value >= 14.5, sw = u.uSweep.value; l.uSweep.value = sw;
    const from = this.hullOn?.[0], to = this.hullOn?.[1];
    this.hull.visible = this.hair.children[1].visible = !!(to || (from && !swept));
    l.uW.value = .055; if (this.hull.visible && from !== to) l.uFrom.value = from ? 1 : 0;
    if (from && to) { l.uFrom.value = 0; }
    u.uInk.value += (this.ink - u.uInk.value) * Math.min(1, dt * 8);

    const r = {}; for (const k in b) r[k] = [0, 0, 0];
    const p = { y: 0, sx: 1, sy: 1, ry: 0, bs: 1 };
    const add = (k, x, y, z) => { r[k][0] += x; r[k][1] += y; r[k][2] += z; };
    const squeeze = this.compression * softness, lag = this.compressionSpeed * softness / 12;
    add('earL', 0, .105*squeeze + .08*lag, .036*squeeze);
    add('earR', 0, -.105*squeeze - .08*lag, -.036*squeeze);
    add('t1', -.07*squeeze + .025*lag, 0, 0);
    add('t3', -.045*squeeze + .065*lag, 0, 0);
    add('hand', 0, 0, -.08*squeeze + .05*lag);
    // idle life
    p.bs += S(t * 1.7) * .006 * A;
    add('body', 0, 0, S(t * .85) * .012 * A);
    add('head', S(t * 1.1) * .012 * A, 0, S(t * .85 + .6) * .022 * A);
    add('earL', 0, (S(t * 1.25) * .06 + .02) * A, 0); add('earR', 0, -(S(t * 1.25 + .25) * .06 + .02) * A, 0);
    ['t0', 't1', 't2', 't3', 't4'].forEach((k, i) => add(k, S(t * 1.1 - i * .5) * .014 * A, 0, S(t * 1.3 - i * .55) * .022 * A));
    add('arm', 0, 0, S(t * 1.3) * .02 * A); add('hand', 0, 0, S(t * 1.3 - .6) * .04 * A);
    add('tail', 0, S(t * 2.1) * .3 * A, S(t * 2.1 + .8) * .12 * A);
    let hairZ = S(t * 1.9) * .03 * A, blink = 0, lookX = this.lookTo.x, lookY = this.lookTo.y;
    if (A > .5) {
      if (t > this.blinkAt) { const q = (t - this.blinkAt) / .24; blink = q < 1 ? S(q * Math.PI) : 0; if (q >= 1) this.blinkAt = t + 2 + Math.random() * 3.4; }
      if (t > this.waveAt) { if (!this.acts.length) this.play('wave'); this.waveAt = t + 8 + Math.random() * 5; }
    } else { this.blinkAt = t + 1.5; this.waveAt = t + 3; }
    // gestures
    for (const a of this.acts) {
      a.t += dt; const q = Math.min(1, a.t / a.d), e = Math.min(1, q * 7, (1 - q) * 5), en = e * e * (3 - 2 * e), w = a.t;
      if (a.n === 'wave') { add('arm', 0, 0, (S(w * 8.4) * .13 + .02) * en); add('hand', 0, S(w * 8.4 - .5) * .12 * en, (S(w * 8.4 - .7) * .26) * en); add('head', 0, 0, -.05 * en); add('body', 0, 0, S(w * 8.4) * .012 * en); }
      if (a.n === 'five') { const k = S(Math.min(1, w / .5) * Math.PI); add('arm', .35 * k, 0, 0); add('hand', .3 * k, 0, 0); add('body', .05 * k, 0, 0); }
      if (a.n === 'trumpet') {
        const c = [.62, .5, .42, .3, -.12]; ['t0', 't1', 't2', 't3', 't4'].forEach((k, i) => add(k, -(c[i] + S(w * 26 - i) * .022 + S(w * 5 - i * .6) * .05) * en, 0, 0));
        add('head', -.13 * en, 0, 0); add('body', -.035 * en, 0, 0); add('earL', 0, .34 * en + S(w * 14) * .05 * en, 0); add('earR', 0, -.34 * en - S(w * 14) * .05 * en, 0); lookY += .16 * en;
      }
      if (a.n === 'flap') { const f = S(w * 13) * .42 * en; add('earL', 0, .12 * en + f, 0); add('earR', 0, -.12 * en - f, 0); add('head', 0, 0, S(w * 13) * .03 * en); }
      if (a.n === 'giggle') { const f = S(w * 21) * en * (1 - q * .5); p.sx += f * .028; p.sy -= f * .028; add('body', 0, 0, f * .025); add('head', .05 * en, 0, S(w * 21 + 1) * .035 * en); add('t2', 0, 0, S(w * 18) * .06 * en); blink = Math.max(blink, .62 * en); }
      if (a.n === 'jump') {
        const k = q < .22 ? -S(q / .22 * Math.PI) : 0, f = q > .2 && q < .72 ? S((q - .2) / .52 * Math.PI) : 0, d = q > .72 ? S((q - .72) / .28 * Math.PI * 2) * (1 - q) * 3 : 0;
        p.y += f * 2.6; const sq = k * .12 - d * .1 + f * .05; p.sy += sq; p.sx -= sq * .6;
        add('earL', 0, -f * .3 + d * .3, f * .16); add('earR', 0, f * .3 - d * .3, -f * .16); add('arm', 0, 0, f * .14); add('t1', -f * .3, 0, 0); add('t3', -f * .25, 0, 0); hairZ += d * .3;
      }
      if (a.n === 'dance') {
        const m = w * 6.4, g = Math.abs(S(m)); p.y += g * .42 * en; p.sy += (g - .5) * .045 * en; p.sx -= (g - .5) * .03 * en;
        p.ry += S(m * .5) * .34 * en; add('body', 0, 0, S(m) * .085 * en); add('head', 0, S(m * .5 + 1) * .12 * en, -S(m) * .13 * en);
        add('arm', 0, 0, S(m + .5) * .2 * en); add('hand', 0, 0, S(m) * .25 * en); add('earL', 0, S(m * 2) * .2 * en, 0); add('earR', 0, -S(m * 2) * .2 * en, 0);
        ['t0', 't1', 't2', 't3', 't4'].forEach((k, i) => add(k, -.08 * en, 0, S(m - i * .55) * .12 * en)); add('tail', 0, S(m) * .5 * en, 0);
      }
      if (a.n === 'boing') hairZ += S(w * 24) * .55 * Math.exp(-w * 3.4);
      if (a.n === 'nod') add('head', S(w * 9) * .07 * en, 0, 0);
      if (a.n === 'wag') add('tail', 0, S(w * 16) * .7 * en, 0);
      if (a.n === 'shy') { add('head', .09 * en, .16 * en, -.09 * en); blink = Math.max(blink, S(Math.min(1, w / .9) * Math.PI)); lookY -= .1 * en; }
    }
    this.acts = this.acts.filter(a => a.t < a.d);
    // gaze: eyes lead, head follows a little
    const f = Math.min(1, dt * 7); this.look.x += (lookX * A - this.look.x) * f; this.look.y += (lookY * A - this.look.y) * f;
    u.uLook.value.set(this.look.x * .2, this.look.y * (this.look.y > 0 ? .26 : .1)); add('head', -this.look.y * .05, this.look.x * .1, 0); u.uBlink.value = blink;

    for (const k in b) b[k].rotation.set(r[k][0], r[k][1], r[k][2]);
    const sx = 1 + (p.sx - 1) * softness, sy = 1 + (p.sy - 1) * softness;
    b.root.position.y = p.y; b.root.scale.set(sx, sy, sx); b.root.rotation.y = p.ry;
    // Preserve volume as the torso compresses. The head inherits that scale,
    // so compensate at its joint to keep the face a little firmer.
    const torsoY = 1 - .12*squeeze, torsoXZ = 1 / Math.sqrt(torsoY);
    const headY = (1 - .045*squeeze) / torsoY, headXZ = 1 / Math.sqrt(headY);
    b.body.scale.set(torsoXZ, torsoY, torsoXZ).multiplyScalar(1 + (p.bs - 1) * softness);
    b.head.scale.set(headXZ, headY, headXZ);
    this.hair.rotation.z = hairZ;
  }
}
