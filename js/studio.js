import * as THREE from 'three';

const PI = Math.PI;

export function studio() {
  // One continuous surface turns from floor into backdrop. Back faces
  // stay visible on the far side even when zoomed outside the cyclorama.
  const group = new THREE.Group();
  const profile = [new THREE.Vector2(0, 0)];
  const floorRadius = 2.5, curveRadius = 4.5;
  for (let i = 0; i <= 32; i++) {
    const a = i / 32 * PI / 2;
    profile.push(new THREE.Vector2(floorRadius + curveRadius * Math.sin(a), curveRadius * (1 - Math.cos(a))));
  }
  profile.push(new THREE.Vector2(floorRadius + curveRadius, 15));
  // Offset the seam by half a segment so it misses the front/back camera axes.
  const surface = new THREE.LatheGeometry(profile, 128).rotateY(PI / 128);
  const points = surface.attributes.position;
  const tint = new THREE.BufferAttribute(new Float32Array(points.count * 3), 3);
  const floor = new THREE.Color('#f8fbff'), wall = new THREE.Color('#c2dcf7'), c = new THREE.Color();
  for (let i = 0; i < points.count; i++) {
    c.lerpColors(floor, wall, THREE.MathUtils.smoothstep(points.getY(i), 0, curveRadius));
    tint.setXYZ(i, c.r, c.g, c.b);
  }
  surface.setAttribute('color', tint);
  const paper = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.BackSide });
  const backdrop = new THREE.Mesh(surface, paper);
  backdrop.receiveShadow = true;
  group.add(backdrop);

  return {
    group, paper,
    light: {
      day: { bg: '#e0edfa', key: ['#fff9f3', 2.55], hemi: ['#f5faff', '#d5e5f3', .85], env: .55, ex: 1 },
      night: { bg: '#182339', key: ['#e8f4ff', 1.65], hemi: ['#8dabde', '#43527d', .45], env: .26, ex: 1 }
    },
    key: [-2.4, 4.6, 3.6],
    box: { top: 4, wall: 1.5, floor: 1.1, tint: '#e5f1ff' },
  };
}

export function contact(parent) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const r = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  r.addColorStop(0, 'rgba(0,0,0,1)');
  r.addColorStop(.45, 'rgba(0,0,0,.55)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, 128, 128);
  const material = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas), color: '#04101a', transparent: true,
    opacity: .26, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.45, .95), material);
  shadow.position.set(0, .009, .04);
  shadow.rotation.x = -PI / 2;
  shadow.renderOrder = 1;
  parent.add(shadow);
  return shadow;
}
