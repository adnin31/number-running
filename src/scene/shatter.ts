import * as THREE from 'three';

const COLUMNS = 6;
const ROWS = 5;
const DURATION = 0.9;
const GRAVITY = 9;

interface Shard {
  corners: THREE.Vector3[];
  center: THREE.Vector3;
  velocity: THREE.Vector3;
  axis: THREE.Vector3;
  spin: number;
}

/** Memecah satu panel gerbang menjadi kepingan segitiga. Satu mesh, dipakai ulang. */
export function createShatter(scene: THREE.Scene, width: number, height: number, speed: number) {
  const count = COLUMNS * ROWS * 2 * 3;
  const positions = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const uvs = new THREE.BufferAttribute(new Float32Array(count * 2), 2);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', positions);
  geometry.setAttribute('uv', uvs);
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  scene.add(mesh);

  let shards: Shard[] = [];
  let age = 0;
  const point = new THREE.Vector3();
  const random = (spread: number) => (Math.random() - 0.5) * spread;

  function write() {
    shards.forEach((shard, i) => {
      shard.corners.forEach((corner, j) => {
        point
          .copy(corner)
          .applyAxisAngle(shard.axis, shard.spin * age)
          .add(shard.center)
          .addScaledVector(shard.velocity, age);
        point.y -= (GRAVITY * age * age) / 2;
        positions.setXYZ(i * 3 + j, point.x, point.y, point.z);
      });
    });
    positions.needsUpdate = true;
  }

  return {
    burst(texture: THREE.Texture, origin: THREE.Vector3) {
      // Titik grid digeser acak supaya retakannya tidak kotak-kotak.
      const grid = Array.from({ length: ROWS + 1 }, (_, r) =>
        Array.from({ length: COLUMNS + 1 }, (_, c) => ({
          u: c / COLUMNS + (c > 0 && c < COLUMNS ? random(0.7 / COLUMNS) : 0),
          v: r / ROWS + (r > 0 && r < ROWS ? random(0.7 / ROWS) : 0),
        })),
      );
      shards = [];
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLUMNS; c++) {
          const a = grid[r]![c]!;
          const b = grid[r]![c + 1]!;
          const d = grid[r + 1]![c]!;
          const e = grid[r + 1]![c + 1]!;
          for (const triangle of [
            [a, b, e],
            [a, e, d],
          ]) {
            const points = triangle.map(
              ({ u, v }) => new THREE.Vector3((u - 0.5) * width, (v - 0.5) * height, 0),
            );
            const middle = points
              .reduce((sum, p) => sum.add(p), new THREE.Vector3())
              .divideScalar(3);
            triangle.forEach(({ u, v }, j) => uvs.setXY(shards.length * 3 + j, u, v));
            shards.push({
              corners: points.map((p) => p.sub(middle)),
              center: middle.clone().add(origin),
              // Ikut maju searah pemain supaya kepingan sempat terlihat.
              velocity: new THREE.Vector3(
                middle.x * 3 + random(2),
                middle.y * 3 + 2 + random(2),
                -speed * 1.1 + random(4),
              ),
              axis: new THREE.Vector3(random(1), random(1), random(1)).normalize(),
              spin: random(16),
            });
          }
        }
      }
      uvs.needsUpdate = true;
      material.map = texture;
      material.opacity = 1;
      material.needsUpdate = true;
      age = 0;
      mesh.visible = true;
      write();
    },
    update(dt: number) {
      if (!mesh.visible) return;
      age += dt;
      if (age >= DURATION) {
        mesh.visible = false;
        return;
      }
      material.opacity = Math.min(1, (1 - age / DURATION) * 2);
      write();
    },
    clear() {
      mesh.visible = false;
    },
  };
}
