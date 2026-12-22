import { MAX_NUMBER, OPERATION_PATTERN } from '../core/numbers';
import { OBSTACLE_TYPES, type Gate, type Level, type Obstacle } from '../core/types';

export class LevelError extends Error {
  constructor(path: string, problem: string) {
    super(`Level tidak valid di "${path}": ${problem}`);
    this.name = 'LevelError';
  }
}

type Fields = Record<string, unknown>;

function object(value: unknown, path: string): Fields {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw new LevelError(path, 'harus berupa objek');
  }
  return value as Fields;
}

function list(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value)) throw new LevelError(path, 'harus berupa array');
  return value;
}

function integer(value: unknown, path: string, min: number, max = Number.MAX_SAFE_INTEGER): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new LevelError(path, `harus bilangan bulat antara ${min} dan ${max}`);
  }
  return value;
}

function positive(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new LevelError(path, 'harus angka lebih dari 0');
  }
  return value;
}

function operation(value: unknown, path: string): string {
  if (typeof value !== 'string' || !OPERATION_PATTERN.test(value)) {
    throw new LevelError(path, `operasi ${JSON.stringify(value)} tidak dikenal`);
  }
  if (value[0] === '/' && Number(value.slice(1)) === 0) {
    throw new LevelError(path, 'pembagian dengan 0');
  }
  return value;
}

function ascending(items: { z: number }[], bossZ: number, path: string): void {
  items.forEach((item, i) => {
    const previous = items[i - 1];
    if (previous && item.z <= previous.z) throw new LevelError(`${path}[${i}].z`, 'z harus berurutan naik');
    if (item.z >= bossZ) throw new LevelError(`${path}[${i}].z`, 'z harus sebelum bossZ');
  });
}

export function validateLevel(data: unknown): Level {
  const root = object(data, 'level');
  const bossZ = positive(root.bossZ, 'bossZ');

  const gates: Gate[] = list(root.gates, 'gates').map((raw, i) => {
    const gate = object(raw, `gates[${i}]`);
    return {
      z: positive(gate.z, `gates[${i}].z`),
      left: operation(gate.left, `gates[${i}].left`),
      right: operation(gate.right, `gates[${i}].right`),
    };
  });

  const obstacles: Obstacle[] = list(root.obstacles, 'obstacles').map((raw, i) => {
    const obstacle = object(raw, `obstacles[${i}]`);
    const lane = obstacle.lane;
    if (lane !== 'left' && lane !== 'right') {
      throw new LevelError(`obstacles[${i}].lane`, 'harus "left" atau "right"');
    }
    const type = OBSTACLE_TYPES.find((known) => known === obstacle.type);
    if (!type) {
      throw new LevelError(`obstacles[${i}].type`, `harus salah satu dari ${OBSTACLE_TYPES.join(', ')}`);
    }
    return {
      z: positive(obstacle.z, `obstacles[${i}].z`),
      lane,
      type,
    };
  });

  ascending(gates, bossZ, 'gates');
  ascending(obstacles, bossZ, 'obstacles');

  return {
    id: integer(root.id, 'id', 1),
    startNumber: integer(root.startNumber, 'startNumber', 1, MAX_NUMBER),
    speed: positive(root.speed, 'speed'),
    bossNumber: integer(root.bossNumber, 'bossNumber', 0, MAX_NUMBER),
    bossZ,
    gates,
    obstacles,
  };
}
