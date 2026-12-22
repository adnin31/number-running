import * as THREE from 'three';
import { BOSS_DURATION, type Game } from '../core/game';
import type { Level } from '../core/types';
import { createBall, type Flag } from './ball';
import { createLabel } from './label';

/** Lawan di garis akhir. Yang terkuat (share 1) memakai bossNumber dari level. */
const RIVALS: { flag: Flag; share: number; x: number; z: number }[] = [
  { flag: { colors: ['#111111', '#dd0000', '#ffce00'], vertical: false }, share: 1, x: 0, z: 8 },
  { flag: { colors: ['#0055a4', '#ffffff', '#ef4135'], vertical: true }, share: 0.8, x: -2.2, z: 4.5 },
  { flag: { colors: ['#009246', '#ffffff', '#ce2b37'], vertical: true }, share: 0.6, x: 2.2, z: 4.5 },
];

function createSword() {
  const sword = new THREE.Group();
  const metal = new THREE.MeshPhongMaterial({ color: 0xdfe6ee, shininess: 90 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a5a2b });
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.06), metal);
  blade.position.y = 0.72;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.12), wood);
  guard.position.y = 0.15;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), wood);
  sword.add(blade, guard, grip);
  return sword;
}

export function createArena(scene: THREE.Scene, player: THREE.Object3D, level: Level) {
  const finish = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.75, 0.02, 0.75),
    new THREE.MeshBasicMaterial({ color: 0x10233f }),
    8,
  );
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < finish.count; i++) {
    finish.setMatrixAt(
      i,
      matrix.makeTranslation(-2.625 + i * 0.75, 0.02, -level.bossZ - 1 - (i % 2) * 0.75),
    );
  }
  scene.add(finish);

  const rivals = RIVALS.map((rival) => {
    const ball = createBall(rival.flag);
    const sword = createSword();
    // Lawan di kiri memegang pedang ke arah tengah, begitu juga yang di kanan.
    const facing = rival.x < 0 ? -1 : 1;
    sword.position.set(-facing * 0.75, 0.8, 0.3);
    const label = createLabel(1.8, 0.85);
    label.set(String(Math.round(level.bossNumber * rival.share)));
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: label.texture }));
    sprite.scale.set(1.8, 0.85, 1);
    sprite.position.y = 2.2;
    ball.group.add(sword, sprite);
    scene.add(ball.group);
    return { ...rival, ball, sword, sprite, facing };
  });

  const playerSword = createSword();
  playerSword.position.set(0.8, 0.8, 0.3);
  player.add(playerSword);

  const spark = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.35),
    new THREE.MeshBasicMaterial({ color: 0xffe45c, wireframe: true }),
  );
  scene.add(spark);

  let time = 0;

  return {
    sync(game: Game, dt: number) {
      if (game.phase !== 'paused') time += dt;
      const t = game.bossTime / BOSS_DURATION;
      const charge = Math.min(1, t * 2);
      // Paruh kedua: yang kalah terpental.
      const knock = Math.max(0, t - 0.55) / 0.45;
      const playerWins = game.number >= level.bossNumber;

      rivals.forEach((rival, i) => {
        const beaten = playerWins || rival.share < 1;
        const out = beaten ? knock : 0;
        rival.ball.bounce(time * 4 + i);
        rival.ball.group.position.set(
          rival.x * (1 - charge * 0.25) + rival.facing * out * 4,
          Math.sin(out * Math.PI) * 2.5,
          -(level.bossZ + rival.z + out * 3),
        );
        rival.ball.group.rotation.z = -rival.facing * out * 3;
        rival.sword.rotation.z = -rival.facing * (0.5 + Math.sin(time * 9 + i * 2) * 0.8);
        rival.sprite.visible = out === 0;
      });

      playerSword.visible = game.z > level.bossZ - 60;
      playerSword.rotation.z = game.phase === 'bossFight' ? Math.sin(time * 14) * 0.9 - 0.3 : -0.4;
      const out = playerWins ? 0 : knock;
      const forward = charge * 1.5 - out * 3;
      player.position.x = game.x * (1 - charge);
      player.position.y = Math.sin(out * Math.PI) * 2;
      player.position.z = -(game.z + forward);
      player.rotation.z = out * 2.5;

      // Percikan saat pedang beradu, sebelum ada yang terpental.
      spark.visible = game.z > level.bossZ - 60 && knock === 0 && Math.sin(time * 18) > 0;
      spark.position.set(Math.sin(time * 5) > 0 ? -1 : 1, 1.5, -(level.bossZ + 5.5));
      spark.rotation.set(time * 7, time * 9, 0);
    },
  };
}
