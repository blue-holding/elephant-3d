import * as THREE from 'three';
import { SCALE } from './character.js';

// A small light tent visible only in the metal's reflections.
function reflections() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  for (const [p, c] of [[0,'#f9fbff'],[.26,'#53677d'],[.42,'#19212c'],[.51,'#151c26'],[.535,'#465569'],[.64,'#f5f9fe'],[.83,'#465769'],[1,'#c6cdd6']]) sky.addColorStop(p,c);
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,1024,512);
  for (const [x,y,w,h,c] of [[40,76,82,260,'#fff'],[158,120,44,210,'#101927'],[228,70,98,227,'#fff'],[398,137,45,216,'#fff'],[538,64,126,264,'#fff'],[722,118,61,168,'#fff'],[824,130,40,220,'#0b1423'],[896,86,65,200,'#f9fcff']]) {
    ctx.fillStyle = c;
    ctx.fillRect(x,y,w,h);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

// Two turns of flattened spring wire, with a narrow gap and capped ends.
function splitRing() {
  const pos = [], index = [], rows = 320, sides = 24;
  const round = v => Math.sign(v) * Math.pow(Math.abs(v), .72);
  for (let i = 0; i <= rows; i++) {
    const u = i / rows;
    const a = -.56 + u * Math.PI * 3.94;
    const x = Math.cos(a), y = Math.sin(a);
    for (let j = 0; j < sides; j++) {
      const t = Math.PI * 2 * j / sides;
      const r = .355 + .033 * round(Math.cos(t));
      pos.push(r * x, r * y, (u - .5) * .089 + .021 * round(Math.sin(t)));
      if (i === rows) continue;
      const b = i * sides + j, c = i * sides + (j + 1) % sides;
      index.push(b, b+sides, c, c, b+sides, c+sides);
    }
  }
  for (const start of [0, rows*sides]) {
    const k = pos.length / 3;
    pos.push(...pos.slice(3*start, 3*(start+sides)));
    for (let j = 1; j < sides-1; j++) {
      if (start) index.push(k, k+j+1, k+j);
      else index.push(k, k+j, k+j+1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

function ovalLink() {
  const r = .068, neck = .033;
  const top = new THREE.EllipseCurve(0,neck,r,r,0,Math.PI);
  const bottom = new THREE.EllipseCurve(0,-neck,r,r,Math.PI,Math.PI*2);
  const points = [...top.getPoints(24), ...bottom.getPoints(24)].map(p => new THREE.Vector3(p.x,p.y,0));
  const path = new THREE.CatmullRomCurve3(points,true);
  return new THREE.TubeGeometry(path, 96, .018, 16, true);
}

export class Keychain {
  constructor(character) {
    this.group = new THREE.Group();
    this.group.name = 'Elephant keychain';
    this.metal = new THREE.MeshStandardMaterial({
      metalness: 1, roughness: .135, envMap: reflections(), envMapIntensity: 1.15
    });
    this.targets = [];
    const add = (parent, name, geo, y, angle = 0) => {
      const m = new THREE.Mesh(geo, this.metal);
      m.name = name;
      m.castShadow = m.receiveShadow = true;
      m.rotation.y = angle;
      m.position.set(.002, y, -.036);
      this.targets.push(m);
      parent.add(m);
      return m;
    };
    const angle = -.48;
    add(this.group,'Split ring',splitRing(),2.499,angle);
    // The last link swings about the bottom of the fixed ring.
    this.pivot = new THREE.Group();
    this.pivot.position.set(.002,2.176,-.036);
    this.group.add(this.pivot);
    const pendant = new THREE.Group();
    pendant.position.copy(this.pivot.position).negate();
    this.pivot.add(pendant);
    const link = ovalLink();
    for (let i = 0; i < 3; i++) {
      add(pendant,'Chain link',link,1.762 + i * .166, angle + (i % 2 ? 0 : Math.PI/2));
    }
    add(pendant,'Eyelet',new THREE.TorusGeometry(.059,.015,18,64),1.635,angle);
    add(pendant,'Pin',new THREE.CylinderGeometry(.023,.026,.08,36),1.551);
    add(pendant,'Cap',new THREE.CylinderGeometry(.05,.073,.046,48),1.516);
    add(pendant,'Beaded edge',new THREE.TorusGeometry(.062,.009,12,48),1.507).rotation.x = Math.PI/2;
    this.ch = character;
    pendant.add(character.group);
    this.socket = new THREE.Vector3(.002,1.515,-.036);
    this.headPoint = this.socket.clone().divideScalar(SCALE).sub(new THREE.Vector3(...character.world.head));
    this.point = new THREE.Vector3();
    this.setAttached(true);
  }
  setAttached(attached) {
    this.attached = attached;
    for (const piece of this.targets) piece.visible = attached;
    this.angle = this.speed = 0;
    this.pivot.rotation.set(0, 0, 0);
    this.ch.group.position.set(0, 0, 0);
    // With no hardware the feet stay on the studio floor even during a squeeze.
    this.group.position.y = attached ? .18 : 0;
  }
  setMetal(name) {
    this.metal.color.set(name === 'gold' ? '#ffc05a' : '#cdd7df');
  }
  swing(direction = 1) {
    if (this.attached) this.speed = 2.25 * direction;
  }
  update(dt) {
    if (!this.attached) return;
    // Use small integration steps so the damped pendulum behaves at low frame rates too.
    for (let left = dt; left > 0; left -= 1/120) {
      const h = Math.min(1/120,left);
      this.speed -= (47 * Math.sin(this.angle) + 3.1 * this.speed) * h;
      this.angle += this.speed * h;
    }
    if (Math.abs(this.angle) + Math.abs(this.speed) < .0005) this.angle = this.speed = 0;
    this.pivot.rotation.set(-this.angle * .24, 0, this.angle);
    // Keep the eyelet seated on the head through each animated pose.
    const ch = this.ch;
    ch.group.position.set(0,0,0);
    this.point.copy(this.headPoint);
    ch.b.head.localToWorld(this.point);
    ch.group.parent.worldToLocal(this.point);
    ch.group.position.subVectors(this.socket,this.point);
  }
}
