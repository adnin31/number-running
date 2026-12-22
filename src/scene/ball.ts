import * as THREE from 'three';

export const RADIUS = 0.65;

/** Bola bendera. Tetap tegak supaya benderanya terbaca, dan memantul saat maju. */
export function createBall(texture: THREE.Texture) {
  const group = new THREE.Group();
  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(RADIUS, 32, 24),
    new THREE.MeshPhongMaterial({ map: texture, shininess: 60, specular: 0x333333 }),
  );
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(RADIUS * 0.9, 24),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  // Dimiringkan supaya tengah bendera menghadap kamera yang melihat dari atas.
  ball.rotation.x = -0.5;
  group.add(shadow, ball);

  let size = 1;

  return {
    group,
    get size() {
      return size;
    },
    setFlag(next: THREE.Texture) {
      ball.material.map = next;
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
