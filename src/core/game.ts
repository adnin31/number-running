import { finaleDuration } from './duel';
import { clampDt, clampX } from './move';
import { applyOperation } from './numbers';
import type { Level, LoseReason, Phase, Side } from './types';

/** Lama animasi celaka sebelum ronde diulang dari awal. */
export const DEATH_DURATION = 1.8;

export const sideOf = (x: number): Side => (x < 0 ? 'left' : 'right');

export interface Game {
  readonly level: Level;
  phase: Phase;
  x: number;
  z: number;
  number: number;
  score: number;
  reason: LoseReason | null;
  bossTime: number;
  deathTime: number;
  /** Indeks rintangan yang sedang menimpa pemain. */
  hitBy: number | null;
  gatesDone: boolean[];
  obstaclesDone: boolean[];
}

export function createGame(level: Level): Game {
  const game: Game = {
    level,
    phase: 'menu',
    x: 0,
    z: 0,
    number: level.startNumber,
    score: 0,
    reason: null,
    bossTime: 0,
    deathTime: 0,
    hitBy: null,
    gatesDone: [],
    obstaclesDone: [],
  };
  resetRound(game);
  return game;
}

export function resetRound(game: Game): void {
  game.x = 0;
  game.z = 0;
  game.number = game.level.startNumber;
  game.score = 0;
  game.reason = null;
  game.bossTime = 0;
  game.deathTime = 0;
  game.hitBy = null;
  game.gatesDone = game.level.gates.map(() => false);
  game.obstaclesDone = game.level.obstacles.map(() => false);
}

export function start(game: Game): void {
  if (game.phase === 'running' || game.phase === 'paused' || game.phase === 'bossFight' || game.phase === 'dying') {
    return;
  }
  resetRound(game);
  game.phase = 'running';
}

export function pause(game: Game): void {
  if (game.phase === 'running') game.phase = 'paused';
}

export function resume(game: Game): void {
  if (game.phase === 'paused') game.phase = 'running';
}

export function moveBy(game: Game, dx: number): void {
  if (game.phase === 'running') game.x = clampX(game.x + dx);
}

export function update(game: Game, dt: number): void {
  const step = clampDt(dt);
  if (game.phase === 'dying') {
    game.deathTime += step;
    if (game.deathTime >= DEATH_DURATION) {
      resetRound(game);
      game.phase = 'running';
    }
    return;
  }
  if (game.phase === 'bossFight') {
    const duration = finaleDuration(game.number, game.level.bossNumber);
    game.bossTime = Math.min(duration, game.bossTime + step);
    if (game.bossTime >= duration) finishBossFight(game);
    return;
  }
  if (game.phase !== 'running') return;

  const before = game.z;
  const now = Math.min(game.level.bossZ, before + game.level.speed * step);
  game.z = now;
  resolveCrossed(game, before, now);

  if (game.phase === 'running' && now >= game.level.bossZ) {
    game.score = game.number;
    game.phase = 'bossFight';
  }
}

/** Menghitung gerbang dan rintangan dengan zSebelum < zObjek <= zSekarang, urut dari yang terdekat. */
function resolveCrossed(game: Game, before: number, now: number): void {
  const events: { z: number; run: () => void }[] = [];
  const crossed = (z: number) => before < z && z <= now;

  game.level.gates.forEach((gate, i) => {
    if (game.gatesDone[i] || !crossed(gate.z)) return;
    events.push({
      z: gate.z,
      run: () => {
        game.gatesDone[i] = true;
        game.number = applyOperation(game.number, gate[sideOf(game.x)]);
      },
    });
  });
  game.level.obstacles.forEach((obstacle, i) => {
    if (game.obstaclesDone[i] || !crossed(obstacle.z)) return;
    events.push({
      z: obstacle.z,
      run: () => {
        game.obstaclesDone[i] = true;
        if (sideOf(game.x) === obstacle.lane) {
          game.phase = 'dying';
          game.hitBy = i;
        }
      },
    });
  });

  for (const event of events.sort((a, b) => a.z - b.z)) {
    event.run();
    if (game.phase === 'dying') {
      game.z = event.z;
      return;
    }
    if (game.number === 0) {
      game.phase = 'lost';
      game.reason = 'Angka habis';
      game.z = event.z;
      return;
    }
  }
}

function finishBossFight(game: Game): void {
  if (game.number >= game.level.bossNumber) {
    game.phase = 'won';
  } else {
    game.phase = 'lost';
    game.reason = 'Lawan terlalu kuat';
  }
}
