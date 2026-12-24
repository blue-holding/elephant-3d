import * as THREE from 'three';

const V = THREE.Vector3;
const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;

// Bone numbers follow the skin weights in sculpt.js. The two ears are independent,
// while the five trunk bones and the two raised-arm bones each share a region.
const regions = [0, 1, 2, 3, 4, 5, 5, 5, 5, 5, 6, 6, 7];
const radius = [4.5, 4.65, 4.6, 4.7, 4.7, 4.9, 5.6, 3.25, 2.45];
const reach = [2.7, 3.1, 2.55, 4.0, 4.0, 4.8, 4.3, 3.1, 1.6];

function regionAt(geometry, vertex) {
  const { skinIndex, skinWeight } = geometry.attributes;
  if (!skinIndex) return 8;
  const influence = new Float32Array(8);
  for (let j = vertex * 4; j < vertex * 4 + 4; j++) {
    influence[regions[skinIndex.array[j]]] += skinWeight.array[j];
  }
  return influence.indexOf(Math.max(...influence));
}

function prepare(geometry) {
  const a = geometry.attributes;
  // The original buffers stay bound to the paint shader.
  for (const name of ['position','normal']) {
    geometry.setAttribute(name, a[name].clone().setUsage(THREE.DynamicDrawUsage));
  }
  return {
    geometry,
    position: a.position.array, normal: a.normal.array,
    rest: a.aRestPoint.array, restNormal: a.aRestNormal.array
  };
}

// Integrate gradients over adjacent triangles once per grip. This lets us
// rotate the smooth sculpted normals as the skin stretches without rebuilding
// a quarter of a million triangle normals every frame.
function surfaceGradient(index, p, weights) {
  const g = new Float32Array(weights.length * 4);
  for (let f = 0; f < index.length; f += 3) {
    const i = index[f], j = index[f+1], k = index[f+2];
    if (!(weights[i] || weights[j] || weights[k])) continue;
    const a = 3*i, b = 3*j, c = 3*k;
    const ax=p[b]-p[a], ay=p[b+1]-p[a+1], az=p[b+2]-p[a+2];
    const bx=p[c]-p[a], by=p[c+1]-p[a+1], bz=p[c+2]-p[a+2];
    const nx=ay*bz-az*by, ny=az*bx-ax*bz, nz=ax*by-ay*bx;
    const area = Math.sqrt(nx*nx+ny*ny+nz*nz);
    if (area < 1e-9) continue;
    const u=weights[j]-weights[i], v=weights[k]-weights[i];
    const x=u*bx-v*ax, y=u*by-v*ay, z=u*bz-v*az;
    const gx=(ny*z-nz*y)/area, gy=(nz*x-nx*z)/area, gz=(nx*y-ny*x)/area;
    for (let n = f; n < f+3; n++) {
      const q = 4*index[n];
      g[q]+=gx; g[q+1]+=gy; g[q+2]+=gz; g[q+3]+=area;
    }
  }
  return g;
}

function influence(surface, point, region, attached) {
  const { geometry, rest } = surface;
  const n = rest.length / 3, r = radius[region], weights = new Float32Array(n);
  const { skinWeight, skinIndex } = geometry.attributes;
  let count = 0;
  for (let i=0; i<n; i++) {
    const p=3*i, x=rest[p], y=rest[p+1], z=rest[p+2];
    const d2=(x-point.x)**2+(y-point.y)**2+(z-point.z)**2;
    if (d2 >= r*r) continue;
    let affinity = 0;
    if (skinIndex && region !== 8) {
      for (let j=i*4; j<i*4+4; j++) {
        const part = regions[skinIndex.array[j]];
        if (part === region) affinity += skinWeight.array[j];
      }
    } else affinity = 1;
    // Avoid moving the belly with the snout, or the ear with the waving hand.
    // The small common component keeps the transition at a joint continuous.
    const shared = region === 1 || region === 2 ? .32 : .065;
    let blend = smooth(affinity, 0, .78);
    // A broad transition at an appendage's root distributes strain away
    // from the narrow seam used by the animated skeleton.
    if (region === 3 || region === 4) {
      const side = region === 3 ? -x : x;
      blend = smooth(side,1.92,3.64) * (1-smooth(z,-.36,.54));
    } else if (region === 6) {
      blend = smooth(x + .38*(y-8),1.65,3.56) * smooth(z,-.55,.2) * smooth(x,2.12,2.88);
    } else if (region === 0) {
      blend = (1-smooth(y,.9,3.0)) * smooth(Math.sign(point.x)*x,-.25,.65);
    }
    const falloff = 1 - d2 / (r*r);
    let w = falloff * falloff * (shared + (1-shared)*blend);
    if (attached) {
      const socket = x*x+(y-11.93)**2+(z+.28)**2;
      w *= smooth(socket, .10, 2.1);
    } else if (region !== 0) w *= smooth(y, .03, 1.0);
    if (w > .00003) { weights[i]=w; count++; }
  }
  if (!count) return null;
  const grad = surfaceGradient(geometry.index.array, rest, weights);
  const data = new Float32Array(count * 5);
  for (let i=0, k=0; i<n; i++) {
    if (!weights[i]) continue;
    const j=4*i, area=grad[j+3] || 1;
    data[k++]=3*i; data[k++]=weights[i];
    data[k++]=grad[j]/area; data[k++]=grad[j+1]/area; data[k++]=grad[j+2]/area;
  }
  return data;
}

function deform(surface, field, move, softness) {
  const p = surface.position, n = surface.normal;
  // Scale the whole displacement, including flicks, depth and spring return.
  const x = move.x * softness, y = move.y * softness, z = move.z * softness;
  for (let k=0; k<field.length; k+=5) {
    const i=field[k], w=field[k+1];
    p[i]+=w*x;
    p[i+1]=Math.max(0, p[i+1]+w*y);
    p[i+2]+=w*z;
    const gx=field[k+2], gy=field[k+3], gz=field[k+4];
    const dot=n[i]*x+n[i+1]*y+n[i+2]*z;
    // Cofactor of I + move (x) grad(weight). Damp very tight folds.
    const det=Math.max(.12, 1+gx*x+gy*y+gz*z);
    const a=det*n[i]-gx*dot, b=det*n[i+1]-gy*dot, c=det*n[i+2]-gz*dot;
    const length=Math.sqrt(a*a+b*b+c*c) || 1;
    n[i]=a/length; n[i+1]=b/length; n[i+2]=c/length;
  }
}

export class Elastic {
  constructor(character) {
    this.mesh = character.mesh;
    this.tuft = character.hair.children[0];
    this.surfaces = [this.mesh.geometry, this.tuft.geometry].map(prepare);
    this.pulls = [];
    this.softness = 1;
    // Use the actual posed skin for pointer-down. Cache each skinned vertex once
    // for that cast instead of evaluating shared vertices for every triangle.
    const g = new THREE.BufferGeometry();
    g.setIndex(this.mesh.geometry.index);
    g.setAttribute('position', this.mesh.geometry.attributes.position.clone());
    g.boundingSphere = new THREE.Sphere(new V(0,6,0), 25);
    this.proxy = new THREE.Mesh(g, this.mesh.material);
    this.proxy.matrixAutoUpdate = false;
  }
  hit(ray) {
    const proxy = this.proxy, mesh = this.mesh;
    const p = proxy.geometry.attributes.position, v = new V();
    for (let i=0; i<p.count; i++) {
      mesh.getVertexPosition(i,v);
      p.setXYZ(i,v.x,v.y,v.z);
    }
    proxy.matrixWorld.copy(mesh.matrixWorld);
    const hit = ray.intersectObjects([proxy,this.tuft], false)[0];
    if (!hit) return null;
    const geo = hit.object === proxy ? mesh.geometry : this.tuft.geometry;
    const { a,b,c }=hit.face, bary=hit.barycoord;
    const i = !bary || (bary.x>=bary.y && bary.x>=bary.z) ? a : bary.y>=bary.z ? b : c;
    return {
      world: hit.point, region: regionAt(geo,i),
      rest: new V().fromBufferAttribute(geo.attributes.aRestPoint,i)
    };
  }
  start(id, hit, camera, attached) {
    // A released pull can keep bouncing while a new one is being dragged.
    if (this.pulls.length >= 5) {
      const old = this.pulls.findIndex(p => p.free);
      if (old < 0) return;
      this.pulls.splice(old, 1);
      this.apply();
    }
    const normal = camera.getWorldDirection(new V());
    this.pulls.push({
      id, hit, normal, plane: new THREE.Plane().setFromNormalAndCoplanarPoint(normal,hit.world),
      fields: this.surfaces.map(s => influence(s,hit.rest,hit.region,attached)),
      basis: new THREE.Matrix3().setFromMatrix4(this.mesh.matrixWorld).invert(),
      delta: new V(), pos: new V(), velocity: new V(), target: new V(),
      free: false, depth: 0, moved: false, attached
    });
  }
  move(id, ray, depth = 0) {
    const grip = this.pulls.find(p => !p.free && p.id===id);
    if (!grip) return;
    const point = ray.intersectPlane(grip.plane, new V());
    if (!point) return;
    grip.depth = clamp(grip.depth + depth, -.65, .65);
    grip.moved = true;
    grip.delta.copy(point).sub(grip.hit.world).addScaledVector(grip.normal,grip.depth).applyMatrix3(grip.basis);
  }
  release(id) {
    for (const p of this.pulls) {
      if (p.free || (id !== undefined && id !== p.id)) continue;
      // A quick flick can begin and end between two animation frames.
      if (p.moved && p.pos.lengthSq() < .0001 && p.delta.lengthSq() > .01) {
        p.velocity.copy(p.delta).multiplyScalar(12);
      }
      p.free = true;
      p.velocity.clampLength(0, 10);
    }
  }
  reset() {
    if (!this.pulls.length) return;
    this.pulls.length = 0;
    this.apply();
  }
  update(dt, softness) {
    const rescale = this.softness !== softness;
    this.softness = softness;
    if (!this.pulls.length) return;
    if (!softness) { this.reset(); return; }
    let changed = rescale;
    for (const p of this.pulls) {
      p.moved = false;
      const reachLimit = reach[p.hit.region] * 1.3;
      const n = p.delta.length();
      const target = p.target;
      if (p.free) target.set(0,0,0);
      else {
        // Increasing resistance keeps a long drag elastic at the limit.
        target.copy(p.delta).multiplyScalar(Math.tanh(n / reachLimit) * reachLimit / (n || 1));
        const floor = p.attached ? -1.25 : 0;
        target.y = Math.max(target.y, floor - p.hit.rest.y);
      }
      if (!p.free && p.pos.distanceToSquared(target)<1e-8 && p.velocity.lengthSq()<1e-6) continue;
      changed = true;
      const omega = p.free ? 20 - 8*softness : 46;
      const drag = p.free ? .59 - .23*softness : .87;
      for (let left=dt; left>0; left-=1/180) {
        const h=Math.min(1/180,left);
        p.velocity.multiplyScalar(1-2*drag*omega*h)
          .addScaledVector(target,omega*omega*h).addScaledVector(p.pos,-omega*omega*h);
        p.pos.addScaledVector(p.velocity,h);
      }
    }
    if (!changed) return;
    this.pulls = this.pulls.filter(p => !p.free || p.pos.lengthSq()>.00001 || p.velocity.lengthSq()>.001);
    this.apply();
  }
  apply() {
    this.surfaces.forEach((s,i) => {
      s.position.set(s.rest); s.normal.set(s.restNormal);
      for (const p of this.pulls) if (p.fields[i]) deform(s,p.fields[i],p.pos,this.softness);
      s.geometry.attributes.position.needsUpdate = true;
      s.geometry.attributes.normal.needsUpdate = true;
    });
  }
}
