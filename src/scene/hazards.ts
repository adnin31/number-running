import * as THREE from 'three';
import { DEATH_DURATION, type Game } from '../core/game';
import type { Level, ObstacleType } from '../core/types';

const SIDE_X = { left: -1.5, right: 1.5 } as const;

interface Hazard {
  group: THREE.Group;
  animate(time: number): void;
}

const lambert = (color: number, extra: THREE.MeshLambertMaterialParameters = {}) =>
  new THREE.MeshLambertMaterial({ color, ...extra });
const flat = (color: number, extra: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color, ...extra });

function disc(radius: number, material: THREE.Material, y: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(radius, 32), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y;
  return mesh;
}

/** Butiran yang berulang-ulang dipakai untuk lava, debu, dan gelembung. */
function particles(count: number, size: number, color: number) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(size, 0), flat(color), count);
  mesh.frustumCulled = false;
  const dummy = new THREE.Object3D();
  return {
    mesh,
    update(place: (i: number, phase: number, out: THREE.Vector3) => number, time: number) {
      for (let i = 0; i < count; i++) {
        const phase = (time * 0.8 + i / count) % 1;
        dummy.scale.setScalar(place(i, phase, dummy.position));
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function tornado(): Hazard {
  const group = new THREE.Group();
  const material = lambert(0x7d8a9c, { transparent: true, opacity: 0.85 });
  const rings = Array.from({ length: 9 }, (_, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2 + i * 0.13, 0.13, 8, 20), material);
    ring.position.y = 0.2 + i * 0.36;
    group.add(ring);
    return ring;
  });
  const debris = particles(16, 0.1, 0x6b5a48);
  group.add(debris.mesh);
  return {
    group,
    animate(time) {
      rings.forEach((ring, i) => {
        ring.position.x = Math.sin(time * 6 + i * 0.7) * 0.05 * i;
        ring.position.z = Math.cos(time * 6 + i * 0.7) * 0.05 * i;
        ring.rotation.set(Math.PI / 2 + Math.sin(time * 9 + i) * 0.12, 0, time * 12);
      });
      debris.update((i, phase, out) => {
        const angle = time * 7 + i * 2.4;
        const radius = 0.4 + phase * 1.1;
        out.set(Math.cos(angle) * radius, phase * 3.3, Math.sin(angle) * radius);
        return 1;
      }, time);
    },
  };
}

function volcano(): Hazard {
  const group = new THREE.Group();
  const mountain = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.4, 1.8, 14), lambert(0x6d4630));
  mountain.position.y = 0.9;
  const crater = disc(0.48, flat(0xff5a00), 1.81);
  const lava = [-0.5, 0.35, 1.4].map((angle) => {
    const stream = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2, 0.08), flat(0xff6d00));
    stream.position.set(Math.sin(angle) * 0.93, 0.92, Math.cos(angle) * 0.93);
    stream.rotation.order = 'YXZ';
    stream.rotation.set(-0.46, angle, 0);
    return stream;
  });
  const sparks = particles(26, 0.16, 0xff8c1a);
  group.add(mountain, crater, ...lava, sparks.mesh);
  return {
    group,
    animate(time) {
      sparks.update((i, phase, out) => {
        const angle = i * 2.4;
        const spread = phase * (0.4 + (i % 5) * 0.22);
        out.set(Math.cos(angle) * spread, 1.8 + phase * 5 - phase * phase * 4, Math.sin(angle) * spread);
        return 1 - phase * 0.7;
      }, time);
    },
  };
}

function hole(): Hazard {
  const group = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.14, 6, 14), lambert(0x6b5a78));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.04;
  group.add(disc(1.32, flat(0x2a1740), 0.02), disc(0.9, flat(0x05010a), 0.03), rim);
  return { group, animate: () => {} };
}

function flood(): Hazard {
  const group = new THREE.Group();
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.1, 5),
    lambert(0x1583e0, { transparent: true, opacity: 0.9 }),
  );
  water.position.y = 0.05;
  const geometry = new THREE.CylinderGeometry(0.25, 0.25, 2.9, 10);
  const waves = Array.from({ length: 4 }, () => {
    const wave = new THREE.Mesh(geometry, lambert(0x6fd0ff));
    wave.rotation.z = Math.PI / 2;
    group.add(wave);
    return wave;
  });
  const bubbles = particles(12, 0.11, 0xe6f8ff);
  group.add(water, bubbles.mesh);
  return {
    group,
    animate(time) {
      waves.forEach((wave, i) => {
        const phase = (time * 0.45 + i / waves.length) % 1;
        wave.position.set(0, 0.05, -2.3 + phase * 4.6);
        wave.scale.setScalar(1);
        wave.scale.x = wave.scale.z = 0.3 + Math.sin(phase * Math.PI) * 0.9;
        wave.scale.y = 1;
      });
      bubbles.update((i, phase, out) => {
        out.set(((i % 5) - 2) * 0.5, 0.1 + phase * 0.8, ((i % 3) - 1) * 1.3);
        return 1 - phase;
      }, time);
    },
  };
}

const BUILDERS: Record<ObstacleType, () => Hazard> = { tornado, volcano, hole, flood };

export function createHazards(scene: THREE.Scene, player: THREE.Object3D, level: Level) {
  const hazards = level.obstacles.map((obstacle) => {
    const hazard = BUILDERS[obstacle.type]();
    hazard.group.position.set(SIDE_X[obstacle.lane], 0, -obstacle.z);
    scene.add(hazard.group);
    return hazard;
  });
  let time = 0;

  return {
    /** Dipanggil setelah arena: saat celaka, posisi karakter diambil alih rintangan. */
    sync(game: Game, dt: number) {
      if (game.phase !== 'paused') time += dt;
      hazards.forEach((hazard, i) => {
        const ahead = level.obstacles[i]!.z - game.z;
        hazard.group.visible = ahead > -12 && ahead < 80;
        if (hazard.group.visible) hazard.animate(time);
      });

      player.scale.setScalar(1);
      player.rotation.x = player.rotation.y = 0;
      if (game.phase !== 'dying') return;

      const obstacle = level.obstacles[game.hitBy!]!;
      const t = Math.min(1, game.deathTime / DEATH_DURATION);
      const x = SIDE_X[obstacle.lane];
      const z = -obstacle.z;
      const pull = Math.min(1, t * 4);
      const startX = THREE.MathUtils.lerp(game.x, x, pull);

      switch (obstacle.type) {
        case 'tornado': {
          const angle = t * 22;
          player.position.set(
            startX + Math.cos(angle) * 1.1 * pull,
            t * t * 8,
            z + Math.sin(angle) * 1.1 * pull,
          );
          player.rotation.set(t * 14, t * 18, 0);
          player.scale.setScalar(1 - t * 0.5);
          break;
        }
        case 'volcano':
          player.position.set(startX + Math.sin(t * 3) * x, 1.8 + Math.sin(t * Math.PI * 0.9) * 6, z + t * 4);
          player.rotation.set(t * 12, 0, t * 9);
          break;
        case 'hole':
          player.position.set(startX, -t * t * 6, z);
          player.scale.setScalar(Math.max(0.1, 1 - t));
          player.rotation.z = t * 8;
          break;
        case 'flood':
          // Timbul-tenggelam dulu, lalu hilang ke bawah air.
          player.position.set(startX, Math.sin(t * 20) * 0.3 * (1 - t) - t * t * 2.6, z);
          player.rotation.z = Math.sin(t * 14) * 0.6;
          break;
      }
    },
  };
}
