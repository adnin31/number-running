import * as THREE from 'three';
import { sideOf, type Game } from '../core/game';
import { formatOperation } from '../core/numbers';
import type { Level } from '../core/types';
import { createLabel } from './label';
import { createShatter } from './shatter';

const SIDE_X = { left: -1.5, right: 1.5 } as const;
const PANEL = { width: 2.85, height: 2.4 } as const;
const POP_DURATION = 0.25;

/** Gerbang, rintangan, dan angka karakter. Dibuat sekali lalu dipakai ulang tiap ronde. */
export function createObjects(scene: THREE.Scene, player: THREE.Object3D, level: Level) {
  const panelGeometry = new THREE.PlaneGeometry(PANEL.width, PANEL.height);
  const textures: Record<'left' | 'right', THREE.Texture>[] = [];

  const panels: Record<'left' | 'right', THREE.Mesh>[] = [];
  level.gates.forEach((gate) => {
    const group = new THREE.Group();
    const pair = {} as Record<'left' | 'right', THREE.Texture>;
    const meshes = {} as Record<'left' | 'right', THREE.Mesh>;
    for (const side of ['left', 'right'] as const) {
      // Panel dan angkanya satu texture, supaya keduanya ikut pecah.
      const label = createLabel(PANEL.width, PANEL.height, 'rgba(37, 99, 235, 0.82)');
      label.set(formatOperation(gate[side]));
      pair[side] = label.texture;
      const panel = new THREE.Mesh(
        panelGeometry,
        new THREE.MeshBasicMaterial({ map: label.texture, transparent: true, depthWrite: false }),
      );
      panel.position.set(SIDE_X[side], PANEL.height / 2, 0);
      meshes[side] = panel;
      group.add(panel);
    }
    textures.push(pair);
    group.position.z = -gate.z;
    scene.add(group);
    panels.push(meshes);
  });

  const shatter = createShatter(scene, PANEL.width, PANEL.height, level.speed);
  const broken = level.gates.map(() => false);
  const passed = level.obstacles.map(() => false);
  const origin = new THREE.Vector3();

  const obstacleGeometry = new THREE.BoxGeometry(2.8, 0.9, 0.8);
  const obstacleMaterial = new THREE.MeshLambertMaterial({ color: 0xc62828 });
  const obstacles = level.obstacles.map((obstacle) => {
    const mesh = new THREE.Mesh(obstacleGeometry, obstacleMaterial);
    mesh.position.set(SIDE_X[obstacle.lane], 0.45, -obstacle.z);
    scene.add(mesh);
    return mesh;
  });

  const playerLabel = createLabel(2.4, 1.1);
  const sprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: playerLabel.texture, depthTest: false }),
  );
  sprite.scale.set(2.4, 1.1, 1);
  sprite.position.y = 2.25;
  sprite.renderOrder = 10;
  player.add(sprite);

  let pop = 0;
  let shownNumber = level.startNumber;

  return {
    sync(game: Game, dt: number) {
      const step = game.phase === 'paused' ? 0 : dt;
      shatter.update(step);
      // Hanya gerbang yang dipilih yang pecah; pasangannya tetap berdiri dan dilewati.
      panels.forEach((pair, i) => {
        const done = game.gatesDone[i]!;
        if (!done) {
          pair.left.visible = pair.right.visible = true;
        } else if (!broken[i]) {
          const side = sideOf(game.x);
          pair[side].visible = false;
          origin.set(SIDE_X[side], PANEL.height / 2, -level.gates[i]!.z);
          shatter.burst(textures[i]![side], origin);
        }
        broken[i] = done;
      });
      // Rintangan hanya hilang kalau tertabrak.
      obstacles.forEach((mesh, i) => {
        const done = game.obstaclesDone[i]!;
        if (!done) mesh.visible = true;
        else if (!passed[i]) mesh.visible = sideOf(game.x) !== level.obstacles[i]!.lane;
        passed[i] = done;
      });

      if (game.z === 0) {
        shatter.clear();
        pop = 0;
      } else if (game.number !== shownNumber) {
        pop = POP_DURATION;
      }
      shownNumber = game.number;
      pop = Math.max(0, pop - step);
      const scale = 1 + (pop / POP_DURATION) * 0.45;
      sprite.scale.set(2.4 * scale, 1.1 * scale, 1);
      playerLabel.set(String(game.number));
    },
  };
}
