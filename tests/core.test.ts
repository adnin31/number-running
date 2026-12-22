import { describe, expect, test } from 'vitest';
import { createGame, DEATH_DURATION, moveBy, pause, resume, start, update, type Game } from '../src/core/game';
import { createRotation, HOME, OTHERS } from '../src/core/flags';
import { ballSize, planDuels } from '../src/core/duel';
import { applyOperation, formatOperation } from '../src/core/numbers';
import { nextBest } from '../src/core/score';
import type { Level, Side } from '../src/core/types';
import data from '../src/level/level-1.json';
import { validateLevel } from '../src/level/validate';

const level = validateLevel(data);
const other = (side: Side): Side => (side === 'left' ? 'right' : 'left');
const xOf = (side: Side) => (side === 'left' ? -1.5 : 1.5);

const tiny = (over: Partial<Level>): Level => ({ ...level, bossZ: 20, gates: [], obstacles: [], ...over });

function finish(game: Game, dt = 1 / 60): void {
  for (let i = 0; i < 100_000 && (game.phase === 'running' || game.phase === 'bossFight'); i++) {
    update(game, dt);
  }
}

/** Mainkan level: pilih sisi tiap gerbang sambil menghindari semua rintangan. */
function play(choices: Side[]) {
  const game = createGame(level);
  const history = [game.number];
  start(game);
  while (game.phase === 'running') {
    const gate = level.gates.findIndex((_, i) => !game.gatesDone[i]);
    const obstacle = level.obstacles.findIndex((_, i) => !game.obstaclesDone[i]);
    const gateZ = level.gates[gate]?.z ?? Infinity;
    const next = level.obstacles[obstacle];
    if (next && next.z < gateZ) {
      game.x = xOf(other(next.lane));
    } else if (gate >= 0) {
      game.x = xOf(choices[gate]!);
    }
    const passed = game.gatesDone.filter(Boolean).length;
    update(game, 1 / 60);
    if (game.gatesDone.filter(Boolean).length > passed) history.push(game.number);
  }
  finish(game);
  return { game, history };
}

const combos: Side[][] = Array.from({ length: 64 }, (_, n) =>
  Array.from({ length: 6 }, (_, bit) => ((n >> (5 - bit)) & 1 ? 'right' : 'left')),
);

describe('operasi', () => {
  test.each([
    [10, '+15', 25],
    [25, '-10', 15],
    [25, 'x2', 50],
    [75, '/2', 37],
    [5, '-10', 0],
    [6000, 'x2', 9999],
  ])('%i %s = %i', (value, op, result) => {
    expect(applyOperation(value, op)).toBe(result);
  });

  test('simbol tampilan', () => {
    expect(['x2', '/2', '+15', '-10'].map(formatOperation)).toEqual(['×2', '÷2', '+15', '−10']);
  });
});

describe('tabrakan', () => {
  test('gerbang dihitung sekali walau satu frame melompatinya, x = 0 gerbang kanan', () => {
    const game = createGame(tiny({ speed: 100, gates: [{ z: 2, left: '+1', right: '+2' }] }));
    start(game);
    update(game, 0.05);
    expect(game.z).toBe(5);
    expect(game.number).toBe(12);
    game.z = 0;
    update(game, 0.05);
    expect(game.number).toBe(12);
  });

  test('kena rintangan mengulang dari awal', () => {
    const game = createGame(
      tiny({ gates: [{ z: 1, left: '+5', right: '+5' }], obstacles: [{ z: 2, lane: 'left', type: 'hole' }] }),
    );
    start(game);
    moveBy(game, -1);
    while (game.phase === 'running') update(game, 0.05);
    expect([game.phase, game.hitBy, game.z, game.number]).toEqual(['dying', 0, 2, 15]);
    for (let t = 0; t <= DEATH_DURATION; t += 0.05) update(game, 0.05);
    expect([game.phase, game.number, game.hitBy]).toEqual(['running', 10, null]);
    expect(game.z).toBeLessThan(1);
    expect(game.gatesDone).toEqual([false]);
  });

  test('rintangan di sisi lain dilewati', () => {
    const game = createGame(tiny({ startNumber: 50, obstacles: [{ z: 2, lane: 'left', type: 'flood' }] }));
    start(game);
    moveBy(game, 1);
    finish(game);
    expect(game.score).toBe(50);
  });

  test('angka 0 langsung kalah', () => {
    const game = createGame(tiny({ gates: [{ z: 2, left: '-10', right: '-10' }] }));
    start(game);
    finish(game);
    expect([game.phase, game.reason]).toEqual(['lost', 'Angka habis']);
  });

  test('x dibatasi', () => {
    const game = createGame(level);
    start(game);
    moveBy(game, 99);
    expect(game.x).toBe(2.5);
    moveBy(game, -99);
    expect(game.x).toBe(-2.5);
  });
});

describe('waktu tempuh', () => {
  test.each([30, 60])('sekitar 19,2 detik di %i fps', (fps) => {
    const game = createGame(tiny({ bossZ: level.bossZ }));
    start(game);
    let frames = 0;
    while (game.phase === 'running') {
      update(game, 1 / fps);
      frames++;
    }
    // 1e-9: toleransi pembulatan floating point.
    expect(Math.abs(frames / fps - level.bossZ / level.speed)).toBeLessThanOrEqual(1 / fps + 1e-9);
  });
});

describe('bos, jeda, dan reset', () => {
  test.each([
    [100, 'won'],
    [99, 'lost'],
  ])('%i lawan 100: %s', (startNumber, phase) => {
    const game = createGame(tiny({ startNumber }));
    start(game);
    finish(game);
    expect(game.phase).toBe(phase);
  });

  test('jeda menahan posisi dan angka', () => {
    const game = createGame(level);
    start(game);
    update(game, 0.05);
    pause(game);
    const snapshot = structuredClone(game);
    update(game, 0.05);
    moveBy(game, 1);
    expect(game).toEqual(snapshot);
    resume(game);
    update(game, 0.05);
    expect(game.z).toBeGreaterThan(snapshot.z);
  });

  test('main lagi mengembalikan semua state', () => {
    const { game } = play(combos[0]!);
    start(game);
    const fresh = createGame(level);
    start(fresh);
    expect(game).toEqual(fresh);
  });
});

describe('validasi level', () => {
  test.each([
    ['gates[0].left', { gates: [{ z: 40, left: '*2', right: '+1' }] }],
    ['gates[0].right', { gates: [{ z: 40, left: '+1', right: '/0' }] }],
    ['gates[1].z', { gates: [{ z: 40, left: '+1', right: '+1' }, { z: 30, left: '+1', right: '+1' }] }],
    ['obstacles[0].lane', { obstacles: [{ z: 40, lane: 'tengah', type: 'hole' }] }],
    ['obstacles[0].type', { obstacles: [{ z: 40, lane: 'left', type: 'naga' }] }],
    ['speed', { speed: 0 }],
  ])('menolak data salah di %s', (path, over) => {
    expect(() => validateLevel({ ...data, ...over })).toThrow(path);
  });
});

describe('simulasi level 1', () => {
  const best: Side[] = ['left', 'right', 'left', 'right', 'left', 'right'];

  test('tepat 19 kombinasi menang tanpa menabrak', () => {
    expect(combos.filter((c) => play(c).game.phase === 'won')).toHaveLength(19);
  });

  test('kombinasi terbaik', () => {
    const scores = combos.map((c) => play(c).game.score);
    expect(Math.max(...scores)).toBe(235);
    expect(play(best).history).toEqual([10, 25, 45, 90, 75, 225, 235]);
  });

  test('menabrak rintangan mana pun membatalkan ronde', () => {
    level.obstacles.forEach((_, i) => {
      const game = createGame(level);
      start(game);
      while (game.phase === 'running') {
        const next = level.obstacles.findIndex((_, j) => !game.obstaclesDone[j]);
        const obstacle = level.obstacles[next];
        if (obstacle) game.x = xOf(next === i ? obstacle.lane : other(obstacle.lane));
        update(game, 1 / 60);
      }
      expect([game.phase, game.hitBy]).toEqual(['dying', i]);
    });
  });
});

describe('skor terbaik', () => {
  test('hanya diperbarui saat menang', () => {
    expect(nextBest(100, 150, true)).toBe(150);
    expect(nextBest(100, 90, true)).toBe(100);
    expect(nextBest(100, 500, false)).toBe(100);
  });
});

describe('duel akhir', () => {
  test.each([
    [50, [false]],
    [85, [true, true, false]],
    [100, [true, true, true]],
  ])('angka %i melawan satu per satu', (number, wins) => {
    expect(planDuels(number, 100).map((d) => d.win)).toEqual(wins);
  });

  test('bola membesar mengikuti angka, dengan batas', () => {
    expect(ballSize(5)).toBeLessThan(ballSize(10));
    expect(ballSize(10)).toBeLessThan(ballSize(235));
    expect(ballSize(1)).toBe(0.6);
    expect(ballSize(9999)).toBe(1.8);
  });
});

describe('giliran bendera', () => {
  test('20 negara tanpa dobel', () => {
    expect(new Set([HOME, ...OTHERS]).size).toBe(20);
  });

  test('Indonesia di permainan ke-1, 6, 11; lainnya acak tanpa berulang', () => {
    const next = createRotation();
    const players = Array.from({ length: 25 }, (_, n) => next(n).player);
    players.forEach((code, n) => expect(code === HOME).toBe(n % 5 === 0));
    expect(new Set(players.filter((code) => code !== HOME).slice(0, 19)).size).toBe(19);
  });

  test('lawan selalu tiga negara lain', () => {
    const next = createRotation();
    for (let n = 0; n < 200; n++) {
      const { player, rivals } = next(n);
      expect(new Set([player, ...rivals]).size).toBe(4);
      expect(rivals).not.toContain(HOME);
    }
  });
});
