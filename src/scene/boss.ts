import * as THREE from 'three';
import { BOSS_DURATION, type Game } from '../core/game';
import type { Level } from '../core/types';
import { createLabel } from './label';

const BOSS_GAP = 4;

export function createBoss(scene: THREE.Scene, level: Level) {
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.6, 1.4),
    new THREE.MeshLambertMaterial({ color: 0x6a1b9a }),
  );
  body.position.set(0, 1.3, -(level.bossZ + BOSS_GAP));

  const label = createLabel(2.8, 1.3);
  label.set(String(level.bossNumber));
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: label.texture }));
  sprite.scale.set(2.8, 1.3, 1);
  sprite.position.set(0, 3.5, -(level.bossZ + BOSS_GAP));
  scene.add(body, sprite);

  return {
    /** Karakter menerjang bos; yang kalah rebah di paruh kedua animasi. */
    sync(game: Game, player: THREE.Object3D) {
      const t = game.bossTime / BOSS_DURATION;
      const fall = Math.max(0, t - 0.5) * 2;
      const playerWins = game.number >= level.bossNumber;
      body.rotation.x = playerWins ? -fall * (Math.PI / 2) : 0;
      body.position.y = 1.3 - (playerWins ? fall * 0.6 : 0);
      sprite.visible = !(playerWins && fall > 0);
      const lunge = Math.min(1, t * 2);
      player.position.x = game.x * (1 - lunge);
      player.position.z = -(game.z + lunge * (BOSS_GAP - 1.2));
      player.rotation.x = playerWins ? 0 : fall * (Math.PI / 2);
    },
  };
}
