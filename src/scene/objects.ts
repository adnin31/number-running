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

  const gates = level.gates.map((gate) => {
    const group = new THREE.Group();
    const pair = {} as Record<'left' | 'right', THREE.Texture>;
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
      group.add(panel);
    }
    textures.push(pair);
    group.position.z = -gate.z;
    scene.add(group);
    return group;
  });

  const shatter = createShatter(scene, PANEL.width, PANEL.height, level.speed);
  const broken = level.gates.map(() => false);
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
      gates.forEach((group, i) => {
        const done = game.gatesDone[i]!;
        group.visible = !done;
        if (done && !broken[i]) {
          const side = sideOf(game.x);
          origin.set(SIDE_X[side], PANEL.height / 2, group.position.z);
          shatter.burst(textures[i]![side], origin);
        }
        broken[i] = done;
      });
      obstacles.forEach((mesh, i) => (mesh.visible = !game.obstaclesDone[i]));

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
