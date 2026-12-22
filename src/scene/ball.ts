import * as THREE from 'three';

const RADIUS = 0.65;

function flagTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#e30613';
  context.fillRect(0, 0, 256, 128);
  context.fillStyle = '#ffffff';
  context.fillRect(0, 128, 256, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Bola bendera Indonesia. Tetap tegak (merah di atas) dan memantul saat maju. */
export function createBall() {
  const group = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS, 32, 24),
    new THREE.MeshPhongMaterial({ map: flagTexture(), shininess: 60, specular: 0x555555 }),
  );
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(RADIUS * 0.9, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow, ball);

  return {
    group,
    bounce(z: number) {
      const height = Math.abs(Math.sin(z * 1.2));
      ball.position.y = RADIUS + height * 0.22;
      // Gepeng sedikit saat menyentuh lantai.
      const squash = Math.max(0, 1 - height * 4) * 0.12;
      ball.scale.set(1 + squash, 1 - squash, 1 + squash);
      shadow.scale.setScalar(1 - height * 0.25);
    },
  };
}
