import * as THREE from 'three';
import { ballSize, DUEL_DURATION, planDuels, RIVAL_SHARES } from '../core/duel';
import type { Game } from '../core/game';
import type { Level } from '../core/types';
import { createBall, RADIUS, type Flag } from './ball';
import { createLabel } from './label';

type Ball = ReturnType<typeof createBall>;

/** Urutan sama dengan RIVAL_SHARES: Italia, Prancis, lalu Jerman. */
const RIVALS: { flag: Flag; x: number; z: number }[] = [
  { flag: { colors: ['#009246', '#ffffff', '#ce2b37'], vertical: true }, x: 1.5, z: 5 },
  { flag: { colors: ['#0055a4', '#ffffff', '#ef4135'], vertical: true }, x: -1.5, z: 10 },
  { flag: { colors: ['#111111', '#dd0000', '#ffce00'], vertical: false }, x: 1.2, z: 16 },
];

// Tahapan satu duel, sebagai pecahan dari DUEL_DURATION.
const DASH_END = 0.35;
const CLANGS = [0.38, 0.54];
const KNOCK = 0.7;
const SPARKS = 18;

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
const smooth = (n: number) => n * n * (3 - 2 * n);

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

export function createArena(
  scene: THREE.Scene,
  player: Ball,
  level: Level,
  sound: { clang(): void; boom(): void },
) {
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

  const rivals = RIVALS.map((rival, i) => {
    const strength = Math.round(level.bossNumber * RIVAL_SHARES[i]!);
    const ball = createBall(rival.flag);
    ball.setSize(ballSize(strength));
    const sword = createSword();
    const facing = rival.x < 0 ? -1 : 1;
    sword.position.set(-facing * (RADIUS * ball.size + 0.15), RADIUS * ball.size + 0.15, 0.3);
    const label = createLabel(1.8, 0.85);
    label.set(String(strength));
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: label.texture }));
    sprite.scale.set(1.8, 0.85, 1);
    sprite.position.y = 1.5 + RADIUS * ball.size;
    ball.group.add(sword, sprite);
    scene.add(ball.group);
    return { ...rival, ball, sword, sprite, facing };
  });

  const playerSword = createSword();
  player.group.add(playerSword);

  const sparks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.2, 0.2, 0.7),
    new THREE.MeshBasicMaterial({ color: 0xffd21f }),
    SPARKS,
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const spark = new THREE.Object3D();

  let time = 0;
  let played = 0;

  return {
    /** Mengembalikan geseran kamera: maju mengikuti duel, dan guncangan saat pedang beradu. */
    sync(game: Game, dt: number): { advance: number; shake: number } {
      if (game.phase !== 'paused') time += dt;
      const duels = planDuels(game.number, level.bossNumber);
      const elapsed = game.bossTime / DUEL_DURATION;
      const current = Math.min(Math.floor(elapsed), duels.length - 1);
      const p = clamp01(elapsed - current);
      const fighting = game.bossTime > 0;
      const clashing = fighting && p >= DASH_END && p < KNOCK;

      // Posisi pemain di depan lawan ke-i, relatif terhadap garis finis.
      // Berdiri menyamping dari lawan supaya bola yang besar tidak menutupinya.
      const spot = (i: number) => {
        const rival = rivals[i]!;
        return { x: rival.x - Math.sign(rival.x) * 2.4, z: rival.z - 0.8 };
      };
      const from = current === 0 ? { x: game.x, z: 0 } : spot(current - 1);
      const to = spot(current);
      const dash = fighting ? smooth(clamp01(p / DASH_END)) : 0;
      const x = THREE.MathUtils.lerp(from.x, to.x, dash);
      const forward = THREE.MathUtils.lerp(from.z, to.z, dash);
      const lost = fighting && !duels[current]!.win ? clamp01((p - KNOCK) / (1 - KNOCK)) : 0;
      const cheering = game.phase === 'won';
      // Pedang dipegang di sisi yang menghadap lawan.
      const hand = fighting && rivals[current]!.x < to.x ? -1 : 1;

      player.group.position.set(
        x - hand * lost * 1.2,
        Math.sin(dash * Math.PI) * (dash < 1 ? 1.4 : 0) +
          Math.sin(lost * Math.PI) * 2.5 +
          (cheering ? Math.abs(Math.sin(time * 6)) * 0.9 : 0),
        -(game.z + forward - lost * 3.5),
      );
      player.group.rotation.z = lost * 2.6;

      playerSword.visible = game.z > level.bossZ - 60;
      playerSword.position.set(hand * (RADIUS * player.size + 0.15), RADIUS * player.size + 0.15, 0.3);
      playerSword.rotation.z = -hand * (clashing ? Math.sin(time * 28) * 1.1 + 0.3 : 0.4);

      rivals.forEach((rival, i) => {
        const duel = duels[i];
        const q = clamp01(elapsed - i);
        const out = duel?.win ? clamp01((q - KNOCK) / (1 - KNOCK)) : 0;
        const active = fighting && i === current && clashing;
        const victory = fighting && duel && !duel.win && q > KNOCK;
        rival.ball.bounce(time * (victory ? 9 : 4) + i);
        rival.ball.group.position.set(
          rival.x + rival.facing * out * 7,
          Math.sin(out * Math.PI * 0.85) * 4,
          -(level.bossZ + rival.z + out * 5),
        );
        rival.ball.group.rotation.z = -rival.facing * out * 7;
        rival.ball.group.visible = out < 1;
        rival.sword.rotation.z =
          -rival.facing * (active ? -0.3 + Math.sin(time * 28) * 1.1 : 0.5 + Math.sin(time * 9 + i * 2) * 0.6);
        rival.sprite.visible = out === 0;
      });

      // Percikan menyembur dari titik temu pedang.
      const burst = fighting ? (p - CLANGS[0]!) / (KNOCK + 0.1 - CLANGS[0]!) : -1;
      sparks.visible = burst >= 0 && burst < 1;
      if (sparks.visible) {
        const wave = (burst * 2) % 1;
        const centerX = (to.x + rivals[current]!.x) / 2;
        const centerZ = -(level.bossZ + to.z + 0.4);
        for (let i = 0; i < SPARKS; i++) {
          const angle = (i / SPARKS) * Math.PI * 2;
          const reach = wave * (1.6 + (i % 3) * 0.5);
          spark.position.set(centerX + Math.cos(angle) * reach, 1.4 + Math.sin(angle) * reach, centerZ);
          spark.lookAt(centerX, 1.4, centerZ);
          spark.scale.setScalar(1 - wave);
          spark.updateMatrix();
          sparks.setMatrixAt(i, spark.matrix);
        }
        sparks.instanceMatrix.needsUpdate = true;
      }

      if (!fighting) played = 0;
      else {
        const stages = [...CLANGS, KNOCK];
        const reached = current * stages.length + stages.filter((at) => p >= at).length;
        if (reached > played) {
          if (p >= KNOCK) sound.boom();
          else sound.clang();
          played = reached;
        }
      }

      return {
        advance: forward,
        shake: clashing || (lost > 0 && lost < 1) ? Math.sin(time * 70) * 0.12 : 0,
      };
    },
  };
}
