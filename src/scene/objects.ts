import * as THREE from 'three';
import type { Game } from '../core/game';
import { formatOperation } from '../core/numbers';
import type { Level } from '../core/types';
import { createLabel } from './label';

const SIDE_X = { left: -1.5, right: 1.5 } as const;

/** Gerbang, rintangan, dan angka karakter. Dibuat sekali lalu dipakai ulang tiap ronde. */
export function createObjects(scene: THREE.Scene, player: THREE.Object3D, level: Level) {
  const panelGeometry = new THREE.PlaneGeometry(2.85, 2.4);
  const panelMaterial = new THREE.MeshBasicMaterial({
    color: 0x2563eb,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });
  const textGeometry = new THREE.PlaneGeometry(2.8, 1.75);

  const gates = level.gates.map((gate) => {
    const group = new THREE.Group();
    for (const side of ['left', 'right'] as const) {
      const panel = new THREE.Mesh(panelGeometry, panelMaterial);
      panel.position.set(SIDE_X[side], 1.2, 0);
      const label = createLabel(2.8, 1.75);
      label.set(formatOperation(gate[side]));
      const text = new THREE.Mesh(
        textGeometry,
        new THREE.MeshBasicMaterial({ map: label.texture, transparent: true }),
      );
      text.position.set(SIDE_X[side], 1.3, 0.02);
      group.add(panel, text);
    }
    group.position.z = -gate.z;
    scene.add(group);
    return group;
  });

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
  sprite.position.y = 1.5;
  sprite.renderOrder = 10;
  player.add(sprite);

  return {
    sync(game: Game) {
      gates.forEach((group, i) => (group.visible = !game.gatesDone[i]));
      obstacles.forEach((mesh, i) => (mesh.visible = !game.obstaclesDone[i]));
      playerLabel.set(String(game.number));
    },
  };
}
