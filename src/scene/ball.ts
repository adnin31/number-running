import * as THREE from 'three';

export const RADIUS = 0.65;

export interface Flag {
  colors: string[];
  /** true: garis tegak (Prancis, Italia); false: garis mendatar. */
  vertical: boolean;
}

export const INDONESIA: Flag = { colors: ['#e30613', '#ffffff'], vertical: false };

function flagTexture({ colors, vertical }: Flag): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  // Kamera melihat u = 0..0,5 (tengahnya 0,25), jadi garis tegak dipusatkan di sana.
  const edges = vertical
    ? [0, 0.19, 0.31, 0.75]
    : colors.length === 2
      ? [0, 0.5, 1]
      : [0, 0.39, 0.61, 1];
  colors.forEach((color, i) => {
    const from = edges[i]! * 256;
    const size = (edges[i + 1]! - edges[i]!) * 256;
    context.fillStyle = color;
    if (vertical) context.fillRect(from, 0, size, 256);
    else context.fillRect(0, from, 256, size);
  });
  if (vertical) {
    context.fillStyle = colors[0]!;
    context.fillRect(192, 0, 64, 256);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Bola bendera. Tetap tegak supaya benderanya terbaca, dan memantul saat maju. */
export function createBall(flag: Flag) {
  const group = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS, 32, 24),
    new THREE.MeshPhongMaterial({ map: flagTexture(flag), shininess: 60, specular: 0x555555 }),
  );
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(RADIUS * 0.9, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow, ball);

  let size = 1;

  return {
    group,
    get size() {
      return size;
    },
    setSize(next: number) {
      size = next;
    },
    bounce(z: number) {
      const height = Math.abs(Math.sin(z * 1.2));
      ball.position.y = RADIUS * size + height * 0.22;
      // Gepeng sedikit saat menyentuh lantai.
      const squash = Math.max(0, 1 - height * 4) * 0.12;
      ball.scale.set(size * (1 + squash), size * (1 - squash), size * (1 + squash));
      shadow.scale.setScalar(size * (1 - height * 0.25));
    },
  };
}
