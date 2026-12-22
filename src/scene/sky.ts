import * as THREE from 'three';

export function skyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const context = canvas.getContext('2d')!;
  const gradient = context.createLinearGradient(0, 0, 0, 256);
  gradient.addColorStop(0, '#1f6fe0');
  gradient.addColorStop(0.35, '#8fd0ff');
  gradient.addColorStop(0.6, '#d9f1ff');
  gradient.addColorStop(1, '#5aaeed');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 2, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function cloudTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const context = canvas.getContext('2d')!;
  for (const [x, y, r] of [
    [70, 100, 48],
    [120, 72, 58],
    [175, 92, 50],
    [128, 108, 50],
    [210, 108, 34],
    [40, 112, 30],
  ] as const) {
    const gradient = context.createRadialGradient(x, y, r * 0.35, x, y, r);
    gradient.addColorStop(0, 'rgba(255,255,255,0.95)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Awan di bawah dan samping lintasan (satu draw call) plus rel emas di tepinya. */
export function createSky(scene: THREE.Scene, length: number): void {
  const rows = Math.ceil((length + 80) / 7);
  const clouds = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(9, 5.6),
    new THREE.MeshBasicMaterial({ map: cloudTexture(), transparent: true, depthWrite: false }),
    rows * 3,
  );
  const cloud = new THREE.Object3D();
  cloud.rotation.x = -0.5;
  // Angka acak semu yang tetap, supaya awannya sama tiap kali dimuat.
  const noise = (n: number) => Math.abs(Math.sin(n * 91.7) * 4375.5) % 1;
  for (let i = 0; i < clouds.count; i++) {
    const row = Math.floor(i / 3);
    const lane = (i % 3) - 1;
    cloud.position.set(
      lane === 0 ? (noise(i) - 0.5) * 10 : lane * (6 + noise(i) * 9),
      lane === 0 ? -9 - noise(i + 1) * 4 : -5 + noise(i + 2) * 4,
      15 - row * 7 - noise(i + 3) * 5,
    );
    cloud.scale.setScalar(0.6 + noise(i + 4) * 0.9);
    cloud.updateMatrix();
    clouds.setMatrixAt(i, cloud.matrix);
  }
  clouds.frustumCulled = false;
  scene.add(clouds);

  const rail = new THREE.BoxGeometry(0.18, 0.18, length + 60);
  const gold = new THREE.MeshLambertMaterial({ color: 0xffc531 });
  for (const x of [-3.05, 3.05]) {
    const mesh = new THREE.Mesh(rail, gold);
    mesh.position.set(x, 0.05, -(length + 60) / 2 + 15);
    scene.add(mesh);
  }
}
